const { MongoMemoryServer } = require('mongodb-memory-server');
const { chromium } = require('playwright');
const path = require('path');

const shot = async (page, name) => {
  await page.screenshot({ path: `/downloads/sendit-${name}.png`, fullPage: false });
  console.log('  shot:', name);
};

(async () => {
  const mongod = await MongoMemoryServer.create({ instance: { port: 27098, dbName: 'sendit' } });
  process.env.MONGODB_URI = mongod.getUri('sendit');
  process.env.PORT = '8099';
  process.env.JWT_SECRET = 'local-verify-secret';
  const { start } = require('./src/index.js');
  await start();
  const base = 'http://127.0.0.1:8099';

  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', 
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
  });

  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['microphone'] });
  const ctxB = await browser.newContext({ viewport: { width: 420, height: 860 }, permissions: ['microphone'] });
  const A = await ctxA.newPage();
  const B = await ctxB.newPage();
  A.on('console', (m) => { if (m.type() === 'error') console.log('  A console error:', m.text().slice(0, 160)); });
  B.on('console', (m) => { if (m.type() === 'error') console.log('  B console error:', m.text().slice(0, 160)); });

  await A.goto(base);
  await A.waitForSelector('#auth:not([hidden])');
  await shot(A, '01-signin');

  await A.click('.tab[data-tab="register"]');
  await A.fill('#register-form input[name="displayName"]', 'Amina Fouad');
  await A.fill('#register-form input[name="username"]', 'amina');
  await A.fill('#register-form input[name="email"]', 'amina@sendit.app');
  await A.fill('#register-form input[name="password"]', 'password123');
  await shot(A, '02-signup');
  await A.click('#register-form button[type="submit"]');
  await A.waitForSelector('#app:not([hidden])');
  console.log('A registered');

  await B.goto(base);
  await B.click('.tab[data-tab="register"]');
  await B.fill('#register-form input[name="displayName"]', 'Basel Nabil');
  await B.fill('#register-form input[name="username"]', 'basel');
  await B.fill('#register-form input[name="email"]', 'basel@sendit.app');
  await B.fill('#register-form input[name="password"]', 'password123');
  await B.click('#register-form button[type="submit"]');
  await B.waitForSelector('#app:not([hidden])');
  console.log('B registered');

  await A.click('#new-chat');
  await A.fill('#people-search', 'bas');
  await A.waitForSelector('.person .who strong');
  await shot(A, '03-people-search');
  await A.click('#people-search >> xpath=../..//div[contains(@class,"person")]').catch(async () => {
    await A.click('.person button');
  });
  await A.waitForSelector('#chat-body:not([hidden])');
  console.log('A opened direct conversation');

  await A.fill('#message-input', 'Hey Basel, is this thing on?');
  await A.press('#message-input', 'Enter');
  await B.waitForSelector('.conv', { timeout: 8000 });
  await B.click('.conv');
  await B.waitForSelector('.msg .body', { timeout: 8000 });
  const bText = await B.textContent('.msg .body');
  console.log('B received live:', JSON.stringify(bText));
  await shot(B, '04-mobile-receives');

  await B.fill('#message-input', 'Loud and clear. Sending you a photo.');
  await B.press('#message-input', 'Enter');
  await A.waitForFunction(() => document.querySelectorAll('.msg.theirs .body').length > 0, null, { timeout: 8000 });
  console.log('A received reply live');
  await shot(A, '05-desktop-thread');

  await B.setInputFiles('#file-input', '/downloads/sendit-test-photo.png');
  await A.waitForSelector('.msg img.attachment', { timeout: 15000 });
  console.log('A received the photo');
  await A.waitForTimeout(600);
  await shot(A, '06-photo-message');

  await A.click('#record');
  await A.waitForTimeout(2600);
  await A.click('#rec-stop');
  await B.waitForSelector('.msg .voice', { timeout: 20000 });
  const audioSrc = await B.getAttribute('.msg .voice audio', 'src');
  console.log('B received voice note, media src:', (audioSrc || '').split('?')[0]);
  await shot(B, '07-voice-note-mobile');

  await A.fill('#message-input', 'typing test');
  await A.waitForTimeout(500);
  await B.waitForFunction(() => /typing/i.test(document.getElementById('peer-sub').textContent), null, { timeout: 6000 });
  console.log('B sees typing indicator');
  await shot(B, '08-typing-indicator');
  await A.fill('#message-input', '');
  await A.press('#message-input', 'Enter');

  await B.waitForTimeout(700);
  await shot(B, '09-mobile-thread');

  const ticksA = await A.textContent('.msg.mine .ticks');
  console.log('A ticks on own message:', JSON.stringify(ticksA));
  const headerA = await A.textContent('#peer-sub');
  console.log('A header sub:', JSON.stringify(headerA));

  await A.click('#chat-search-toggle');
  await A.fill('#chat-search-input', 'photo');
  await A.waitForSelector('.result-item');
  await shot(A, '10-in-chat-search');
  await A.click('#chat-search-close');

  await A.click('#me-button');
  await A.waitForSelector('#profile-name');
  await shot(A, '11-profile');
  await A.click('#modal-close');

  await A.click('#new-chat');
  await A.fill('#people-search', 'bas');
  await A.waitForSelector('.person');
  await A.fill('#group-title', 'Weekend plans');
  await A.click('.person button');
  await A.waitForSelector('.chip');
  await A.click('#create-group');
  await A.waitForTimeout(1200);
  await shot(A, '12-group');
  console.log('group created:', await A.textContent('#peer-name'));

  await B.waitForTimeout(800);
  await shot(B, '13-mobile-list');

  console.log('VERIFY OK');
  await browser.close();
  await mongod.stop();
  process.exit(0);
})().catch(async (e) => { console.error('VERIFY FAIL:', e.message); process.exit(1); });
