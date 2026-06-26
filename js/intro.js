/* ============================================================================
   FOR THE JUDGE (in simple words):
   This is the WELCOME / START screen. Instead of dropping you straight into the
   calculator, QuadVision first shows a friendly overlay that says what the tool
   is and how to use it in three steps. Press "Start exploring" to enter. You can
   reopen this guide any time from the "Guide" button in the top menu. It is fully
   bilingual (English / Bahasa Melayu) and remembers nothing — judges always see
   it first.
   ============================================================================ */
window.Intro = (function () {
  'use strict';

  // tiny bilingual helper (reads the current language; falls back to English)
  function lang() { return (window.I18N && I18N.current && I18N.current() === 'ms') ? 'ms' : 'en'; }
  function L(en, ms) { return (lang() === 'ms' && ms) ? ms : en; }

  var root, card, guideBtn, open = false, built = false;

  // ---- the styles for the overlay (injected once) -----------------------
  var CSS = ''
    // ── backdrop ─────────────────────────────────────────────────────────
    + '#qv-intro{position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;padding:24px;'
    + 'background:rgba(18,15,36,.46);-webkit-backdrop-filter:saturate(150%) blur(20px);backdrop-filter:saturate(150%) blur(20px);'
    + 'opacity:0;pointer-events:none;transition:opacity .5s ease;}'
    + '#qv-intro.show{opacity:1;pointer-events:auto;}'
    // ── card ─────────────────────────────────────────────────────────────
    + '.qvi-card{position:relative;width:min(600px,100%);max-height:92vh;overflow:auto;background:var(--card,#fff);color:var(--ink,#243b53);'
    + 'border:1px solid var(--glass-edge,rgba(255,255,255,.6));border-radius:30px;'
    + 'box-shadow:0 50px 120px -34px rgba(20,12,50,.6),0 2px 10px rgba(20,12,50,.07);'
    + 'transform:translateY(22px) scale(.975);opacity:0;-webkit-overflow-scrolling:touch;'
    + 'transition:transform .6s cubic-bezier(.16,1,.3,1),opacity .5s ease;}'
    + '#qv-intro.show .qvi-card{transform:none;opacity:1;}'
    + '.qvi-card::-webkit-scrollbar{width:0;height:0;}'
    // ── hero band (soft Anthropic-style wash) ────────────────────────────
    + '.qvi-hero{position:relative;padding:38px 40px 24px;overflow:hidden;}'
    + '.qvi-hero::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.92;'
    + 'background:radial-gradient(130% 150% at 0% 0%,var(--lav-soft,#f1ebff) 0%,transparent 56%),'
    + 'radial-gradient(130% 150% at 100% 4%,var(--pink-soft,#ffeef6) 0%,transparent 56%);}'
    + '.qvi-top{position:relative;display:flex;align-items:center;gap:12px;}'
    + '.qvi-top img{width:40px;height:40px;border-radius:12px;box-shadow:0 8px 22px -12px rgba(40,30,90,.55);}'
    + '.qvi-top b{font-family:var(--display,system-ui);font-weight:600;font-size:1.2rem;letter-spacing:-.01em;}'
    + '.qvi-top b span{color:var(--lav-strong,#7a5cf0);}'
    + '.qvi-badge{margin-left:auto;font-family:var(--body,system-ui);font-weight:800;font-size:.64rem;letter-spacing:.15em;'
    + 'text-transform:uppercase;color:var(--lav-strong,#7a5cf0);background:var(--card,#fff);border:1px solid var(--hair,rgba(36,59,83,.12));'
    + 'padding:6px 12px;border-radius:999px;}'
    // editorial serif headline + calm subtitle
    + '.qvi-lead{position:relative;font-family:Georgia,"Iowan Old Style","New York",ui-serif,serif;'
    + 'font-weight:500;font-size:2.35rem;line-height:1.07;letter-spacing:-.022em;margin:24px 0 0;}'
    + '.qvi-lead em{font-style:italic;color:var(--lav-strong,#7a5cf0);}'
    + '.qvi-sub{position:relative;color:var(--ink-soft,#3d566e);font-size:1.04rem;line-height:1.55;margin:14px 0 0;max-width:46ch;}'
    + '.qvi-sub b{color:var(--ink,#243b53);font-weight:700;}'
    // ── body ─────────────────────────────────────────────────────────────
    + '.qvi-body{position:relative;padding:6px 40px 34px;}'
    + '.qvi-h{font-family:var(--body,system-ui);font-weight:800;font-size:.71rem;letter-spacing:.17em;text-transform:uppercase;'
    + 'color:var(--muted,rgba(36,59,83,.55));margin:24px 0 8px;}'
    // clean editorial step list with hairline dividers + big numbers
    + '.qvi-steps{display:grid;}'
    + '.qvi-step{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:start;padding:16px 2px;}'
    + '.qvi-step + .qvi-step{border-top:1px solid var(--hair,rgba(36,59,83,.1));}'
    + '.qvi-n{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-family:var(--display,system-ui);'
    + 'font-weight:600;font-size:1rem;color:#fff;background:linear-gradient(135deg,var(--lav-strong,#7a5cf0),var(--pink-strong,#e0609a));'
    + 'box-shadow:0 6px 16px -7px rgba(122,92,240,.7);}'
    + '.qvi-step .t{font-family:var(--display,system-ui);font-weight:600;font-size:1.07rem;letter-spacing:-.01em;}'
    + '.qvi-step .d{color:var(--muted,rgba(36,59,83,.6));font-size:.96rem;margin-top:3px;line-height:1.5;}'
    // feature chips
    + '.qvi-feats{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:6px;}'
    + '.qvi-feat{display:flex;gap:11px;align-items:center;font-weight:600;font-size:.95rem;color:var(--ink,#243b53);'
    + 'background:var(--card-2,#fdfbff);border:1px solid var(--hair,rgba(36,59,83,.1));border-radius:14px;padding:13px 14px;'
    + 'transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;}'
    + '.qvi-feat:hover{transform:translateY(-2px);border-color:var(--lav-strong,#7a5cf0);box-shadow:0 14px 28px -18px rgba(40,30,90,.5);}'
    + '.qvi-feat .e{font-size:1.2rem;line-height:1;}'
    // actions — Apple-style pill primary with a nudging arrow
    + '.qvi-actions{display:flex;gap:10px;align-items:center;margin-top:30px;flex-wrap:wrap;}'
    + '.qvi-start{display:inline-flex;align-items:center;gap:9px;border:0;border-radius:999px;padding:15px 28px;'
    + 'font-family:var(--body,system-ui);font-weight:800;font-size:1.02rem;color:#fff;'
    + 'background:linear-gradient(135deg,var(--lav-strong,#7a5cf0),var(--pink-strong,#e0609a));cursor:pointer;'
    + 'box-shadow:0 16px 34px -16px rgba(122,92,240,.75);transition:transform .16s cubic-bezier(.2,.8,.2,1),box-shadow .2s,filter .2s;}'
    + '.qvi-start:hover{filter:brightness(1.04);transform:translateY(-1px);box-shadow:0 22px 42px -16px rgba(122,92,240,.85);}'
    + '.qvi-start:active{transform:translateY(0) scale(.98);}'
    + '.qvi-start .arr{font-size:1.1em;line-height:1;transition:transform .2s ease;}'
    + '.qvi-start:hover .arr{transform:translateX(4px);}'
    + '.qvi-skip{background:none;border:0;color:var(--muted,rgba(36,59,83,.6));font-family:var(--body,system-ui);font-weight:700;'
    + 'font-size:.96rem;cursor:pointer;padding:12px 16px;border-radius:999px;transition:color .16s,background .16s;}'
    + '.qvi-skip:hover{color:var(--ink,#243b53);background:var(--lav-soft,#f1ebff);}'
    + '.qvi-tip{margin-left:auto;color:var(--muted,rgba(36,59,83,.55));font-size:.82rem;}'
    + '.nav a.qvi-guide{cursor:pointer;}'
    // ── staggered reveal (Apple-style) ───────────────────────────────────
    + '#qv-intro.show .qvi-reveal{animation:qviUp .6s cubic-bezier(.16,1,.3,1) both;}'
    + '#qv-intro.show .r2{animation-delay:.07s;}#qv-intro.show .r3{animation-delay:.15s;}'
    + '#qv-intro.show .r4{animation-delay:.23s;}#qv-intro.show .r5{animation-delay:.31s;}'
    + '@keyframes qviUp{from{opacity:0;transform:translateY(13px);}to{opacity:1;transform:none;}}'
    + '@media (prefers-reduced-motion:reduce){#qv-intro.show .qvi-reveal{animation:none;}.qvi-card{transition:opacity .3s ease;}}'
    + '@media (max-width:560px){.qvi-hero{padding:26px 22px 20px;}.qvi-body{padding:4px 22px 26px;}'
    + '.qvi-lead{font-size:1.85rem;}.qvi-feats{grid-template-columns:1fr;}.qvi-tip{display:none;}.qvi-card{border-radius:24px;}}';

  function render() {
    // (re)fill the card text in the current language
    card.innerHTML = ''
      + '<div class="qvi-hero">'
      +   '<div class="qvi-top qvi-reveal">'
      +     '<img src="' + LOGO + '" alt="QuadVision logo"/>'
      +     '<b>Quad<span>Vision</span></b>'
      +     '<span class="qvi-badge">KIE 2026</span>'
      +   '</div>'
      +   '<h2 class="qvi-lead qvi-reveal r2">' + L('Quadratics you can actually <em>see</em>.', 'Kuasa dua yang boleh anda <em>lihat</em>.') + '</h2>'
      +   '<p class="qvi-sub qvi-reveal r2">' + L(
            'QuadVision teaches you to solve quadratic equations by <b>showing</b> the method “completing the square” as a real picture made of tiles — not just formulas.',
            'QuadVision mengajar anda menyelesaikan persamaan kuasa dua dengan <b>menunjukkan</b> kaedah “menyempurnakan kuasa dua” sebagai gambar sebenar daripada jubin — bukan sekadar formula.') + '</p>'
      + '</div>'

      + '<div class="qvi-body">'
      +   '<div class="qvi-h qvi-reveal r3">' + L('How to use it', 'Cara menggunakannya') + '</div>'
      +   '<div class="qvi-steps qvi-reveal r3">'
      +     step(1, L('Type your equation', 'Taip persamaan anda'), L('Enter a, b and c (or scan a photo of a question).', 'Masukkan a, b dan c (atau imbas gambar soalan).'))
      +     step(2, L('Watch the square form', 'Lihat segi empat terbentuk'), L('Press Visualise and step through as the tiles complete the square.', 'Tekan Visualise dan ikut langkah sambil jubin menyempurnakan segi empat.'))
      +     step(3, L('Explore & practise', 'Teroka & berlatih'), L('See the live graph, real-life examples, and play the challenges.', 'Lihat graf langsung, contoh kehidupan sebenar, dan main cabaran.'))
      +   '</div>'

      +   '<div class="qvi-h qvi-reveal r4">' + L('What it does', 'Apa yang ia lakukan') + '</div>'
      +   '<div class="qvi-feats qvi-reveal r4">'
      +     feat('🟦', L('Visual method, not memorising', 'Kaedah visual, bukan menghafal'))
      +     feat('🌐', L('English & Bahasa Melayu', 'Bahasa Inggeris & Melayu'))
      +     feat('📈', L('Live, interactive graph', 'Graf langsung & interaktif'))
      +     feat('📷', L('Scan a question by photo', 'Imbas soalan dengan foto'))
      +   '</div>'

      +   '<div class="qvi-actions qvi-reveal r5">'
      +     '<button class="qvi-start" type="button">' + L('Start exploring', 'Mula meneroka') + '<span class="arr" aria-hidden="true">→</span></button>'
      +     '<button class="qvi-skip" type="button">' + L('Skip', 'Langkau') + '</button>'
      +     '<span class="qvi-tip">' + L('Tip: reopen this any time from “Guide”.', 'Petua: buka semula dari “Panduan”.') + '</span>'
      +   '</div>'
      + '</div>';

    card.querySelector('.qvi-start').addEventListener('click', function () { hide(true); });
    card.querySelector('.qvi-skip').addEventListener('click', function () { hide(false); });
  }

  function step(n, t, d) {
    return '<div class="qvi-step"><span class="qvi-n">' + n + '</span><div><div class="t">' + t + '</div><div class="d">' + d + '</div></div></div>';
  }
  function feat(e, t) { return '<div class="qvi-feat"><span class="e">' + e + '</span><span>' + t + '</span></div>'; }

  var LOGO = '';
  function build() {
    if (built) return; built = true;

    // grab the page logo so the overlay matches (works in the bundled file too)
    var bi = document.querySelector('.brand img'); LOGO = bi ? bi.src : '';

    var style = document.createElement('style'); style.id = 'qv-intro-css'; style.textContent = CSS;
    document.head.appendChild(style);

    root = document.createElement('div'); root.id = 'qv-intro';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Welcome to QuadVision');
    card = document.createElement('div'); card.className = 'qvi-card';
    root.appendChild(card);
    document.body.appendChild(root);
    render();

    // click the dimmed backdrop (outside the card) to dismiss
    root.addEventListener('click', function (e) { if (e.target === root) hide(false); });
    document.addEventListener('keydown', function (e) { if (open && e.key === 'Escape') hide(false); });

    // add a "Guide" item to the top menu so it can be reopened
    addGuideButton();

    // re-render text when the language changes
    if (window.I18N && I18N.onChange) I18N.onChange(function () { if (built) render(); if (guideBtn) guideBtn.textContent = L('Guide', 'Panduan'); });
  }

  function addGuideButton() {
    var nav = document.querySelector('.topbar .nav');
    if (!nav || nav.querySelector('.qvi-guide')) return;
    guideBtn = document.createElement('a');
    guideBtn.className = 'qvi-guide';
    guideBtn.setAttribute('role', 'button'); guideBtn.tabIndex = 0;
    guideBtn.textContent = L('Guide', 'Panduan');
    guideBtn.addEventListener('click', function (e) { e.preventDefault(); show(); });
    guideBtn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    nav.appendChild(guideBtn);
  }

  function show() {
    build();
    render();                                  // refresh language
    open = true;
    document.body.style.overflow = 'hidden';   // lock scroll behind the overlay
    requestAnimationFrame(function () { root.classList.add('show'); });
  }

  function hide(goToSolver) {
    open = false;
    if (root) root.classList.remove('show');
    document.body.style.overflow = '';
    if (goToSolver) {
      var s = document.getElementById('solve');
      if (s && s.scrollIntoView) setTimeout(function () { s.scrollIntoView({ behavior: 'smooth' }); }, 250);
      // give a friendly nudge from the bear, if present
      if (window.Squary && Squary.say) setTimeout(function () {
        Squary.say(L('Let\u2019s solve one together!', 'Jom selesaikan satu bersama!'), { state: 'wave', duration: 3200 });
      }, 900);
    }
  }

  // show automatically on first paint so judges meet the welcome screen first
  function init() {
    function go() { show(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  }

  return { init: init, show: show, hide: hide };
})();

// start the welcome screen as soon as the script loads
if (window.Intro) Intro.init();
