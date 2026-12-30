const messagesContainer = document.getElementById('chat-messages');
const menuOptions = document.getElementById('menu-options');
const inputArea = document.getElementById('chat-input-area');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');

const fileInput = document.getElementById('file-input');
const attachBtn = document.getElementById('attach-btn');
const previewContainer = document.getElementById('image-preview-container');
const previewImg = document.getElementById('image-preview');

let attachedImage = null;
const sessionId = localStorage.getItem('chat_session_id') || Math.random().toString(36).substring(2, 10);
localStorage.setItem('chat_session_id', sessionId);

function appendMessage(text, sender) {
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', sender);
  msgDiv.textContent = text;
  messagesContainer.appendChild(msgDiv);
  messagesContainer.scrollTo({ top: messagesContainer.scrollHeight, behavior: 'smooth' });
}

function selectCategory(catId) {
  menuOptions.classList.add('hidden');
  inputArea.classList.remove('hidden');

  const prompts = {
    1: ['Doradztwo techniczne', 'O jaki model i rocznik pytasz?'],
    2: ['Informacje zakupowe', 'Jaki model roweru Cie interesuje?'],
    3: ['Gwarancja i reklamacja', 'Opisz krotko sprawe, mozesz tez wkleic zdjecie.'],
    4: ['Czesci zamienne', 'Jakiej czesci szukasz? Podaj model i rocznik.']
  };
  const [label, reply] = prompts[catId] || prompts[1];
  appendMessage(label, 'user');
  setTimeout(() => appendMessage(reply, 'bot'), 300);
}

attachBtn.addEventListener('click', () => fileInput.click());

function loadImageFile(file) {
  const reader = new FileReader();
  reader.onload = (event) => {
    attachedImage = {
      base64: event.target.result.split(',')[1],
      mimeType: file.type,
      fullData: event.target.result
    };
    previewImg.src = event.target.result;
    previewContainer.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) loadImageFile(e.target.files[0]);
});

window.addEventListener('paste', (e) => {
  const items = (e.clipboardData || e.originalEvent.clipboardData).items;
  for (const item of items) {
    if (item.type.includes('image')) {
      loadImageFile(item.getAsFile());
      break;
    }
  }
});

function removeImage() {
  attachedImage = null;
  fileInput.value = '';
  previewContainer.classList.add('hidden');
}

async function sendMessage() {
  const message = chatInput.value.trim();
  if (!message && !attachedImage) return;

  if (message) appendMessage(message, 'user');
  if (attachedImage) {
    const img = document.createElement('img');
    img.src = attachedImage.fullData;
    img.classList.add('chat-img');
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', 'user');
    msgDiv.appendChild(img);
    messagesContainer.appendChild(msgDiv);
    messagesContainer.scrollTo({ top: messagesContainer.scrollHeight, behavior: 'smooth' });
  }

  const payload = {
    message,
    sessionId,
    image: attachedImage ? attachedImage.base64 : null,
    mimeType: attachedImage ? attachedImage.mimeType : null
  };

  chatInput.value = '';
  removeImage();
  sendBtn.disabled = true;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    appendMessage(data.reply, 'bot');
  } catch {
    appendMessage('Blad polaczenia z serwerem.', 'bot');
  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') sendMessage();
});
