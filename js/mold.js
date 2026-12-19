/* 곰팡이 생성기 + 마우스 브러쉬 */
window.Mold = (() => {
  const rngOf = (seed) => {
    let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };

  function valueNoise(r, n) {
    const g = [];
    for (let i = 0; i < (n + 1) * (n + 1); i++) g.push(r());
    return (u, v) => {
      const x = u * n, y = v * n;
      const xi = Math.min(n - 1, Math.floor(x)), yi = Math.min(n - 1, Math.floor(y));
      const tx = x - xi, ty = y - yi;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[yi * (n + 1) + xi], b = g[yi * (n + 1) + xi + 1];
      const c = g[(yi + 1) * (n + 1) + xi], d = g[(yi + 1) * (n + 1) + xi + 1];
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }

  /* 하프톤 점으로 이루어진 곰팡이 모양 (실제 PNG가 없을 때 쓰는 임시 이미지)
     — 모든 모양이 중심에서 바깥으로 자연스럽게 사라지도록 해서 네모난 테두리가 생기지 않음 */
  function sprite(seed, color = '#6b7588', size = 360) {
    const r = rngOf(seed * 9973 + 7);
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d');

    const blobs = [];
    const n = 2 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = r() * 0.17;
      blobs.push({ x: 0.5 + Math.cos(a) * d, y: 0.5 + Math.sin(a) * d, rad: 0.08 + 0.13 * r(), w: 1 });
    }
    const holes = Math.floor(r() * 3);
    for (let i = 0; i < holes; i++) {
      const b = blobs[Math.floor(r() * n)];
      blobs.push({ x: b.x + (r() - 0.5) * b.rad * 0.6, y: b.y + (r() - 0.5) * b.rad * 0.6, rad: b.rad * (0.25 + 0.25 * r()), w: -1.8 });
    }
    const sats = Math.floor(r() * 8);
    for (let i = 0; i < sats; i++) {
      const b = blobs[Math.floor(r() * n)];
      const a = r() * Math.PI * 2, d = b.rad * (1.1 + r() * 0.8);
      blobs.push({ x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d, rad: 0.012 + 0.035 * r(), w: 1 });
    }

    const nz = valueNoise(r, 7), nz2 = valueNoise(r, 23);
    const step = Math.max(3, size / 90);
    const solidCore = r() < 0.6;
    g.fillStyle = color;
    g.beginPath();
    for (let y = step / 2; y < size; y += step) {
      for (let x = step / 2; x < size; x += step) {
        const u = x / size, v = y / size;
        let base = 0;
        for (const b of blobs) {
          const dx = u - b.x, dy = v - b.y;
          const d = (dx * dx + dy * dy) / (b.rad * b.rad);
          if (d < 1) { const t = 1 - d; base += b.w * t * t; }
          // 점점이 번지는 하프톤 가장자리
          if (b.w > 0 && b.rad > 0.05) {
            const d2 = d / 3.4;
            if (d2 < 1) { const t2 = 1 - d2; base += 0.2 * t2 * t2; }
          }
        }
        if (base <= 0.004) continue;
        // 바깥으로 갈수록 0이 되는 원형 감쇠 → 사각형 테두리 없음
        const rr = Math.hypot(u - 0.5, v - 0.5);
        const fall = Math.min(1, Math.max(0, (rr - 0.3) / 0.19));
        const k = Math.min(1, base * 3);
        const f = base * (1 - fall) + ((nz(u, v) - 0.5) * 0.45 + (nz2(u, v) - 0.5) * 0.22) * k * (1 - fall);
        if (f <= 0.03) {
          if (f > 0 && r() < 0.08) g.rect(x, y, 1, 1);
          continue;
        }
        if (r() < 0.14 * (1 - Math.min(1, f))) continue;
        const rad = solidCore && f > 0.5 ? step * 0.78 : step * (0.16 + 0.5 * Math.min(1, f * 1.6));
        g.moveTo(x + rad, y);
        g.arc(x, y, rad, 0, Math.PI * 2);
      }
    }
    g.fill();
    return cv;
  }

  /* 직접 넣은 PNG 가장자리도 부드럽게 사라지게 (네모로 잘린 PNG 대비) */
  function soften(img, inner = 0.62) {
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.translate(w / 2, h / 2);
    g.scale(w / 2, h / 2);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(inner, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(-1, -1, 2, 2);
    return c;
  }

  const urlCache = {};
  function spriteURL(seed, color) {
    const k = seed + color;
    return urlCache[k] || (urlCache[k] = sprite(seed, color, 300).toDataURL());
  }

  /* 기본 배경 텍스처 (images/bg 에 파일이 없을 때) */
  function background(paper = '#f4f4f2', stain = '#d8d8d5') {
    const W = 1600, H = 1000;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
    const r = rngOf(4242);
    for (let i = 0; i < 18; i++) {
      const sp = sprite(100 + i, stain, 420);
      const s = 260 + r() * 560;
      g.globalAlpha = 0.45 + r() * 0.35;
      g.drawImage(sp, r() * W - s / 2, r() * H - s / 2, s, s);
    }
    g.globalAlpha = 0.07;
    g.fillStyle = '#555';
    for (let i = 0; i < 14000; i++) g.fillRect(r() * W, r() * H, 1, 1);
    return c.toDataURL('image/jpeg', 0.88);
  }

  /* 마우스를 따라 곰팡이가 찍히는 브러쉬 */
  function createBrush({ canvas, live, sources = [], color = '#6b7588', minSize = 60, maxSize = 340,
                         spacingMin = 35, spacingMax = 110, fullCoverage = 0.9, softEdge = true, onProgress = () => {} }) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ctx = canvas.getContext('2d'), lctx = live.getContext('2d');
    let W = 0, H = 0, sprites = [], bag = [], stamps = [], active = [];
    let cover = 0, enabled = false, last = null, acc = 0, next = 50, raf = 0;

    Promise.all(sources.map((src) => new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    }))).then((imgs) => {
      const ok = imgs.filter(Boolean);
      sprites = ok.length ? ok.map((im) => (softEdge ? soften(im) : im)) : Array.from({ length: 8 }, (_, i) => sprite(i + 1, color, 380));
    });

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      for (const c of [canvas, live]) {
        c.width = W * dpr; c.height = H * dpr;
        c.style.width = W + 'px'; c.style.height = H + 'px';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function draw(c, s, k = 1, a = 1) {
      const sp = sprites[s.i % sprites.length];
      if (!sp) return;
      const sw = sp.naturalWidth || sp.width, sh = sp.naturalHeight || sp.height;
      const w = s.size * k, h = w * (sh / sw);
      c.save();
      c.globalAlpha = s.a * a;
      c.translate(s.x * W, s.y * H);
      c.rotate(s.rot);
      if (s.flip) c.scale(-1, 1);
      c.drawImage(sp, -w / 2, -h / 2, w, h);
      c.restore();
    }

    function redraw() {
      ctx.clearRect(0, 0, W, H);
      stamps.forEach((s) => draw(ctx, s));
    }

    function nextIndex() {
      if (!bag.length) {
        bag = [...Array(sprites.length).keys()];
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      return bag.pop();
    }

    function stamp(x, y) {
      if (!sprites.length) return;
      const t = Math.random();
      active.push({
        i: nextIndex(), x: x / W, y: y / H,
        size: (minSize + (maxSize - minSize) * t * t) * (W < 820 ? 0.55 : 1), // 휴대폰에선 작게
        rot: Math.random() * Math.PI * 2, flip: Math.random() < 0.5,
        a: 0.85 + Math.random() * 0.15,
        t0: performance.now(), dur: 380 + Math.random() * 360,
      });
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function tick(now) {
      lctx.clearRect(0, 0, W, H);
      active = active.filter((s) => {
        const t = Math.min(1, (now - s.t0) / s.dur);
        if (t >= 1) { draw(ctx, s); commit(s); return false; }
        const e = 1 - Math.pow(1 - t, 3);
        draw(lctx, s, 0.45 + 0.55 * e, e);
        return true;
      });
      raf = active.length ? requestAnimationFrame(tick) : 0;
    }

    function commit(s) {
      stamps.push(s);
      if (stamps.length > 4000) stamps.shift();
      cover += (s.size * s.size * 0.42) / (W * H);
      onProgress(Math.min(1, cover / fullCoverage));
    }

    function move(e) {
      if (!enabled) return;
      const x = e.clientX, y = e.clientY;
      if (last) {
        acc += Math.hypot(x - last.x, y - last.y);
        if (acc >= next) {
          acc = 0;
          next = spacingMin + Math.random() * (spacingMax - spacingMin);
          stamp(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 24);
        }
      }
      last = { x, y };
    }

    window.addEventListener('pointermove', move, { passive: true });
    // 휴대폰: 손가락으로 문지르면(스크롤 중에도) 곰팡이가 퍼지고, 톡 치면 하나가 핌
    window.addEventListener('touchstart', (e) => {
      if (!enabled || !e.touches[0]) return;
      const t = e.touches[0];
      last = { x: t.clientX, y: t.clientY };
      if (!(e.target.closest && e.target.closest('a, button, input'))) stamp(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      if (t) move({ clientX: t.clientX, clientY: t.clientY });
    }, { passive: true });
    window.addEventListener('resize', resize);
    resize();

    return {
      enable(v) { enabled = v; last = null; },
      reset() { stamps = []; active = []; cover = 0; redraw(); lctx.clearRect(0, 0, W, H); onProgress(0); },
    };
  }

  return { sprite, spriteURL, background, createBrush };
})();
