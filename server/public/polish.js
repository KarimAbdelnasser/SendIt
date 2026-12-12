/* ============================================================
   SendIt — polish layer
   The motion.js file owns springs, shared elements, sheets and the
   send morph. This adds the scroll-linked and pointer-linked
   behaviour on top: a header that condenses, a light that follows
   the pointer across the send control, and a little depth on the
   auth screen. Everything here is additive and off under
   prefers-reduced-motion.
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);

/* ---------------------------------------------------- header condenses */
function headerCondense() {
  const box = $('#messages');
  const head = $('.chat-head');
  if (!box || !head) return;
  let raf = 0;
  const apply = () => {
    raf = 0;
    const far = box.scrollTop > 18;
    if (head.classList.contains('condensed') !== far) head.classList.toggle('condensed', far);
  };
  box.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
  apply();
}

/* ------------------------------------------ pointer light on the send button */
function sendLight() {
  const send = $('#send');
  if (!send || reduce) return;
  send.addEventListener('pointermove', (ev) => {
    const r = send.getBoundingClientRect();
    send.style.setProperty('--mx', ((ev.clientX - r.left) / r.width) * 100 + '%');
    send.style.setProperty('--my', ((ev.clientY - r.top) / r.height) * 100 + '%');
  });
  send.addEventListener('pointerleave', () => {
    send.style.setProperty('--mx', '50%');
    send.style.setProperty('--my', '50%');
  });
}

/* ------------------------------------------------- depth on the auth screen */
function authDepth() {
  const hero = $('.auth-hero');
  if (!hero || reduce || matchMedia('(pointer: coarse)').matches) return;
  hero.addEventListener('pointermove', (ev) => {
    const r = hero.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width - 0.5;
    const y = (ev.clientY - r.top) / r.height - 0.5;
    hero.style.setProperty('--px', (x * 26).toFixed(1) + 'px');
    hero.style.setProperty('--py', (y * 22).toFixed(1) + 'px');
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--px', '0px');
    hero.style.setProperty('--py', '0px');
  });
}

/* ------------------------------------ re-attach when the thread is re-rendered */
function boot() {
  headerCondense();
  sendLight();
  authDepth();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
