const { chromium } = require('playwright');
const BASE = 'https://sendit-u1c7.onrender.com';
const stamp = Date.now().toString().slice(-6);

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const A = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['microphone'] })).newPage();
  const B = await (await browser.newContext({ viewport: { width: 414, height: 880 }, permissions: ['microphone'] })).newPage();

  await A.goto(BASE, { timeout: 90000 });
  await A.waitForSelector('#auth:not([hidden])', { timeout: 60000 });
  await A.click('.tab[data-tab="register"]');
  await A.fill('#register-form input[name="displayName"]', 'Yara Hosny');
  await A.fill('#register-form input[name="username"]', 'yara' + stamp);
  await A.fill('#register-form input[name="email"]', `yara${stamp}@sendit.app`);
  await A.fill('#register-form input[name="password"]', 'password123');
  await A.click('#register-form button[type="submit"]');
  await A.waitForSelector('#app:not([hidden])', { timeout: 60000 });
  console.log('A registered on the live site');

  await B.goto(BASE, { timeout: 90000 });
  await B.click('.tab[data-tab="register"]');
  await B.fill('#register-form input[name="displayName"]', 'Omar Tarek');
  await B.fill('#register-form input[name="username"]', 'omar' + stamp);
  await B.fill('#register-form input[name="email"]', `omar${stamp}@sendit.app`);
  await B.fill('#register-form input[name="password"]', 'password123');
  await B.click('#register-form button[type="submit"]');
  await B.waitForSelector('#app:not([hidden])', { timeout: 60000 });
  console.log('B registered on the live site');

  await A.click('#new-chat');
  await A.fill('#people-search', 'omar' + stamp);
  await A.waitForSelector('.person', { timeout: 20000 });
  await A.click('.person');
  await A.waitForSelector('#chat-body:not([hidden])', { timeout: 20000 });
  await A.fill('#message-input', 'Live test: this is going through Render and Atlas.');
  await A.press('#message-input', 'Enter');
  await B.waitForSelector('.conv', { timeout: 20000 });
  await B.click('.conv');
  await B.waitForSelector('.msg .body', { timeout: 20000 });
  console.log('B received on live:', JSON.stringify(await B.textContent('.msg .body')));
  await B.screenshot({ path: '/downloads/live-01-phone.png' });

  await B.setInputFiles('#file-input', '/downloads/sendit-test-photo.png');
  await A.waitForSelector('.msg img.attachment', { timeout: 40000 });
  console.log('photo crossed on live');

  await A.click('#record');
  await A.waitForSelector('#recording-bar:not([hidden])', { timeout: 20000 });
  await A.waitForTimeout(2500);
  await A.click('#rec-stop');
  await B.waitForSelector('.msg .voice', { timeout: 40000 });
  console.log('voice note crossed on live');
  await A.waitForTimeout(800);
  await A.screenshot({ path: '/downloads/live-02-desktop.png' });
  await B.screenshot({ path: '/downloads/live-03-phone.png' });

  // reload proves it is stored, not just in memory
  await B.reload({ timeout: 60000 });
  await B.waitForSelector('.conv', { timeout: 60000 });
  await B.click('.conv');
  await B.waitForSelector('.msg .body', { timeout: 30000 });
  const count = await B.$$eval('.msg', (n) => n.length);
  console.log('after reload B still has', count, 'messages in the thread');
  await B.screenshot({ path: '/downloads/live-04-phone-reloaded.png' });

  console.log('LIVE VERIFY OK');
  await browser.close();
})().catch((e) => { console.error('LIVE VERIFY FAIL:', e.message.slice(0, 300)); process.exit(1); });
