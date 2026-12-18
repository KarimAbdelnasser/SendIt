// Verifies blocking and reporting against the live SendIt host, with two real accounts.
const base = 'https://sendit-u1c7.onrender.com';
const stamp = Date.now().toString(36);

const post = async (path, body, token) => {
  const r = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body || {}),
  });
  return { status: r.status, body: await r.json().catch(() => null) };
};

const reg = async (who) => {
  const r = await post('/api/auth/register', {
    displayName: `Live check ${who}`,
    username: `livecheck${who}${stamp}`.slice(0, 24),
    email: `livecheck.${who}.${stamp}@sendit.test`,
    password: 'password123',
  });
  if (r.status !== 201) throw new Error(`register ${who}: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body;
};

(async () => {
  const a = await reg('a');
  const b = await reg('b');
  console.log('accounts:', a.user.username, b.user.username);

  const conv = await post('/api/conversations/direct', { userId: b.user.id }, a.token);
  console.log('direct conversation ->', conv.status);
  const convId = conv.body.conversation.id;

  const m1 = await post('/api/messages', { conversationId: convId, type: 'text', text: 'Live check: first message' }, a.token);
  console.log('A sends ->', m1.status);

  const block = await post(`/api/users/${a.user.id}/block`, {}, b.token);
  console.log('B blocks A ->', block.status, block.body.blocked);

  const blockedSend = await post('/api/messages', { conversationId: convId, type: 'text', text: 'Should be refused' }, a.token);
  console.log('A sends while blocked ->', blockedSend.status, blockedSend.body.error);

  const list = await fetch(`${base}/api/conversations`, { headers: { authorization: `Bearer ${b.token}` } }).then((r) => r.json());
  const hidden = !list.conversations.some((c) => c.id === convId);
  console.log('thread hidden from B list ->', hidden);

  const unblock = await fetch(`${base}/api/users/${a.user.id}/block`, { method: 'DELETE', headers: { authorization: `Bearer ${b.token}` } });
  console.log('B unblocks A ->', unblock.status);
  const m2 = await post('/api/messages', { conversationId: convId, type: 'text', text: 'After unblock' }, a.token);
  console.log('A sends after unblock ->', m2.status);

  const report = await post('/api/reports', { conversationId: convId, userId: b.user.id, reason: 'harassment', note: 'Live check report' }, a.token);
  console.log('A reports B ->', report.status, Boolean(report.body.reportId));
  const dupe = await post('/api/reports', { conversationId: convId, reason: 'harassment' }, a.token);
  console.log('same report again ->', dupe.status, dupe.body.duplicate);
  const mine = await fetch(`${base}/api/reports/mine`, { headers: { authorization: `Bearer ${a.token}` } }).then((r) => r.json());
  console.log('reporter sees their own report ->', mine.reports.length, mine.reports[0] && mine.reports[0].reason, mine.reports[0] && mine.reports[0].status);
  const queueAsUser = await fetch(`${base}/api/reports`, { headers: { authorization: `Bearer ${a.token}` } }).then((r) => r.status);
  console.log('report queue for a normal account ->', queueAsUser);

  // Leave the live backend as it was: both throwaway accounts and their thread go away.
  for (const acc of [a, b]) {
    const r = await fetch(`${base}/api/users/me`, { method: 'DELETE', headers: { authorization: `Bearer ${acc.token}` } });
    console.log(`cleanup ${acc.user.username} ->`, r.status);
  }

  const ok = mine.reports.length === 1 && block.status === 200 && blockedSend.status === 403 && hidden && unblock.status === 200 && m2.status === 201 && report.status === 201 && dupe.body.duplicate === true && queueAsUser === 403;
  console.log(ok ? 'LIVE SAFETY OK' : 'LIVE SAFETY FAILED');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('LIVE FAIL', e.message); process.exit(1); });
