// Drives the block and report controls in the real web client, two accounts, one server.
const { MongoMemoryServer } = require('mongodb-memory-server');
const { chromium } = require('playwright');

const shot = async (page, name) => {
  await page.screenshot({ path: `/downloads/sendit-${name}.png`, fullPage: false });
  console.log('  shot:', name);
};

(async () => {
  const mongod = await MongoMemoryServer.create({ instance: { port: 27097, dbName: 'sendit' } });
  process.env.MONGODB_URI = mongod.getUri('sendit');
  process.env.PORT = '8098';
  process.env.JWT_SECRET = 'local-safety-secret';
  process.env.SENDIT_ADMIN_EMAIL = 'amina@sendit.app';
  const { start } = require('./src/index.js');
  await start();
  const base = 'http://127.0.0.1:8098';

  const register = async (body) => {
    const r = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return r.json();
  };
  const a = await register({ displayName: 'Amina Fouad', username: 'amina', email: 'amina@sendit.app', password: 'password123' });
  const b = await register({ displayName: 'Basel Nabil', username: 'basel', email: 'basel@sendit.app', password: 'password123' });
  console.log('two accounts:', a.user.username, b.user.username);

  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const ctxB = await browser.newContext({ viewport: { width: 420, height: 860 } });
  await ctxA.addInitScript((t) => localStorage.setItem('sendit.token', t), a.token);
  await ctxB.addInitScript((t) => localStorage.setItem('sendit.token', t), b.token);
  const A = await ctxA.newPage();
  const B = await ctxB.newPage();
  A.on('console', (m) => { if (m.type() === 'error') console.log('  A console error:', m.text().slice(0, 200)); });
  B.on('console', (m) => { if (m.type() === 'error') console.log('  B console error:', m.text().slice(0, 200)); });

  await A.goto(base);
  await B.goto(base);
  await A.waitForSelector('#app:not([hidden])');
  await B.waitForSelector('#app:not([hidden])');

  // A starts the thread from the UI.
  await A.click('#new-chat');
  await A.fill('#people-search', 'bas');
  await A.waitForSelector('#people-results .person');
  await A.click('#people-results .person');
  await A.waitForSelector('#message-input');
  await A.fill('#message-input', 'Hello from the web');
  await A.click('#send');
  await B.waitForSelector('#conversation-list li', { timeout: 8000 });
  await B.locator('#conversation-list li').first().click();
  await B.waitForSelector('.msg', { timeout: 8000 });
  console.log('message reached B:', (await B.locator('.msg').last().innerText()).replace(/\n/g, ' '));

  // The contact sheet now carries block and report.
  await A.click('#chat-info');
  await A.waitForSelector('#block-person');
  await A.waitForTimeout(500);
  await shot(A, 'safety-contact-sheet');

  await A.click('#report-target');
  await A.waitForSelector('#report-reasons');
  await A.waitForTimeout(600);
  await shot(A, 'safety-report-sheet');
  await A.click('#report-reasons button[data-reason="harassment"]');
  await A.fill('#report-note', 'Kept messaging after I asked him to stop.');
  await A.click('#send-report');
  await A.waitForTimeout(400);
  console.log('report sent from the sheet');

  const queue = await fetch(`${base}/api/reports`, { headers: { authorization: `Bearer ${a.token}` } }).then((r) => r.json());
  const first = queue.reports && queue.reports[0];
  console.log('owner queue:', queue.reports && queue.reports.length, first && first.reason, first && first.reportedUser && first.reportedUser.username, first && first.note);

  // Blocking removes the thread from A's list and closes sending in both directions.
  A.on('dialog', (d) => d.accept());
  await A.click('#chat-info');
  await A.waitForSelector('#block-person');
  await A.click('#block-person');
  await A.waitForTimeout(700);
  const listCount = await A.locator('#conversation-list li').count();
  console.log('A conversations after block:', listCount);
  await shot(A, 'safety-after-block');

  await B.fill('#message-input', 'Are you there?');
  await B.click('#send');
  await B.waitForTimeout(600);
  const toast = await B.locator('#toast').innerText().catch(() => '');
  console.log('B send after block says:', toast.trim());

  const blocked = await fetch(`${base}/api/users/blocked`, { headers: { authorization: `Bearer ${a.token}` } }).then((r) => r.json());
  console.log('A blocked list:', blocked.users.map((u) => u.username).join(','));

  await A.click('#me-button');
  await A.waitForSelector('#blocked-section');
  await A.waitForTimeout(900);
  await shot(A, 'safety-blocked-list');

  // The report has to be visible afterwards, or it was a message into the dark.
  const reportsText = await A.locator('#reports-section').innerText();
  console.log('A profile reports section:', reportsText.replace(/\n/g, ' | ').slice(0, 120));
  if (!/Harassment/i.test(reportsText)) throw new Error('the report is not visible in the profile');

  // Unblock from the profile puts the thread back.
  await A.locator('#blocked-section button.ghost').first().click();
  await A.waitForTimeout(700);
  const back = await A.locator('#conversation-list li').count();
  console.log('A conversations after unblock:', back);
  await shot(A, 'safety-after-unblock');

  // Deleting the account has to say so before the sign-in screen appears.
    if (!(await A.locator('#delete-account').isVisible().catch(() => false))) {
    await A.locator('#modal-close').click().catch(() => {});
    await A.waitForTimeout(300);
    await A.click('#me-button');
  }
  await A.waitForSelector('#delete-account');
  await A.click('#delete-account');
  await A.waitForTimeout(900);
  const deleteToast = await A.locator('#toast').innerText().catch(() => '');
  console.log('delete account toast:', deleteToast.trim());
  if (!/deleted/i.test(deleteToast)) throw new Error('no confirmation after deleting the account');
  const stillThere = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ identifier: 'amina', password: 'password123' }),
  });
  console.log('sign in after delete ->', stillThere.status);
  await shot(A, 'safety-account-deleted');

  await browser.close();
  await mongod.stop();
  console.log('SAFETY OK');
  process.exit(0);
})().catch((e) => { console.error('SAFETY FAIL', e); process.exit(1); });
