const API = '';
const store = {
  token: localStorage.getItem('sendit.token') || null,
  me: null,
  conversations: [],
  activeId: null,
  messages: new Map(),      // conversationId -> [message]
  typing: new Map(),        // conversationId -> Set(userId)
  socket: null,
  config: null,
  mediaToken: '',
  blockedIds: new Set(),    // people you blocked: drives the Block/Unblock label
  blockedUsers: [],
};

const el = (id) => document.getElementById(id);
const $ = (sel, root = document) => root.querySelector(sel);

/* ------------------------------------------------------------------ utils */
function initials(name) {
  return (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}
function avatarStyle(url) {
  return url ? { backgroundImage: `url("${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(store.mediaToken)}")` } : {};
}
const AVATAR_TINTS = ['#D8F55A', '#A9C9FF', '#F2B9A0', '#C3B0F5', '#A8DCC0', '#F4CE7A'];
function tintFor(name) {
  const s = String(name || '?');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return AVATAR_TINTS[h % AVATAR_TINTS.length];
}
function applyAvatar(node, url, name) {
  node.style.backgroundImage = '';
  node.textContent = '';
  if (url) {
    node.style.background = '';
    node.style.color = '';
    Object.assign(node.style, avatarStyle(url));
  } else {
    node.style.background = tintFor(name);
    node.style.color = '#14140F';
    node.textContent = initials(name);
  }
}
function timeShort(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
function timeClock(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
function dayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}
function toast(text) {
  const t = el('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 3200);
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function lastSeenLabel(iso) {
  if (!iso) return 'Offline';
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return 'Last seen just now';
  if (diff < 3600000) return `Last seen ${Math.round(diff / 60000)}m ago`;
  if (d.toDateString() === new Date().toDateString()) return `Last seen ${timeClock(iso)}`;
  return `Last seen ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
}

/* -------------------------------------------------------------------- api */
async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (store.token) headers.Authorization = `Bearer ${store.token}`;
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(API + path, { method, headers, body: payload });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
  return data;
}

/* ------------------------------------------------------------------- auth */
function resetAuthForms() {
  for (const id of ['login-form', 'register-form']) {
    const form = el(id);
    if (!form) continue;
    form.reset();
    const err = form.querySelector('[data-error]');
    if (err) err.hidden = true;
  }
}

function showAuth() {
  el('auth').hidden = false;
  el('app').hidden = true;
}
function showApp() {
  el('auth').hidden = true;
  el('app').hidden = false;
  el('me-avatar') && applyAvatar(el('me-avatar'), store.me.avatarUrl, store.me.displayName);
}

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    resetAuthForms();
    el('login-form').hidden = tab.dataset.tab !== 'login';
    el('register-form').hidden = tab.dataset.tab !== 'register';
  });
});

el('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const err = $('[data-error]', form);
  err.hidden = true;
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: { identifier: form.identifier.value, password: form.password.value },
    });
    await beginSession(data);
  } catch (ex) {
    err.textContent = ex.message;
    err.hidden = false;
  }
});

el('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const err = $('[data-error]', form);
  err.hidden = true;
  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: {
        displayName: form.displayName.value,
        username: form.username.value,
        email: form.email.value,
        password: form.password.value,
      },
    });
    await beginSession(data);
  } catch (ex) {
    err.textContent = ex.message;
    err.hidden = false;
  }
});

async function beginSession({ token, user }) {
  store.token = token;
  store.mediaToken = token;
  localStorage.setItem('sendit.token', token);
  store.me = user;
  showApp();
  connectSocket();
  await refreshConversations();
  await loadBlocked();
  subscribeToPush();
}

function signOut() {
  resetAuthForms();
  localStorage.removeItem('sendit.token');
  store.token = null;
  store.me = null;
  store.conversations = [];
  store.messages.clear();
  if (store.socket) store.socket.disconnect();
  showAuth();
}

/* ---------------------------------------------------------------- sockets */
function connectSocket() {
  if (typeof io === 'undefined') return;
  const socket = io({ auth: { token: store.token } });
  store.socket = socket;

  socket.on('connect', () => {
    if (store.activeId) socket.emit('read', { conversationId: store.activeId });
  });

  socket.on('message:new', (msg) => {
    const list = store.messages.get(msg.conversationId);
    if (list) {
      if (!list.some((m) => m.id === msg.id)) list.push(msg);
      if (store.activeId === msg.conversationId) {
        renderMessages();
        markRead(msg.conversationId);
      }
    }
    const conv = store.conversations.find((c) => c.id === msg.conversationId);
    if (conv) {
      conv.lastMessage = { text: msg.type === 'text' ? msg.text : msg.type === 'image' ? 'Photo' : 'Voice message', type: msg.type, senderId: msg.senderId, at: msg.createdAt };
      conv.lastMessageAt = msg.createdAt;
      if (store.activeId !== msg.conversationId && msg.senderId !== store.me.id) conv.unreadCount = (conv.unreadCount || 0) + 1;
      store.conversations.sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
      renderConversations();
    } else {
      refreshConversations();
    }
    if (store.activeId !== msg.conversationId && msg.senderId !== store.me.id) notify(msg);
  });

  socket.on('message:updated', (msg) => {
    const list = store.messages.get(msg.conversationId);
    if (!list) return;
    const i = list.findIndex((m) => m.id === msg.id);
    if (i >= 0) list[i] = msg;
    if (store.activeId === msg.conversationId) renderMessages();
  });

  socket.on('messages:delivered', ({ messageIds }) => {
    for (const list of store.messages.values()) {
      for (const m of list) if (messageIds.includes(m.id) && !m.deliveredTo.includes(store.me.id) === false) m.deliveredTo = [...new Set([...m.deliveredTo, ...messageIds.map(() => null)])];
    }
    if (store.activeId) renderMessages();
  });

  socket.on('conversation:read', ({ conversationId, userId }) => {
    const list = store.messages.get(conversationId);
    if (list) {
      for (const m of list) if (m.senderId === store.me.id && !m.readBy.includes(userId)) m.readBy.push(userId);
    }
    if (store.activeId === conversationId) renderMessages();
  });

  socket.on('typing', ({ conversationId, userId, isTyping }) => {
    if (userId === store.me.id) return;
    if (!store.typing.has(conversationId)) store.typing.set(conversationId, new Set());
    const set = store.typing.get(conversationId);
    if (isTyping) set.add(userId); else set.delete(userId);
    if (store.activeId === conversationId) renderTyping();
  });

  socket.on('presence', ({ userId, online, lastSeenAt }) => {
    for (const conv of store.conversations) {
      const member = conv.members.find((m) => m.id === userId);
      if (member) {
        member.online = online;
        if (lastSeenAt) member.lastSeenAt = lastSeenAt;
      }
    }
    renderConversations();
    if (store.activeId) renderHeader();
  });

  socket.on('conversation:new', () => refreshConversations());

  socket.on('message:deleted', ({ id, conversationId }) => {
    const list = store.messages.get(conversationId);
    if (list) {
      const i = list.findIndex((m) => m.id === id);
      if (i >= 0) list.splice(i, 1);
    }
    if (store.activeId === conversationId) renderMessages();
  });
}

/* ---------------------------------------------------------- conversations */
async function refreshConversations() {
  const data = await api('/api/conversations');
  store.conversations = data.conversations;
  renderConversations();
  if (store.activeId && !store.conversations.some((c) => c.id === store.activeId)) closeConversation();
}

function renderConversations() {
  const list = el('conversation-list');
  const filter = el('conversation-search').value.trim().toLowerCase();
  list.innerHTML = '';
  const items = store.conversations.filter((c) => !filter || c.title.toLowerCase().includes(filter));
  el('conversation-empty').hidden = items.length > 0;
  for (const conv of items) {
    const li = document.createElement('li');
    li.className = 'conv' + (conv.id === store.activeId ? ' active' : '');
    const av = document.createElement('span');
    av.className = 'avatar';
    applyAvatar(av, conv.avatarUrl, conv.title);
    const main = document.createElement('div');
    main.className = 'conv-main';
    const online = conv.type === 'direct' && conv.members.find((m) => m.id === conv.otherUserId)?.online;
    const memberChip = conv.type === 'group'
      ? `<span class="member-chip" title="${conv.members.length} members"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c1.6-3.4 4-5 7-5s5.4 1.6 7 5"/></svg>${conv.members.length}</span>`
      : '';
    main.innerHTML = `<div class="conv-name"><span class="conv-title-text">${escapeHtml(conv.title)}</span>${online ? '<span class="dot-online"></span>' : ''}${memberChip}</div>
      <div class="conv-preview">${conv.lastMessage ? (conv.lastMessage.senderId === store.me.id ? 'You: ' : '') + escapeHtml(conv.lastMessage.text || '') : 'No messages yet'}</div>`;
    const side = document.createElement('div');
    side.className = 'conv-side';
    side.innerHTML = `<span class="conv-time">${conv.lastMessageAt ? timeShort(conv.lastMessageAt) : ''}</span>${conv.unreadCount ? `<span class="badge">${conv.unreadCount}</span>` : ''}`;
    li.append(av, main, side);
    li.addEventListener('click', () => openConversation(conv.id));
    list.appendChild(li);
  }
}

async function openConversation(id) {
  store.activeId = id;
  el('chat-placeholder').hidden = true;
  el('chat-body').hidden = false;
  el('app').classList.add('chat-open');
  renderConversations();
  renderHeader();
  const data = await api(`/api/conversations/${id}/messages?limit=40`);
  store.messages.set(id, data.messages);
  renderMessages();
  markRead(id);
  if (store.socket) store.socket.emit('read', { conversationId: id });
  el('message-input').focus();
}

function closeConversation() {
  store.activeId = null;
  el('chat-body').hidden = true;
  el('chat-placeholder').hidden = false;
  el('app').classList.remove('chat-open');
  renderConversations();
}

function activeConversation() {
  return store.conversations.find((c) => c.id === store.activeId) || null;
}

function renderHeader() {
  const conv = activeConversation();
  if (!conv) return;
  applyAvatar(el('peer-avatar'), conv.avatarUrl, conv.title);
  el('peer-name').textContent = conv.title;
  const sub = el('peer-sub');
  const typingSet = store.typing.get(conv.id);
  if (typingSet && typingSet.size) {
    const names = conv.members.filter((m) => typingSet.has(m.id)).map((m) => m.displayName);
    sub.innerHTML = `<span class="typing-dots"><i></i><i></i><i></i></span>${escapeHtml(names.length ? names.join(', ') : 'Someone')} is typing`;
    sub.classList.add('typing');
    return;
  }
  sub.classList.remove('typing');
  if (conv.type === 'group') {
    const others = conv.members.filter((m) => m.id !== store.me.id).map((m) => m.displayName);
    sub.textContent = others.length ? others.join(', ') : conv.members.map((m) => m.displayName).join(', ');
  } else {
    const other = conv.members.find((m) => m.id === conv.otherUserId);
    sub.textContent = other && other.online ? 'Online' : lastSeenLabel(other && other.lastSeenAt);
  }
}

function renderTyping() {
  renderHeader();
}

/* --------------------------------------------------------------- messages */
function mediaUrl(url) {
  return `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(store.mediaToken)}`;
}

const TICK = '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6.5l3 3L10 2"/></svg>';
const TICK_DOUBLE = '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6.5l3 3L10 2"/><path d="M6 9.5l1 .5L15 2"/></svg>';

function ticksFor(msg) {
  const conv = activeConversation();
  if (!conv) return '';
  const others = conv.members.filter((m) => m.id !== store.me.id).map((m) => m.id);
  const readCount = msg.readBy.filter((id) => others.includes(id)).length;
  const deliveredCount = msg.deliveredTo.filter((id) => others.includes(id)).length;
  if (readCount >= others.length && others.length) return `<span class="ticks read" title="Read">${TICK_DOUBLE}</span>`;
  if (deliveredCount > 0) return `<span class="ticks" title="Delivered">${TICK_DOUBLE}</span>`;
  return `<span class="ticks" title="Sent">${TICK}</span>`;
}

function waveBars(seed, count) {
  let out = '';
  let h = Math.abs(seed) || 7;
  for (let i = 0; i < count; i++) {
    h = (h * 31 + 17) % 100;
    const height = 5 + Math.round((h / 100) * 17);
    out += `<i style="height:${height}px"></i>`;
  }
  return out;
}

function renderMessages() {
  const conv = activeConversation();
  const box = el('messages');
  if (!conv) return;
  const msgs = store.messages.get(conv.id) || [];
  box.innerHTML = '';
  let lastDay = '';
  for (let idx = 0; idx < msgs.length; idx++) {
    const msg = msgs[idx];
    const prev = msgs[idx - 1];
    const next = msgs[idx + 1];
    const sameAsPrev = prev && prev.type !== 'system' && prev.senderId === msg.senderId &&
      new Date(msg.createdAt) - new Date(prev.createdAt) < 5 * 60 * 1000;
    const sameAsNext = next && next.type !== 'system' && next.senderId === msg.senderId &&
      new Date(next.createdAt) - new Date(msg.createdAt) < 5 * 60 * 1000;
    const day = new Date(msg.createdAt).toDateString();
    if (day !== lastDay) {
      const sep = document.createElement('div');
      sep.className = 'day-sep';
      sep.textContent = dayLabel(msg.createdAt);
      box.appendChild(sep);
      lastDay = day;
    }
    if (msg.type === 'system') {
      const s = document.createElement('div');
      s.className = 'msg system';
      s.textContent = msg.text;
      box.appendChild(s);
      continue;
    }
    const mine = msg.senderId === store.me.id;
    const d = document.createElement('div');
    d.className = 'msg ' + (mine ? 'mine' : 'theirs')
      + (sameAsPrev ? ' grouped' : '')
      + (!sameAsNext ? ' tail' : '');
    const sender = conv.members.find((m) => m.id === msg.senderId);
    let inner = '';
    if (conv.type === 'group' && !mine && !sameAsPrev) inner += `<div class="sender">${escapeHtml(sender ? sender.displayName : 'Unknown')}</div>`;
    if (msg.type === 'image' && msg.media) {
      d.classList.add('has-media');
      inner += `<img class="attachment" src="${mediaUrl(msg.media.url)}" alt="Photo" data-full="${mediaUrl(msg.media.url)}" />`;
    } else if (msg.type === 'voice' && msg.media) {
      const secs = Math.max(1, Math.round((msg.media.durationMs || 1000) / 1000));
      inner += `<div class="voice" data-src="${mediaUrl(msg.media.url)}">
        <button class="play" type="button" aria-label="Play voice message"><svg viewBox="0 0 12 12" fill="currentColor"><path d="M2 1l9 5-9 5z"/></svg></button>
        <span class="wave">${waveBars(secs + msg.id.length, 26)}</span>
        <span class="dur">0:${String(secs).padStart(2, '0')}</span>
        <audio preload="none" src="${mediaUrl(msg.media.url)}"></audio>
      </div>`;
    } else {
      inner += `<div class="body">${escapeHtml(msg.text)}</div>`;
    }
    inner += `<div class="meta"><span>${timeClock(msg.createdAt)}</span>${mine ? ticksFor(msg) : ''}</div>`;
    d.innerHTML = inner;
    d.addEventListener('click', (ev) => {
      const img = ev.target.closest('img.attachment');
      if (img) { openLightbox(img.dataset.full); return; }
      const play = ev.target.closest('.voice .play');
      if (play) {
        const wrap = play.closest('.voice');
        const audio = wrap.querySelector('audio');
        document.querySelectorAll('.voice audio').forEach((a2) => { if (a2 !== audio) a2.pause(); });
        if (audio.paused) { audio.play(); play.innerHTML = '<svg viewBox="0 0 12 12" fill="currentColor"><rect x="2" y="1" width="3" height="10"/><rect x="7" y="1" width="3" height="10"/></svg>'; }
        else { audio.pause(); play.innerHTML = '<svg viewBox="0 0 12 12" fill="currentColor"><path d="M2 1l9 5-9 5z"/></svg>'; }
        audio.onended = () => { play.innerHTML = '<svg viewBox="0 0 12 12" fill="currentColor"><path d="M2 1l9 5-9 5z"/></svg>'; };
      }
    });
    box.appendChild(d);
  }
  box.scrollTop = box.scrollHeight;
}

function openLightbox(src) {
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = `<img src="${src}" alt="Photo" />`;
  lb.addEventListener('click', () => lb.remove());
  document.body.appendChild(lb);
}

async function markRead(conversationId) {
  try {
    await api(`/api/messages/read-all/${conversationId}`, { method: 'POST' });
    const conv = store.conversations.find((c) => c.id === conversationId);
    if (conv) conv.unreadCount = 0;
    renderConversations();
  } catch (err) { /* ignore */ }
}

/* --------------------------------------------------------------- composer */
const input = el('message-input');
let typingSentAt = 0;

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 140) + 'px';
  if (!store.activeId || !store.socket) return;
  const now = Date.now();
  if (now - typingSentAt > 1200) {
    typingSentAt = now;
    store.socket.emit('typing', { conversationId: store.activeId, isTyping: true });
    clearTimeout(typingStop._t);
    typingStop._t = setTimeout(() => store.socket.emit('typing', { conversationId: store.activeId, isTyping: false }), 2500);
  }
});
const typingStop = { _t: null };

el('composer').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || !store.activeId) return;
  input.value = '';
  input.style.height = 'auto';
  if (store.socket) store.socket.emit('typing', { conversationId: store.activeId, isTyping: false });
  try {
    await api('/api/messages', { method: 'POST', body: { conversationId: store.activeId, type: 'text', text } });
  } catch (err) {
    toast(err.message);
  }
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    el('composer').requestSubmit();
  }
});

el('attach').addEventListener('click', () => el('file-input').click());
el('file-input').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file || !store.activeId) return;
  try {
    toast('Uploading photo…');
    const form = new FormData();
    form.append('file', file);
    const media = await api('/api/media', { method: 'POST', form });
    await api('/api/messages', {
      method: 'POST',
      body: {
        conversationId: store.activeId,
        type: 'image',
        mediaId: media.id,
        mediaMime: media.mime,
        mediaSize: media.size,
        mediaName: file.name,
      },
    });
  } catch (err) {
    toast(err.message);
  }
});

/* ------------------------------------------------------------ voice notes */
let recorder = null;
let recChunks = [];
let recStart = 0;
let recTimer = null;

el('record').addEventListener('click', async () => {
  if (recorder && recorder.state === 'recording') return;
  if (!store.activeId) return toast('Open a conversation first.');
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Voice recording is not supported in this browser.');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
    recorder = new MediaRecorder(stream, { mimeType: mime });
    recChunks = [];
    recorder.ondataavailable = (ev) => { if (ev.data.size) recChunks.push(ev.data); };
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const durationMs = Date.now() - recStart;
      const blob = new Blob(recChunks, { type: 'audio/webm' });
      el('recording-bar').hidden = true;
      clearInterval(recTimer);
      if (recCancelled || blob.size < 1200) return;
      try {
        toast('Sending voice note…');
        const form = new FormData();
        form.append('file', new File([blob], 'voice-note.webm', { type: 'audio/webm' }));
        const media = await api('/api/media', { method: 'POST', form });
        await api('/api/messages', {
          method: 'POST',
          body: { conversationId: store.activeId, type: 'voice', mediaId: media.id, mediaMime: media.mime, mediaSize: media.size, mediaDuration: durationMs },
        });
      } catch (err) {
        toast(err.message);
      }
    };
    let recCancelled = false;
    el('rec-cancel').onclick = () => { recCancelled = true; recorder.stop(); };
    el('rec-stop').onclick = () => recorder.stop();
    recorder.start();
    recStart = Date.now();
    el('recording-bar').hidden = false;
    recTimer = setInterval(() => {
      const s = Math.floor((Date.now() - recStart) / 1000);
      el('rec-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }, 250);
  } catch (err) {
    toast('Microphone permission was refused.');
  }
});

/* ------------------------------------------------------------ in-chat search */
el('chat-search-toggle').addEventListener('click', () => {
  const bar = el('chat-search');
  bar.hidden = !bar.hidden;
  if (!bar.hidden) el('chat-search-input').focus();
  else { el('chat-search-results').hidden = true; }
});
el('chat-search-close').addEventListener('click', () => {
  el('chat-search').hidden = true;
  el('chat-search-results').hidden = true;
});
el('chat-search-input').addEventListener('input', async (e) => {
  const q = e.target.value.trim();
  const box = el('chat-search-results');
  if (q.length < 2 || !store.activeId) { box.hidden = true; return; }
  try {
    const data = await api(`/api/conversations/${store.activeId}/search?q=${encodeURIComponent(q)}`);
    box.innerHTML = data.messages.length
      ? data.messages.map((m) => `<div class="result-item">${escapeHtml(m.text || '(media)')}<small>${new Date(m.createdAt).toLocaleString()}</small></div>`).join('')
      : '<div class="result-item">No matches.</div>';
    box.hidden = false;
  } catch (err) { toast(err.message); }
});

/* ------------------------------------------------------------------ modals */
function openModal(title, build) {
  el('modal-title').textContent = title;
  const body = el('modal-body');
  body.innerHTML = '';
  build(body);
  el('modal').hidden = false;
}
el('modal-close').addEventListener('click', () => { el('modal').hidden = true; });
el('modal').addEventListener('click', (e) => { if (e.target === el('modal')) el('modal').hidden = true; });

el('new-chat').addEventListener('click', () => {
  openModal('New message', (body) => {
    body.innerHTML = `
      <div class="form">
        <input id="people-search" placeholder="Search by name, username or email" />
      </div>
      <div id="people-results"></div>
      <div class="form">
        <input id="group-title" placeholder="Group name (optional)" />
        <div id="group-chips" class="chip-row"></div>
        <button class="primary" id="create-group" type="button">Create group</button>
      </div>`;
    const chosen = new Map();
    const chips = el('group-chips');
    const renderChips = () => {
      chips.innerHTML = '';
      for (const [id, name] of chosen) {
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.innerHTML = `${escapeHtml(name)} <button type="button">×</button>`;
        $('button', chip).onclick = () => { chosen.delete(id); renderChips(); };
        chips.appendChild(chip);
      }
    };
    const results = el('people-results');
    let timer = null;
    el('people-search').addEventListener('input', (ev) => {
      clearTimeout(timer);
      const q = ev.target.value.trim();
      if (q.length < 2) { results.innerHTML = ''; return; }
      timer = setTimeout(async () => {
        try {
          const data = await api(`/api/users/search?q=${encodeURIComponent(q)}`);
          results.innerHTML = '';
          for (const u of data.users) {
            const row = document.createElement('div');
            row.className = 'person';
            const av = document.createElement('span');
            av.className = 'avatar';
            applyAvatar(av, u.avatarUrl, u.displayName);
            const who = document.createElement('div');
            who.className = 'who';
            who.innerHTML = `<strong>${escapeHtml(u.displayName)}</strong><small>@${escapeHtml(u.username)}</small>`;
            const addBtn = document.createElement('button');
            addBtn.className = 'ghost';
            addBtn.type = 'button';
            addBtn.textContent = 'Add to group';
            addBtn.style.marginLeft = 'auto';
            addBtn.onclick = (ev2) => {
              ev2.stopPropagation();
              chosen.set(u.id, u.displayName);
              renderChips();
            };
            row.append(av, who, addBtn);
            row.onclick = async () => {
              if (chosen.size === 0) {
                try {
                  const data2 = await api('/api/conversations/direct', { method: 'POST', body: { userId: u.id } });
                  el('modal').hidden = true;
                  await refreshConversations();
                  openConversation(data2.conversation.id);
                } catch (err) { toast(err.message); }
              } else {
                chosen.set(u.id, u.displayName);
                renderChips();
              }
            };
            results.appendChild(row);
          }
          if (!data.users.length) results.innerHTML = '<div class="person"><small>No one found.</small></div>';
        } catch (err) { toast(err.message); }
      }, 220);
    });
    el('create-group').addEventListener('click', async () => {
      if (!chosen.size) return toast('Add at least one person.');
      try {
        const data = await api('/api/conversations/group', {
          method: 'POST',
          body: { title: el('group-title').value.trim() || 'New group', memberIds: [...chosen.keys()] },
        });
        el('modal').hidden = true;
        await refreshConversations();
        openConversation(data.conversation.id);
      } catch (err) { toast(err.message); }
    });
  });
});

el('me-button').addEventListener('click', () => {
  openModal('Your profile', (body) => {
    body.innerHTML = `
      <div class="photo-field">
        <span class="avatar lg" id="profile-avatar"></span>
        <label class="photo-pick" for="profile-photo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10H4z"/><circle cx="12" cy="13" r="3.2"/></svg>
          Change photo
        </label>
        <input id="profile-photo" type="file" accept="image/*" />
      </div>
      <div class="form">
        <label>Name<input id="profile-name" value="${escapeHtml(store.me.displayName)}" /></label>
        <label>Username<input id="profile-username" value="${escapeHtml(store.me.username)}" /></label>
        <label>About<input id="profile-bio" value="${escapeHtml(store.me.bio || '')}" maxlength="200" /></label>
        <button class="primary" id="save-profile" type="button">Save profile</button>
      </div>
      <div class="blocked-section" id="reports-section"></div>
      <div class="blocked-section" id="blocked-section"></div>
      <div class="form">
        <button class="ghost" id="enable-notifications" type="button">Enable notifications</button>
        <button class="ghost" id="change-password" type="button">Change password</button>
        <button class="ghost" id="sign-out" type="button">Sign out</button>
        <button class="ghost danger" id="delete-account" type="button">Delete my account</button>
      </div>`;
    applyAvatar(el('profile-avatar'), store.me.avatarUrl, store.me.displayName);
    el('profile-photo').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      try {
        const form = new FormData();
        form.append('file', file);
        const media = await api('/api/media', { method: 'POST', form });
        const data = await api('/api/users/me', { method: 'PATCH', body: { avatarId: media.id } });
        store.me = data.user;
        applyAvatar(el('profile-avatar'), store.me.avatarUrl, store.me.displayName);
        applyAvatar(el('me-avatar'), store.me.avatarUrl, store.me.displayName);
        await refreshConversations();
        toast('Photo updated.');
      } catch (err) { toast(err.message); }
    });
    el('save-profile').addEventListener('click', async () => {
      try {
        const data = await api('/api/users/me', {
          method: 'PATCH',
          body: { displayName: el('profile-name').value, username: el('profile-username').value, bio: el('profile-bio').value },
        });
        store.me = data.user;
        await refreshConversations();
        toast('Profile saved.');
        el('modal').hidden = true;
      } catch (err) { toast(err.message); }
    });
    renderReportsSection(el('reports-section'));
    renderBlockedSection(el('blocked-section'));
    el('enable-notifications').addEventListener('click', () => subscribeToPush(true));
    el('sign-out').addEventListener('click', () => { el('modal').hidden = true; signOut(); });
    el('change-password').addEventListener('click', async () => {
      const current = prompt('Current password');
      if (!current) return;
      const next = prompt('New password (at least 8 characters)');
      if (!next) return;
      try {
        await api('/api/auth/password', { method: 'POST', body: { currentPassword: current, newPassword: next } });
        toast('Password changed.');
      } catch (err) { toast(err.message); }
    });
    el('delete-account').addEventListener('click', async () => {
      if (!confirm('Delete your account? Your messages are removed for everyone. This cannot be undone.')) return;
      try {
        await api('/api/users/me', { method: 'DELETE' });
        // Say it before the sign-in screen takes over: a silent exit reads as a crash.
        toast('Your account is deleted. Its conversations and messages are gone.');
        signOut();
      } catch (err) { toast('Delete did not go through: ' + err.message); }
    });
  });
});

el('chat-info').addEventListener('click', () => {
  const conv = activeConversation();
  if (!conv) return;
  openModal(conv.type === 'group' ? 'Group info' : 'Contact info', (body) => {
    const rows = conv.members.map((m) => `<div class="person"><span class="avatar" style="${m.avatarUrl ? `background-image:url('${mediaUrl(m.avatarUrl)}')` : ''}">${m.avatarUrl ? '' : escapeHtml(initials(m.displayName))}</span><div class="who"><strong>${escapeHtml(m.displayName)}</strong><small>@${escapeHtml(m.username)} · ${m.online ? 'online' : lastSeenLabel(m.lastSeenAt)}</small></div></div>`).join('');
    body.innerHTML = `<div style="display:grid;gap:4px">${rows}</div>`;
    if (conv.type === 'group') {
      const form = document.createElement('div');
      form.className = 'form';
      form.innerHTML = `<label>Group name<input id="rename-group" value="${escapeHtml(conv.title)}" /></label>
        <button class="primary" id="save-group" type="button">Save</button>
        <button class="ghost" id="leave-group" type="button">Leave group</button>`;
      body.appendChild(form);
      el('save-group').addEventListener('click', async () => {
        try {
          await api(`/api/conversations/${conv.id}`, { method: 'PATCH', body: { title: el('rename-group').value } });
          await refreshConversations();
          renderHeader();
          toast('Group updated.');
        } catch (err) { toast(err.message); }
      });
      el('leave-group').addEventListener('click', async () => {
        try {
          await api(`/api/conversations/${conv.id}/members/${store.me.id}`, { method: 'DELETE' });
          el('modal').hidden = true;
          closeConversation();
          await refreshConversations();
        } catch (err) { toast(err.message); }
      });
    }

    // Block and report sit with the person, where someone looks for them.
    const other = conv.type === 'direct' ? conv.members.find((m) => m.id !== store.me.id) : null;
    const safety = document.createElement('div');
    safety.className = 'form';
    safety.style.marginTop = '14px';
    const isBlocked = other && store.blockedIds.has(other.id);
    safety.innerHTML = `
      ${other ? `<button class="ghost ${isBlocked ? '' : 'danger'}" id="block-person" type="button">${isBlocked ? 'Unblock' : 'Block'} ${escapeHtml(other.displayName)}</button>` : ''}
      <button class="ghost" id="report-target" type="button">Report ${other ? escapeHtml(other.displayName) : 'this group'}</button>`;
    body.appendChild(safety);
    if (other) {
      el('block-person').addEventListener('click', async () => {
        if (!isBlocked && !confirm(`Block ${other.displayName}? They cannot message you, and the conversation leaves your list.`)) return;
        try {
          if (isBlocked) await api(`/api/users/${other.id}/block`, { method: 'DELETE' });
          else await api(`/api/users/${other.id}/block`, { method: 'POST' });
          // A block that did not take effect is worse than no block: check it landed
          // before the thread closes, and say so plainly when it did not.
          await loadBlocked();
          const landed = isBlocked ? !store.blockedIds.has(other.id) : store.blockedIds.has(other.id);
          if (!landed) {
            toast(`That did not go through. ${other.displayName} is not ${isBlocked ? 'unblocked' : 'blocked'} - try again.`);
            return;
          }
          el('modal').hidden = true;
          closeConversation();
          await refreshConversations();
          toast(isBlocked ? `Unblocked ${other.displayName}.` : `Blocked ${other.displayName}. They cannot message you.`);
        } catch (err) {
          toast(`That did not go through: ${err.message}`);
        }
      });
    }
    el('report-target').addEventListener('click', () => openReport(conv, other));
  });
});

/** Report a person or a conversation. The queue belongs to the address that runs the app. */
function openReport(conv, other) {
  const reasons = [
    ['spam', 'Spam'],
    ['harassment', 'Harassment'],
    ['hate', 'Hate speech'],
    ['nudity', 'Nudity or sexual content'],
    ['violence', 'Violence'],
    ['impersonation', 'Pretending to be someone'],
    ['other', 'Something else'],
  ];
  openModal('Report', (body) => {
    body.innerHTML = `
      <p class="hint">A report goes to the person who runs SendIt and keeps this conversation as evidence. Blocking is separate and takes effect straight away.</p>
      <div class="form">
        <div class="chip-row" id="report-reasons">
          ${reasons.map(([value, label], i) => `<button class="chip ${i === 0 ? 'on' : ''}" type="button" data-reason="${value}">${label}</button>`).join('')}
        </div>
        <label>Anything else (optional)<textarea id="report-note" rows="3" maxlength="500" placeholder="What happened?"></textarea></label>
        <button class="primary" id="send-report" type="button">Send report</button>
      </div>`;
    let reason = reasons[0][0];
    const row = el('report-reasons');
    row.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-reason]');
      if (!btn) return;
      reason = btn.dataset.reason;
      for (const b of row.querySelectorAll('button')) b.classList.toggle('on', b === btn);
    });
    el('send-report').addEventListener('click', async () => {
      try {
        await api('/api/reports', {
          method: 'POST',
          body: {
            conversationId: conv.id,
            userId: other ? other.id : undefined,
            reason,
            note: el('report-note').value.trim(),
          },
        });
        el('modal').hidden = true;
        store.myReports = null;
        toast('Report sent. It is in your profile under Your reports.');
      } catch (err) { toast(err.message); }
    });
  });
}

function renderBlockedSection(host) {
  if (!host) return;
  const people = store.blockedUsers || [];
  host.innerHTML = `<p class="hint" style="margin:0 0 2px">Blocked people</p>` +
    (people.length ? '' : '<p class="hint">Nobody. Blocking someone stops them messaging you and hides the thread.</p>');
  for (const u of people) {
    const row = document.createElement('div');
    row.className = 'blocked-row';
    const av = document.createElement('span');
    av.className = 'avatar';
    applyAvatar(av, u.avatarUrl, u.displayName);
    const who = document.createElement('div');
    who.className = 'who';
    who.innerHTML = `<strong>${escapeHtml(u.displayName)}</strong><small>@${escapeHtml(u.username)}</small>`;
    const btn = document.createElement('button');
    btn.className = 'ghost';
    btn.type = 'button';
    btn.textContent = 'Unblock';
    btn.onclick = async () => {
      try {
        await api(`/api/users/${u.id}/block`, { method: 'DELETE' });
        await loadBlocked();
        renderBlockedSection(host);
        await refreshConversations();
        toast(`Unblocked ${u.displayName}.`);
      } catch (err) { toast(err.message); }
    };
    row.append(av, who, btn);
    host.appendChild(row);
  }
}

const REPORT_REASONS = {
  spam: 'Spam',
  harassment: 'Harassment',
  hate: 'Hate speech',
  nudity: 'Nudity or sexual content',
  violence: 'Violence',
  impersonation: 'Pretending to be someone',
  other: 'Something else',
};

/** What you reported, so a report is visibly recorded rather than a message into the dark. */
async function renderReportsSection(host) {
  if (!host) return;
  host.innerHTML = '<p class="hint" style="margin:0 0 2px">Your reports</p>';
  let reports = store.myReports;
  if (!reports) {
    try {
      const data = await api('/api/reports/mine');
      reports = data.reports || [];
      store.myReports = reports;
    } catch (err) {
      host.innerHTML += '<p class="hint">Could not load your reports just now.</p>';
      return;
    }
  }
  if (!reports.length) {
    host.innerHTML += '<p class="hint">None. Reporting a person or a group from the contact sheet records it here.</p>';
    return;
  }
  for (const r of reports) {
    const row = document.createElement('div');
    row.className = 'blocked-row';
    const who = document.createElement('div');
    who.className = 'who';
    const name = r.reportedUser ? r.reportedUser.displayName : 'A conversation';
    who.innerHTML = `<strong>${escapeHtml(name)}</strong><small>${escapeHtml(REPORT_REASONS[r.reason] || r.reason)} · ${new Date(r.createdAt).toLocaleDateString()} · ${escapeHtml(r.status)}</small>`;
    row.appendChild(who);
    host.appendChild(row);
  }
}

async function loadBlocked() {
  try {
    const data = await api('/api/users/blocked');
    store.blockedUsers = data.users || [];
    store.blockedIds = new Set(store.blockedUsers.map((u) => u.id));
  } catch (err) {
    // Not knowing the list only means the sheet offers Block instead of Unblock.
  }
}

/* -------------------------------------------------------------- notifications */
async function subscribeToPush(explicit) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    if (explicit) toast('Push notifications are not available in this browser.');
    return;
  }
  try {
    if (!store.config) store.config = await api('/api/config');
    if (!store.config.vapidPublicKey) {
      if (explicit) toast('Push notifications are not configured on the server.');
      return;
    }
    const reg = await navigator.serviceWorker.register('/sw.js');
    let perm = Notification.permission;
    if (perm === 'default' && explicit) perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      if (explicit) toast('Notifications stay off until you allow them.');
      return;
    }
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(store.config.vapidPublicKey),
      });
    }
    await api('/api/push/subscribe', { method: 'POST', body: sub.toJSON() });
    if (explicit) toast('Notifications on.');
  } catch (err) {
    if (explicit) toast(err.message);
  }
}
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function notify(msg) {
  if (Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
  const conv = store.conversations.find((c) => c.id === msg.conversationId);
  const sender = conv && conv.members.find((m) => m.id === msg.senderId);
  new Notification(conv ? conv.title : 'SendIt', {
    body: msg.type === 'text' ? msg.text : msg.type === 'image' ? 'Photo' : 'Voice message',
    icon: '/icon-192.png',
    tag: msg.conversationId,
  });
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'open-conversation' && ev.data.conversationId) openConversation(ev.data.conversationId);
  });
}

/* ---------------------------------------------------------------- misc UI */
el('conversation-search').addEventListener('input', renderConversations);
el('back').addEventListener('click', () => el('app').classList.remove('chat-open'));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && store.activeId) markRead(store.activeId);
});

/* ------------------------------------------------------------------- boot */
(async function boot() {
  try {
    store.config = await api('/api/config');
  } catch (err) { /* offline is fine */ }
  if (!store.token) return showAuth();
  try {
    const data = await api('/api/auth/me');
    store.me = data.user;
    store.mediaToken = store.token;
    showApp();
    connectSocket();
    await refreshConversations();
  } catch (err) {
    signOut();
  }
})();
