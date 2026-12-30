require('dotenv').config();
process.on('uncaughtException', (err) => console.error('Uncaught error:', err));
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());

app.use((req, res, next) => {
  console.log(`>>> ${req.method} ${req.path}`);
  next();
});

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '50mb' }));

const PORT = process.env.PORT || 3005;
const API_KEY = process.env.GEMINI_API_KEY;
const VERIFY_TOKEN = process.env.WEBHOOK_VERIFY_TOKEN || 'change_me_in_env';
const PAGE_ACCESS_TOKEN = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;

let memoryStore = [];
const sessions = {};

function initSystem() {
  const storePath = path.join(__dirname, 'vector_store.json');
  try {
    const data = fs.readFileSync(storePath, 'utf8');
    memoryStore = JSON.parse(data);
    console.log(`RAG ready: loaded ${memoryStore.length} vector chunks.`);
  } catch {
    console.warn('vector_store.json not found yet. Run "npm run ingest" first.');
  }
}
initSystem();

function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function callGemini(modelName, method, body) {
  if (!API_KEY) throw new Error('Missing GEMINI_API_KEY in .env');
  const modelPath = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
  const url = `https://generativelanguage.googleapis.com/v1beta/${modelPath}:${method}?key=${API_KEY}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const data = await response.json();
  if (data.error) throw new Error(data.error.message);
  return data;
}

// Diagnostic dashboard & local Messenger webhook simulator
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="pl">
<head><meta charset="UTF-8"><title>RAG Support Bot - Diagnostics</title></head>
<body style="font-family: system-ui, sans-serif; padding: 24px; background: #111; color: #eee;">
  <div style="max-width: 640px; margin: 0 auto; background: #1c1c1c; padding: 28px; border: 1px solid #333;">
    <h1>RAG Support Bot - Panel Diagnostyczny</h1>
    <p>Status: <strong style="color: #4ade80;">Serwer dziala</strong> | Zaladowane wektory: <strong>${memoryStore.length}</strong></p>
    <p><a href="/chat.html" style="color: #5ea8a7;">Otworz Web Chat UI (/chat.html)</a></p>
    <hr style="border-color: #333; margin: 20px 0;">
    <h3>1. Test polaczenia z Meta Graph API</h3>
    <a href="/test-fb" style="display:inline-block; padding: 10px 16px; background: #2563eb; color: #fff; text-decoration: none;">Sprawdz token Meta</a>
    <h3 style="margin-top: 24px;">2. Symulator Webhooka Messenger</h3>
    <button onclick="simulateMsg()" style="padding: 12px 18px; background: #16a34a; color: #fff; border: none; cursor: pointer; font-weight: 600;">
      Wyslij testowa wiadomosc webhook
    </button>
    <div id="result" style="margin-top: 16px; padding: 12px; border: 1px solid #444; display: none; background: #141414;"></div>
  </div>
  <script>
    async function simulateMsg() {
      const resBox = document.getElementById('result');
      resBox.style.display = 'block';
      resBox.textContent = 'Wysylam...';
      const mockEvent = {
        object: 'page',
        entry: [{ messaging: [{ sender: { id: 'TEST_USER_ID' }, message: { text: 'Jakie kola ma Gravel X1 w rozmiarze XS?' } }] }]
      };
      const res = await fetch('/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mockEvent)
      });
      resBox.textContent = 'Status serwera: ' + (await res.text()) + ' (sprawdz logi w terminalu)';
    }
  </script>
</body>
</html>`);
});

app.get('/test-fb', async (req, res) => {
  if (!PAGE_ACCESS_TOKEN) {
    return res.json({ status: 'not_configured', note: 'Set FACEBOOK_PAGE_ACCESS_TOKEN in .env to test Meta API.' });
  }
  try {
    const url = `https://graph.facebook.com/v19.0/me?fields=id,name,category&access_token=${PAGE_ACCESS_TOKEN}`;
    const response = await fetch(url);
    const data = await response.json();
    res.json({ server_time: new Date().toISOString(), fb_response: data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Meta Messenger Webhook verification (GET)
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Webhook verified by Meta.');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Meta Messenger Webhook receiver (POST)
app.post('/webhook', async (req, res) => {
  try {
    const body = req.body;
    if (body.object !== 'page') return res.sendStatus(404);

    for (const entry of body.entry || []) {
      const event = entry.messaging && entry.messaging[0];
      if (!event || !event.sender) continue;

      const senderPsid = event.sender.id;
      if (event.message && event.message.text) {
        const userMsg = event.message.text;
        console.log(`[Messenger] ${senderPsid}: ${userMsg}`);
        const aiResponse = await processAIChat(userMsg, senderPsid);
        if (PAGE_ACCESS_TOKEN && senderPsid !== 'TEST_USER_ID') {
          await sendFBMessage(senderPsid, aiResponse.reply);
        } else {
          console.log(`[Local Simulation Reply]: ${aiResponse.reply}`);
        }
      }
    }
    return res.status(200).send('EVENT_RECEIVED');
  } catch (error) {
    console.error('Webhook error:', error.message);
    return res.status(200).send('ERROR_HANDLED');
  }
});

async function sendFBMessage(senderPsid, text) {
  const url = `https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recipient: { id: senderPsid },
      message: { text }
    })
  });
  const data = await response.json();
  if (data.error) console.error('Meta send error:', data.error.message);
}

// Core multimodal RAG pipeline shared by Web UI and Messenger webhook
async function processAIChat(message, sessionId, image = null, mimeType = null) {
  if (!sessions[sessionId]) sessions[sessionId] = [];
  const history = sessions[sessionId];

  // 1. Re-contextualize follow-up queries using recent session history
  let searchQuery = message || 'Describe the attached component image';
  if (history.length > 0 && message) {
    const historyText = history.slice(-3).map((h) => `${h.role}: ${h.text}`).join('\n');
    const reQueryPrompt = [
      'Rewrite the latest user message into a standalone technical search query using the conversation history.',
      'Return ONLY the standalone query:',
      '',
      'HISTORY:',
      historyText,
      '',
      'LATEST MESSAGE:',
      message
    ].join('\n');

    const reQueryRes = await callGemini('gemini-flash-latest', 'generateContent', {
      contents: [{ parts: [{ text: reQueryPrompt }] }]
    });
    const rewritten = reQueryRes.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (rewritten) searchQuery = rewritten;
  }

  // 2. Embed query and retrieve top-5 chunks by cosine similarity
  let context = 'No indexed documents available. Run "npm run ingest" first.';
  if (memoryStore.length > 0) {
    const embedRes = await callGemini('gemini-embedding-001', 'embedContent', {
      content: { parts: [{ text: searchQuery }] }
    });
    const queryVector = embedRes.embedding.values;

    const scored = memoryStore
      .map((doc) => ({
        score: cosineSimilarity(queryVector, doc.vector),
        content: doc.content,
        source: doc.source
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    context = scored
      .map((doc) => `[Source: ${doc.source} | score: ${doc.score.toFixed(3)}]\n${doc.content}`)
      .join('\n\n---\n\n');
  }

  // 3. Generate grounded response with domain guardrails (demo brand: VeloCraft Bikes)
  const systemPrompt = `You are a technical customer support specialist for VeloCraft Bikes (demo brand).
Answer in the same language as the user (Polish or English). Be concise, accurate, and polite.

RULES:
1. Base technical specs strictly on the KNOWLEDGE BASE CONTEXT below. If a detail is missing, say so clearly and ask for model year, frame size, or a photo.
2. Respect size-specific exceptions (for example, when size XS uses 650B wheels while S-XL use 700C).
3. Use gender-neutral phrasing in Polish. Do not repeat greetings mid-session.
4. For complete bike purchases, direct customers to authorized dealers; for spare parts, direct them to aftersales support.

KNOWLEDGE BASE CONTEXT (RAG):
${context}

CURRENT SESSION HISTORY:
${history.slice(-4).map((h) => `${h.role}: ${h.text}`).join('\n')}

User question: ${message || '(image attached)'}`;

  const parts = [{ text: systemPrompt }];
  if (image && mimeType) {
    parts.push({ inlineData: { mimeType, data: image } });
  }

  try {
    const genRes = await callGemini('gemini-flash-latest', 'generateContent', {
      contents: [{ parts }]
    });
    const reply = genRes.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) return { reply: 'Temporary AI error. Please try again in a moment.' };

    history.push({ role: 'User', text: message || '[image]' });
    history.push({ role: 'Bot', text: reply });
    return { reply };
  } catch (err) {
    console.error('processAIChat error:', err.message);
    return { reply: 'AI service error. Check server logs.' };
  }
}

app.post('/api/chat', async (req, res) => {
  try {
    const { message, sessionId, image, mimeType } = req.body;
    const result = await processAIChat(message, sessionId || 'web_default', image, mimeType);
    res.json(result);
  } catch {
    res.status(500).json({ reply: 'Internal server error.' });
  }
});

app.listen(PORT, () => {
  console.log(`Multimodal RAG Support Server running on http://localhost:${PORT}`);
});
