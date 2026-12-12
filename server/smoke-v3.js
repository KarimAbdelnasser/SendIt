// SendIt 3.0 backend smoke test: boots the real server against in-memory
// MongoDB and exercises the v3 contract (reactions, edit, delete scopes,
// forward, pin/star, search, conversation state, privacy, pagination,
// health, hardening). Run: node smoke-v3.js
const { MongoMemoryServer } = require('mongodb-memory-server');

let passed = 0;
let failed = 0;
function check(name, cond, extra) {
  if (cond) { passed += 1; console.log(`  ok - ${name}`); }
  else { failed += 1; console.log(`  FAIL - ${name}${extra !== undefined ? ` :: ${JSON.stringify(extra)}` : ''}`); }
}

async function main() {
  const mongod = await MongoMemoryServer.create({ instance: { dbName: 'sendit-v3' } });
  process.env.MONGODB_URI = mongod.getUri('sendit-v3');
  process.env.PORT = '18100';
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'smoke-v3-test-secret';
  const { start } = require('./src/index.js');
  await start();
  const base = 'http://127.0.0.1:18100';

  const req = async (method, p, body, token) => {
    const r = await fetch(base + p, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, headers: r.headers, body: await r.json().catch(() => null) };
  };
  const get = (p, t) => req('GET', p, undefined, t);
  const post = (p, b, t) => req('POST', p, b, t);
  const patch = (p, b, t) => req('PATCH', p, b, t);
  const del = (p, t) => req('DELETE', p, undefined, t);

  console.log('health + hardening');
  const live = await get('/api/health/live');
  check('health/live ok', live.status === 200 && live.body.ok === true, live.body);
  const ready = await get('/api/health/ready');
  check('health/ready ok+db', ready.status === 200 && ready.body.ok === true && ready.body.db === true, ready.body);
  check('x-request-id header', !!live.headers.get('x-request-id'));
  check('security headers', live.headers.get('x-content-type-options') === 'nosniff'
    && !!live.headers.get('x-frame-options') && !!live.headers.get('content-security-policy')
    && !!live.headers.get('referrer-policy') && !!live.headers.get('permissions-policy'));
  const badJson = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{not json',
  });
  const badJsonBody = await badJson.json().catch(() => null);
  check('invalid JSON -> 400 with requestId', badJson.status === 400 && !!badJsonBody.error && !!badJsonBody.requestId, badJsonBody);

  // Rate limiter unit check (deterministic, no HTTP flakiness).
  const { rateLimit } = require('./src/middleware');
  const limiter = rateLimit({ windowMs: 60000, max: 2, keyGenerator: () => 'k' });
  const runLimiter = () => new Promise((resolve) => {
    const res = {
      statusCode: 200,
      set() {},
      status(code) { this.statusCode = code; return this; },
      json(body) { resolve({ status: this.statusCode, body }); return this; },
    };
    limiter({ ip: '127.0.0.1', headers: {} }, res, () => resolve({ status: 200 }));
  });
  await runLimiter(); await runLimiter();
  const limited = await runLimiter();
  check('rate limiter -> 429', limited.status === 429 && !!limited.body.error, limited);

  console.log('auth + settings defaults');
  const a = await post('/api/auth/register', { email: 'a@v3.dev', username: 'amina3', displayName: 'Amina', password: 'password123' });
  const b = await post('/api/auth/register', { email: 'b@v3.dev', username: 'basel3', displayName: 'Basel', password: 'password123' });
  const c = await post('/api/auth/register', { email: 'c@v3.dev', username: 'carim3', displayName: 'Carim', password: 'password123' });
  check('register returns own settings defaults',
    a.body.user.settings && a.body.user.settings.lastSeen === 'everyone'
    && a.body.user.settings.online === 'everyone' && a.body.user.settings.readReceipts === true, a.body.user);
  const meA = await get('/api/auth/me', a.body.token);
  check('/auth/me includes settings', !!meA.body.user.settings, meA.body.user);
  const aId = a.body.user.id; const bId = b.body.user.id; const cId = c.body.user.id;
  const aTok = a.body.token; const bTok = b.body.token; const cTok = c.body.token;

  const convAB = (await post('/api/conversations/direct', { userId: bId }, aTok)).body.conversation;
  const convAC = (await post('/api/conversations/direct', { userId: cId }, aTok)).body.conversation;
  check('conversation decorate has state', convAB.state && convAB.state.archived === false
    && convAB.state.mutedUntil === null && convAB.state.pinned === false
    && convAB.state.markedUnread === false, convAB.state);

  console.log('send + reply snapshot + edit');
  const m1 = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'hello pineapple' }, aTok)).body.message;
  check('wire additions present', Array.isArray(m1.reactions) && m1.replyToMessage === null
    && m1.editedAt === null && m1.deleted === false && m1.forwarded === false
    && m1.pinned === false && m1.starred === false, m1);
  const m2 = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'replying here', replyTo: m1.id }, bTok)).body.message;
  check('replyTo kept as id + snapshot', m2.replyTo === m1.id && m2.replyToMessage
    && m2.replyToMessage.id === m1.id && m2.replyToMessage.senderId === aId
    && m2.replyToMessage.text === 'hello pineapple' && m2.replyToMessage.deleted === false, m2.replyToMessage);

  const edited = await patch(`/api/messages/${m1.id}`, { text: 'hello pineapple edited' }, aTok);
  check('edit own message', edited.status === 200 && edited.body.message.text === 'hello pineapple edited'
    && !!edited.body.message.editedAt, edited.body);
  const editOther = await patch(`/api/messages/${m1.id}`, { text: 'hijack' }, bTok);
  check("edit other's message -> 403", editOther.status === 403, editOther.body);
  let listB = (await get(`/api/conversations/${convAB.id}/messages`, bTok)).body.messages;
  const m2Listed = listB.find((m) => m.id === m2.id);
  check('reply snapshot survives edit of original', m2Listed.replyToMessage.text === 'hello pineapple', m2Listed.replyToMessage);

  // Edit window: backdate a message directly in Mongo, then try to edit.
  const Message = require('./src/models/Message');
  const old = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'old message' }, aTok)).body.message;
  await Message.updateOne({ _id: old.id }, { $set: { createdAt: new Date(Date.now() - 16 * 60 * 1000) } });
  const editLate = await patch(`/api/messages/${old.id}`, { text: 'too late' }, aTok);
  check('edit after 15min -> 403', editLate.status === 403, editLate.body);

  console.log('reactions');
  let r = await post(`/api/messages/${m1.id}/reactions`, { emoji: '🔥' }, bTok);
  check('react adds', r.body.message.reactions.length === 1 && r.body.message.reactions[0].count === 1
    && r.body.message.myReaction === '🔥', r.body.message.reactions);
  r = await post(`/api/messages/${m1.id}/reactions`, { emoji: '🔥' }, bTok);
  check('same emoji toggles off', r.body.message.reactions.length === 0, r.body.message.reactions);
  await post(`/api/messages/${m1.id}/reactions`, { emoji: '❤️' }, bTok);
  r = await post(`/api/messages/${m1.id}/reactions`, { emoji: '❤️' }, aTok);
  check('aggregation count=2', r.body.message.reactions[0].count === 2
    && r.body.message.reactions[0].userIds.length === 2, r.body.message.reactions);
  r = await post(`/api/messages/${m1.id}/reactions`, { emoji: '👍' }, bTok);
  const heart = r.body.message.reactions.find((x) => x.emoji === '❤️');
  const thumb = r.body.message.reactions.find((x) => x.emoji === '👍');
  check('different emoji replaces mine', heart.count === 1 && thumb.count === 1, r.body.message.reactions);
  const badEmoji = await post(`/api/messages/${m1.id}/reactions`, { emoji: 'x'.repeat(40) }, bTok);
  check('oversized emoji -> 400', badEmoji.status === 400, badEmoji.body);
  const nonMember = await post(`/api/messages/${m1.id}/reactions`, { emoji: '🔥' }, cTok);
  check('non-member reaction -> 403', nonMember.status === 403, nonMember.body);
  const badId = await post('/api/messages/not-an-id/reactions', { emoji: '🔥' }, bTok);
  check('invalid message id -> 404', badId.status === 404, badId.body);

  console.log('pin + star');
  r = await post(`/api/messages/${m2.id}/pin`, {}, aTok);
  check('pin toggle on', r.body.message.pinned === true, r.body.message);
  let pinned = (await get(`/api/conversations/${convAB.id}/pinned`, bTok)).body.messages;
  check('pinned list contains message', pinned.some((m) => m.id === m2.id), pinned.map((m) => m.id));
  r = await post(`/api/messages/${m2.id}/pin`, { pinned: false }, bTok);
  check('pin set false (any member)', r.body.message.pinned === false, r.body.message);
  pinned = (await get(`/api/conversations/${convAB.id}/pinned`, bTok)).body.messages;
  check('pinned list empty after unpin', pinned.length === 0, pinned);

  r = await post(`/api/messages/${m1.id}/star`, {}, bTok);
  check('star on (per-user wire)', r.body.message.starred === true, r.body.message);
  let starred = (await get('/api/messages/starred', bTok)).body.messages;
  check('starred list for B', starred.some((m) => m.id === m1.id && m.starred === true), starred.map((m) => m.id));
  starred = (await get('/api/messages/starred', aTok)).body.messages;
  check('starred list empty for A', starred.length === 0, starred);
  r = await post(`/api/messages/${m1.id}/star`, { starred: false }, bTok);
  check('star set false', r.body.message.starred === false, r.body.message);
  await post(`/api/messages/${m1.id}/star`, { starred: true }, bTok);

  console.log('forward + global search');
  const fwd = await post(`/api/messages/${m2.id}/forward`, { conversationId: convAC.id }, aTok);
  check('forward copies, forwarded=true, reply dropped', fwd.status === 201
    && fwd.body.message.forwarded === true && fwd.body.message.text === 'replying here'
    && fwd.body.message.replyTo === null && fwd.body.message.replyToMessage === null
    && fwd.body.message.conversationId === convAC.id, fwd.body);
  const listC = (await get(`/api/conversations/${convAC.id}/messages`, cTok)).body.messages;
  check('forward visible in target', listC.some((m) => m.id === fwd.body.message.id), listC.map((m) => m.id));
  const fwdBadTarget = await post(`/api/messages/${m2.id}/forward`, { conversationId: 'nope' }, aTok);
  check('forward invalid target -> 400', fwdBadTarget.status === 400, fwdBadTarget.body);

  let search = (await get('/api/messages/search?q=pineapple', aTok)).body.messages;
  check('global search finds across conversations', search.some((m) => m.id === m1.id)
    && search.every((m) => !!m.conversationId), search.map((m) => m.id));
  search = (await get('/api/messages/search?q=pineapple', cTok)).body.messages;
  check('global search scoped to my conversations', !search.some((m) => m.id === m1.id), search.map((m) => m.id));

  console.log('cursor pagination');
  const seqIds = [];
  for (let i = 1; i <= 5; i += 1) {
    const m = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: `seq-${i}` }, aTok)).body.message;
    seqIds.push(m.id);
  }
  const page1 = (await get(`/api/conversations/${convAB.id}/messages?limit=2`, bTok)).body;
  check('page1 newest 2 + hasMore + nextCursor', page1.messages.length === 2
    && page1.messages[1].text === 'seq-5' && page1.hasMore === true && !!page1.nextCursor, page1);
  const page2 = (await get(`/api/conversations/${convAB.id}/messages?limit=2&cursor=${page1.nextCursor}`, bTok)).body;
  check('page2 via cursor, no overlap', page2.messages.length === 2
    && page2.messages[1].text === 'seq-3'
    && !page2.messages.some((m) => page1.messages.some((x) => x.id === m.id)), page2.messages.map((m) => m.text));
  const page2b = (await get(`/api/conversations/${convAB.id}/messages?limit=2&before=${page1.nextCursor}`, bTok)).body;
  check('legacy before= alias matches cursor=', JSON.stringify(page2b.messages.map((m) => m.id))
    === JSON.stringify(page2.messages.map((m) => m.id)), page2b.messages.map((m) => m.text));
  const badCursor = await get(`/api/conversations/${convAB.id}/messages?cursor=zzz`, bTok);
  check('invalid cursor -> 400', badCursor.status === 400, badCursor.body);

  console.log('conversation state: archive/mute/pin/markedUnread');
  await post(`/api/messages/read-all/${convAB.id}`, {}, bTok);
  let stateRes = await patch(`/api/conversations/${convAB.id}/state`, { archived: true }, bTok);
  check('archive set', stateRes.body.conversation.state.archived === true, stateRes.body.conversation.state);
  await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'unarchive please' }, aTok);
  let convsB = (await get('/api/conversations', bTok)).body.conversations;
  check('new message un-archives for recipient',
    convsB.find((x) => x.id === convAB.id).state.archived === false, convsB.map((x) => x.state));

  const muteUntil = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  stateRes = await patch(`/api/conversations/${convAB.id}/state`, { mutedUntil: muteUntil, pinned: true }, bTok);
  check('mute + pin conversation', !!stateRes.body.conversation.state.mutedUntil
    && stateRes.body.conversation.state.pinned === true, stateRes.body.conversation.state);
  stateRes = await patch(`/api/conversations/${convAB.id}/state`, { mutedUntil: null }, bTok);
  check('unmute via null', stateRes.body.conversation.state.mutedUntil === null, stateRes.body.conversation.state);
  const badState = await patch(`/api/conversations/${convAB.id}/state`, { archived: 'yes' }, bTok);
  check('invalid state type -> 400', badState.status === 400, badState.body);

  await post(`/api/messages/read-all/${convAB.id}`, {}, bTok);
  stateRes = await patch(`/api/conversations/${convAB.id}/state`, { markedUnread: true }, bTok);
  check('markedUnread forces unreadCount>=1', stateRes.body.conversation.state.markedUnread === true
    && stateRes.body.conversation.unreadCount >= 1, stateRes.body.conversation);
  await post(`/api/messages/read-all/${convAB.id}`, {}, bTok);
  convsB = (await get('/api/conversations', bTok)).body.conversations;
  const convBAfterRead = convsB.find((x) => x.id === convAB.id);
  check('read-all clears markedUnread + unread', convBAfterRead.state.markedUnread === false
    && convBAfterRead.unreadCount === 0, convBAfterRead);

  console.log('clear conversation');
  const clearRes = await post(`/api/conversations/${convAB.id}/clear`, {}, bTok);
  check('clear returns ok + conversation', clearRes.body.ok === true && !!clearRes.body.conversation, clearRes.body);
  listB = (await get(`/api/conversations/${convAB.id}/messages`, bTok)).body.messages;
  check('cleared history hidden for B', listB.length === 0, listB.map((m) => m.text));
  const listA = (await get(`/api/conversations/${convAB.id}/messages?limit=100`, aTok)).body.messages;
  check('history intact for A', listA.length > 0, listA.length);
  search = (await get('/api/messages/search?q=pineapple', bTok)).body.messages;
  check('search excludes cleared for B', search.length === 0, search.map((m) => m.id));
  const afterClear = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'after clear mango' }, aTok)).body.message;
  listB = (await get(`/api/conversations/${convAB.id}/messages`, bTok)).body.messages;
  check('new message after clear shows (only it)', listB.length === 1 && listB[0].id === afterClear.id,
    listB.map((m) => m.text));

  console.log('delete for me vs everyone');
  const banana = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'secret banana' }, aTok)).body.message;
  let delRes = await del(`/api/messages/${banana.id}?scope=me`, bTok);
  check('delete-for-me ok', delRes.status === 200 && delRes.body.ok === true, delRes.body);
  listB = (await get(`/api/conversations/${convAB.id}/messages`, bTok)).body.messages;
  check('deleted-for-me hidden for B', !listB.some((m) => m.id === banana.id), listB.map((m) => m.text));
  const listA2 = (await get(`/api/conversations/${convAB.id}/messages?limit=100`, aTok)).body.messages;
  check('still visible for A', listA2.some((m) => m.id === banana.id), listA2.length);
  search = (await get('/api/messages/search?q=banana', bTok)).body.messages;
  check('search excludes deleted-for-me', search.length === 0, search);

  const delOther = await del(`/api/messages/${banana.id}`, bTok);
  check("delete-for-everyone other's -> 403", delOther.status === 403, delOther.body);
  delRes = await del(`/api/messages/${banana.id}`, aTok);
  check('delete-for-everyone own ok (default scope)', delRes.status === 200, delRes.body);
  const listA3 = (await get(`/api/conversations/${convAB.id}/messages?limit=100`, aTok)).body.messages;
  const deletedWire = listA3.find((m) => m.id === banana.id);
  check('deleted persisted in wire', deletedWire && deletedWire.deleted === true && deletedWire.text === '', deletedWire);
  const badScope = await del(`/api/messages/${banana.id}?scope=banana`, aTok);
  check('invalid scope -> 400', badScope.status === 400, badScope.body);

  console.log('privacy settings');
  let settingsRes = await patch('/api/users/me/settings',
    { lastSeen: 'nobody', online: 'nobody', readReceipts: false }, bTok);
  check('settings patch returns user+settings', settingsRes.body.user.settings.lastSeen === 'nobody'
    && settingsRes.body.user.settings.online === 'nobody'
    && settingsRes.body.user.settings.readReceipts === false, settingsRes.body.user);
  const bAsSeenByA = (await get(`/api/users/${bId}`, aTok)).body.user;
  check('lastSeen hidden + settings omitted for peers', bAsSeenByA.lastSeenAt === null
    && bAsSeenByA.settings === undefined, bAsSeenByA);
  const meB = (await get('/api/auth/me', bTok)).body.user;
  check('own lastSeen + settings visible to self', meB.lastSeenAt !== null && !!meB.settings, meB);
  convsB = (await get('/api/conversations', aTok)).body.conversations;
  const memberB = convsB.find((x) => x.id === convAB.id).members.find((m) => m.id === bId);
  check('decorate: online/lastSeen hidden for peer', memberB.online === false && memberB.lastSeenAt === null, memberB);
  const badSettings = await patch('/api/users/me/settings', { lastSeen: 'friends' }, bTok);
  check('invalid settings value -> 400', badSettings.status === 400, badSettings.body);

  const aboutRes = await patch('/api/users/me', { about: 'backend enjoyer' }, bTok);
  check('about alias sets bio', aboutRes.body.user.bio === 'backend enjoyer'
    && aboutRes.body.user.about === 'backend enjoyer', aboutRes.body.user);

  // Read receipts off: B reads, A must not see B in readBy; B unread clears.
  const receiptMsg = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'receipt check' }, aTok)).body.message;
  await post(`/api/messages/read-all/${convAB.id}`, {}, bTok);
  let listNow = (await get(`/api/conversations/${convAB.id}/messages?limit=100`, aTok)).body.messages;
  check('readReceipts off: no readBy for reader',
    !listNow.find((m) => m.id === receiptMsg.id).readBy.includes(bId),
    listNow.find((m) => m.id === receiptMsg.id).readBy);
  convsB = (await get('/api/conversations', bTok)).body.conversations;
  check('readReceipts off: own unread still clears',
    convsB.find((x) => x.id === convAB.id).unreadCount === 0, convsB.map((x) => x.unreadCount));

  await patch('/api/users/me/settings', { readReceipts: true }, bTok);
  const receiptMsg2 = (await post('/api/messages', { conversationId: convAB.id, type: 'text', text: 'receipt check 2' }, aTok)).body.message;
  await post(`/api/messages/read-all/${convAB.id}`, {}, bTok);
  listNow = (await get(`/api/conversations/${convAB.id}/messages?limit=100`, aTok)).body.messages;
  check('readReceipts on: readBy includes reader',
    listNow.find((m) => m.id === receiptMsg2.id).readBy.includes(bId),
    listNow.find((m) => m.id === receiptMsg2.id).readBy);

  console.log('robustness');
  const badConv = await post('/api/messages', { conversationId: 'not-an-id', type: 'text', text: 'hi' }, aTok);
  check('invalid conversationId on send -> 400 (no crash)', badConv.status === 400 && !!badConv.body.error, badConv.body);
  const missingConv = await post('/api/messages',
    { conversationId: '507f1f77bcf86cd799439011', type: 'text', text: 'hi' }, aTok);
  check('nonexistent conversationId -> 404', missingConv.status === 404, missingConv.body);
  const badConvGet = await get('/api/conversations/not-an-id/messages', aTok);
  check('invalid conversation id in path -> 404', badConvGet.status === 404, badConvGet.body);
  const unknownApi = await get('/api/definitely-not-a-route', aTok);
  check('unknown API route -> JSON 404', unknownApi.status === 404 && !!unknownApi.body.error, unknownApi.body);

  console.log(`\nSMOKE-V3 ${failed === 0 ? 'OK' : 'FAIL'}: ${passed} passed, ${failed} failed`);
  await mongod.stop();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => { console.error('SMOKE-V3 FAIL', e); process.exit(1); });
