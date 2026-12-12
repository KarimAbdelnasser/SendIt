const { chromium } = require('playwright');
const BASE = 'https://sendit-u1c7.onrender.com';
(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, permissions: ['microphone'] });
  const page = await ctx.newPage();
  page.on('console', (m) => console.log('  console:', m.type(), m.text().slice(0, 200)));
  page.on('pageerror', (e) => console.log('  pageerror:', e.message.slice(0, 200)));
  const s = Date.now().toString().slice(-6);
  await page.goto(BASE, { timeout: 90000 });
  await page.click('.tab[data-tab="register"]');
  await page.fill('#register-form input[name="displayName"]', 'Voice Probe');
  await page.fill('#register-form input[name="username"]', 'vp' + s);
  await page.fill('#register-form input[name="email"]', `vp${s}@sendit.app`);
  await page.fill('#register-form input[name="password"]', 'password123');
  await page.click('#register-form button[type="submit"]');
  await page.waitForSelector('#app:not([hidden])', { timeout: 60000 });

  // open a conversation with itself is not allowed; create a second account via API and start a chat
  const other = await page.evaluate(async (stamp) => {
    const r = await fetch('/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ displayName: 'Echo Partner', username: 'ep' + stamp, email: `ep${stamp}@sendit.app`, password: 'password123' }) });
    return r.ok;
  }, s);
  console.log('partner created:', other);

  await page.click('#new-chat');
  await page.fill('#people-search', 'ep' + s);
  await page.waitForSelector('.person', { timeout: 20000 });
  await page.click('.person');
  await page.waitForSelector('#chat-body:not([hidden])', { timeout: 20000 });

  const rec = await page.evaluate(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
      const r = new MediaRecorder(stream, { mimeType: mime });
      const chunks = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.start();
      await new Promise((res) => setTimeout(res, 2500));
      r.stop();
      await new Promise((res) => setTimeout(res, 500));
      const blob = new Blob(chunks, { type: 'audio/webm' });
      return { mime, chunks: chunks.length, size: blob.size };
    } catch (e) { return { error: e.message }; }
  });
  console.log('recorder probe:', JSON.stringify(rec));

  await page.click('#record');
  await page.waitForTimeout(2800);
  const barVisible = await page.isVisible('#recording-bar');
  console.log('recording bar visible:', barVisible);
  await page.click('#rec-stop');
  await page.waitForTimeout(6000);
  const voices = await page.$$eval('.msg', (n) => n.map((x) => x.className + ' :: ' + x.textContent.slice(0, 40)));
  console.log('messages after record:', JSON.stringify(voices));
  await browser.close();
})().catch((e) => { console.error('FAIL', e.message.slice(0, 200)); process.exit(1); });
