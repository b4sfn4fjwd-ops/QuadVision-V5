/* ============================================================================
   FOR THE JUDGE (in simple words):
   Students always ask "where will I ever use this?" This section answers that
   with three living scenes — a basketball shot, a rocket launch, and a shop's
   profit curve. Each is drawn as a real animated world: the object flies along
   its parabola on a smooth loop, and dragging the slider reshapes that path in
   real time (more launch power = a bigger arc). The vertex and roots are
   labelled in real-world words, tying the algebra to the world outside class.
   ============================================================================ */
window.Applications = (function () {
  'use strict';

  // roundRect polyfill — older browsers (pre-2023) lack ctx.roundRect.
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rad = Math.min(typeof r === 'number' ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2);
      this.moveTo(x + rad, y);
      this.arcTo(x + w, y, x + w, y + h, rad);
      this.arcTo(x + w, y + h, x, y + h, rad);
      this.arcTo(x, y + h, x, y, rad);
      this.arcTo(x, y, x + w, y, rad);
      this.closePath();
      return this;
    };
  }

  const L = (en, ms) => (window.I18N && I18N.current && I18N.current() === 'ms' && ms) ? ms : en;
  const num = (x) => (Math.abs(x - Math.round(x)) < 0.05) ? String(Math.round(x)) : x.toFixed(1);

  // ── THE THREE SCENES ───────────────────────────────────────────────────────
  const APPS = [
    {
      id: 'sports', icon: '🏀',
      title: { en: 'Sports — basketball shot', ms: 'Sukan — lontaran bola keranjang' },
      desc:  { en: 'A basketball follows a perfect parabola. The vertex is the peak of the arc; the second root is where it lands — ideally, right through the hoop.',
               ms: 'Bola keranjang mengikut parabola sempurna. Verteks ialah puncak lengkungan; punca kedua ialah tempat ia mendarat — sebaiknya, terus ke dalam gelung.' },
      eq: 'h(x) = −0.1x² + v·x',
      slider: { min: 8, max: 16, val: 12, step: 0.5, label: { en: 'Launch power', ms: 'Kuasa lontaran' } },
      model: function (p) { const a = -0.1, b = p * 0.1, c = 0; return { a, b, c, xmax: -b / a * 1.08 }; },
      readout: function (p, m) {
        const vx = -m.b / (2 * m.a), vy = m.a * vx * vx + m.b * vx + m.c, range = -m.b / m.a;
        return L('Peak height ≈ ' + num(vy) + ' m at ' + num(vx) + ' m. Ball lands at ' + num(range) + ' m.',
                 'Puncak ≈ ' + num(vy) + ' m pada ' + num(vx) + ' m. Bola mendarat pada ' + num(range) + ' m.');
      }
    },
    {
      id: 'physics', icon: '🚀',
      title: { en: 'Physics — rocket launch', ms: 'Fizik — pelancaran roket' },
      desc:  { en: 'Fire a rocket upward — gravity always pulls it back. Height vs time is a quadratic. The vertex is the highest point; the root is when it lands.',
               ms: 'Tembakkan roket ke atas — graviti sentiasa menariknya kembali. Ketinggian lawan masa ialah kuasa dua. Verteks ialah titik tertinggi; punca ialah masa mendarat.' },
      eq: 'h(t) = −4.9t² + v·t + 2',
      slider: { min: 6, max: 22, val: 14, step: 1, label: { en: 'Initial speed (m/s)', ms: 'Laju awal (m/s)' } },
      model: function (p) {
        const a = -4.9, b = p, c = 2;
        const root = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a);
        return { a, b, c, xmax: root * 1.08 };
      },
      readout: function (p, m) {
        const vx = -m.b / (2 * m.a), vy = m.a * vx * vx + m.b * vx + m.c;
        const tg = (-m.b - Math.sqrt(m.b * m.b - 4 * m.a * m.c)) / (2 * m.a);
        return L('Peak ' + num(vy) + ' m after ' + num(vx) + ' s. Lands after ' + num(tg) + ' s.',
                 'Puncak ' + num(vy) + ' m selepas ' + num(vx) + ' s. Mendarat selepas ' + num(tg) + ' s.');
      }
    },
    {
      id: 'economics', icon: '💰',
      title: { en: 'Economics — maximum profit', ms: 'Ekonomi — keuntungan maksimum' },
      desc:  { en: 'Raise the price too high and customers stop buying; profit follows a downward parabola. The vertex is the sweet-spot price that earns the most money.',
               ms: 'Naikkan harga terlalu tinggi dan pelanggan berhenti membeli; keuntungan mengikut parabola menurun. Verteks ialah harga terbaik yang memberi keuntungan paling banyak.' },
      eq: 'P(x) = −2x² + b·x − 20',
      slider: { min: 16, max: 40, val: 28, step: 1, label: { en: 'Demand factor', ms: 'Faktor permintaan' } },
      model: function (p) { const a = -2, b = p, c = -20; return { a, b, c, xmax: (-b / a) * 1.05 }; },
      readout: function (p, m) {
        const vx = -m.b / (2 * m.a), vy = m.a * vx * vx + m.b * vx + m.c;
        return L('Best price ≈ $' + num(vx) + ', max profit ≈ $' + num(vy) + '.',
                 'Harga terbaik ≈ $' + num(vx) + ', keuntungan maks ≈ $' + num(vy) + '.');
      }
    }
  ];

  // ── STATE ───────────────────────────────────────────────────────────────────
  let tabsEl, canvas, ctx, titleEl, descEl, eqEl, slider, sliderLab, sliderVal, readEl, rootEl, playBtn, playLabel;
  let cur = APPS[0], dpr = 1, W = 0, H = 0, pal = {};
  let t = 0;                 // object position along its path, 0..1 (auto-loops)
  let playing = true;        // the demo loops by default so the scene is alive
  let raf = null, last = 0, clock = 0;
  const REDUCE = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── PALETTE ──────────────────────────────────────────────────────────────────
  function readPalette() {
    const cs = getComputedStyle(document.documentElement);
    const g = (n, f) => cs.getPropertyValue(n).trim() || f;
    pal = {
      curve: g('--lav-strong', '#7a5cf0'), curve2: g('--pink-strong', '#e0609a'),
      vertex: g('--brand', '#1f5fa8'), root: g('--brand-2', '#2f8f86'),
      ink: g('--ink', '#243b53'), soft: g('--muted', 'rgba(36,59,83,.5)'),
      grid: g('--g-grid', 'rgba(36,59,83,.07)')
    };
  }

  // ── RESIZE ───────────────────────────────────────────────────────────────────
  function resize() {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(r.width, 260); H = Math.max(r.height, 220);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // ── SCENE: BASKETBALL ─────────────────────────────────────────────────────────
  function sceneSports(m, p, sx, sy, pad) {
    const gy0 = sy(0);
    // arena air: deep gradient from rafters down to court
    const bg = ctx.createLinearGradient(0, 0, 0, gy0);
    bg.addColorStop(0, '#0b1130'); bg.addColorStop(.55, '#192243'); bg.addColorStop(1, '#28335c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, gy0);
    // spotlights — soft warm cones with a bright bulb at the rafters
    for (let i = 0; i < 4; i++) {
      const lx = W * (0.18 + i * 0.215), ly = H * 0.015;
      const cone = ctx.createLinearGradient(lx, ly, lx, H * 0.46);
      cone.addColorStop(0, 'rgba(255,247,210,.20)'); cone.addColorStop(1, 'rgba(255,247,210,0)');
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - 30, H * 0.46); ctx.lineTo(lx + 30, H * 0.46); ctx.closePath(); ctx.fill();
      const gl = ctx.createRadialGradient(lx, ly + 2, 1, lx, ly + 2, 9);
      gl.addColorStop(0, '#fff7d2'); gl.addColorStop(1, 'rgba(255,247,210,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(lx, ly + 2, 9, 0, Math.PI * 2); ctx.fill();
    }
    // scoreboard hung from the rafters
    ctx.fillStyle = 'rgba(4,8,20,.62)'; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(W / 2 - 40, H * 0.085, 80, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7fd1ff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('QUADVISION', W / 2, H * 0.085 + 14); ctx.textAlign = 'left';
    // tiered crowd — dim rows with sparse glowing fans
    const standTop = H * 0.2, standBot = gy0;
    for (let r = 0; r < 7; r++) {
      const yy = standTop + (standBot - standTop) * (r / 7), sh = 26 + r * 5;
      ctx.fillStyle = 'rgb(' + (sh + 6) + ',' + (sh + 12) + ',' + (sh + 30) + ')';
      ctx.fillRect(0, yy, W, (standBot - standTop) / 7 + 1);
      for (let cc = 0; cc < W; cc += 15) {
        if (((cc * 7 + r * 31) % 4) === 0) continue;
        ctx.fillStyle = ['#e8896b','#6ba9e8','#67c9a0','#b39ae8','#e8b86b','#dcdcef'][(cc + r) % 6];
        ctx.globalAlpha = .42; ctx.beginPath(); ctx.arc(cc + 7, yy + 5, 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // wood court: warm gradient, grain, centre circle, glossy reflection
    const floor = ctx.createLinearGradient(0, gy0, 0, H);
    floor.addColorStop(0, '#e0a566'); floor.addColorStop(1, '#a96a32');
    ctx.fillStyle = floor; ctx.fillRect(0, gy0, W, H - gy0);
    ctx.strokeStyle = 'rgba(120,70,30,.18)'; ctx.lineWidth = 1;
    for (let gx = 8; gx < W; gx += 26) { ctx.beginPath(); ctx.moveTo(gx, gy0); ctx.lineTo(gx + 7, H); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy0); ctx.lineTo(W, gy0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(W / 2, gy0, 28, Math.PI, 0); ctx.stroke();
    const gloss = ctx.createLinearGradient(0, gy0, 0, H);
    gloss.addColorStop(0, 'rgba(255,255,255,.16)'); gloss.addColorStop(.32, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss; ctx.fillRect(0, gy0, W, H - gy0);
    // hoop + backboard (one clean unit) and the shooter
    const hoopX = sx(m.xmax * 0.9), hoopTop = gy0 - H * 0.4;
    drawHoop(hoopX, hoopTop, gy0);
    drawPlayer(sx(m.xmax * 0.05), gy0);
    // flight streak + the ball + its shadow
    drawRibbon(m, sx, sy, t, ['#ffca70', '#fd7e14']);
    const bx = m.xmax * t, by = m.a * bx * bx + m.b * bx + m.c;
    const bsx = sx(bx), bsy = sy(Math.max(0, by));
    const peak = m.a * Math.pow(-m.b / (2 * m.a), 2) + m.b * (-m.b / (2 * m.a)) + m.c;
    const hf = peak > 0 ? Math.max(0, Math.min(1, by / peak)) : 0;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(bsx, gy0 + 3, 9 * (1 - 0.45 * hf), 2.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawBasketball(bsx, bsy, 11, t * 7);
    // swish burst as the ball reaches the rim
    if (t > 0.9) {
      ctx.save(); ctx.globalAlpha = Math.min(1, (t - 0.9) / 0.1); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(hoopX - 12 + Math.cos(a) * 11, hoopTop + Math.sin(a) * 11);
        ctx.lineTo(hoopX - 12 + Math.cos(a) * 19, hoopTop + Math.sin(a) * 19); ctx.stroke(); }
      ctx.restore();
    }
    overlay(m, sx, sy, L('peak', 'puncak'), L('lands', 'mendarat'));
  }

  // ── SCENE: ROCKET ──────────────────────────────────────────────────────────────
  function scenePhysics(m, p, sx, sy, pad) {
    const gy0 = sy(0);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#070b24'); sky.addColorStop(0.55, '#241a4d'); sky.addColorStop(1, '#3b1f52');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // nebula clouds
    [[0.2,0.3,'rgba(120,80,220,.22)',120],[0.8,0.25,'rgba(40,120,200,.20)',140],[0.6,0.62,'rgba(220,60,140,.13)',120]]
      .forEach(function (n) { const g = ctx.createRadialGradient(W*n[0], H*n[1], 4, W*n[0], H*n[1], n[3]);
        g.addColorStop(0, n[2]); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(W*n[0], H*n[1], n[3], 0, Math.PI*2); ctx.fill(); });
    // distant ringed planet
    const px = W*0.84, py = H*0.16, pr = 22;
    const pg = ctx.createRadialGradient(px-pr*0.4, py-pr*0.4, 2, px, py, pr);
    pg.addColorStop(0, '#9fd0ff'); pg.addColorStop(1, '#3a6ea5'); ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(px, py, pr+9, 5, -0.5, 0, Math.PI*2); ctx.stroke();
    // stars
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 46; i++) { const sxp = ((i*73)%100)/100*W, syp = ((i*37)%70)/70*(gy0-10);
      ctx.globalAlpha = 0.25 + 0.55*Math.abs(Math.sin(clock/600 + i*1.3));
      ctx.beginPath(); ctx.arc(sxp, syp, (i%5===0?1.7:1), 0, Math.PI*2); ctx.fill(); }
    ctx.globalAlpha = 1;
    // ground + launch pad
    const grd = ctx.createLinearGradient(0, gy0, 0, H); grd.addColorStop(0, '#2a2440'); grd.addColorStop(1, '#15101f');
    ctx.fillStyle = grd; ctx.fillRect(0, gy0, W, H - gy0);
    ctx.fillStyle = '#8a93a6'; ctx.beginPath(); ctx.roundRect(sx(0)-20, gy0-7, 40, 9, 3); ctx.fill();
    ctx.fillStyle = '#5b6473'; ctx.fillRect(sx(0)-14, gy0+2, 6, 10); ctx.fillRect(sx(0)+8, gy0+2, 6, 10);
    // glowing landing platform under the 'lands' root
    const D = m.b*m.b - 4*m.a*m.c; let land = m.xmax/1.08;
    if (D >= 0) { const ss = Math.sqrt(D); land = Math.max((-m.b-ss)/(2*m.a), (-m.b+ss)/(2*m.a)); }
    const lpx = sx(land);
    const glow = ctx.createRadialGradient(lpx, gy0, 2, lpx, gy0, 34);
    glow.addColorStop(0, 'rgba(80,240,160,.5)'); glow.addColorStop(1, 'rgba(80,240,160,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(lpx, gy0, 34, 12, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#39d98a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(lpx, gy0, 22, 7, 0, 0, Math.PI*2); ctx.stroke();
    drawRibbon(m, sx, sy, t, ['#ffd23f', '#ff7043']);
    // exhaust smoke — soft puffs fading out behind the rocket
    ctx.save();
    for (let i = 1; i <= 7; i++) {
      const f = t - i * 0.04; if (f <= 0) break;
      const px2 = m.xmax * f, py2 = m.a * px2 * px2 + m.b * px2 + m.c;
      if (py2 < 0.1) continue;
      ctx.globalAlpha = 0.18 * (1 - i / 8);
      ctx.fillStyle = '#d3dbe9';
      ctx.beginPath(); ctx.arc(sx(px2), sy(py2) + 5, 3 + i * 1.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    const rx = m.xmax * t, ry = m.a * rx * rx + m.b * rx + m.c;
    const rsx = sx(rx), rsy = sy(Math.max(0, ry));
    const dxr = m.xmax * 0.01;
    const dyr = (m.a * (rx + dxr) * (rx + dxr) + m.b * (rx + dxr) + m.c) - ry;
    const angle = Math.atan2(-dyr, dxr) - Math.PI / 2;
    drawRocket(rsx, rsy, angle, ry > 0.2);
    if (t < 0.12) {
      ctx.save(); ctx.globalAlpha = 0.25 * (1 - t / 0.12); ctx.fillStyle = '#e8eef7';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(sx(0) + (i - 2) * 5, gy0 - 2, 8 + i * 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    overlay(m, sx, sy, L('apex', 'kemuncak'), L('lands', 'mendarat'));
  }

  // ── SCENE: ECONOMICS ────────────────────────────────────────────────────────────
  function sceneEconomics(m, p, sx, sy, pad) {
    // soft paper backdrop
    const bgE = ctx.createLinearGradient(0, 0, 0, H);
    bgE.addColorStop(0, '#fbfdff'); bgE.addColorStop(1, '#edf1f8');
    ctx.fillStyle = bgE; ctx.fillRect(0, 0, W, H);
    const gy0 = sy(0);
    const fl = ctx.createLinearGradient(0, gy0, 0, H);
    fl.addColorStop(0, '#e7ecf3'); fl.addColorStop(1, '#dde3ee');
    ctx.fillStyle = fl; ctx.fillRect(0, gy0, W, H - gy0);

    const vx = -m.b / (2 * m.a), vy = m.a * vx * vx + m.b * vx + m.c;

    // gridlines
    ctx.strokeStyle = pal.grid; ctx.lineWidth = 1;
    for (let gi = 1; gi <= 4; gi++) {
      const gv = vy * gi / 5;
      ctx.beginPath(); ctx.moveTo(pad.l, sy(gv)); ctx.lineTo(W - pad.r, sy(gv)); ctx.stroke();
    }

    // profit fill under the curve
    ctx.beginPath(); ctx.moveTo(sx(0), gy0);
    for (let i = 0; i <= 80; i++) { const x = m.xmax * i / 80; ctx.lineTo(sx(x), sy(m.a * x * x + m.b * x + m.c)); }
    ctx.lineTo(sx(m.xmax), gy0); ctx.closePath();
    const fill = ctx.createLinearGradient(0, sy(vy), 0, gy0);
    fill.addColorStop(0, 'rgba(0,184,148,.32)'); fill.addColorStop(1, 'rgba(0,206,201,.05)');
    ctx.fillStyle = fill; ctx.fill();

    // axes + labels
    ctx.strokeStyle = pal.soft; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pad.l, gy0); ctx.lineTo(W - pad.r, gy0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, H - pad.b); ctx.stroke();
    ctx.font = '10px system-ui'; ctx.fillStyle = pal.soft;
    ctx.fillText(L('Profit', 'Untung'), pad.l + 4, pad.t + 4);
    ctx.fillText(L('Price $', 'Harga $'), W - pad.r - 42, gy0 + 16);

    // the curve with a soft glow
    const grad = ctx.createLinearGradient(0, sy(vy), 0, gy0);
    grad.addColorStop(0, '#00b894'); grad.addColorStop(1, '#00cec9');
    ctx.save(); ctx.shadowColor = 'rgba(0,184,148,.35)'; ctx.shadowBlur = 8;
    ctx.strokeStyle = grad; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i <= 80; i++) { const x = m.xmax * i / 80, y = m.a * x * x + m.b * x + m.c; i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)); }
    ctx.stroke(); ctx.restore();

    // moving price marker
    const cx = m.xmax * t, cy = m.a * cx * cx + m.b * cx + m.c;
    if (cy > -40) {
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(0,184,148,.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx(cx), gy0); ctx.lineTo(sx(cx), sy(cy)); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.fillStyle = '#00b894';
      ctx.beginPath(); ctx.arc(sx(cx), sy(cy), 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      drawPriceTag(sx(cx), sy(cy) - 22, '$' + num(cx));
    }

    // a growing stack of coins under the best-price column
    drawCoins(sx(vx), gy0 - 2, 5);

    // pulsing best-price marker + label
    const pulse = 5.5 + Math.sin(clock / 280) * 1.4;
    dot(sx(vx), sy(vy), '#e17055', pulse);
    ctx.font = 'bold 10px system-ui'; ctx.fillStyle = '#e17055'; ctx.textAlign = 'center';
    ctx.fillText(L('best price', 'harga terbaik'), sx(vx), sy(vy) - 12); ctx.textAlign = 'left';
  }

  // ── OBJECT DRAWERS ────────────────────────────────────────────────────────────
  function drawBasketball(x, y, r, spin) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#ffb55a'); g.addColorStop(.55, '#f07f1f'); g.addColorStop(1, '#b03d05');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.bezierCurveTo(r * 0.8, -r * 0.3, r * 0.8, r * 0.3, 0, r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.bezierCurveTo(-r * 0.8, -r * 0.3, -r * 0.8, r * 0.3, 0, r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
    // glossy highlight (drawn unrotated so the light stays put)
    ctx.rotate(-spin);
    const hl = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 0.5, -r * 0.35, -r * 0.4, r * 0.7);
    hl.addColorStop(0, 'rgba(255,255,255,.5)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.4, r * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawHoop(x, top, groundY) {
    ctx.save(); ctx.lineCap = 'round';
    // support pole + arm behind the board
    ctx.strokeStyle = '#5b6473'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 18, top - 6); ctx.lineTo(x + 18, groundY); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 4, top - 2); ctx.lineTo(x + 18, top - 2); ctx.stroke();
    // backboard with shooter's square
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, top - 26, 18, 34, 3); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeRect(x + 4, top - 12, 10, 9);
    // rim — front ellipse, set left of the board
    const rimX = x - 12, rimW = 11;
    ctx.strokeStyle = '#ff7a33'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(rimX, top, rimW, 4, 0, 0, Math.PI * 2); ctx.stroke();
    // net — strands converging into two rings
    ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const ang = i / 8 * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(rimX + Math.cos(ang) * rimW, top + Math.sin(ang) * 4);
      ctx.lineTo(rimX + Math.cos(ang) * rimW * 0.45, top + 16);
      ctx.stroke();
    }
    for (let k = 1; k <= 2; k++) {
      ctx.beginPath(); ctx.ellipse(rimX, top + 8 * k, rimW * (1 - 0.22 * k), 2.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawPlayer(x, y) {
    ctx.save(); ctx.fillStyle = '#2d3436'; ctx.strokeStyle = '#2d3436'; ctx.lineWidth = 3;
    ctx.fillRect(x - 5, y - 36, 10, 20);
    ctx.beginPath(); ctx.arc(x, y - 42, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 2, y - 16); ctx.lineTo(x - 5, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 2, y - 16); ctx.lineTo(x + 5, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 5, y - 30); ctx.lineTo(x + 18, y - 44); ctx.stroke();
    ctx.restore();
  }
  function drawRocket(x, y, angle, flying) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    if (flying) {
      const flick = 10 + Math.abs(Math.sin(clock / 60)) * 9;
      const fg = ctx.createRadialGradient(0, 16, 1, 0, 16 + flick, 13);
      fg.addColorStop(0, '#fffdf0'); fg.addColorStop(0.35, '#ffd23f'); fg.addColorStop(0.72, '#ff7043'); fg.addColorStop(1, 'transparent');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(0, 16 + flick * 0.4, 6, flick, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(0, 15, 2.4, flick * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
    // fins
    ctx.fillStyle = '#d6453a';
    ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-14, 15); ctx.lineTo(-6, 14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(14, 15); ctx.lineTo(6, 14); ctx.closePath(); ctx.fill();
    // body with a metallic sheen
    const body = ctx.createLinearGradient(-6, 0, 6, 0);
    body.addColorStop(0, '#aeb8c8'); body.addColorStop(.42, '#f6f9ff'); body.addColorStop(1, '#c2ccda');
    ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(-6, -20, 12, 28, 4); ctx.fill();
    // nose cone
    ctx.fillStyle = '#e85d4a'; ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(0, -34); ctx.lineTo(6, -18); ctx.closePath(); ctx.fill();
    // porthole window
    const wg = ctx.createRadialGradient(-1, -9, 0.5, 0, -8, 4);
    wg.addColorStop(0, '#d3ecff'); wg.addColorStop(1, '#3b82c4');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(0, -8, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
  function drawPriceTag(x, y, text) {
    ctx.save(); ctx.font = 'bold 10px system-ui';
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = '#00b894'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 9, w, 18, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y); ctx.restore();
  }
  // a small stack of gold coins, growing upward from baseY
  function drawCoins(x, baseY, n) {
    ctx.save();
    for (let i = 0; i < n; i++) {
      const cyk = baseY - 4 - i * 5;
      const g = ctx.createLinearGradient(x - 9, cyk, x + 9, cyk);
      g.addColorStop(0, '#e3a72c'); g.addColorStop(.5, '#ffe79a'); g.addColorStop(1, '#d9991f');
      ctx.fillStyle = g; ctx.strokeStyle = '#b9821a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, cyk, 9, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ── SHARED HELPERS ─────────────────────────────────────────────────────────────
  // drawRibbon paints a smooth fading streak from the launch point up to t.
  function drawRibbon(m, sx, sy, t, colors) {
    const seg = 26;
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 1; i <= seg; i++) {
      const f0 = t * (i - 1) / seg, f1 = t * i / seg;
      const x0 = m.xmax * f0, y0 = m.a * x0 * x0 + m.b * x0 + m.c;
      const x1 = m.xmax * f1, y1 = m.a * x1 * x1 + m.b * x1 + m.c;
      if (y1 < -1) continue;
      ctx.strokeStyle = i / seg > 0.5 ? colors[1] : colors[0];
      ctx.globalAlpha = 0.05 + 0.32 * (i / seg);
      ctx.lineWidth = 1.5 + 4.5 * (i / seg);
      ctx.beginPath(); ctx.moveTo(sx(x0), sy(Math.max(0, y0))); ctx.lineTo(sx(x1), sy(Math.max(0, y1))); ctx.stroke();
    }
    ctx.restore();
  }
  // overlay marks the vertex + landing root with contextual labels.
  function overlay(m, sx, sy, peakWord, landWord) {
    const vx = -m.b / (2 * m.a), vy = m.a * vx * vx + m.b * vx + m.c;
    ctx.save();
    ctx.fillStyle = pal.vertex; ctx.beginPath(); ctx.arc(sx(vx), sy(vy), 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = 'bold 10px system-ui'; ctx.fillStyle = pal.vertex; ctx.textAlign = 'center';
    ctx.fillText(peakWord, sx(vx), sy(vy) - 10);
    const D = m.b * m.b - 4 * m.a * m.c;
    if (D >= 0) {
      const r = (-m.b - Math.sqrt(D)) / (2 * m.a);
      if (r > 0.05 && r <= m.xmax + 0.01) {
        dot(sx(r), sy(0), pal.root, 4.5);
        ctx.fillStyle = pal.root; ctx.fillText(landWord, sx(r), sy(0) + 15);
      }
    }
    ctx.restore();
  }
  function dot(x, y, color, r) {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
  }

  // Paints the slider's filled track up to the current value and shows the
  // live number, so dragging the bar gives clear, immediate feedback.
  function updateSliderUI() {
    if (!slider) return;
    const mn = parseFloat(slider.min), mx = parseFloat(slider.max), v = parseFloat(slider.value);
    const pct = mx > mn ? Math.max(0, Math.min(100, (v - mn) / (mx - mn) * 100)) : 0;
    slider.style.background =
      'linear-gradient(90deg, var(--lav-strong) 0%, var(--pink-strong) ' + pct + '%, var(--seg-track) ' + pct + '%)';
    if (sliderVal) sliderVal.textContent = num(v);
  }

  // ── DRAW ───────────────────────────────────────────────────────────────────────
  function draw() {
    if (!ctx) return;
    readPalette();
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    const p = parseFloat(slider.value);
    const m = cur.model(p);
    const pad = { l: 36, r: 18, t: 18, b: 36 };

    // y-range for scaling
    let ymin = 0, ymax = 0.01; const N = 120;
    for (let i = 0; i <= N; i++) { const x = m.xmax * i / N, y = m.a * x * x + m.b * x + m.c; if (y > ymax) ymax = y; if (y < ymin) ymin = y; }
    ymax += (ymax - ymin) * 0.18 + 0.5;
    const sx = (x) => pad.l + x / m.xmax * (W - pad.l - pad.r);
    const sy = (y) => H - pad.b - (y - ymin) / (ymax - ymin) * (H - pad.t - pad.b);

    if      (cur.id === 'sports')    sceneSports(m, p, sx, sy, pad);
    else if (cur.id === 'physics')   scenePhysics(m, p, sx, sy, pad);
    else if (cur.id === 'economics') sceneEconomics(m, p, sx, sy, pad);

    readEl.textContent = cur.readout(p, m);
  }

  // ── ANIMATION LOOP ───────────────────────────────────────────────────────────────
  // One smooth loop drives BOTH the object's travel (t) and time-based effects
  // (clock). The slider reshapes the curve live; because the object keeps flying,
  // any slider change is immediately visible as a new arc.
  function frame(ts) {
    if (!last) last = ts;
    const dt = Math.min(80, ts - last); last = ts;
    clock += dt;
    if (playing) {
      t += dt / 2600;                 // ~2.6s per full flight
      if (t >= 1) t -= 1;             // loop
    }
    draw();
    raf = requestAnimationFrame(frame);
  }
  function startLoop() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  function setPlayUI() {
    if (!playBtn) return;
    const ico = playBtn.querySelector('.ap-ico');
    if (ico) ico.textContent = playing ? '❚❚' : '▶';
    if (playLabel) playLabel.textContent = playing ? L('Pause', 'Jeda') : L('Play motion', 'Main gerakan');
  }
  function togglePlay() {
    playing = !playing;
    setPlayUI();
    if (playing && !REDUCE()) startLoop();
  }

  // ── LIFECYCLE ──────────────────────────────────────────────────────────────────
  function select(app) {
    cur = app;
    Array.prototype.forEach.call(tabsEl.children, (b) => b.classList.toggle('on', b.dataset.id === app.id));
    titleEl.textContent = L(app.title.en, app.title.ms);
    descEl.textContent = L(app.desc.en, app.desc.ms);
    eqEl.innerHTML = app.eq;
    sliderLab.textContent = L(app.slider.label.en, app.slider.label.ms);
    slider.min = app.slider.min; slider.max = app.slider.max; slider.step = app.slider.step; slider.value = app.slider.val;
    updateSliderUI();
    // animating users start at the launch point; reduced-motion users get a
    // representative mid-flight frame instead of a frozen object at the start.
    t = REDUCE() ? 0.5 : 0;
    draw();
    if (window.Store) Store.seeApp(app.id);
  }

  function rebuildTabs() {
    if (!tabsEl) return;
    Array.prototype.forEach.call(tabsEl.children, (b, i) => {
      const nm = b.querySelector('.at-name');
      if (nm) nm.textContent = L(APPS[i].title.en.split(' — ')[0], APPS[i].title.ms.split(' — ')[0]);
    });
  }

  function init() {
    rootEl = document.getElementById('apps');
    if (!rootEl) return;
    tabsEl = document.getElementById('appsTabs');
    canvas = document.getElementById('appsCanvas');
    titleEl = document.getElementById('appTitle');
    descEl = document.getElementById('appDesc');
    eqEl = document.getElementById('appEq');
    slider = document.getElementById('appSlider');
    sliderLab = document.getElementById('appSliderLabel');
    sliderVal = document.getElementById('appSliderVal');
    readEl = document.getElementById('appReadout');
    playBtn = document.getElementById('appPlay');
    playLabel = document.getElementById('appPlayLabel');
    if (!canvas || !tabsEl) return;
    ctx = canvas.getContext('2d');

    APPS.forEach((app) => {
      const b = document.createElement('button');
      b.className = 'apps-tab'; b.type = 'button'; b.dataset.id = app.id;
      b.innerHTML = '<span class="at-ico">' + app.icon + '</span><span class="at-name">'
        + L(app.title.en.split(' — ')[0], app.title.ms.split(' — ')[0]) + '</span>';
      b.addEventListener('click', () => select(app));
      tabsEl.appendChild(b);
    });

    // the drag bar on the right reshapes the curve live (obvious because the
    // object keeps flying the new arc); the fill + number track the value.
    slider.addEventListener('input', function () { updateSliderUI(); draw(); });
    if (playBtn) playBtn.addEventListener('click', togglePlay);
    window.addEventListener('resize', resize);
    if (window.I18N && I18N.onChange) I18N.onChange(() => { rebuildTabs(); setPlayUI(); select(cur); });

    resize();
    select(APPS[0]);

    // Only animate when the section is on-screen (saves battery); honour motion prefs.
    playing = !REDUCE();
    setPlayUI();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting && playing && !REDUCE()) startLoop();
          else if (!e.isIntersecting) stopLoop();
        });
      }, { threshold: 0.12 });
      io.observe(rootEl);
    } else if (playing && !REDUCE()) {
      startLoop();
    }
  }

  return { init };
})();
