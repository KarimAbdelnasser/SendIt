/* SendIt web — motion reel.
   Boots the real server on an in-memory Mongo, seeds real people and a real thread,
   then drives the real UI and records it. Captions say what to watch. */
const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { chromium } = require('playwright');

const OUT = '/downloads';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function seed(base) {
  const post = async (p, body, token) => {
    const res = await fetch(base + p, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`${p} -> ${res.status} ${await res.text()}`);
    return res.json();
  };
  const reg = (displayName, username, email) => post('/api/auth/register', { displayName, username, email, password: 'password123' });
  const amina = await reg('Amina Fouad', 'amina', 'amina@sendit.app');
  const basel = await reg('Basel Nabil', 'basel', 'basel@sendit.app');
  const camille = await reg('Camille Adel', 'camille', 'camille@sendit.app');

  const conv = await post('/api/conversations/direct', { userId: basel.user.id }, amina.token);
  const cid = conv.conversation.id;
  const say = (token, text, extra = {}) => post('/api/messages', { conversationId: cid, type: 'text', text, ...extra }, token);

  const thread = [
    [basel, 'صباح الخير يا أمينة، وصلت القطعة؟'],
    [amina, 'وصلت النهاردة، اللون أحلى من الصور بكتير'],
    [basel, 'الحمد لله. بصي على الحرف اليدوي على الحرف'],
    [amina, 'شوفتها، معمول بإيد حد فعلاً'],
    [basel, 'كل قطعة بتتعمل على حدة، مفيش اتنين زي بعض'],
    [amina, 'حلو أوي. هطلب التاني الأسبوع الجاي'],
    [basel, 'تحت أمرك. هجهزلك المقاسات كلها'],
  ];
  for (const [who, text] of thread) await say(who.token, text);

  const upload = async (file, mime, token) => {
    const fd = new FormData();
    fd.append('file', new Blob([fs.readFileSync(file)], { type: mime }), path.basename(file));
    const res = await fetch(base + '/api/media', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: fd });
    if (!res.ok) throw new Error('upload ' + res.status + ' ' + (await res.text()));
    return res.json();
  };
  const photo = await upload('/tmp/sendit-photo.png', 'image/png', amina.token);
  await post(
    '/api/messages',
    { conversationId: cid, type: 'image', mediaId: photo.id, mediaMime: 'image/png', mediaSize: photo.size, mediaWidth: 1200, mediaHeight: 800 },
    amina.token
  );
  const voice = await upload('/tmp/sendit-voice.wav', 'audio/wav', basel.token);
  await post(
    '/api/messages',
    { conversationId: cid, type: 'voice', mediaId: voice.id, mediaMime: 'audio/wav', mediaSize: voice.size, mediaDuration: 2200 },
    basel.token
  );

  const c2 = await post('/api/conversations/direct', { userId: camille.user.id }, amina.token);
  await post('/api/messages', { conversationId: c2.conversation.id, type: 'text', text: 'هبعتلك الـ Figma بعد شوية' }, camille.token);
  const grp = await post('/api/conversations/group', { title: 'بيت كيان', memberIds: [basel.user.id, camille.user.id] }, amina.token);
  await post('/api/messages', { conversationId: grp.conversation.id, type: 'text', text: 'الطلب وصل المخزن، هنبدأ الشحن بكرة' }, basel.token);

  return { amina, basel, camille, cid };
}

const CAP = `(t) => { let c = document.getElementById('demo-cap');
  if (!c) { c = document.createElement('div'); c.id = 'demo-cap'; document.body.appendChild(c);
    c.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:9999;padding:9px 16px;border-radius:99px;background:rgba(18,21,29,.92);border:1px solid rgba(255,255,255,.12);color:#EDF0F6;font:600 13px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;letter-spacing:-.01em;box-shadow:0 16px 40px rgba(0,0,0,.5);backdrop-filter:blur(8px);pointer-events:none;opacity:0;transition:opacity 260ms ease;max-width:78vw;text-align:center'; }
  c.textContent = t; c.style.opacity = '1'; }`;
async function cap(page, text) {
  await page.evaluate(CAP, text);
  await sleep(60);
}
async function uncap(page) {
  await page.evaluate(() => { const c = document.getElementById('demo-cap'); if (c) c.style.opacity = '0'; });
}

async function login(page, email) {
  await page.waitForSelector('#auth:not([hidden])');
  await page.fill('#login-form input[name="identifier"]', email);
  await page.fill('#login-form input[name="password"]', 'password123');
  await page.click('#login-form button[type="submit"]');
  await page.waitForSelector('#app:not([hidden])');
}

(async () => {
  const mongod = await MongoMemoryServer.create({ instance: { port: 27098, dbName: 'sendit' } });
  process.env.MONGODB_URI = mongod.getUri('sendit');
  process.env.PORT = '8099';
  process.env.JWT_SECRET = 'local-verify-secret';
  const { start } = require('./src/index.js');
  await start();
  const base = 'http://127.0.0.1:8099';
  await seed(base);
  console.log('seeded');

  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--force-color-profile=srgb'],
  });
  const errors = [];

  /* ---------------------------------------------------------------- desktop */
  const dctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: '/tmp/vid', size: { width: 1280, height: 800 } },
  });
  const d = await dctx.newPage();
  d.on('pageerror', (e) => errors.push('desktop: ' + e.message.slice(0, 160)));
  const dVideo = d.video();

  await d.goto(base);
  await d.waitForSelector('#auth:not([hidden])');
  await cap(d, 'Sign in: the dove draws itself, the card springs in');
  await sleep(1700);
  await d.click('.tab[data-tab="register"]');
  await sleep(620);
  await d.click('.tab[data-tab="login"]');
  await sleep(520);
  await d.fill('#login-form input[name="identifier"]', 'amina@sendit.app');
  await d.fill('#login-form input[name="password"]', 'password123');
  await d.click('#login-form button[type="submit"]');
  await d.waitForSelector('#app:not([hidden])');
  await cap(d, 'Loading: skeleton rows shimmer until the real ones land');
  await sleep(1250);
  await cap(d, 'Rows arrive on a spring, one behind the other');
  await sleep(700);
  for (const r of (await d.$$('.conv')).slice(0, 3)) {
    await r.hover();
    await sleep(220);
  }

  const direct = d.locator('.conv').filter({ has: d.locator('.conv-name', { hasText: 'Basel Nabil' }) }).first();
  await cap(d, 'Opening a chat: the avatar flies from the row into the header');
  await direct.click();
  await sleep(1200);
  await uncap(d);
  await sleep(200);
  await d.screenshot({ path: `${OUT}/motion-web-02-thread.png` });

  const play = await d.$('.voice .play');
  if (play) {
    await cap(d, 'A voice note plays: the wave comes alive');
    await play.click();
    await sleep(1800);
  }

  await d.click('#message-input');
  await cap(d, 'Typing: the mic morphs into a Send pill');
  await d.type('#message-input', 'تمام، هبعتلك صورة تانية للتفاصيل', { delay: 30 });
  await sleep(800);
  await d.screenshot({ path: `${OUT}/motion-web-03-composer.png` });
  await cap(d, 'Send: the button compresses, then throws the bubble');
  await d.press('#message-input', 'Enter');
  await sleep(1100);

  // live reply from the other side
  const bctx = await browser.newContext({ viewport: { width: 420, height: 860 } });
  const b = await bctx.newPage();
  await b.goto(base);
  await login(b, 'basel@sendit.app');
  await b.click('.conv');
  await sleep(700);
  await b.click('#message-input');
  await b.type('#message-input', 'مستني، هبعتلك المقاس اللي طلبتيه', { delay: 34 });
  await cap(d, 'A reply lands live: typing dots, then the bubble springs in');
  await sleep(500);
  await b.press('#message-input', 'Enter');
  await sleep(1400);
  await b.close();
  await bctx.close();

  const img = await d.$('img.attachment');
  if (img) {
    await cap(d, 'A photo grows out of its thumbnail into the lightbox');
    await img.click();
    await sleep(1300);
    await d.screenshot({ path: `${OUT}/motion-web-04-lightbox.png` });
    await cap(d, 'and shrinks back to exactly where it was');
    await d.click('.lightbox');
    await sleep(1000);
  }

  await cap(d, 'Panels spring in; nothing cuts');
  await d.click('#chat-info');
  await sleep(950);
  await d.screenshot({ path: `${OUT}/motion-web-05-sheet.png` });
  await d.click('#modal-close');
  await sleep(700);
  await d.click('#new-chat');
  await sleep(950);
  await uncap(d);
  await d.click('#modal-close');
  await sleep(500);

  await dctx.close();
  await dVideo.saveAs(`${OUT}/sendit-web-desktop.webm`);
  console.log('desktop video saved');

  /* ----------------------------------------------------------------- mobile */
  const mctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    recordVideo: { dir: '/tmp/vid2', size: { width: 390, height: 844 } },
  });
  const m = await mctx.newPage();
  m.on('pageerror', (e) => errors.push('mobile: ' + e.message.slice(0, 160)));
  const mVideo = m.video();
  const cdp = await mctx.newCDPSession(m);
  const touch = async (type, x, y) => {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  };

  await m.goto(base);
  await m.waitForSelector('#auth:not([hidden])');
  await m.fill('#login-form input[name="identifier"]', 'amina@sendit.app');
  await m.fill('#login-form input[name="password"]', 'password123');
  await m.tap('#login-form button[type="submit"]');
  await m.waitForSelector('#app:not([hidden])');
  await cap(m, 'Phone: the same springs, in one column');
  await sleep(1500);
  await m.screenshot({ path: `${OUT}/motion-web-06-mobile-list.png` });
  await m.tap('.conv');
  await sleep(1200);
  await m.screenshot({ path: `${OUT}/motion-web-07-mobile-thread.png` });

  await m.evaluate(() => { document.getElementById('messages').scrollTop = 0; });
  await sleep(300);
  await cap(m, 'Pulling at the top: the thread stretches, then springs back');
  await touch('touchStart', 195, 220);
  for (let i = 1; i <= 11; i++) {
    await touch('touchMove', 195, 220 + i * 11);
    await sleep(26);
  }
  await touch('touchEnd', 195, 341);
  await sleep(1000);

  await cap(m, 'The sheet follows your finger and snaps away on a throw');
  await m.tap('#chat-info');
  await sleep(1050);
  await m.screenshot({ path: `${OUT}/motion-web-08-mobile-sheet.png` });
  await sleep(400);
  await touch('touchStart', 195, 600);
  for (let i = 1; i <= 9; i++) {
    await touch('touchMove', 195, 600 + i * 33);
    await sleep(20);
  }
  await touch('touchEnd', 195, 900);
  await sleep(1000);
  await uncap(m);
  await m.screenshot({ path: `${OUT}/motion-web-09-mobile-after-sheet.png` });

  await mctx.close();
  await mVideo.saveAs(`${OUT}/sendit-web-mobile.webm`);
  console.log('mobile video saved');

  /* --------------------------------------------------- reduced motion check */
  const rctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const r = await rctx.newPage();
  r.on('pageerror', (e) => errors.push('reduced: ' + e.message.slice(0, 160)));
  await r.goto(base);
  await login(r, 'amina@sendit.app');
  await sleep(900);
  await r.click('.conv');
  await sleep(900);
  await r.fill('#message-input', 'reduced motion check');
  await r.press('#message-input', 'Enter');
  await sleep(900);
  const stillWorks = await r.evaluate(() => ({
    messages: document.querySelectorAll('.msg').length,
    reduced: document.documentElement.classList.contains('motion-reduced'),
    transform: getComputedStyle(document.querySelector('.msg:last-child')).transform,
  }));
  console.log('reduced motion:', JSON.stringify(stillWorks));
  await r.screenshot({ path: `${OUT}/motion-web-10-reduced.png` });
  await rctx.close();

  await browser.close();
  console.log('ERRORS:', errors.length ? JSON.stringify(errors) : 'none');
  await mongod.stop();
  process.exit(0);
})().catch((e) => {
  console.error('HARNESS FAIL', e);
  process.exit(1);
});
