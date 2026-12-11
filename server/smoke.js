// Local smoke test: boot the real server against an in-memory MongoDB and drive the HTTP API.
const { MongoMemoryServer } = require('mongodb-memory-server');

async function main() {
  const mongod = await MongoMemoryServer.create({ instance: { port: 27099, dbName: 'sendit' } });
  process.env.MONGODB_URI = mongod.getUri('sendit');
  process.env.PORT = '8099';
  process.env.JWT_SECRET = 'test-secret';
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

  console.log('SMOKE OK');
  await mongod.stop();
  process.exit(0);
}

main().catch((e) => { console.error('SMOKE FAIL', e); process.exit(1); });
