(() => {
  const S = window.SITE;
  const KHAKI = '#9f9a89';
  const SLATE = '#6b7588';
  const EDIT = /[?&]edit\b/.test(location.search);

  /* ---------------- helpers ---------------- */
  const $ = (s, el = document) => el.querySelector(s);
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
  }
  const U = (n) => `calc(var(--u) * ${n})`;
  const isMobile = () => window.matchMedia('(max-width: 820px)').matches;

  // 사이트를 연 뒤 한가할 때 수집 프로젝트 사진을 미리 받아 둠 (탭을 열 때 빨리 보이도록)
  function preloadCollection() {
    const list = [];
    ((S.collection && S.collection.participants) || []).forEach((p) => (p.months || []).forEach((m) => m.src && list.push(m.src)));
    let i = 0;
    const next = () => {
      if (i >= list.length) return;
      const im = new Image(); im.decoding = 'async';
      im.onload = im.onerror = () => setTimeout(next, 60);
      im.src = list[i++];
    };
    for (let k = 0; k < 3; k++) next();
  }
  window.addEventListener('load', () => setTimeout(preloadCollection, 1500));

  // 모바일 메뉴 버튼
  document.addEventListener('click', (e) => {
    if (e.target.closest('.menu-btn')) document.body.classList.toggle('menu-open');
  });
  const lines = (t = '') => String(t).split('\n').flatMap((l, i) => (i ? [h('br'), l] : [l]));
  const artistById = (id) => S.artists.find((a) => a.id === id);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // 이미지 (파일이 없으면 회색 자리표시 박스)
  function pic(src, { cls = '', ratio = 4 / 3, label = '이미지', alt = '', eager = false } = {}) {
    const ph = () => h('div', { class: `ph ${cls}`, style: `aspect-ratio:${ratio}` },
      h('span', {}, label), src ? h('small', {}, src) : null);
    if (!src) return ph();
    const im = h('img', { class: `${cls} loading`, src, alt, draggable: 'false', decoding: 'async', loading: eager ? 'eager' : 'lazy',
      style: `aspect-ratio:${ratio}` });
    const done = () => { im.classList.remove('loading'); im.style.aspectRatio = ''; };
    if (im.complete && im.naturalWidth) done(); else im.addEventListener('load', done, { once: true });
    im.addEventListener('error', () => im.replaceWith(ph()), { once: true });
    return im;
  }
  // 호버하면 원본 색이 보이는 이미지 (카키 톤 + 원본 두 겹)
  function tintPic(src, opts = {}) {
    return [pic(src, { ...opts, cls: 'tint' }), pic(src, { ...opts, cls: 'orig' })];
  }

  function logoEl(small) {
    const wrap = h('div', { class: 'logo' + (small ? ' logo-sm' : '') });
    const text = h('div', { class: 'logo-text' }, h('span', {}, '상한'), h('span', { class: 'en' }, 'Out of Date'), h('span', {}, '것들'));
    const light = h('img', { class: 'logo-light', src: S.logo.light, alt: '상한 것들 Out of Date' });
    const dark = h('img', { class: 'logo-dark', src: S.logo.dark, alt: '' });
    light.addEventListener('error', () => { light.remove(); dark.remove(); wrap.append(text); });
    dark.addEventListener('error', () => dark.remove());
    wrap.append(light, dark);
    return wrap;
  }

  const namesBlock = (small) => h('div', { class: 'names' + (small ? ' names-sm' : '') },
    S.artists.map((a) => h('div', {}, a.nameEn)), h('div', { class: 'dates' }, S.dates));

  const arrow = (dir) => h('span', { class: 'arrow' }, (() => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 40 24');
    svg.innerHTML = dir === 'left'
      ? '<path d="M38 12H3M13 2L3 12l10 10" fill="none" stroke="currentColor" stroke-width="2.2"/>'
      : '<path d="M2 12h35M27 2l10 10-10 10" fill="none" stroke="currentColor" stroke-width="2.2"/>';
    return svg;
  })());

  /* ---------------- 공통 헤더 / 배경 ---------------- */
  $('.site-title').textContent = S.title;
  $('.org').append(...S.org.map((o) => h('span', {}, o)));

  (function background() {
    const bg = $('#bg');
    const fallback = () => { bg.style.backgroundImage = `url(${Mold.background()})`; };
    if (!S.background) return fallback();
    const im = new Image();
    im.onload = () => { bg.style.backgroundImage = `url("${S.background}")`; };
    im.onerror = fallback;
    im.src = S.background;
  })();

  /* ---------------- 곰팡이 브러쉬 + 글자 진해짐 ---------------- */
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [K, L] = [hex(KHAKI), hex(SLATE)];
  function setInk(p) {
    const e = Math.pow(p, 0.8);
    const c = K.map((k, i) => Math.round(k + (L[i] - k) * e));
    const root = document.documentElement.style;
    root.setProperty('--home-ink', `rgb(${c.join(',')})`);
    root.setProperty('--ink-p', e.toFixed(3));
  }
  setInk(0);
  const brush = Mold.createBrush({
    canvas: $('#mold'), live: $('#mold-live'),
    sources: S.molds, color: SLATE, ...S.moldBrush, onProgress: setInk,
  });

  /* ---------------- pages ---------------- */
  let cleanup = [];

  function home() {
    return h('section', { class: 'page home' },
      h('div', { class: 'home-info' },
        S.address.map((l) => h('div', {}, l)),
        h('div', { class: 'gap' }),
        S.artists.map((a) => h('div', {}, `${a.nameKo} ${a.nameEn}`))),
      h('a', { class: 'home-logo', href: '#home' }, logoEl()),
      h('div', { class: 'home-main' }, pic(S.home.mainImage, { ratio: 696 / 490, label: '메인 이미지', eager: true })),
      namesBlock());
  }

  function cols(cls, left, mid, right) {
    return h('section', { class: `page cols ${cls}` },
      h('aside', { class: 'col-l' }, left),
      h('div', { class: 'col-m' }, mid),
      h('div', { class: 'col-r' }, right));
  }

  function preface() {
    const P = S.preface;
    return cols('preface',
      h('h1', { class: 'page-title' }, P.title),
      [h('p', { class: 'note' }, P.note),
       P.blocks.map((b, i) => h('p', { class: b.type === 'hand' ? 'hand' : b.type === 'break' ? 'pre-break' : 'manual' + (i ? '' : ' first') }, lines(isMobile() ? b.text.replace(/\n/g, ' ') : b.text)))],
      h('div', { class: 'stack' }, (P.images || []).map((im) => pic(im.src, { ratio: im.ratio, label: '서문 이미지' }))));
  }

  function artists() {
    const strip = h('div', { class: 'strip' },
      S.artistStrip.map((it) => {
        const a = artistById(it.artist);
        return h('a', { class: 'strip-item', draggable: 'false', href: `#artists/${it.artist}`, style: `height:${U(it.h || 220)};margin-top:${U(it.y || 0)}` },
          pic(it.src, { ratio: it.ratio || 4 / 3, label: a ? a.nameKo : '작가 이미지' }),
          h('span', { class: 'strip-cap' }, a ? `${a.nameKo} ${a.nameEn}` : ''));
      }));
    // 휴대폰에서는 세로로 쭉 내려보는 목록 (가로 드래그·휠 기능은 끔)
    if (isMobile()) return h('section', { class: 'page artists' }, strip, namesBlock());
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strip.scrollLeft += e.deltaY; e.preventDefault(); }
    };
    // 마우스로 잡고 끌어서 넘기기
    let drag = null, moved = false;
    strip.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, s: strip.scrollLeft }; moved = false; });
    const onMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) { moved = true; strip.classList.add('dragging'); }
      if (moved) strip.scrollLeft = drag.s - dx;
    };
    const onUp = () => { drag = null; strip.classList.remove('dragging'); };
    strip.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    const updateFade = () => {
      const max = strip.scrollWidth - strip.clientWidth;
      strip.classList.toggle('at-start', strip.scrollLeft < 4);
      strip.classList.toggle('at-end', strip.scrollLeft > max - 4);
    };
    strip.addEventListener('scroll', updateFade, { passive: true });
    setTimeout(updateFade, 50);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    cleanup.push(() => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    });
    return h('section', { class: 'page artists' }, strip, namesBlock());
  }

  function artistDetail(id) {
    const a = artistById(id);
    if (!a) return null;
    let cv;
    if (a.cv && a.cv.sections && a.cv.sections.length) {
      cv = h('div', { class: 'cv-text' }, a.cv.sections.map((sec) => h('section', { class: 'cv-sec' },
        h('h3', { class: 'cv-label' }, sec.label),
        h('dl', { class: 'cv-rows' }, sec.items.map(([y, t]) => [h('dt', {}, y), h('dd', {}, t)])))));
    } else if (a.cv && a.cv.lines && a.cv.lines.length) cv = h('div', { class: 'cv-list' }, a.cv.lines.map((l) => h('p', {}, l)));
    else cv = pic(a.cv && a.cv.image, { ratio: 615 / 838, label: '이 부분 작가 CV', cls: 'cv' });
    return cols('artist-detail',
      h('h1', { class: 'page-title' }, a.nameKo, h('br'), a.nameEn),
      [h('p', { class: 'body-text' }, a.bio || '작가 소개 글을 data.js 에 입력하세요.'), cv],
      h('div', { class: 'stack' }, a.works.map((w) => h('figure', {},
        pic(w.src, { ratio: w.ratio || 16 / 9, label: '작품 이미지' }),
        h('figcaption', {}, lines(w.caption || ''))))));
  }

  function markerImg(w, i, color) {
    const fb = () => Mold.spriteURL(i * 7 + 11, color || SLATE);
    const im = h('img', { src: w.marker || fb(), draggable: 'false', alt: '' });
    im.addEventListener('error', () => { im.src = fb(); }, { once: true });
    return im;
  }

  function works() {
    const plan = h('div', { class: 'plan' }, pic(S.floorplan.src, { cls: 'plan-img', ratio: S.floorplan.ratio, label: '전시장 도면' }));
    let n = 0;
    S.works.forEach((w) => {
      const a = artistById(w.artist);
      const spots = (w.markers && w.markers.length) ? w.markers : [{ x: w.x, y: w.y, size: w.size }];
      spots.forEach((m) => {
        const i = n++;
        plan.append(h('a', { class: 'marker', href: `#works/${w.id}`, style: `left:${m.x}%;top:${m.y}%;width:${m.size}%` },
          markerImg(w, i),
          h('span', { class: 'marker-tip' }, a ? `${a.nameKo} ${a.nameEn}` : '')));
      });
    });
    const C = S.curatorMarker;
    if (C) {
      plan.append(h('a', { class: 'marker curator-marker', href: C.href || '#collection', style: `left:${C.x}%;top:${C.y}%;width:${C.size}%` },
        markerImg(C, 40, KHAKI),
        h('span', { class: 'marker-tip' }, C.label || '')));
    }
    if (EDIT) {
      const tip = h('div', { class: 'edit-tip' }, '도면을 클릭하면 좌표가 나옵니다');
      plan.append(tip);
      plan.addEventListener('click', (e) => {
        if (e.target.closest('.marker')) return;
        const r = plan.getBoundingClientRect();
        const x = (((e.clientX - r.left) / r.width) * 100).toFixed(1);
        const y = (((e.clientY - r.top) / r.height) * 100).toFixed(1);
        const txt = `x: ${x}, y: ${y}`;
        tip.textContent = `${txt}  (복사됨)`;
        tip.style.left = `${x}%`; tip.style.top = `${y}%`;
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        console.log(txt);
      });
    }
    return h('section', { class: 'page works' + (EDIT ? ' editing' : '') },
      h('a', { class: 'works-logo', href: '#home' }, logoEl(true)), plan, namesBlock(true));
  }

  function essayBlock(e) {
    return h('article', { class: 'essay' },
      h('h2', { class: 'essay-title' }, e.title),
      h('p', { class: 'essay-author' }, `글. ${e.author}`),
      (e.body || []).map((b) => (typeof b === 'string'
        ? h('p', { class: 'essay-p' }, lines(b))
        : h('figure', { class: 'essay-fig' },
          pic(b.img, { ratio: b.ratio || 4 / 3, label: '본문 이미지' }),
          h('figcaption', {}, lines(b.caption || ''))))));
  }

  function workDetail(id) {
    const w = S.works.find((x) => x.id === id);
    if (!w) return null;
    const a = artistById(w.artist) || {};
    const essays = (w.essays && w.essays.length)
      ? h('div', { class: 'essays' }, w.essays.map(essayBlock))
      : pic('', { ratio: 650 / 887, label: '큐레이팅 글 준비 중', cls: 'curator-ph' });
    const right = (w.photos && w.photos.length)
      ? h('div', { class: 'stack' }, w.photos.map((p) => pic(p.src, { ratio: p.ratio || 476 / 397, label: '작품 사진' })))
      : h('div', { class: 'coming-soon' }, h('span', {}, 'Coming soon'), h('small', {}, '작품 사진은 전시 개막 후 공개됩니다.'));
    return cols('work-detail',
      [h('h1', { class: 'page-title' }, a.nameKo || '', h('br'), a.nameEn || ''),
       h('div', { class: 'caption' }, (w.exhibited || []).map((t) => h('div', {}, t)))],
      essays,
      right);
  }

  /* ---------- 상한 것들 수집 프로젝트 ---------- */
  const Guestbook = {
    key: 'out-of-date-guestbook-v1',
    list() { try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch (e) { return []; } },
    add(text) {
      const all = this.list();
      all.push({ text, t: Date.now() });
      try { localStorage.setItem(this.key, JSON.stringify(all)); } catch (e) { /* 저장 불가 환경 */ }
    },
  };

  function startFloat(field, floats) {
    let raf = 0, prev = performance.now();
    function frame(now) {
      const dt = Math.min(64, now - prev); prev = now;
      const W = field.clientWidth, H = field.clientHeight;
      const sizes = floats.map((f) => [f.el.offsetWidth, f.el.offsetHeight]);
      floats.forEach((f, k) => {
        if (!f.hover) f.t += dt;
        const [w, hh] = sizes[k];
        const x = f.nx * W - w / 2 + Math.sin(f.t * f.sx + f.p) * f.ax;
        const y = f.ny * H - hh / 2 + Math.cos(f.t * f.sy + f.p * 1.3) * f.ay;
        const cx = Math.max(8, Math.min(W - w - 8, x)), cy = Math.max(60, Math.min(H - hh - 8, y));
        f.el.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
      });
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }

  function floatOf(el, nx, ny) {
    const f = { el, nx, ny, t: Math.random() * 1e5, p: Math.random() * 6.28,
      sx: 0.00016 + Math.random() * 0.00022, sy: 0.00014 + Math.random() * 0.0002,
      ax: 10 + Math.random() * 22, ay: 8 + Math.random() * 18, hover: false };
    el.addEventListener('mouseenter', () => { f.hover = true; });
    el.addEventListener('mouseleave', () => { f.hover = false; });
    return f;
  }

  // 참여자별 월 이미지를 한 줄 목록으로
  const allEntries = () => S.collection.participants.flatMap((p) => p.months.map((m) => ({
    ...m, pid: p.id, name: p.name, id: `${p.id}-${m.month}`,
  })));

  function collection() {
    const C = S.collection, G = C.guestbook;
    const all = allEntries();
    const field = h('div', { class: 'field' });
    const floats = [];
    let alive = true;

    // 한 번에 10~12개만 띄우고, 나머지는 대기열에서 하나씩 교체
    const K = Math.min(all.length, isMobile() ? 6 : C.visibleMin + Math.floor(Math.random() * (C.visibleMax - C.visibleMin + 1)));
    const colsN = Math.max(1, Math.ceil(Math.sqrt(K * 1.9)));
    const rowsN = Math.max(1, Math.ceil(K / colsN));
    const used = new Set();
    const pool = shuffle(all.slice());
    const queue = pool.splice(K);

    const freeCell = () => {
      const free = [...Array(colsN * rowsN).keys()].filter((c) => !used.has(c));
      return free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * colsN * rowsN);
    };
    function spawn(entry, cell, appear) {
      const cx = cell % colsN, cy = Math.floor(cell / colsN);
      const nx = 0.08 + ((cx + 0.5 + (Math.random() - 0.5) * 0.7) / colsN) * 0.84;
      const ny = 0.1 + ((cy + 0.5 + (Math.random() - 0.5) * 0.6) / rowsN) * 0.78;
      const el = h('a', { class: 'float-img' + (appear ? ' appear' : ''), href: `#collection/${entry.id}`,
        style: `width:${U(entry.w || 300 + Math.random() * 180)};z-index:${1 + Math.floor(Math.random() * 10)}` },
      tintPic(entry.src, { ratio: entry.ratio || 4 / 3, label: `${entry.name} · ${entry.month}월`, eager: true }),
      h('span', { class: 'float-cap' }, `${entry.name} · ${entry.month}월의 상한 것`));
      field.append(el);
      const f = floatOf(el, nx, ny);
      f.entry = entry; f.cell = cell;
      used.add(cell);
      floats.push(f);
    }
    pool.forEach((e) => spawn(e, freeCell(), false));

    if (queue.length) {
      const timer = setInterval(() => {
        const cands = floats.filter((f) => f.entry && !f.hover && !f.el.classList.contains('leaving'));
        if (!cands.length) return;
        const f = cands[Math.floor(Math.random() * cands.length)];
        f.el.classList.add('leaving');
        setTimeout(() => {
          if (!alive) return;
          f.el.remove();
          floats.splice(floats.indexOf(f), 1);
          used.delete(f.cell);
          queue.push(f.entry);
          spawn(queue.shift(), freeCell(), true);
        }, 900);
      }, (C.swapEvery || 3.5) * 1000);
      cleanup.push(() => { alive = false; clearInterval(timer); });
    }

    if (C.overlay) {
      const ov = h('img', { class: 'c-overlay', src: C.overlay, alt: '' });
      ov.addEventListener('error', () => ov.remove());
      field.append(ov);
    }

    // 방명록 글 — 관람객이 직접 입력하기 전에는 보이지 않음
    const addText = (text, fresh) => {
      const el = h('div', { class: 'float-text' + (fresh ? ' fresh' : ''), style: `font-size:${U(18 + Math.random() * 10)}` }, text);
      field.append(el);
      floats.push(floatOf(el, 0.12 + Math.random() * 0.7, 0.12 + Math.random() * 0.62));
    };
    Guestbook.list().forEach((g) => addText(g.text));

    const page = h('section', { class: 'page collection' });
    const input = h('input', { class: 'gb-input', maxlength: G.maxLength, placeholder: G.placeholder, 'aria-label': G.buttonLabel });
    const pill = h('form', { class: 'gb-pill', onsubmit: (e) => {
      e.preventDefault();
      const t = input.value.trim();
      if (!t) return;
      Guestbook.add(t);
      addText(t, true);
      page.classList.add('revealed'); // 입력하는 순간 그동안 쌓인 글들도 함께 드러남
      input.value = '';
    } },
    h('button', { type: 'button', class: 'gb-open', onclick: () => { page.classList.add('gb'); setTimeout(() => input.focus(), 50); } }, G.buttonLabel),
    input);
    const back = h('a', { class: 'gb-back', href: '#collection', onclick: (e) => { e.preventDefault(); page.classList.remove('gb'); } }, arrow('left'));

    page.append(field, back, pill);
    cleanup.push(startFloat(field, floats));
    return page;
  }

  function thumb(e, label, current) {
    return h('a', { class: 'thumb' + (current ? ' is-current' : ''), href: `#collection/${e.id}` },
      h('div', { class: 'tint-wrap' }, tintPic(e.src, { ratio: 4 / 3, label: `${e.name} · ${e.month}월` })),
      h('span', { class: 'thumb-cap' }, label));
  }

  function entryDetail(id) {
    const all = allEntries();
    const it = all.find((x) => x.id === id);
    if (!it) return null;
    const mine = all.filter((e) => e.pid === it.pid).sort((a, b) => a.month - b.month);
    const idx = mine.indexOf(it);
    const prev = mine[(idx - 1 + mine.length) % mine.length];
    const next = mine[(idx + 1) % mine.length];
    const sameMonth = all.filter((e) => e.month === it.month && e.pid !== it.pid);
    const title = it.title ? lines(it.title) : [`${it.name}의`, h('br'), `${it.month}월의 상한 것`];

    const onKey = (e) => {
      if (e.key === 'ArrowLeft') location.hash = `#collection/${prev.id}`;
      if (e.key === 'ArrowRight') location.hash = `#collection/${next.id}`;
    };
    window.addEventListener('keydown', onKey);
    cleanup.push(() => window.removeEventListener('keydown', onKey));

    return cols('entry-detail',
      h('h1', { class: 'page-title' }, title),
      [pic(it.src, { ratio: it.ratio || 650 / 487, label: `${it.name} · ${it.month}월` }),
       h('p', { class: 'body-text entry-text' }, lines(it.text || '')),
       h('div', { class: 'entry-nav' },
         h('a', { href: `#collection/${prev.id}`, 'aria-label': '이전 달' }, arrow('left')),
         h('a', { href: `#collection/${next.id}`, 'aria-label': '다음 달' }, arrow('right')))],
      h('div', { class: 'entry-side' },
        h('section', { class: 'side-sec' },
          h('h2', { class: 'side-title' }, `${it.name}의 상한 것들`),
          h('div', { class: 'thumb-grid' }, mine.map((e) => thumb(e, `${e.month}월`, e === it)))),
        sameMonth.length ? h('section', { class: 'side-sec' },
          h('h2', { class: 'side-title' }, `다른 사람들의 ${it.month}월`),
          h('div', { class: 'thumb-grid' }, sameMonth.map((e) => thumb(e, e.name)))) : null));
  }

  /* ---------- 전시 크레딧 ---------- */
  // "@아이디" 를 인스타그램 링크로 바꿔줌
  function withHandles(text) {
    const out = [];
    let last = 0;
    String(text).replace(/@([A-Za-z0-9._]+[A-Za-z0-9_])/g, (m, id, i) => {
      out.push(text.slice(last, i));
      out.push(h('a', { class: 'handle', href: `https://www.instagram.com/${id}/`, target: '_blank', rel: 'noopener' }, m));
      last = i + m.length;
    });
    out.push(text.slice(last));
    return out;
  }

  function credits() {
    const C = S.credits;
    return cols('credits',
      h('h1', { class: 'page-title' }, C.title),
      [h('p', { class: 'credit-heading' }, C.heading),
       C.sections.map((sec) => h('section', { class: 'credit-sec' },
         h('h2', { class: 'credit-label' }, sec.label),
         sec.lines.map((l) => h('p', { class: 'credit-line' }, withHandles(l)))))],
      null);
  }

  /* ---------------- router ---------------- */
  const pages = {
    home: [home],
    preface: [preface],
    artists: [artists, artistDetail],
    works: [works, workDetail],
    collection: [collection, entryDetail],
    credits: [credits],
  };

  let prevName = null;
  function render() {
    const raw = location.hash.replace(/^#\/?/, '');
    let [name, id] = raw.split('/');
    if (!pages[name]) name = 'home';
    id = id ? decodeURIComponent(id) : '';

    cleanup.forEach((fn) => fn());
    cleanup = [];

    const [list, detail] = pages[name];
    const el = (id && detail ? detail(id) : list()) || list();
    const view = $('#view');
    view.replaceChildren(el);
    window.scrollTo(0, 0);

    document.body.className = `on-${name}${id ? ' is-detail' : ''}${name === 'home' ? ' is-home' : ''}`;
    document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === name));
    document.body.classList.remove('menu-open');
    // 다른 탭에 갔다가 메인으로 돌아오면 곰팡이·글씨색 초기화
    if (name === 'home' && prevName && prevName !== 'home') brush.reset();
    brush.enable(name === 'home');
    prevName = name;
  }

  window.addEventListener('hashchange', render);
  // 화면 폭이 휴대폰 ↔ 데스크톱 기준(820px)을 넘나들면 레이아웃을 다시 그림
  const mq = window.matchMedia('(max-width: 820px)');
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(() => render());
  render();
})();
