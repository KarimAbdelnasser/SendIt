/* ============================================================
   SendIt — motion layer
   Springs instead of easings, shared elements instead of cuts,
   sheets you can throw, skeletons that tell the truth.
   It never touches app state: it only changes how things land.
   ============================================================ */

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const raf = requestAnimationFrame;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* ---------------------------------------------------------------- springs */
const SPRINGS = {
  gentle: { k: 130, d: 20 },
  soft: { k: 190, d: 24 },
  snappy: { k: 330, d: 30 },
  bouncy: { k: 300, d: 19 },
  sheet: { k: 270, d: 27 },
};

function spring({ from = 0, to = 1, spring: sp = SPRINGS.soft, velocity = 0, onUpdate, onDone }) {
  let x = from;
  let v = velocity;
  let last = performance.now();
  let alive = true;
  function step(now) {
    if (!alive) return;
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    const sub = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      const a = -sp.k * (x - to) - sp.d * v;
      v += a * h;
      x += v * h;
    }
    if (Math.abs(v) < 0.7 && Math.abs(x - to) < 0.3) {
      onUpdate && onUpdate(to, v);
      onDone && onDone();
      return;
    }
    onUpdate && onUpdate(x, v);
    raf(step);
  }
  raf(step);
  return {
    cancel() {
      alive = false;
    },
  };
}

/* entrance: transform + opacity, spring-driven, self-cleaning */
function enter(node, opts = {}) {
  if (!node) return;
  const { x = 0, y = 18, scale = 0.965, from = 0, spring: sp = SPRINGS.soft, delay = 0 } = opts;
  if (reduce) {
    node.style.opacity = '0';
    setTimeout(() => {
      node.style.transition = 'opacity 130ms linear';
      node.style.opacity = '';
    }, delay);
    return;
  }
  node.style.willChange = 'transform, opacity';
  const apply = (t) => {
    const p = from + (1 - from) * t;
    node.style.opacity = String(clamp(p, 0, 1).toFixed(3));
    node.style.transform =
      `translate3d(${(x * (1 - t)).toFixed(2)}px, ${(y * (1 - t)).toFixed(2)}px, 0) scale(${(scale + (1 - scale) * t).toFixed(4)})`;
  };
  apply(0);
  const run = () =>
    spring({
      from: 0,
      to: 1,
      spring: sp,
      onUpdate: apply,
      onDone: () => {
        node.style.transform = '';
        node.style.opacity = '';
        node.style.willChange = '';
      },
    });
  if (delay) setTimeout(run, delay);
  else run();
}

/* shared element: a clone that flies from where a thing was to where it goes */
function flyClone(sourceRect, targetRect, { html, radius = '50%', spring: sp = SPRINGS.bouncy, onArrive, onDone } = {}) {
  if (reduce) {
    onArrive && onArrive();
    onDone && onDone();
    return { cancel() {} };
  }
  const ghost = document.createElement('div');
  ghost.className = 'motion-ghost';
  if (html) ghost.innerHTML = html;
  const r0 = radius;
  const r1 = targetRect.width > 0 ? `${Math.min(targetRect.width, sourceRect.width) / 2}px` : r0;
  ghost.style.cssText = `
    position:fixed;left:${sourceRect.left}px;top:${sourceRect.top}px;
    width:${sourceRect.width}px;height:${sourceRect.height}px;
    border-radius:${r0};z-index:120;pointer-events:none;
    overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.55);`;
  document.body.appendChild(ghost);
  let arrived = false;
  const sx = sourceRect.width || 1;
  const sy = sourceRect.height || 1;
  const anim = spring({
    from: 0,
    to: 1,
    spring: sp,
    onUpdate: (t) => {
      const left = sourceRect.left + (targetRect.left - sourceRect.left) * t;
      const top = sourceRect.top + (targetRect.top - sourceRect.top) * t;
      const w = sourceRect.width + (targetRect.width - sourceRect.width) * t;
      const h = sourceRect.height + (targetRect.height - sourceRect.height) * t;
      ghost.style.left = `${left}px`;
      ghost.style.top = `${top}px`;
      ghost.style.width = `${w}px`;
      ghost.style.height = `${h}px`;
      if (t > 0.02 && r0 !== r1) {
        ghost.style.borderRadius = `calc(${r0} + (${r1} - ${r0}) * ${clamp(t, 0, 1).toFixed(3)})`;
      }
      if (!arrived && t > 0.55) {
        arrived = true;
        onArrive && onArrive();
      }
    },
    onDone: () => {
      onArrive && !arrived && onArrive();
      ghost.remove();
      onDone && onDone();
    },
  });
  return {
    cancel() {
      anim.cancel();
      ghost.remove();
    },
  };
}

function haptic(pattern = 8) {
  if (reduce) return;
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (_) {}
}

function rectOf(node) {
  if (!node) return null;
  const r = node.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

/* keys: content-derived so a re-render of the same list is a no-op */
const seen = new WeakMap();
function fresh(container, key) {
  let set = seen.get(container);
  if (!set) {
    set = new Set();
    seen.set(container, set);
  }
  if (set.has(key)) return false;
  set.add(key);
  return true;
}

/* ---------------------------------------------------------------- haptics */
document.addEventListener(
  'pointerdown',
  (ev) => {
    const t = ev.target.closest('button, .conv, .tab, .person');
    if (t) haptic(6);
  },
  { passive: true }
);

/* ------------------------------------------------------------ auth screen */
function bootAuth() {
  const card = $('.auth-card');
  if (card) enter(card, { y: 26, scale: 0.97, spring: SPRINGS.gentle });
  $$('.auth-card .wordmark svg').forEach((svg, i) => {
    const paths = $$('path', svg);
    paths.forEach((p, j) => {
      if (reduce) return;
      const len = p.getTotalLength ? p.getTotalLength() : 120;
      p.style.strokeDasharray = String(len);
      p.style.strokeDashoffset = String(len);
      p.style.fillOpacity = '0';
      setTimeout(() => {
        p.style.transition = `stroke-dashoffset 620ms cubic-bezier(.22,.61,.36,1) ${i * 80 + j * 90}ms, fill-opacity 420ms ease ${i * 80 + j * 90 + 260}ms`;
        p.style.strokeDashoffset = '0';
        p.style.fillOpacity = '1';
      }, 30);
    });
  });
  $$('.auth-card .tagline, .auth-card .tabs').forEach((n, i) =>
    enter(n, { y: 14, scale: 1, delay: 90 + i * 70, spring: SPRINGS.soft })
  );
  // sliding tab pill
  const tabs = $('.tabs');
  if (tabs && !reduce) {
    const pill = document.createElement('span');
    pill.className = 'tab-pill';
    tabs.appendChild(pill);
    let cur = 0;
    const place = (node, animate) => {
      const a = rectOf(tabs);
      const b = rectOf(node);
      if (!a || !b) return;
      const target = { left: b.left - a.left, width: b.width };
      if (!animate) {
        pill.style.width = `${target.width}px`;
        pill.style.transform = `translateX(${target.left}px)`;
        return;
      }
      const startLeft = parseFloat(pill.dataset.x || String(target.left));
      const startW = parseFloat(pill.style.width || String(target.width));
      spring({
        from: 0,
        to: 1,
        spring: SPRINGS.snappy,
        onUpdate: (t) => {
          pill.style.width = `${startW + (target.width - startW) * t}px`;
          pill.style.transform = `translateX(${startLeft + (target.left - startLeft) * t}px)`;
        },
      });
      pill.dataset.x = String(target.left);
    };
    const sync = () => {
      const active = $('.tab.active', tabs);
      if (active) place(active, true);
    };
    tabs.addEventListener('click', (ev) => {
      if (ev.target.closest('.tab')) {
        haptic(6);
        setTimeout(sync, 0);
      }
    });
    setTimeout(() => place($('.tab.active', tabs) || $('.tab', tabs), false), 60);
    window.addEventListener('resize', () => place($('.tab.active', tabs) || $('.tab', tabs), false));
  }
}

/* ------------------------------------------------------- skeleton loading */
const SKELETON_HTML = (rows = 5) =>
  `<div class="skeleton-stack" aria-hidden="true">${Array.from(
    { length: rows },
    () =>
      `<div class="sk-row"><span class="sk sk-avatar"></span><span class="sk-lines"><span class="sk sk-line w70"></span><span class="sk sk-line w40"></span></span></div>`
  ).join('')}</div>`;

const THREAD_SKELETON = () =>
  `<div class="skeleton-thread" aria-hidden="true">
    ${Array.from(
      { length: 5 },
      (_, i) =>
        `<div class="sk-bubble ${i % 2 ? 'right' : 'left'}" style="--w:${46 + ((i * 17) % 34)}%"><span class="sk"></span></div>`
    ).join('')}
  </div>`;

function skeletons() {
  const list = $('#conversation-list');
  const app = $('#app');
  if (!list || !app) return;
  let timer = null;
  const show = () => {
    if (list.children.length || $('#conversation-empty')?.hidden === false) return;
    if (list.querySelector('.skeleton-stack')) return;
    list.insertAdjacentHTML('afterbegin', SKELETON_HTML(6));
    $$('.sk-row', list).forEach((n, i) => enter(n, { x: -10, y: 0, scale: 1, delay: i * 40, spring: SPRINGS.gentle }));
  };
  const hide = () => $('.skeleton-stack', list)?.remove();

  const appObs = new MutationObserver(() => {
    if (!app.hidden) {
      clearTimeout(timer);
      timer = setTimeout(show, 90);
    } else hide();
  });
  appObs.observe(app, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => {
    if (list.children.length) hide();
  }).observe(list, { childList: true });

  // thread skeleton, shown the moment a conversation opens and the thread is empty
  const chatBody = $('#chat-body');
  const messages = $('#messages');
  if (chatBody && messages) {
    new MutationObserver(() => {
      if (chatBody.hidden) return;
      if (messages.children.length) {
        $('.skeleton-thread', messages)?.remove();
        return;
      }
      if ($('.skeleton-thread', messages)) return;
      messages.insertAdjacentHTML('beforeend', THREAD_SKELETON());
      $$('.sk-bubble', messages).forEach((n, i) => enter(n, { y: 10, scale: 0.98, delay: i * 45, spring: SPRINGS.gentle }));
    }).observe(chatBody, { attributes: true, attributeFilter: ['hidden'] });
  }
}

/* ------------------------------------------------------- conversation list */
function listMotion() {
  const list = $('#conversation-list');
  if (!list) return;
  const keyOf = (li) => `${$('.conv-name', li)?.textContent?.trim()}|${$('.conv-preview', li)?.textContent?.trim()}|${$('.conv-time', li)?.textContent?.trim()}`;

  new MutationObserver((records) => {
    const added = [];
    for (const r of records) added.push(...[...r.addedNodes].filter((n) => n.nodeType === 1 && n.classList.contains('conv')));
    if (!added.length) return;
    const newcomers = added.filter((n) => fresh(list, keyOf(n)));
    if (!newcomers.length) return;
    const capped = newcomers.slice(-8);
    capped.forEach((n, i) => {
      if (reduce) return;
      enter(n, { x: -14, y: 0, scale: 0.985, delay: i * 42, spring: SPRINGS.soft });
    });
    // unread badge pop
    $$('.badge', list).forEach((b) => {
      if (b.dataset.popped) return;
      b.dataset.popped = '1';
      if (reduce) return;
      b.animate(
        [
          { transform: 'scale(.4)', opacity: 0 },
          { transform: 'scale(1.18)', opacity: 1, offset: 0.6 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        { duration: 460, easing: 'cubic-bezier(.34,1.56,.64,1)' }
      );
    });
  }).observe(list, { childList: true });

  // ripple that starts where the finger is
  list.addEventListener('pointerdown', (ev) => {
    const li = ev.target.closest('.conv');
    if (!li || reduce) return;
    const r = li.getBoundingClientRect();
    const rip = document.createElement('span');
    rip.className = 'ripple';
    rip.style.left = `${ev.clientX - r.left}px`;
    rip.style.top = `${ev.clientY - r.top}px`;
    li.appendChild(rip);
    setTimeout(() => rip.remove(), 620);
  });
}

/* ------------------------------------------------- shared element: avatar */
function sharedAvatar() {
  let fromRect = null;
  let fromNode = null;
  const list = $('#conversation-list');
  if (!list) return;
  list.addEventListener(
    'pointerdown',
    (ev) => {
      const li = ev.target.closest('.conv');
      const av = li && $('.avatar', li);
      fromRect = rectOf(av);
      fromNode = av;
    },
    { capture: true, passive: true }
  );

  const header = $('#peer-avatar');
  const chatBody = $('#chat-body');
  if (!header || !chatBody) return;
  let lastId = null;
  new MutationObserver(() => {
    if (chatBody.hidden) {
      lastId = null;
      return;
    }
    const name = $('#peer-name')?.textContent || '';
    if (name === lastId) return;
    lastId = name;
    const to = rectOf(header);
    if (!to || !fromRect || reduce) {
      fromRect = null;
      return;
    }
    const style = fromNode ? getComputedStyle(fromNode) : null;
    const html = fromNode
      ? `<div style="width:100%;height:100%;display:grid;place-items:center;font:600 ${Math.round(
          fromRect.width * 0.38
        )}px/1 var(--font);color:#fff;background:${style?.background || 'var(--ink-4)'};background-size:cover">${fromNode.textContent?.trim() || ''}</div>`
      : '';
    header.style.opacity = '0';
    const start = fromRect;
    fromRect = null;
    flyClone(start, to, {
      html,
      radius: '50%',
      onArrive: () => {
        header.style.opacity = '';
        header.animate(
          [{ transform: 'scale(.86)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' }
        );
      },
    });
    // header text arrives just behind it
    $$('.chat-head-text, .chat-head-actions, .chat-head .back').forEach((n, i) =>
      enter(n, { y: 8, scale: 1, delay: 70 + i * 50, spring: SPRINGS.soft })
    );
  }).observe(chatBody, { attributes: true, attributeFilter: ['hidden'] });
}

/* --------------------------------------------------------------- the thread */
function threadMotion() {
  const box = $('#messages');
  if (!box) return;
  const keyOf = (n) => {
    const img = $('img.attachment', n);
    const meta = $('.meta', n)?.textContent?.trim() || '';
    const body = (img ? img.getAttribute('src') : n.textContent) || '';
    return `${n.className}|${body.slice(0, 90)}|${meta}`;
  };
  let userUp = false;
  let savedTop = 0;
  box.addEventListener(
    'scroll',
    () => {
      savedTop = box.scrollTop;
      userUp = box.scrollHeight - box.scrollTop - box.clientHeight > 240;
    },
    { passive: true }
  );

  new MutationObserver((records) => {
    const added = [];
    for (const r of records) added.push(...[...r.addedNodes].filter((n) => n.nodeType === 1));
    const msgs = added.filter((n) => n.classList.contains('msg'));
    const freshMsgs = msgs.filter((n) => fresh(box, keyOf(n)));
    const keepScroll = userUp;
    if (keepScroll) {
      // app.js jumps to the bottom on every render; put the reader back where they were
      const top = savedTop;
      raf(() => {
        box.scrollTop = top;
      });
      showJumpPill(freshMsgs.length);
    }
    if (!freshMsgs.length) return;
    if (reduce) return;
    const many = freshMsgs.length > 3;
    const capped = many ? freshMsgs.slice(-10) : freshMsgs;
    capped.forEach((n, i) => {
      const mine = n.classList.contains('mine');
      enter(n, {
        x: many ? 0 : mine ? 26 : -26,
        y: many ? 14 : 22,
        scale: 0.94,
        delay: i * (many ? 26 : 0),
        spring: many ? SPRINGS.soft : SPRINGS.bouncy,
      });
    });
    // day separators draw their rule
    $$('.day-sep', box).forEach((sep) => {
      if (sep.dataset.drawn) return;
      sep.dataset.drawn = '1';
      if (reduce) return;
      sep.animate(
        [
          { opacity: 0, transform: 'scaleX(.6)' },
          { opacity: 1, transform: 'scaleX(1)' },
        ],
        { duration: 480, easing: 'cubic-bezier(.34,1.56,.64,1)' }
      );
    });
  }).observe(box, { childList: true });

  // read ticks sweep when they turn read
  new MutationObserver((records) => {
    for (const r of records) {
      const t = r.target;
      if (!(t instanceof Element)) continue;
      if (t.classList.contains('ticks') && t.classList.contains('read')) {
        if (t.dataset.swept) continue;
        t.dataset.swept = '1';
        if (reduce) continue;
        t.animate(
          [
            { transform: 'translateY(0) scale(1)', filter: 'brightness(1)' },
            { transform: 'translateY(-3px) scale(1.22)', filter: 'brightness(1.9)', offset: 0.45 },
            { transform: 'translateY(0) scale(1)', filter: 'brightness(1)' },
          ],
          { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' }
        );
        haptic(4);
      }
    }
  }).observe(box, { attributes: true, subtree: true, attributeFilter: ['class'] });

  // voice notes: the wave comes alive while it plays
  ['play', 'pause', 'ended'].forEach((type) =>
    box.addEventListener(
      type,
      (ev) => {
        const audio = ev.target;
        if (!(audio instanceof HTMLAudioElement)) return;
        const wrap = audio.closest('.voice');
        if (!wrap) return;
        wrap.classList.toggle('playing', type === 'play');
        const btn = $('.play', wrap);
        if (btn) {
          btn.animate(
            [
              { transform: 'scale(1)' },
              { transform: 'scale(.84)' },
              { transform: 'scale(1)' },
            ],
            { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' }
          );
        }
      },
      true
    )
  );

  // jump-to-latest pill
  const chatBody = $('#chat-body');
  let pill = null;
  function showJumpPill(count) {
    if (!chatBody) return;
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'jump-pill';
      pill.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v13M6 12l6 6 6-6"/></svg><span>Latest</span>';
      pill.addEventListener('click', () => {
        haptic(8);
        smoothToBottom(box);
        pill.classList.remove('show');
      });
      chatBody.appendChild(pill);
    }
    const label = $('span', pill);
    label.textContent = count > 1 ? `${count} new` : 'Latest';
    if (!pill.classList.contains('show')) {
      pill.classList.add('show');
      if (!reduce)
        pill.animate(
          [
            { transform: 'translate(-50%, 18px) scale(.9)', opacity: 0 },
            { transform: 'translate(-50%, 0) scale(1)', opacity: 1 },
          ],
          { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' }
        );
    }
  }
  box.addEventListener(
    'scroll',
    () => {
      if (!pill) return;
      if (!userUp) pill.classList.remove('show');
    },
    { passive: true }
  );

  function smoothToBottom(el) {
    if (reduce) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    const from = el.scrollTop;
    const to = el.scrollHeight - el.clientHeight;
    spring({
      from,
      to,
      spring: { k: 220, d: 30 },
      onUpdate: (v) => {
        el.scrollTop = v;
      },
    });
  }
}

/* ------------------------------------------------------------- the lightbox */
function lightboxMotion() {
  let thumbRect = null;
  let thumbSrc = null;
  document.addEventListener(
    'pointerdown',
    (ev) => {
      const img = ev.target.closest?.('#messages img.attachment');
      if (!img) return;
      thumbRect = rectOf(img);
      thumbSrc = img.currentSrc || img.src;
    },
    { capture: true, passive: true }
  );

  new MutationObserver((records) => {
    for (const r of records) {
      for (const node of r.addedNodes) {
        if (!(node instanceof Element) || !node.classList.contains('lightbox')) continue;
        const img = $('img', node);
        if (!img) continue;
        const start = thumbRect;
        thumbRect = null;
        if (!start || reduce) {
          node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
          continue;
        }
        img.style.opacity = '0';
        const settle = () => {
          const to = rectOf(img);
          if (!to) return;
          flyClone(start, to, {
            html: `<img src="${thumbSrc || img.src}" style="width:100%;height:100%;object-fit:cover" />`,
            radius: '12px',
            spring: { k: 210, d: 26 },
            onArrive: () => {
              img.style.transition = 'opacity 140ms linear';
              img.style.opacity = '1';
              node.classList.add('ready');
            },
          });
        };
        if (img.complete) raf(settle);
        else img.addEventListener('load', () => raf(settle), { once: true });
        // close: reverse the flight instead of cutting
        node.addEventListener(
          'click',
          (ev) => {
            ev.stopPropagation();
            const cur = rectOf(img);
            const back = start;
            const done = () => node.remove();
            if (!cur || !back || reduce) return done();
            img.style.opacity = '0';
            flyClone(cur, back, {
              html: `<img src="${thumbSrc || img.src}" style="width:100%;height:100%;object-fit:cover" />`,
              radius: '12px',
              spring: { k: 240, d: 30 },
              onDone: done,
            });
          },
          { capture: true }
        );
      }
    }
  }).observe(document.body, { childList: true });
}

/* --------------------------------------------------------------- composer */
function composerMotion() {
  const form = $('#composer');
  const input = $('#message-input');
  const send = $('#send');
  const record = $('#record');
  if (!form || !input || !send) return;

  send.innerHTML = '<span class="send-label">Send</span><svg class="send-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

  const sync = () => {
    const has = input.value.trim().length > 0;
    form.classList.toggle('has-text', has);
    form.classList.toggle('is-empty', !has);
    if (record) record.setAttribute('aria-hidden', has ? 'true' : 'false');
  };
  input.addEventListener('input', sync);
  input.addEventListener('keyup', sync);
  input.addEventListener('change', sync);
  // app.js clears the box by assignment (no input event), so re-read after every send
  form.addEventListener('submit', () => setTimeout(sync, 0));
  form.addEventListener('click', () => setTimeout(sync, 0));
  sync();

  input.addEventListener('focus', () => form.classList.add('focused'));
  input.addEventListener('blur', () => form.classList.remove('focused'));

  // press physics on the send button
  send.addEventListener('pointerdown', () => {
    if (reduce) return;
    send.style.transform = 'scale(.9)';
    haptic(6);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) =>
    send.addEventListener(t, () => {
      if (reduce) return;
      send.style.transform = '';
    })
  );

  // the sent bubble flies out of the composer
  form.addEventListener('submit', () => {
    haptic([10, 18, 10]);
    const r = rectOf(send);
    if (!r || reduce) return;
    const spark = document.createElement('span');
    spark.className = 'send-spark';
    spark.style.left = `${r.left + r.width / 2}px`;
    spark.style.top = `${r.top + r.height / 2}px`;
    document.body.appendChild(spark);
    spark.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0.9 },
        { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 },
      ],
      { duration: 620, easing: 'cubic-bezier(.22,.61,.36,1)' }
    ).onfinish = () => spark.remove();
    const messages = $('#messages');
    if (messages) {
      const mb = rectOf(messages);
      if (mb) {
        const trail = document.createElement('span');
        trail.className = 'send-trail';
        trail.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top}px;--dx:0px;--dy:${(mb.top + mb.height - r.top) * 0.32}px`;
        document.body.appendChild(trail);
        trail.animate(
          [
            { transform: 'translate(-50%,0) scale(1)', opacity: 0.7 },
            { transform: `translate(-50%, var(--dy)) scale(.5)`, opacity: 0 },
          ],
          { duration: 520, easing: 'cubic-bezier(.22,.61,.36,1)' }
        ).onfinish = () => trail.remove();
      }
    }
  });

  // attach button: a small, satisfying tilt
  const attach = $('#attach');
  if (attach && !reduce) {
    attach.addEventListener('pointerenter', () => {
      attach.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }], {
        duration: 420,
        easing: 'cubic-bezier(.34,1.56,.64,1)',
      });
    });
  }

  // recording bar slides up and its bars breathe
  const bar = $('#recording-bar');
  if (bar) {
    new MutationObserver(() => {
      if (bar.hidden) return;
      if (!reduce) {
        bar.animate(
          [
            { transform: 'translateY(26px)', opacity: 0 },
            { transform: 'translateY(0)', opacity: 1 },
          ],
          { duration: 460, easing: 'cubic-bezier(.34,1.56,.64,1)' }
        );
      }
      haptic(14);
    }).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
  }
}

/* ------------------------------------------------------------- sheets/modal */
function sheetMotion() {
  const modal = $('#modal');
  if (!modal) return;
  const card = $('.modal-card', modal);
  if (!card) return;

  new MutationObserver(() => {
    if (modal.hidden) return;
    haptic(8);
    if (reduce) {
      modal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140 });
      return;
    }
    const narrow = window.matchMedia('(max-width: 720px)').matches;
    if (narrow) {
      card.animate(
        [
          { transform: 'translateY(100%)', opacity: 0.6 },
          { transform: 'translateY(0)', opacity: 1 },
        ],
        { duration: 520, easing: 'cubic-bezier(.22,1.2,.36,1)' }
      );
    } else {
      card.animate(
        [
          { transform: 'translateY(22px) scale(.94)', opacity: 0 },
          { transform: 'translateY(0) scale(1)', opacity: 1 },
        ],
        { duration: 460, easing: 'cubic-bezier(.34,1.56,.64,1)' }
      );
    }
    modal.animate([{ backdropFilter: 'blur(0px)' }, { backdropFilter: 'blur(10px)' }], { duration: 320 });
    // rows inside the sheet stagger
    $$('.person, .modal-body > *', card).slice(0, 12).forEach((n, i) =>
      enter(n, { y: 12, scale: 1, delay: 60 + i * 36, spring: SPRINGS.gentle })
    );
  }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });

  // drag-to-dismiss with velocity: the sheet follows the finger, then snaps
  let dragging = false;
  let startY = 0;
  let startT = 0;
  let y = 0;
  let lastMove = 0;
  let velocity = 0;
  let prev = 0;
  const setY = (v) => {
    card.style.transform = `translateY(${v}px)`;
    const p = clamp(1 - v / 900, 0.6, 1);
    modal.style.background = `rgba(3,5,9,${(0.62 * p).toFixed(3)})`;
  };
  const reset = () => {
    card.style.transform = '';
    modal.style.background = '';
  };

  // A tap must still be a tap: capture the pointer only once the finger has
  // actually travelled, otherwise every row inside the sheet swallows its click.
  let armed = false;
  let armedX = 0;
  let armedId = null;
  card.addEventListener('pointerdown', (ev) => {
    if (!window.matchMedia('(max-width: 720px)').matches) return;
    if (ev.target.closest('button, input, a, textarea, label, select')) return;
    armed = true;
    armedX = ev.clientX;
    armedId = ev.pointerId;
    startY = ev.clientY;
    y = 0;
    prev = 0;
    velocity = 0;
    dragging = false;
    lastMove = performance.now();
  });
  card.addEventListener('pointermove', (ev) => {
    if (armed && !dragging) {
      const dy0 = ev.clientY - startY;
      const dx0 = ev.clientX - armedX;
      if (Math.abs(dy0) < 9 || Math.abs(dy0) <= Math.abs(dx0)) return;
      dragging = true;
      armed = false;
      card.setPointerCapture(armedId);
      card.style.transition = 'none';
    }
    if (!dragging) return;
    const dy = ev.clientY - startY;
    y = dy > 0 ? dy : dy * 0.18; // rubber band upward
    const now = performance.now();
    const dt = Math.max(1, now - lastMove);
    velocity = (y - prev) / dt;
    prev = y;
    lastMove = now;
    setY(y);
  });
  const end = () => {
    armed = false;
    if (!dragging) return;
    dragging = false;
    card.style.transition = '';
    const thrown = velocity > 0.6 || y > Math.min(120, card.offsetHeight * 0.25);
    if (thrown) {
      haptic(12);
      if (reduce) {
        reset();
        modal.hidden = true;
        return;
      }
      card.animate(
        [
          { transform: `translateY(${y}px)` },
          { transform: 'translateY(110%)' },
        ],
        { duration: 260, easing: 'cubic-bezier(.4,0,.8,.4)' }
      ).onfinish = () => {
        reset();
        modal.hidden = true;
      };
    } else {
      spring({
        from: y,
        to: 0,
        spring: SPRINGS.sheet,
        velocity: velocity * 1000,
        onUpdate: (v) => setY(v),
        onDone: reset,
      });
    }
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

/* ------------------------------------------------------------ elastic scroll */
function elasticScroll() {
  const box = $('#messages');
  if (!box || reduce) return;
  let pulling = 0;
  let active = false;
  const resist = (d) => 90 * (1 - 1 / (1 + d / 120));

  const begin = () => {
    if (box.scrollTop > 0) return false;
    active = true;
    return true;
  };
  const move = (d) => {
    pulling = resist(d);
    box.style.transform = `translateY(${pulling}px)`;
    box.classList.add('pulling');
    $('.pull-glow')?.style.setProperty('--p', String(clamp(pulling / 70, 0, 1)));
  };
  const release = () => {
    if (!active) return;
    active = false;
    box.classList.remove('pulling');
    if (!pulling) return;
    if (pulling > 54) haptic(10);
    spring({
      from: pulling,
      to: 0,
      spring: { k: 220, d: 26 },
      onUpdate: (v) => {
        box.style.transform = v > 0.4 ? `translateY(${v}px)` : '';
      },
      onDone: () => {
        box.style.transform = '';
      },
    });
    pulling = 0;
  };

  let touchStart = null;
  box.addEventListener(
    'touchstart',
    (ev) => {
      if (box.scrollTop <= 0) touchStart = ev.touches[0].clientY;
    },
    { passive: true }
  );
  box.addEventListener(
    'touchmove',
    (ev) => {
      if (touchStart == null) return;
      const d = ev.touches[0].clientY - touchStart;
      if (d > 0) move(d);
      else {
        touchStart = null;
        release();
      }
    },
    { passive: true }
  );
  box.addEventListener('touchend', () => {
    touchStart = null;
    release();
  });
  box.addEventListener(
    'wheel',
    (ev) => {
      if (box.scrollTop > 0) return;
      if (ev.deltaY < 0) {
        if (!active) begin();
        move(Math.abs(ev.deltaY) * 3);
        clearTimeout(box._pullT);
        box._pullT = setTimeout(release, 90);
      }
    },
    { passive: true }
  );
}

/* ------------------------------------------------------------------ greeting */
function emptyStates() {
  const ph = $('#chat-placeholder');
  if (ph) {
    const mark = $('.placeholder-mark', ph);
    if (mark && !reduce) {
      mark.animate(
        [
          { transform: 'translateY(0) rotate(0)' },
          { transform: 'translateY(-7px) rotate(-4deg)' },
          { transform: 'translateY(0) rotate(0)' },
        ],
        { duration: 5200, iterations: Infinity, easing: 'ease-in-out' }
      );
    }
    $$('.placeholder-inner h2, .placeholder-inner p, .placeholder-inner .placeholder-mark').forEach((n, i) =>
      enter(n, { y: 16, scale: 1, delay: i * 90, spring: SPRINGS.gentle })
    );
  }
  const empty = $('#conversation-empty');
  if (empty) {
    new MutationObserver(() => {
      if (empty.hidden) return;
      enter(empty, { y: 12, scale: 1, spring: SPRINGS.gentle });
    }).observe(empty, { attributes: true, attributeFilter: ['hidden'] });
  }
}

/* -------------------------------------------------------------------- boot */
function boot() {
  bootAuth();
  skeletons();
  listMotion();
  sharedAvatar();
  threadMotion();
  lightboxMotion();
  composerMotion();
  sheetMotion();
  elasticScroll();
  emptyStates();
  document.documentElement.classList.add('motion-ready');
  if (reduce) document.documentElement.classList.add('motion-reduced');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
