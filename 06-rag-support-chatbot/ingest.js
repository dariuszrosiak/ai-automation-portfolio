require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Sliding-window text chunking for PDF manuals
function chunkText(text, size = 1500, overlap = 200) {
  if (!text) return [];
  const chunks = [];
  for (let i = 0; i < text.length; i += size - overlap) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
}

function walkSync(dir, filelist = []) {
  if (!fs.existsSync(dir)) return filelist;
  for (const file of fs.readdirSync(dir)) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      walkSync(filePath, filelist);
    } else {
      filelist.push(filePath);
    }
  }
  return filelist;
}

async function ingestData() {
  console.log('Starting RAG ingestion (PDF + FAQ JSON)...');

  if (!process.env.GEMINI_API_KEY) {
    console.error('Missing GEMINI_API_KEY in .env');
    process.exit(1);
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const embeddingModel = genAI.getGenerativeModel({ model: 'models/gemini-embedding-001' });

  const docs = [];
  const dataDir = path.join(__dirname, 'sample_data');

  // 1. PDF manuals in sample_data/
  const allFiles = walkSync(dataDir);
  const pdfFiles = allFiles.filter((f) => f.toLowerCase().endsWith('.pdf'));

  for (const filePath of pdfFiles) {
    const fileName = path.basename(filePath);
    console.log(`Processing PDF: ${fileName}`);
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      const text = data.text.replace(/\s+/g, ' ').trim();
      for (const chunk of chunkText(text, 1500, 200)) {
        docs.push({ content: chunk, source: `PDF: ${fileName}` });
      }
    } catch (e) {
      console.warn(`PDF error (${fileName}): ${e.message}`);
    }
  }

  // 2. Structured FAQ JSON
  const faqPath = path.join(dataDir, 'faq_database.json');
  if (fs.existsSync(faqPath)) {
    console.log('Loading FAQ database...');
    try {
      const faqData = JSON.parse(fs.readFileSync(faqPath, 'utf8'));
      for (const item of faqData) {
        const text = [
          `Brand: ${item.brand}`,
          `Category: ${item.category}`,
          `Question EN: ${item.question_en}`,
          `Question PL: ${item.question_pl || ''}`,
          `Answer EN: ${item.answer_en}`,
          `Answer PL: ${item.answer_pl || ''}`
        ].join('\n');
        docs.push({ content: text, source: `FAQ: ${item.category}` });
      }
    } catch (e) {
      console.warn(`Skipped FAQ: ${e.message}`);
    }
  }

  console.log(`Total chunks to embed: ${docs.length}`);

  const vectorStore = [];
  for (let i = 0; i < docs.length; i++) {
    try {
      const result = await embeddingModel.embedContent(docs[i].content);
      vectorStore.push({
        content: docs[i].content,
        source: docs[i].source,
        vector: result.embedding.values
      });
      if ((i + 1) % 25 === 0 || i + 1 === docs.length) {
        console.log(`Progress: ${i + 1} / ${docs.length}`);
      }
    } catch (e) {
      console.error(`Embedding error at #${i}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  fs.writeFileSync(path.join(__dirname, 'vector_store.json'), JSON.stringify(vectorStore), 'utf8');
  console.log(`Done. Saved ${vectorStore.length} vectors to vector_store.json.`);
}

ingestData().catch(console.error);
