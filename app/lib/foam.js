// 비눗방울. 시안에서 확정한 움직임과 그리기를 그대로 옮긴 것으로, 화면 요소의 자리와 상태(class)만 읽는다.
// 목록: .q 하나에 거품 하나. 문제: .a(답) 하나에 거품 하나, 크기는 data-n(말한 AI 수)으로 정한다.
export class Foam {
  /** wall: 거품이 들어갈 칸. list: 퀴즈 목록이면 true, 문제 화면이면 false */
  constructor(wall, list) {
    this.wall = wall; this.list = list; this.top = 0; this.text = ''; this.tries = 0; this.people = false;
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.B = []; this.D = []; this.U = []; this.S = []; this.nText = 0; this.nTry = 0;
    this.ptr = { x: -9999, y: -9999, vx: 0, vy: 0 }; this.J = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 };
    this.cv = document.createElement('canvas'); this.cv.className = 'foam'; this.cv.setAttribute('aria-hidden', 'true');
    this.begin();
    this.cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.begin(); });
    this.onMove = (e) => this.poke(e, false);
    this.onDown = (e) => this.poke(e, true);
    this.onGone = () => { this.ptr.x = -9999; };
    this.onUp = (e) => { if (e.pointerType !== 'mouse') this.onGone(); };
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerdown', this.onDown, { passive: true });
    window.addEventListener('pointerup', this.onUp, { passive: true });
    window.addEventListener('pointercancel', this.onGone);
    document.addEventListener('pointerleave', this.onGone);
    // 휴대폰 키보드가 올라오면 남은 높이에 화면을 맞춘다
    this.onView = () => {
      const el = this.wall && this.wall.parentElement, v = window.visualViewport, h = v ? v.height : window.innerHeight;
      if (!el) return;
      const kb = !this.list && !!v && v.scale < 1.05 && window.innerHeight - h > 90;
      const quiz = !this.list;
      el.classList.toggle('short', quiz && h < 560);
      el.classList.toggle('kb', kb);
      el.style.top = kb ? v.offsetTop + 'px' : ''; el.style.height = kb ? h + 'px' : '';
    };
    this.onView();
    window.addEventListener('resize', this.onView);
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', this.onView); window.visualViewport.addEventListener('scroll', this.onView); }
    this.ro = new ResizeObserver(() => this.fill(false));
    this.key = list ? 'list' : 'quiz'; this.norm = null; this.later = false; this.S = []; this.tip = []; this.F = []; this.sig = '';
    wall.appendChild(this.cv); this.ro.observe(wall);
    this.fill(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.wall && this.fill(false));
    let last = 0;
    const loop = (t) => { this.raf = requestAnimationFrame(loop); const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t; this.step(dt, t / 1000); this.draw(t / 1000); };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.cv.remove();
    cancelAnimationFrame(this.raf);
    if (this.gl) this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (this.ro) this.ro.disconnect();
    window.removeEventListener('resize', this.onView);
    if (window.visualViewport) { window.visualViewport.removeEventListener('resize', this.onView); window.visualViewport.removeEventListener('scroll', this.onView); }
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onGone);
    document.removeEventListener('pointerleave', this.onGone);
  }
  names() { return this.wall ? [...this.wall.querySelectorAll(this.list ? '.q' : '.a')] : []; }
  /** 푼 퀴즈가 바뀌면 목록의 거품을 다시 놓는다 */
  again() { this.sig = ''; this.fill(false); }
  // 목록: 질문마다 거품 하나를 벌집처럼 어긋나게 놓는다
  field(grow) {
    const M = 150, wall = this.wall, cv = this.cv, W = wall.clientWidth, els = this.names();
    if (!W || !els.length) return;
    const sig = W + this.key;
    if (!grow && sig === this.sig) return;
    this.sig = sig;
    const cols = W >= 1400 ? 5 : W >= 900 ? 4 : W >= 620 ? 3 : 2, cell = W / cols, a0 = cell * 0.482, b0 = a0 * 0.86;
    const pos = [], star = els[0].classList.contains('big'), wide = cols >= 4, step = b0 * 1.76;
    let y0 = 12 + b0, left = els.length;
    if (star) {
      if (wide) {
        const far = Math.min(cols / 2 - 0.5, 1.62) * cell;
        pos.push([0, 12 + b0 + step / 2, cell * 1.02, b0 * 1.74]);
        [[-far, 0], [far, 0.12], [-far - cell * 0.3 * (cols - 4), 1.1], [far + cell * 0.3 * (cols - 4), 1.2]].slice(0, left - 1).forEach(([x, r]) => pos.push([x, y0 + r * step, a0, b0]));
        y0 += step * 2.16;
      } else { pos.push([0, 12 + b0 * 1.36, Math.min(W * 0.47, a0 * 1.86), b0 * 1.36]); y0 += b0 * 2.5; }
      left -= pos.length;
    }
    for (let r = star && !wide ? 0 : star ? 1 : 0; left > 0; r++, y0 += step) { const n = Math.min(left, r % 2 && els.length > 5 ? cols - 1 : cols); for (let c = 0; c < n; c++) pos.push([(c - (n - 1) / 2) * cell, y0, a0, b0]); left -= n; }
    const was = Object.fromEntries((grow ? [] : this.B || []).map((b) => [b.key, b])), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.full = Math.max(...pos.map((o) => o[1] + o[3])) + 16;
    wall.style.height = this.full + 'px';
    this.W = W + M * 2; this.H = Math.min(this.full + M * 2, window.innerHeight + 700); this.dpr = dpr; this.top = 0;
    cv.style.width = this.W + 'px'; cv.style.height = this.H + 'px'; cv.style.top = -M + 'px';
    cv.width = Math.round(this.W * dpr); cv.height = Math.round(this.H * dpr);
    const big = [], small = [];
    pos.forEach(([px, py, ha, hb], i) => {
      const el = els[i], key = el.dataset.k; let seed = 17; for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; rnd();
      const z = ha > a0 ? 1 : 0.88 + rnd() * 0.15, x = W / 2 + px + (ha > a0 ? 0 : (rnd() - 0.5) * cell * 0.05), y = py + (ha > a0 ? 0 : (rnd() - 0.5) * b0 * 0.12);
      el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = ha * 2 + 'px'; el.style.height = hb * 2 + 'px'; el.style.transform = 'translate(-50%,-50%)';
      if (el.classList.contains('did')) return;
      const o = was[key], b = { w: i, key, el, hx: x + M, hy: y + M, x: x + M, y: y + M, vx: 0, vy: 0, a0: 0, a: 0, va: 0, hw: ha * z, hh: hb * z, s: rnd(), g: this.calm || o ? 1 : -Math.min(i, 14) * 0.05, k: 0, wait: -1, wob: 0, wv: 0 };
      if (o && !this.calm) { b.x = o.x; b.y = o.y; b.wv = 1; }
      big.push(b);
      for (let m = 0; m < 5; m++) {
        const u = (m + rnd()) / 5 * 6.283, q = b.hh * (0.04 + Math.pow(rnd(), 3) * 0.16), ox = Math.cos(u) * b.hw, oy = Math.sin(u) * b.hh;
        small.push({ w: i, p: b, ox, oy, x: b.x + ox, y: b.y + oy, vx: 0, vy: 0, r: q, s: rnd(), g: this.calm ? 1 : b.g - 0.2, k: 0, wait: -1 });
      }
    });
    this.B = big; this.F = small; this.seen = null;
  }
  // 목록이 길어도 보이는 높이만 그린다
  pan() {
    const a = 150 - this.wall.getBoundingClientRect().top, h = window.innerHeight, full = this.full + 300;
    if (this.H >= full || (a - 120 >= this.top && a + h + 120 <= this.top + this.H)) return;
    const t = Math.round(Math.max(0, Math.min(full - this.H, a - (this.H - h) / 2)));
    if (t !== this.top) { this.top = t; this.cv.style.top = t - 150 + 'px'; }
  }
  /** 누른 거품을 터뜨리고 나서 go를 부른다 */
  pick(key, go) {
    if (this.going) return;
    const b = this.B.find((o) => o.key === key);
    if (!b || this.calm) { go(); return; }
    this.going = true; b.wait = 0; b.el.classList.add('gone');
    this.F.forEach((f) => { if (f.p === b) f.wait = Math.random() * 0.12; });
    setTimeout(go, 430);
  }
  open(el) { const w = el.querySelector('.w'); return !!w && (w.classList.contains('hit') || w.classList.contains('on')); }

  // 답마다 둥근 자리를 정한다. 크기는 말한 AI 수로, 글자는 그 안에 한 줄이나 두 줄로 맞춘다
  plan(els, W, H) {
    const SIZE = { 6: 1.08, 5: 1, 4: 0.88, 3: 0.78, 2: 0.67, 1: 0.55 };
    const it = els.map((el, i) => {
      const ws = [...el.querySelectorAll('.w')], fs = parseFloat(getComputedStyle(ws[0]).fontSize), u = ws.map((w) => w.offsetWidth / fs + 0.07);
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      let line = sum(u), rows = 1;
      if (line > 3.4) for (let c = 1; c < u.length; c++) { const m = Math.max(sum(u.slice(0, c)), sum(u.slice(c))); if (m < line) { line = m; rows = 2; } }
      const n = +el.dataset.n;
      return { size: SIZE[n] || 0.5, line, rows, asp: Math.min(1.42, Math.max(1.06, 0.8 + line * (rows === 1 ? 0.13 : 0.11))) + (i % 3) * 0.03 };
    });
    const area = it.reduce((a, b) => a + b.size * b.size * b.asp * 0.785, 0);
    let best = null;
    for (let d = Math.min(H * 0.58, 330); d > 40 && !best; d *= 0.965) {
      const w = Math.min(W, Math.max(d * 1.6, area * d * d / 0.7 / H));
      for (let sd = this.norm ? 0 : 1; sd <= (this.norm ? 0 : 7); sd++) {
        let z = sd * 7919; const rnd = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
        const q = it.map((o, i) => sd === 0 ? { x: this.norm[i].x * w, y: this.norm[i].y * H, a: o.size * d * o.asp / 2, b: o.size * d / 2 } : ({ x: ((i * 0.618 + sd * 0.17) % 1) * w, y: rnd() * H, a: o.size * d * o.asp / 2, b: o.size * d / 2 }));
        let over = 1;
        for (let n = 0; n < 260; n++) {
          over = 0;
          for (let i = 0; i < q.length; i++) for (let m = i + 1; m < q.length; m++) {
            const A = q[i], B = q[m], sx = A.a + B.a, sy = A.b + B.b, dx = (B.x - A.x) / sx, dy = (B.y - A.y) / sy, l = Math.hypot(dx, dy) || 0.01;
            if (l < 0.985) { const f = (0.985 - l) * 0.5; over = Math.max(over, 0.985 - l); A.x -= dx / l * f * sx; B.x += dx / l * f * sx; A.y -= dy / l * f * sy; B.y += dy / l * f * sy; }
          }
          for (const A of q) { A.x += (w / 2 - A.x) * 0.004; A.y += (H / 2 - A.y) * 0.004; A.x = Math.max(A.a, Math.min(w - A.a, A.x)); A.y = Math.max(A.b, Math.min(H - A.b, A.y)); }
        }
        if (over < 0.03) { best = q; break; }
      }
    }
    if (!best) return null;
    const bw = Math.max(...best.map((o) => o.x + o.a)), bh = Math.max(...best.map((o) => o.y + o.b));
    if (!this.norm) this.norm = best.map((o) => ({ x: o.x / bw, y: o.y / bh }));
    const x0 = Math.min(...best.map((o) => o.x - o.a)), x1 = Math.max(...best.map((o) => o.x + o.a)), y0 = Math.min(...best.map((o) => o.y - o.b)), y1 = Math.max(...best.map((o) => o.y + o.b));
    return best.map((o, i) => ({ x: o.x + W / 2 - (x0 + x1) / 2, y: o.y + H / 2 - (y0 + y1) / 2, a: o.a, b: o.b, rows: it[i].rows, line: it[i].line, fs: Math.min(o.b * (it[i].rows === 1 ? 0.78 : 0.62), o.a * 1.56 / it[i].line) }));
  }
  // 거품이 다 터진 뒤에는 글자와 그 아래 'AI n개'가 서로 겹치지 않게 네모로 다시 민다
  spread(at, W, H) {
    for (const low of [16, 14.5, 13]) for (let k = 1.2; k > 0.5; k *= 0.95) {
      const q = at.map((o) => { const fs = Math.max(low, o.fs * k), up = o.rows * fs * 0.55 + 3; return { ...o, fs, w: Math.max(o.line * fs / 2 + 7, this.people ? 58 : 0), up, dn: up + fs * 0.05 + 24 }; });
      if (q.some((o) => o.w * 2 > W)) continue;
      for (let n = 0; n < 400; n++) {
        let hit = false;
        for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
          const A = q[i], B = q[j], x = A.w + B.w - Math.abs(A.x - B.x), y = Math.min(A.y + A.dn, B.y + B.dn) - Math.max(A.y - A.up, B.y - B.up);
          if (x <= 0.5 || y <= 0.5) continue;
          hit = true;
          if (x < y) { const d = (A.x < B.x ? -1 : 1) * x * 0.3; A.x += d; B.x -= d; } else { const d = (A.y < B.y ? -1 : 1) * y * 0.3; A.y += d; B.y -= d; }
        }
        for (const o of q) { o.x = Math.max(o.w, Math.min(W - o.w, o.x)); o.y = Math.max(o.up, Math.min(H + 12 - o.dn, o.y)); }
        if (!hit) return q;
      }
    }
    return at;
  }
  fill(grow) {
    const M = 150, wall = this.wall, cv = this.cv;
    if (!wall || !cv) return;
    if (this.list) { this.field(grow); return; }
    if (!grow && this.B.some((b) => b.wait >= 0 || b.k > 0)) { this.later = true; return; }
    const W = wall.clientWidth, H = wall.clientHeight, els = this.names();
    if (!W || !H || !els.length) return;
    let at = this.plan(els, W, H);
    if (!at) return;
    if (els.every((el) => this.open(el))) at = this.spread(at, W, H);
    const was = grow ? {} : Object.fromEntries(this.B.map((b) => [b.w, [b.x - this.W / 2, b.y - this.H / 2, b.vx, b.vy]]));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = W + M * 2; this.H = H + M * 2; this.dpr = dpr;
    this.top = 0; cv.style.top = -M + 'px';
    cv.style.width = this.W + 'px'; cv.style.height = this.H + 'px';
    cv.width = Math.round(this.W * dpr); cv.height = Math.round(this.H * dpr);
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const big = [], small = [];
    els.forEach((el, w) => {
      const o = at[w];
      el.style.setProperty('--fs', o.fs + 'px'); el.style.left = o.x + 'px'; el.style.top = o.y + 'px'; el.style.width = Math.ceil(o.line * o.fs + 3) + 'px';
      const shown = this.open(el), s = rnd(), x = o.x + M, y = o.y + M, hw = o.a, hh = o.b;
      const b = { w, hx: x, hy: y, x, y, vx: 0, vy: 0, a0: 0, a: 0, va: 0, hw, hh, s, g: grow && !this.calm ? -w * 0.07 : 1, k: 0, wait: -1, wob: 0, wv: 0 };
      if (was[w] && !this.calm) { b.x = was[w][0] + this.W / 2; b.y = was[w][1] + this.H / 2; b.vx = was[w][2]; b.vy = was[w][3]; b.wv = 1.2; }
      const n = 4 + Math.round(hh / 22);
      for (let j = 0; j < n; j++) {
        const u = (j + rnd() * 0.9) / n * 6.283, q = hh * (0.05 + Math.pow(rnd(), 3) * 0.26), ox = Math.cos(u) * (hw + q * 0.1), oy = Math.sin(u) * (hh + q * 0.1), ss = rnd();
        if (!shown) small.push({ w, p: b, ox, oy, x: b.x + ox, y: b.y + oy, vx: 0, vy: 0, r: q, s: ss, g: grow && !this.calm ? b.g - ss * 0.3 : 1, k: 0, wait: -1 });
      }
      if (!shown) big.push(b);
    });
    this.B = big; this.F = small;
    this.seen = els.map((el) => this.open(el));
  }

  // 적는 동안 입력칸에서 작은 방울이 오르고, 답을 내면 방울 하나가 날아가 그 답에 부딪힌다
  sync(text, tries) {
    if (this.list || !this.seen) return;
    const st = { text, tries: { length: tries } }, els = this.names(), has = (el, c) => !!el.querySelector('.w.' + c);
    const now = els.map((el) => this.open(el)), tip = els.map((el) => has(el, 'tip'));
    const old = this.tip || [], typed = st.text.length > this.nText, sent = st.tries.length > this.nTry;
    this.nText = st.text.length; this.nTry = st.tries.length; this.tip = tip;
    const inp = this.wall.parentElement.querySelector('.pill input');
    if (inp) { const a = inp.getBoundingClientRect(), o = this.cv.getBoundingClientRect(); this.from = { x: a.left + a.width / 2 + 32 - o.left, y: a.top - o.top + 6, half: a.width / 2 - 40 }; }
    if (now.some((v, i) => !v && this.seen[i])) { this.S = []; this.U = []; this.fill(true); return; }
    const p = this.from;
    if (typed && p && !this.calm) this.rise(p.x + Math.min(p.half, st.text.length * 9), p.y);
    let lead = 0;
    if (sent && p && !this.calm) {
      const b = this.B.find((q) => (now[q.w] && !this.seen[q.w] && has(els[q.w], 'hit')) || (tip[q.w] && !old[q.w]));
      this.S.push({ x0: p.x, y0: p.y, x1: b ? b.hx : this.W / 2, y1: b ? b.hy + b.hh * 0.6 : 90, x: p.x, y: p.y, t: 0, r: 21, s: Math.random() });
      lead = 0.36;
    }
    let order = 0;
    now.forEach((v, i) => {
      if (!v || this.seen[i]) return;
      const d = this.calm ? 0 : (has(els[i], 'hit') ? lead : 0) + order * 0.07;
      this.B.forEach((b) => { if (b.w === i) b.wait = d; });
      this.F.forEach((b) => { if (b.w === i) b.wait = d + (this.calm ? 0 : Math.abs(b.ox) / b.p.hw * 0.26); });
      order++;
    });
    this.seen = now;
  }
  rise(x, y) { this.U.push({ x: x + (Math.random() - 0.5) * 14, y, vx: (Math.random() - 0.5) * 30, vy: -70 - Math.random() * 70, r: 4 + Math.random() * 7, s: Math.random(), life: 0.9 + Math.random() * 0.6 }); }

  // 길쭉한 몸통에서 (x, y)에 가장 가까운 점
  near(b, x, y) {
    const c = Math.cos(b.a), s = Math.sin(b.a), l = Math.max(-(b.hw - b.hh), Math.min(b.hw - b.hh, (x - b.x) * c + (y - b.y) * s));
    const px = b.x + c * l, py = b.y + s * l, dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1;
    return { l, d, nx: dx / d, ny: dy / d };
  }
  hit(x, y, reach, power) {
    this.B.forEach((b) => {
      const q = this.near(b, x, y), R = b.hh + reach;
      if (q.d > R) return;
      const f = (1 - q.d / R) * power;
      b.vx += q.nx * f; b.vy += q.ny * f; b.va += (q.l / b.hw) * q.ny * f * 0.006; b.wv += f * 0.008;
    });
    this.F.forEach((b) => { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1, R = b.r + reach; if (d < R) { const f = (1 - d / R) * power; b.vx += (dx / d) * f; b.vy += (dy / d) * f; } });
  }
  poke(e, down) {
    if (!this.cv) return;
    const o = this.cv.getBoundingClientRect(), p = this.ptr, J = this.J, x = e.clientX - o.left, y = e.clientY - o.top + this.top;
    if (p.x > -9000) { p.vx = x - p.x; p.vy = y - p.y; } else { J.x = x; J.y = y; J.a = 0; }
    p.x = x; p.y = y;
    if (!down || !this.F) return;
    this.hit(x, y, 90, 420); J.va += 420;
    this.F.forEach((b) => { if (Math.hypot(b.x - x, b.y - y) < b.r + 26 && b.k === 0 && b.wait < 0) { b.k = 0.001; b.back = 1.4 + b.s; } });
  }

  step(dt, t) {
    if (!this.F) return;
    const list = this.list;
    if (list && this.wall && this.full) this.pan();
    const p = this.ptr, J = this.J, calm = this.calm, live = p.x > -9000 && !calm;
    p.vx *= 0.86; p.vy *= 0.86;
    if (live) { J.vx += ((p.x - J.x) * 260 - J.vx * 19) * dt; J.vy += ((p.y - J.y) * 260 - J.vy * 19) * dt; J.x += J.vx * dt; J.y += J.vy * dt; }
    J.va += (((live ? 26 : 0) - J.a) * 190 - J.va * 9) * dt; J.a = Math.max(-10, Math.min(46, J.a + J.va * dt));
    for (const b of this.B) {
      if (b.wait >= 0) { b.wait -= dt; if (b.wait <= 0) { b.wait = -1; b.k = 0.001; if (!calm) this.hit(b.x, b.y, 70, 200); } }
      if (b.k > 0) {
        b.k += dt / 0.34;
        if (!calm && b.k < 0.95) for (let n = 0; n < 3; n++) this.drip(b, b.k);
      }
      if (b.g < 1) b.g = Math.min(1, b.g + dt * 1.9);
      if (calm) continue;
      const tx = b.hx + Math.sin(t * 0.6 + b.s * 40) * 5, ty = b.hy + Math.cos(t * 0.8 + b.s * 60) * 6;
      let ax = (tx - b.x) * 46, ay = (ty - b.y) * 46, aa = (b.a0 + Math.sin(t * 0.5 + b.s * 30) * 0.018 - b.a) * 50;
      const q = this.near(b, p.x, p.y), R = b.hh + 34;
      if (q.d < R) { const f = 1 - q.d / R; ax += q.nx * f * 2300 + p.vx * f * 60; ay += q.ny * f * 2300 + p.vy * f * 60; aa += (q.l / b.hw) * (q.ny * f * 2300 + p.vy * f * 60) * 0.0065; b.wv += f * 7 * dt; }
      const z = Math.exp(-4.4 * dt);
      b.vx = (b.vx + ax * dt) * z; b.vy = (b.vy + ay * dt) * z; b.va = (b.va + aa * dt) * z;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      const ox = b.x - b.hx, oy = b.y - b.hy, od = Math.hypot(ox, oy), mx = b.hh * 0.8;
      if (od > mx) { b.x = b.hx + (ox / od) * mx; b.y = b.hy + (oy / od) * mx; b.vx *= 0.6; b.vy *= 0.6; }
      b.wv = (b.wv - b.wob * 170 * dt) * Math.exp(-3 * dt); b.wob = Math.max(-0.1, Math.min(0.1, b.wob + b.wv * dt));
    }
    for (const b of this.F) {
      if (b.wait >= 0) { b.wait -= dt; if (b.wait <= 0) { b.wait = -1; b.k = 0.001; b.gone = true; } }
      if (b.k > 0) { b.k += dt / 0.2; if (b.k >= 1 && !b.gone) { b.back -= dt; b.k = 1; if (b.back < 0) { b.k = 0; b.g = 0; } } }
      if (b.g < 1) b.g = Math.min(1, b.g + dt * 2.4);
      if (calm) continue;
      const P = b.p, r = P.a - P.a0, tx = P.x + b.ox - b.oy * r, ty = P.y + b.oy + b.ox * r;
      let ax = (tx - b.x) * 90, ay = (ty - b.y) * 90;
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, R = b.r + 44;
      if (d < R) { const f = 1 - d / R; ax += (dx / d) * f * 4200; ay += (dy / d) * f * 4200; }
      const z = Math.exp(-5.4 * dt);
      b.vx = (b.vx + ax * dt) * z; b.vy = (b.vy + ay * dt) * z; b.x += b.vx * dt; b.y += b.vy * dt;
    }
    if (!calm) for (let i = 0; i < this.B.length; i++) for (let m = i + 1; m < this.B.length; m++) {
      const a = this.B[i], b = this.B[m], sx = a.hw + b.hw, sy = a.hh + b.hh, dx = (b.x - a.x) / sx, dy = (b.y - a.y) / sy, l = Math.hypot(dx, dy) || 1;
      const rest = Math.min(0.97, Math.hypot((b.hx - a.hx) / sx, (b.hy - a.hy) / sy) * 0.97);
      if (l < rest && a.k === 0 && b.k === 0) { const f = (rest - l) * 2600 * dt; a.vx -= dx / l * f; a.vy -= dy / l * f; b.vx += dx / l * f; b.vy += dy / l * f; a.wv += f * 0.004; b.wv += f * 0.004; }
    }
    this.B = this.B.filter((b) => b.k < 1); this.F = this.F.filter((b) => !(b.gone && b.k >= 1));
    if (this.later && !this.B.some((b) => b.wait >= 0 || b.k > 0)) { this.later = false; this.fill(false); }
    for (const d of this.D) { d.vy += 520 * dt; d.vx *= 0.985; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt * 1.7; }
    this.D = this.D.filter((d) => d.life > 0);
    for (const u of this.U) { u.vx += Math.sin(t * 5 + u.s * 20) * 60 * dt; u.x += u.vx * dt; u.y += u.vy * dt; u.life -= dt; }
    this.U = this.U.filter((u) => u.life > 0);
    for (const s of this.S) {
      s.t = Math.min(1, s.t + dt / 0.36);
      const e = s.t * s.t * (3 - 2 * s.t);
      s.x = s.x0 + (s.x1 - s.x0) * e + Math.sin(s.t * 3.14) * 26 * (s.s - 0.5); s.y = s.y0 + (s.y1 - s.y0) * e;
      if (s.t >= 1) { this.hit(s.x, s.y, 80, 340); for (let i = 0; i < 14; i++) this.drop(s.x, s.y, (i / 14) * 6.283, 1.6 + Math.random() * 2.2); }
    }
    this.S = this.S.filter((s) => s.t < 1);
    if (list && !calm) for (const b of this.B) if (b.y > this.top - 200 && b.y < this.top + this.H + 200) b.el.style.transform = `translate(-50%,-50%) translate(${(b.x - b.hx).toFixed(1)}px,${(b.y - b.hy).toFixed(1)}px)`;
  }
  drop(x, y, a, r) { const v = 80 + Math.random() * 200; this.D.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, r, s: Math.random(), life: 0.7 + Math.random() * 0.5 }); }
  drip(b, k) { const a = Math.random() * 6.283; this.drop(b.x + Math.cos(a) * b.hw * k, b.y + Math.sin(a) * b.hh * k, a, b.hh * (0.02 + Math.random() * 0.05)); }

  begin() {
    const gl = this.cv && this.cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) { this.c2 = this.cv && this.cv.getContext('2d'); return; }
    const VS = `attribute vec4 a;attribute vec4 b;attribute vec4 c;uniform vec3 V;varying vec2 w;varying vec2 p;varying vec4 q;varying vec4 v;
void main(){w=a.xy;p=a.zw;q=b;v=c;gl_Position=vec4(a.x/V.x*2.-1.,1.-a.y/V.y*2.,0.,1.);}`;
    const FS = `precision highp float;varying vec2 w;varying vec2 p;varying vec4 q;varying vec4 v;uniform float T;uniform vec3 V;uniform vec4 J;
float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
void main(){
float S=v.x,K=v.y,B=v.z,H=q.y;
vec2 e=w-J.xy;float jd=length(e);
vec2 m=e/max(jd,1.)*J.z*exp(-jd*jd/(J.w*J.w))*mix(smoothstep(0.,24.,jd),1.,smoothstep(.62,.88,length(p/q.xy)))*B;
vec2 P=p-vec2(m.x*q.z+m.y*q.w,-m.x*q.w+m.y*q.z);
float X=P.x/H;
vec2 u=P/q.xy;float g0=atan(u.y,u.x);
u/=1.+B*(.045*sin(2.*g0+S*21.+T*.45)+.036*sin(3.*g0+S*43.-T*.5)+.014*sin(5.*g0+S*9.+T*.8)-.035);
float d=length(u),a=atan(u.y,u.x);
float aa=1.5/max(H*V.z,2.);float k=1.-smoothstep(1.-aa,1.,d);
if(k<=0.)discard;
float z=sqrt(max(0.,1.-d*d)),f=pow(1.-z,2.1);
float th=.55+.62*u.y+.30*sin(X*1.7+T*.55+S*6.3)+.22*sin(u.y*4.4-X*1.5-T*.4+S*17.)+.10*sin(X*5.+u.y*5.+T*.7);
th*=1.+.9*(1.-z);
vec3 film=.5+.5*cos(6.283*(th*vec3(1.,1.22,1.48)+vec3(.02,.36,.62)+S*.35));
vec3 c=mix(vec3(1.),film,.30+.50*f);
float al=.17+.70*f+.10*(1.-abs(film.g-film.r));
if(B<.5){al=.45+.5*f;c=mix(vec3(1.),film,.12+.4*f);}
float rim=smoothstep(1.-aa*3.2,1.-aa,d);c=mix(c,vec3(.13,.33,.56),rim*.55);al=mix(al,.9,rim*.7);
float o=abs(a+2.25),w1=(1.-smoothstep(.36,.46,o))*smoothstep(.62,.68,d)*(1.-smoothstep(.82,.88,d));
w1*=1.-.75*(1.-smoothstep(0.,.045,o));
float w2=(1.-smoothstep(.34,.60,abs(a-.86)))*smoothstep(.76,.82,d)*(1.-smoothstep(.88,.94,d))*.65;
float hi=clamp(w1*.95+w2,0.,1.);
c=mix(c,vec3(1.),hi);al=max(al,hi);
if(K>0.){float r=h(vec2(floor(a*5.),floor(S*90.)));float g=length(P/q.xy)+.14*r+.05*sin(a*7.+S*30.)-K*1.35;if(g<0.)discard;float t=1.-smoothstep(0.,.10,g);c=mix(c,vec3(1.),t);al=max(al,t*.95);}
al*=k;gl_FragColor=vec4(c*al,al);}`;
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const P = gl.createProgram(); gl.attachShader(P, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(P, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    ['a', 'b', 'c'].forEach((n, i) => { const l = gl.getAttribLocation(P, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.gl = gl; this.u = {}; ['V', 'T', 'J'].forEach((n) => { this.u[n] = gl.getUniformLocation(P, n); });
  }
  draw(t) {
    if (!this.W || !this.F || this.lost) return;
    const ease = (g) => { if (g <= 0) return 0; const u = 1 - g; return 1 - u * u * u + Math.sin(g * 3.14) * 0.12; };
    const L = [];
    for (const b of this.B) { const g = ease(b.g); if (g > 0.02) L.push([b.x, b.y, Math.max(b.hh * g, b.hw * g) * (1 + b.wob * 0.6), b.hh * g * (1 - b.wob), b.a, b.s, b.k, 1]); }
    for (const b of this.F) { const r = b.r * ease(b.g) * (1 + b.k * 0.3) * (b.k > 0.6 ? 0 : 1); if (r > 0.4) L.push([b.x, b.y, r, r, 0, b.s, 0, 0]); }
    const dot = (x, y, r, s) => L.push([x, y, r, r, 0, s, 0, 0]);
    for (const d of this.D) dot(d.x, d.y, d.r * Math.min(1, d.life * 2), d.s);
    for (const u of this.U) dot(u.x, u.y, u.r * Math.min(1, u.life * 4), u.s);
    for (const s of this.S) { const r = s.r * Math.min(1, 0.35 + s.t * 3); L.push([s.x, s.y, r, r, 0, s.s, 0, 1]); }
    if (this.top || this.H < this.full) for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o[1] -= this.top; if (o[1] < -o[3] - 60 || o[1] > this.H + o[3] + 60) L.splice(i, 1); }
    const gl = this.gl;
    if (!gl) {
      const c = this.c2; if (!c) return;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.W, this.H); c.fillStyle = 'rgba(255,255,255,.5)'; c.strokeStyle = 'rgba(33,84,143,.7)';
      for (const [x, y, hw, hh, a] of L) { c.beginPath(); c.ellipse(x, y, hw, hh, a, 0, 6.283); c.fill(); c.stroke(); }
      return;
    }
    const A = new Float32Array(L.length * 72); let i = 0;
    for (const [x, y, hw, hh, a, s, k, big] of L) {
      const c = Math.cos(a), n = Math.sin(a), e = big ? 50 : 1;
      for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) {
        const lx = cx * (hw + e), ly = cy * (hh + e);
        A.set([x + lx * c - ly * n, y + lx * n + ly * c, lx, ly, hw, hh, c, n, s, k, big, 0], i); i += 12;
      }
    }
    const J = this.J;
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(this.u.V, this.W, this.H, this.dpr); gl.uniform1f(this.u.T, this.calm ? 0 : t); gl.uniform4f(this.u.J, J.x, J.y - this.top, J.a, 58);
    gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, L.length * 6);
  }
}
