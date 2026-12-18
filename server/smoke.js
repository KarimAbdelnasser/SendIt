// Local smoke test: boot the real server against an in-memory MongoDB and drive the HTTP API.
const { MongoMemoryServer } = require('mongodb-memory-server');
const webpush = require('web-push');

async function main() {
  const mongod = await MongoMemoryServer.create({ instance: { port: 27099, dbName: 'sendit' } });
  process.env.MONGODB_URI = mongod.getUri('sendit');
  process.env.PORT = '8099';
  process.env.JWT_SECRET = 'test-secret';
  // Real VAPID keys so the push path runs; the send itself is stubbed below.
  const vapid = webpush.generateVAPIDKeys();
  process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
  process.env.VAPID_PRIVATE_KEY = vapid.privateKey;
  process.env.SENDIT_ADMIN_EMAIL = 'a@test.dev';
  const { start } = require('./src/index.js');
  await start();
  const base = 'http://127.0.0.1:8099';

  const post = async (p, body, token) => {
    const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  const get = async (p, token) => {
    const r = await fetch(base + p, { headers: token ? { authorization: `Bearer ${token}` } : {} });
    return { status: r.status, body: await r.json().catch(() => null) };
  };

  const health = await get('/api/health');
  console.log('health', health.status, JSON.stringify(health.body));

  const a = await post('/api/auth/register', { email: 'a@test.dev', username: 'amina', displayName: 'Amina', password: 'password123' });
  const b = await post('/api/auth/register', { email: 'b@test.dev', username: 'basel', displayName: 'Basel', password: 'password123' });
  console.log('register A', a.status, a.body.user && a.body.user.username, '| register B', b.status);

  const dup = await post('/api/auth/register', { email: 'a@test.dev', username: 'other', displayName: 'X', password: 'password123' });
  console.log('duplicate email ->', dup.status, dup.body.error);

  const badLogin = await post('/api/auth/login', { identifier: 'amina', password: 'nope12345' });
  console.log('bad login ->', badLogin.status);

  const login = await post('/api/auth/login', { identifier: 'amina', password: 'password123' });
  console.log('login ->', login.status);

  const search = await get('/api/users/search?q=bas', a.body.token);
  console.log('search bas ->', search.status, search.body.users.map((u) => u.username).join(','));

  const conv = await post('/api/conversations/direct', { userId: b.body.user.id }, a.body.token);
  console.log('direct conv ->', conv.status, conv.body.conversation && conv.body.conversation.title);

  const msg = await post('/api/messages', { conversationId: conv.body.conversation.id, type: 'text', text: 'Hello from the smoke test' }, a.body.token);
  console.log('send ->', msg.status, msg.body.message && msg.body.message.text);

  const list = await get(`/api/conversations/${conv.body.conversation.id}/messages`, b.body.token);
  console.log('B reads thread ->', list.status, list.body.messages.length, 'msg(s)');

  const bConvs = await get('/api/conversations', b.body.token);
  console.log('B unread ->', bConvs.body.conversations[0].unreadCount);

  const read = await post(`/api/messages/read-all/${conv.body.conversation.id}`, {}, b.body.token);
  console.log('B marks read ->', read.status);
  const bConvs2 = await get('/api/conversations', b.body.token);
  console.log('B unread after read ->', bConvs2.body.conversations[0].unreadCount);

  const searchMsg = await get(`/api/conversations/${conv.body.conversation.id}/search?q=smoke`, b.body.token);
  console.log('in-conversation search ->', searchMsg.status, searchMsg.body.messages.length);

  const noAuth = await get('/api/conversations');
  console.log('unauth convs ->', noAuth.status);

  const grp = await post('/api/conversations/group', { title: 'Design crew', memberIds: [b.body.user.id] }, a.body.token);
  console.log('group ->', grp.status, grp.body.conversation && grp.body.conversation.title, grp.body.conversation.members.length, 'members');

  // ---- notifications: a message to someone with no socket is pushed, with who and where
  const pushRoute = require('./src/routes/push.js');
  const sent = [];
  pushRoute.setSenderForTests(async (subscription, body) => { sent.push({ subscription, body }); });
  await post('/api/push/subscribe', { endpoint: 'https://push.example/abc', keys: { p256dh: 'p'.repeat(40), auth: 'a'.repeat(20) } }, b.body.token);
  await post('/api/messages', { conversationId: conv.body.conversation.id, type: 'text', text: 'Ping while away' }, a.body.token);
  await new Promise((r) => setTimeout(r, 400));
  const pushed = sent.length ? JSON.parse(sent[sent.length - 1].body) : null;
  console.log('push to offline B ->', sent.length, pushed && pushed.title, '|', pushed && pushed.body, '|', pushed && pushed.conversationId === conv.body.conversation.id);
  pushRoute.setSenderForTests(null);

  // ---- block: both directions stop, the thread leaves the blocker's list, search hides
  const block = await post(`/api/users/${a.body.user.id}/block`, {}, b.body.token);
  console.log('B blocks A ->', block.status, block.body.blocked);
  const blockedList = await get('/api/users/blocked', b.body.token);
  console.log('B blocked list ->', blockedList.body.users.map((u) => u.username).join(','));
  const bConvs3 = await get('/api/conversations', b.body.token);
  console.log('B list hides the thread ->', bConvs3.body.conversations.filter((c) => c.id === conv.body.conversation.id).length === 0);
  const aSends = await post('/api/messages', { conversationId: conv.body.conversation.id, type: 'text', text: 'Are you there?' }, a.body.token);
  console.log('blocked A sends ->', aSends.status, aSends.body.error);
  const bSends = await post('/api/messages', { conversationId: conv.body.conversation.id, type: 'text', text: 'Let me back in' }, b.body.token);
  console.log('blocker B sends ->', bSends.status, bSends.body.error);
  const aSearch = await get('/api/users/search?q=bas', a.body.token);
  const bSearch = await get('/api/users/search?q=ami', b.body.token);
  console.log('search hides the pair ->', aSearch.body.users.length === 0 && bSearch.body.users.length === 0);
  const unblock = await fetch(`${base}/api/users/${a.body.user.id}/block`, { method: 'DELETE', headers: { authorization: `Bearer ${b.body.token}` } });
  console.log('B unblocks A ->', unblock.status);
  const aSends2 = await post('/api/messages', { conversationId: conv.body.conversation.id, type: 'text', text: 'Back again' }, a.body.token);
  console.log('A sends after unblock ->', aSends2.status);
  const bConvs4 = await get('/api/conversations', b.body.token);
  console.log('B list has the thread again ->', bConvs4.body.conversations.some((c) => c.id === conv.body.conversation.id));

  // ---- report: recorded once, readable only by the owner's address
  const report = await post('/api/reports', { conversationId: conv.body.conversation.id, reason: 'harassment', note: 'Kept messaging after I asked him to stop.' }, b.body.token);
  console.log('B reports A ->', report.status, Boolean(report.body.reportId));
  const dupe = await post('/api/reports', { conversationId: conv.body.conversation.id, reason: 'harassment' }, b.body.token);
  console.log('same report twice ->', dupe.status, dupe.body.duplicate);
  const mine = await get('/api/reports/mine', b.body.token);
  console.log('B sees their own report ->', mine.status, mine.body.reports.length, mine.body.reports[0] && mine.body.reports[0].reason, mine.body.reports[0] && mine.body.reports[0].reportedUser.username);
  const queueForB = await get('/api/reports', b.body.token);
  console.log('B reads the queue ->', queueForB.status);
  const queueForAdmin = await get('/api/reports', a.body.token);
  const first = queueForAdmin.body.reports && queueForAdmin.body.reports[0];
  console.log('owner reads the queue ->', queueForAdmin.status, queueForAdmin.body.reports && queueForAdmin.body.reports.length, first && first.reason, first && first.reportedUser && first.reportedUser.username, first && first.status);
  const reviewed = await fetch(`${base}/api/reports/${first && first._id}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `Bearer ${a.body.token}` }, body: JSON.stringify({ status: 'reviewed' }) });
  console.log('owner marks reviewed ->', reviewed.status);

  console.log('SMOKE OK');
  await mongod.stop();
  process.exit(0);
}

main().catch((e) => { console.error('SMOKE FAIL', e); process.exit(1); });
