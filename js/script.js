  (() => {
    'use strict';

    // ===== Supabase কনফিগ (js/config.js থেকে আসে) =====
    // anon key পাবলিক থাকার জন্যই তৈরি; আসল সুরক্ষা আসে Row Level Security (RLS) থেকে
    const HM = window.HM || {};
    const SUPABASE_URL = HM.SUPABASE_URL || '';
    const SUPABASE_ANON_KEY = HM.SUPABASE_ANON_KEY || '';
    const SLIDES_BUCKET = 'bike-slides';
    const BUILTIN = 6;
    const USER_COLORS = ['#7a3b1d', '#1f6f5c', '#6b2d8c', '#8a2f3d', '#205a8a', '#4d5a16', '#8a5a12', '#2f4f6f'];

    // মূল ছবি: একটি বড় ছবিতে ৪টি বাইক (Magenta, Sapphire, Copper, Violet)। WEBP না খুললে PNG ব্যবহার হয়
    const WEBP_URL = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261122_131809_0c1477f1-f13a-4b07-84e4-6ad1f33c15c5.png&w=3840&q=85';
    const PNG_URL = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261122_131809_0c1477f1-f13a-4b07-84e4-6ad1f33c15c5.png';

    // নিজের বাইকের ছবির ফাইল (index.html এর পাশের ফোল্ডারে রাখতে হবে)। নাম বদলালে এখানে বদলাও
    const CUSTOM_BIKE_URL = 'images/tas.png';
    const CUSTOM_OMOR_URL = 'images/omor.png';
    const CUSTOM_JIHAD_URL = 'images/jihad.png';
    // মোট স্লাইড সংখ্যা। নতুন বাইক যোগ করলে এটা বাড়াতে হবে
    let COUNT = 6;
    // মোবাইলে প্রতিটি স্লাইডের বাইক কত গুণ বড় দেখাবে (index অনুযায়ী)। বাড়ালে বড় হবে
    const TEX_SCALE = [1, 1.5, 1.5, 1.5, 1.5, 1.5];
    // মোবাইলে বাইকের জন্য কতটা উচ্চতা বরাদ্দ হবে (TEX_SCALE এর সাথে মিলিয়ে রাখো)
    const TALL_BIKE_SCALE = 1.5;
    const CUSTOM_HIMAL_URL = 'images/himal.png';
    const CUSTOM_MEAD_URL = 'images/mead.png';

    // প্রতিটি স্লাইডের নাম ও ব্যাকগ্রাউন্ড রং। bounds/marks শুধু প্রথম ৪টি বাইকের মূল ছবি কাটার জন্য
    const SLIDES = [
      { name: 'Magenta satin', color: '#782956', bounds: [92, 122, 1749, 992], marks: [{ x0: 1041, y0: 265.5, x1: 1120, y1: 294.5, half: 7.5 }, { x0: 1053, y0: 255, x1: 1109, y1: 275.5, half: 3.6 }] },
      { name: 'Deep sapphire', color: '#033878', bounds: [1972, 121, 3636, 996], marks: [{ x0: 2921, y0: 266, x1: 3002, y1: 294.5, half: 7.5 }, { x0: 2940, y0: 257.5, x1: 2984, y1: 275, half: 3.6 }] },
      { name: 'Cocoa copper', color: '#593429', bounds: [91, 1113, 1748, 1992], marks: [{ x0: 1035, y0: 1258.5, x1: 1118, y1: 1288.5, half: 7.5 }, { x0: 1058, y0: 1249.5, x1: 1114, y1: 1271.5, half: 3.6 }] },
      { name: 'Violet pearl', color: '#5b44a7', bounds: [1970, 1111, 3636, 1991], marks: [{ x0: 2921, y0: 1260.5, x1: 3002, y1: 1289, half: 7.5 }, { x0: 2939, y0: 1252, x1: 2995, y1: 1272.5, half: 3.6 }] },
      { name: 'Jihad', color: '#3b4a5a', bounds: [0, 0, 1, 1], marks: [] },
      { name: 'Omor', color: '#1f4d5c', bounds: [0, 0, 1, 1], marks: [] }
    ];

    // "RIDE OUT" লেখার প্রতিটি অক্ষরের বাঁ-ডান পজিশন (ডিজাইন অনুযায়ী মাপা)
    const WORD_LETTERS = [
      { ch: 'R', left: 22.5, right: 185 }, { ch: 'I', left: 214.5, right: 245.5 }, { ch: 'D', left: 282.5, right: 464 }, { ch: 'E', left: 495, right: 640 },
      { ch: 'O', left: 760, right: 978 }, { ch: 'U', left: 1010, right: 1187 }, { ch: 'T', left: 1212, right: 1379.5 }
    ];

    // স্লাইড অ্যানিমেশনের গতি: EASE = কার্ভ, MOVE_MS = সময় (মিলিসেকেন্ড), SIDE_SCALE = পাশের বাইক কত ছোট, SIDE_BLUR = পাশের বাইকের ঝাপসা ভাব
    const EASE = [0.51, 0, 0, 0.98];
    const MOVE_MS = 1400;
    const SIDE_SCALE = 740 / 1240;
    const SIDE_BLUR = 4.5;

    // সার্চ কীওয়ার্ড: কোন শব্দ লিখলে কোন স্লাইডে যাবে (index = স্লাইড নম্বর)
    const SEARCH_KEYS = [
      ['magenta', 'satin', 'ride', 'pink'],
      ['taswaf', 'sapphire', 'deep', 'blue'],
      ['mead', 'cocoa', 'copper', 'brown'],
      ['himal', 'violet', 'pearl', 'purple'],
      ['jihad', 'silver', 'grey', 'gray'],
      ['omor', 'black', 'teal', 'navy']
    ];

    // HTML এলিমেন্টগুলো ধরে রাখা
    const hero = document.getElementById('hero');
    const dots = document.getElementById('dots');
    const wordEl = document.getElementById('word');
    const wordSvg = document.getElementById('wordSvg');
    const bikeCanvas = document.getElementById('bikeCanvas');
    const dragSurface = document.getElementById('dragSurface');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const specPanel = document.getElementById('specPanel');
    const specsBtn = document.getElementById('specsBtn');
    const live = document.getElementById('live');
    const searchInput = document.getElementById('searchInput');
    const storyBtn = document.getElementById('storyBtn');
    const storyModal = document.getElementById('storyModal');
    const storyPreview = document.getElementById('storyPreview');
    const storyHint = document.getElementById('storyHint');
    const storyShare = document.getElementById('storyShare');
    const storySave = document.getElementById('storySave');
    const storyClose = document.getElementById('storyClose');

    // ছোট হেল্পার: clamp = সীমার মধ্যে রাখা, mod = ঋণাত্মক সংখ্যায়ও ঠিক ঘূর্ণন
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const mod = (n, m) => ((n % m) + m) % m;

    // অবস্থা (state): স্ক্রিন সাইজ, বর্তমান পজিশন (pos), অ্যানিমেশন চলছে কিনা, অটোপ্লে পজ ইত্যাদি
    let W = 0;
    let H = 0;
    let dpr = 1;
    let layoutData = null;
    let pos = 0;
    let move = null;
    let queuedDir = 0;
    let settled = true;
    let autoplayTimer = null;
    let firstAutoplayScheduled = false;
    let pausedPointer = false;
    let pausedFocus = false;
    let pausedModal = false;
    let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let fontLoaded = false;
    let imageReady = false;
    let revealed = false;
    let textures = null;
    let renderer = null;
    let glContextLost = false;

    // সোয়াইপ/ড্র্যাগের তথ্য
    const dragState = { id: null, startX: 0, startY: 0, startPos: 0, active: false, samples: [], interruptedTo: null };

    // প্রতিটি স্লাইডের বড় লেখার SVG কোড রাখার ভেরিয়েবল
    let rideOutHtml = '';
    let taswafHtml = '';
    let meadHtml = '';
    let himalHtml = '';
    let jihadHtml = '';
    let omorHtml = '';

    // ফন্ট লোড হওয়ার আগে সাধারণ লেখা দেখানো (fallback)
    function setWordFallback() {
      rideOutHtml = '<g id="wordRideOut"><text x="0" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff">RIDE OUT</text></g>';
      taswafHtml = '<g id="wordTaswaf" style="opacity:0;"><text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Taswaf</text></g>';
      meadHtml = '<g id="wordMead" style="opacity:0;"><text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Mead</text></g>';
      himalHtml = '<g id="wordHimal" style="opacity:0;"><text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Himal</text></g>';
      jihadHtml = '<g id="wordJihad" style="opacity:0;"><text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Jihad</text></g>';
      omorHtml = '<g id="wordOmor" style="opacity:0;"><text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Omor</text></g>';
      wordSvg.innerHTML = rideOutHtml + taswafHtml + meadHtml + himalHtml + jihadHtml + omorHtml;
      rebuildWords();
    }

    // ফন্ট লোড হলে "RIDE OUT" অক্ষরগুলো ডিজাইনের মাপে বসানো এবং Taswaf/Mead/Himal/Jihad/Omor লেখা তৈরি করা
    function fitWord() {
      if (!fontLoaded) {
        setWordFallback();
        return;
      }

      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      if (!ctx) {
        setWordFallback();
        return;
      }

      ctx.font = '450 100px "Albert Sans"';
      const mT = ctx.measureText('T');
      const ascent = mT.actualBoundingBoxAscent;
      if (!ascent) {
        setWordFallback();
        return;
      }

      const size = 100 * 198.5 / ascent;
      ctx.font = '450 ' + size + 'px "Albert Sans"';

      let html = '';
      for (const letter of WORD_LETTERS) {
        const m = ctx.measureText(letter.ch);
        const abL = m.actualBoundingBoxLeft;
        const abR = m.actualBoundingBoxRight;
        const denom = abL + abR;
        if (!denom) continue;
        const sx = (letter.right - letter.left) / denom;
        const tx = letter.left - 22.5 + abL * sx;
        html += '<text x="0" y="0" font-size="' + size + '" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" transform="translate(' + tx + ' 198.5) scale(' + sx + ' 1)">' + letter.ch + '</text>';
      }

      rideOutHtml = '<g id="wordRideOut">' + (html || '<text x="0" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff">RIDE OUT</text>') + '</g>';

      taswafHtml = '<g id="wordTaswaf" style="opacity:0;">' +
        '<text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Taswaf</text>' +
        '</g>';

      meadHtml = '<g id="wordMead" style="opacity:0;">' +
        '<text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Mead</text>' +
        '</g>';

      himalHtml = '<g id="wordHimal" style="opacity:0;">' +
        '<text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Himal</text>' +
        '</g>';

      jihadHtml = '<g id="wordJihad" style="opacity:0;">' +
        '<text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Jihad</text>' +
        '</g>';

      omorHtml = '<g id="wordOmor" style="opacity:0;">' +
        '<text x="678.5" y="198.5" font-size="283" font-family="Albert Sans, Arial, sans-serif" font-weight="450" fill="#fff" text-anchor="middle">Omor</text>' +
        '</g>';

      wordSvg.innerHTML = rideOutHtml + taswafHtml + meadHtml + himalHtml + jihadHtml + omorHtml;
      rebuildWords();
    }

    // Albert Sans ফন্ট লোড হওয়া পর্যন্ত অপেক্ষা
    function loadFont() {
      if (!document.fonts || !document.fonts.load) {
        fontLoaded = true; fitWord(); requestLayout(); checkReady(); return;
      }
      document.fonts.load('450 100px "Albert Sans"').then(() => document.fonts.ready).catch(() => {}).then(() => {
        fontLoaded = true; fitWord(); requestLayout(); checkReady();
      });
    }

    // লেআউট বারবার না চালিয়ে ফ্রেমে একবার চালানো
    let layoutQueued = false;
    function requestLayout() {
      if (layoutQueued) return;
      layoutQueued = true;
      requestAnimationFrame(() => { layoutQueued = false; layout(); });
    }

    // লেআউট: স্ক্রিন সাইজ দেখে লেখা, বাইক, তীর ও Story বাটনের জায়গা ঠিক করে। ৩ ধরনের স্ক্রিন: wide (ডেস্কটপ), short (কম উচ্চতা), tall (মোবাইল)
    function layout() {
      W = hero.clientWidth;
      H = hero.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const ratio = H ? W / H : 1;
      const tier = ratio < 1.2 ? 'tall' : ((H <= 500 || W < 900) ? 'short' : 'wide');

      hero.classList.remove('wide', 'short', 'tall', 'cols-3', 'narrow', 'roomy', 'tablet');
      hero.classList.add(tier);

      if (tier === 'tall' && W >= 560) hero.classList.add('cols-3');
      if (tier === 'short' && W < 840) hero.classList.add('cols-3');
      if (tier === 'tall' && W < 360) hero.classList.add('narrow');
      if (tier === 'tall' && W < 560 && H >= 720) hero.classList.add('roomy');
      if (tier === 'tall' && W >= 580 && H >= 900) hero.classList.add('tablet');

      const u = tier === 'wide' ? Math.min(W / 1440, H / 810) : 1;
      hero.style.setProperty('--u', u + 'px');

      const heroRect = hero.getBoundingClientRect();
      const panelTop = specPanel.getBoundingClientRect().top - heroRect.top;

      let ox = 0, oy = 0, wordLeft = 0, wordTop = 0, wordWidth = 0, wordCap = 0;
      let bikeCenterX = 0, bikeCenterY = 0, bikeWidth = 0, ground = 0, step = 1, arrowD = 36;
      let arrowLeftX = 0, arrowRightX = 0, arrowY = 0;
      let storyX = 0, storyY = 0, storyW = 112, storyH = 40;

      // ডেস্কটপ লেআউট
      if (tier === 'wide') {
        ox = W / 2 - 720 * u; oy = (H - 810 * u) * 0.5;
        const room = panelTop - 8 - (oy + 628 * u);
        if (room < 0) oy += room;
        wordLeft = ox + 22.5 * u; wordTop = oy + 159 * u; wordWidth = 1357 * u; wordCap = 198.5 * u;
        bikeCenterX = ox + 710 * u; bikeCenterY = oy + 427 * u; bikeWidth = 762 * u; ground = oy + 628 * u; step = 776 * u;
        arrowD = Math.max(28, 36 * u); arrowLeftX = ox + 229 * u; arrowRightX = ox + 1197.5 * u; arrowY = oy + 433 * u;
        storyH = arrowD; storyW = Math.max(104, arrowD * 3); storyX = arrowRightX; storyY = arrowY + arrowD / 2 + 12 + storyH / 2;
      // কম উচ্চতার স্ক্রিনের লেআউট
      } else if (tier === 'short') {
        const navBottom = 46; const band = panelTop - navBottom;
        const su = Math.max(0.01, Math.min(W / 1440, (band - 10) / 478));
        ox = W / 2 - 720 * su; oy = 46 + (band - 478 * su) / 2 - 150 * su;
        wordLeft = ox + 22.5 * su; wordTop = oy + 159 * su; wordWidth = 1357 * su; wordCap = 198.5 * su;
        bikeCenterX = ox + 710 * su; bikeCenterY = oy + 427 * su; bikeWidth = 762 * su; ground = oy + 628 * su; step = 776 * su;
        arrowD = Math.max(28, 36 * su); arrowLeftX = ox + 229 * su; arrowRightX = ox + 1197.5 * su; arrowY = oy + 433 * su;
        storyH = arrowD; storyW = Math.max(104, arrowD * 3); storyX = arrowRightX; storyY = arrowY + arrowD / 2 + 12 + storyH / 2;
      // মোবাইল/ট্যাবলেট (লম্বা স্ক্রিন) লেআউট: বাইক বড় করা, তীর ও Story বাটন নিচে বসানো
      } else {
        const tablet = hero.classList.contains('tablet');
        const navBottom = tablet ? 84 : 58; const band = panelTop - navBottom;
        const wordK = (W - 14) / 1357; const bikeW = 0.92 * W; const overlap = 0.34 * 198.5 * wordK; const bikeH = 0.527 * bikeW * TALL_BIKE_SCALE;
        const d = tablet ? 54 : (H >= 720 ? 44 : 38); const gap = 24 + d;
        const k = Math.min(1, Math.max(0.001, (band - 16 - gap) / (overlap + bikeH)));
        const top = navBottom + (band - (overlap + bikeH) * k - gap) / 2;

        wordWidth = 1357 * wordK * k; wordCap = 198.5 * wordK * k; wordLeft = W / 2 - wordWidth / 2; wordTop = top;
        bikeWidth = bikeW * k; bikeCenterX = W / 2; bikeCenterY = top + (overlap + bikeH) * k - 0.2638 * bikeW * k; ground = top + (overlap + bikeH) * k;
        step = W / 2 - 0.022 * W + (bikeWidth * SIDE_SCALE) / 2;
        arrowD = d; storyH = d; storyW = Math.max(112, d * 2.7);
        arrowLeftX = W / 2 - (storyW / 2 + 14 + d / 2); arrowRightX = W / 2 + (storyW / 2 + 14 + d / 2); arrowY = ground + 24 + d / 2;
        storyX = W / 2; storyY = arrowY;
      }

      wordEl.style.left = wordLeft + 'px'; wordEl.style.top = wordTop + 'px'; wordEl.style.width = wordWidth + 'px'; wordEl.style.height = wordCap + 'px';
      const cw = Math.max(1, Math.round(W * dpr)); const ch = Math.max(1, Math.round(H * dpr));
      if (bikeCanvas.width !== cw) bikeCanvas.width = cw;
      if (bikeCanvas.height !== ch) bikeCanvas.height = ch;
      if (renderer && renderer.resize) renderer.resize(W, H, dpr);

      prevBtn.style.left = arrowLeftX + 'px'; prevBtn.style.top = arrowY + 'px'; prevBtn.style.width = arrowD + 'px'; prevBtn.style.height = arrowD + 'px';
      nextBtn.style.left = arrowRightX + 'px'; nextBtn.style.top = arrowY + 'px'; nextBtn.style.width = arrowD + 'px'; nextBtn.style.height = arrowD + 'px';

      storyBtn.style.left = storyX + 'px'; storyBtn.style.top = storyY + 'px'; storyBtn.style.width = storyW + 'px'; storyBtn.style.height = storyH + 'px'; storyBtn.style.fontSize = Math.max(12, storyH * 0.31) + 'px';

      const s = bikeWidth / 762; const tileW = Math.max(22, 45.4 * s); const tileH = Math.max(20, 41 * s);
      dots.style.height = Math.max(0, wordTop + 0.75 * wordCap) + 'px';
      dots.style.backgroundSize = tileW + 'px ' + tileH + 'px';
      dots.style.backgroundPosition = mod(W / 2 - tileW / 2, tileW) + 'px ' + (31 * s - tileH / 2) + 'px';

      layoutData = { W, H, wordTop, ground, bikeCenterX, bikeCenterY, bikeWidth, step, arrowD, tall: tier === 'tall' };
      drawBackground();
    }

    // রং হেল্পার: hex থেকে RGB, দুই স্লাইডের রং মিশিয়ে মাঝের রং বের করা, রং হালকা/গাঢ় করা
    function hexToRgb(hex) {
      const h = hex.replace('#', '');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }

    function currentColor(p) {
      const i0 = Math.floor(p); const f = p - i0;
      const c0 = hexToRgb(SLIDES[mod(i0, COUNT)].color); const c1 = hexToRgb(SLIDES[mod(i0 + 1, COUNT)].color);
      return [Math.round(c0[0] + (c1[0] - c0[0]) * f), Math.round(c0[1] + (c1[1] - c0[1]) * f), Math.round(c0[2] + (c1[2] - c0[2]) * f)];
    }

    function colorForAmount(c, t) {
      if (t < 0) return [Math.round(clamp(c[0] * (1 + t), 0, 255)), Math.round(clamp(c[1] * (1 + t), 0, 255)), Math.round(clamp(c[2] * (1 + t), 0, 255))];
      return [Math.round(clamp(c[0] + (255 - c[0]) * t, 0, 255)), Math.round(clamp(c[1] + (255 - c[1]) * t, 0, 255)), Math.round(clamp(c[2] + (255 - c[2]) * t, 0, 255))];
    }

    // পেজের ব্যাকগ্রাউন্ড গ্র্যাডিয়েন্ট আঁকা: বর্তমান স্লাইডের রং অনুযায়ী উপরে গাঢ়, নিচে হালকা
    function drawBackground() {
      if (!layoutData) return;
      const rows = [0, 70, 120, 200, 248, 300, 380, 450, 530, 610, 700, 810];
      const amounts = [-0.34, -0.26, -0.20, -0.08, 0, 0.08, 0.21, 0.36, 0.53, 0.66, 0.755, 0.82];
      const anchors = [[0, 0], [159, layoutData.wordTop], [628, layoutData.ground], [810, H]];

      function rowToPx(row) {
        if (row <= 0) return 0;
        if (row >= 810) return H;
        for (let i = 0; i < anchors.length - 1; i++) {
          const r0 = anchors[i][0], p0 = anchors[i][1], r1 = anchors[i + 1][0], p1 = anchors[i + 1][1];
          if (row <= r1) return clamp(p0 + (p1 - p0) * ((row - r0) / (r1 - r0 || 1)), 0, H);
        }
        return H;
      }

      const c = currentColor(pos);
      const stops = [];
      for (let i = 0; i < rows.length; i++) {
        const px = rowToPx(rows[i]); const cc = colorForAmount(c, amounts[i]);
        stops.push('rgb(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ') ' + px + 'px');
      }
      hero.style.background = 'linear-gradient(to bottom,' + stops.join(',') + ')';
    }

    // অ্যানিমেশনের ইজিং ফাংশন (স্মুথ শুরু ও শেষ)
    function bezier(t, p1, p2) { const mt = 1 - t; return 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t; }
    function ease(x) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (bezier(mid, EASE[0], EASE[2]) < x) lo = mid; else hi = mid; }
      return bezier((lo + hi) / 2, EASE[1], EASE[3]);
    }
    function inverseEase(y) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (bezier(mid, EASE[1], EASE[3]) < y) lo = mid; else hi = mid; }
      return bezier((lo + hi) / 2, EASE[0], EASE[2]);
    }

    // স্ক্রিন রিডারকে স্লাইডের নাম জানানো
    function announce(to) { live.textContent = SLIDES[mod(Math.round(to), COUNT)].name; }

    // নতুন স্লাইডে যাওয়ার অ্যানিমেশন শুরু
    function startMove(to, opts) {
      const manual = !!(opts && opts.manual);
      clearTimeout(autoplayTimer);
      if (manual) announce(to);
      if (reduced) { pos = to; move = null; settled = true; return; }
      move = { from: pos, to, start: performance.now() };
      settled = false;
    }

    // অ্যানিমেশন শেষ হলে: অপেক্ষায় থাকা ক্লিক চালানো বা অটোপ্লে আবার শুরু
    function onSettled() {
      settled = true;
      flushPending();
      if (queuedDir) { const d = queuedDir; queuedDir = 0; startMove(Math.round(pos) + d, { manual: true }); }
      else scheduleAutoplay(2000);
    }

    // তীর বাটন চাপলে একটি স্লাইড আগে/পরে যাওয়া
    function go(dir, manual) {
      if (dragState.active) return;
      if (move) { queuedDir = dir; return; }
      startMove(Math.round(pos) + dir, { manual: !!manual });
    }

    // সার্চ: লেখা কীওয়ার্ডের সাথে মিলিয়ে স্লাইড নম্বর খোঁজা (কমপক্ষে ২ অক্ষর)
    function findSlide(q) {
      q = q.trim().toLowerCase();
      if (q.length < 2) return -1;
      for (let i = 0; i < SEARCH_KEYS.length; i++) {
        if (SEARCH_KEYS[i].some(k => k.startsWith(q))) return i;
      }
      return -1;
    }

    // সার্চে পাওয়া স্লাইডে সবচেয়ে ছোট পথে যাওয়া
    function goToIndex(target) {
      if (dragState.active) return;
      queuedDir = 0;
      const base = move ? move.to : Math.round(pos);
      const delta = mod(target - base + Math.floor(COUNT / 2), COUNT) - Math.floor(COUNT / 2);
      if (delta === 0) return;
      startMove(base + delta, { manual: true });
    }

    // সার্চ চালানো; না মিললে Enter দিলে বক্স কাঁপে
    function runSearch(isEnter) {
      const q = searchInput.value;
      const idx = findSlide(q);
      if (idx >= 0) {
        searchInput.classList.remove('nomatch');
        goToIndex(idx);
      } else if (isEnter && q.trim()) {
        searchInput.classList.remove('nomatch');
        void searchInput.offsetWidth;
        searchInput.classList.add('nomatch');
      }
    }

    // অটোপ্লে: কিছুক্ষণ পর নিজে নিজে পরের স্লাইডে যাওয়া (সার্চ করা বা পপআপ খোলা থাকলে থামে)
    function scheduleAutoplay(delay) {
      clearTimeout(autoplayTimer);
      if (reduced || !renderer || glContextLost || !settled || move || pausedPointer || pausedFocus || pausedModal || document.hidden) return;
      autoplayTimer = setTimeout(() => {
        if (reduced || !renderer || glContextLost || !settled || move || pausedPointer || pausedFocus || pausedModal || document.hidden) return;
        startMove(Math.round(pos) + 1, { manual: false });
      }, typeof delay === 'number' ? delay : 2000);
    }

    // পেজ প্রথম দেখানোর পর অটোপ্লে শুরু
    function startFirstAutoplay() {
      if (firstAutoplayScheduled || reduced || !renderer || glContextLost || !revealed) return;
      firstAutoplayScheduled = true;
      setTimeout(() => scheduleAutoplay(2000), 1000);
    }

    // প্রতি ফ্রেমে চলে: অ্যানিমেশনের পজিশন বদলানো, লেখা fade করা, ব্যাকগ্রাউন্ড ও বাইক আঁকা
    function tick(now) {
      if (move) {
        const x = clamp((now - move.start) / MOVE_MS, 0, 1);
        pos = move.from + (move.to - move.from) * ease(x);
        if (x >= 1) { pos = move.to; move = null; onSettled(); }
      }

      // বড় লেখা বদলানো: যে স্লাইড কাছে আসে তার লেখা ফুটে ওঠে, বাকিগুলো মিলিয়ে যায়
      if (wordEls.length === COUNT) {
        const lp = mod(pos, COUNT);
        for (let i = 0; i < COUNT; i++) {
          const el = wordEls[i]; if (!el) continue;
          let d = Math.abs(lp - i); d = Math.min(d, COUNT - d);
          el.style.opacity = Math.max(0, 1 - d);
        }
      }
      if ((frameN++ & 7) === 0) ensureNearTextures();

      drawBackground();
      renderSpecIfChanged();
      if (renderer && !glContextLost) renderer.draw(pos, layoutData);
      requestAnimationFrame(tick);
    }

    // সোয়াইপ/ড্র্যাগ: আঙুল রাখা, সরানো ও ছাড়ার তিনটি ধাপ। ছাড়ার সময় গতি দেখে স্লাইড ঠিক হয়
    function onPointerDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (dragState.id !== null) return;
      if (move) { dragState.interruptedTo = move.to; move = null; settled = false; }
      else dragState.interruptedTo = null;
      queuedDir = 0; clearTimeout(autoplayTimer);
      dragState.id = e.pointerId; dragState.startX = e.clientX; dragState.startY = e.clientY;
      dragState.startPos = pos; dragState.active = false; dragState.samples = [{ t: performance.now(), x: e.clientX }];
      pausedPointer = true;
      try { dragSurface.setPointerCapture(e.pointerId); } catch (err) {}
    }

    // আঙুল সরালে বাইক আঙুলের সাথে সরে
    function onPointerMove(e) {
      if (e.pointerId !== dragState.id) return;
      const dx = e.clientX - dragState.startX; const dy = e.clientY - dragState.startY;
      if (!dragState.active) {
        if (Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy)) { dragState.active = true; dragSurface.classList.add('dragging'); }
        else if (Math.abs(dy) > 5 && Math.abs(dy) > Math.abs(dx)) { endDrag(e, true); return; }
      }
      if (!dragState.active) return;
      e.preventDefault();
      if (!layoutData) return;
      pos = dragState.startPos - dx / Math.max(1, layoutData.step);
      const now = performance.now(); dragState.samples.push({ t: now, x: e.clientX });
      while (dragState.samples.length && now - dragState.samples[0].t > 90) dragState.samples.shift();
    }

    // আঙুল ছাড়লে সবচেয়ে কাছের স্লাইডে বসে যাওয়া
    function endDrag(e, cancelled) {
      if (e.pointerId !== dragState.id) return;
      const wasActive = dragState.active; const interruptedTo = dragState.interruptedTo;
      if (wasActive) {
        let speed = 0; const samples = dragState.samples;
        if (samples.length > 1) {
          const last = samples[samples.length - 1]; const first = samples[0];
          if (performance.now() - last.t < 90) { const dt = last.t - first.t; if (dt > 0) speed = (last.x - first.x) / dt; }
        }
        let target = Math.round(pos);
        if (!cancelled && Math.abs(speed) > 0.45) target = speed < 0 ? Math.ceil(pos) : Math.floor(pos);
        announce(target);
        if (reduced) { pos = target; settled = true; move = null; }
        else {
          const remaining = Math.min(1, Math.abs(target - pos)); const dir = Math.sign(target - pos);
          move = { from: target - dir, to: target, start: performance.now() - inverseEase(1 - remaining) * MOVE_MS };
          settled = false;
        }
      } else {
        if (interruptedTo != null) startMove(interruptedTo, { manual: true });
        else { pos = Math.round(pos); settled = true; }
      }
      dragState.id = null; dragState.active = false; dragState.interruptedTo = null;
      pausedPointer = false; dragSurface.classList.remove('dragging');
      try { dragSurface.releasePointerCapture(e.pointerId); } catch (err) {}
      if (!move && settled) scheduleAutoplay(2000);
    }

    function onPointerUp(e) { if (e.pointerId === dragState.id) endDrag(e, false); }
    function onPointerCancel(e) { if (e.pointerId === dragState.id) endDrag(e, true); }
    function onLostPointerCapture(e) { if (e.pointerId === dragState.id) endDrag(e, true); }

    // ছবির প্রসেসিং: মূল ছবির কিছু লোগো/দাগ মুছে আশেপাশের রং দিয়ে ভরাট করা (শুধু প্রথম ৪টি বাইকের জন্য)
    function sampleRGB(orig, w, h, x, y, out) {
      if (x < 0) x = 0; else if (x > w - 1) x = w - 1;
      if (y < 0) y = 0; else if (y > h - 1) y = h - 1;
      const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
      const fx = x - x0, fy = y - y0;
      for (let c = 0; c < 3; c++) {
        const v00 = orig[(y0 * w + x0) * 4 + c], v10 = orig[(y0 * w + x1) * 4 + c], v01 = orig[(y1 * w + x0) * 4 + c], v11 = orig[(y1 * w + x1) * 4 + c];
        out[c] = v00 * (1 - fx) * (1 - fy) + v10 * fx * (1 - fy) + v01 * (1 - fx) * fy + v11 * fx * fy;
      }
    }

    function avgAlong(orig, w, h, cx, cy, ux, uy, out) {
      const tmp = [0, 0, 0];
      out[0] = 0; out[1] = 0; out[2] = 0;
      for (const k of [-3, 0, 3]) { sampleRGB(orig, w, h, cx + ux * k, cy + uy * k, tmp); out[0] += tmp[0]; out[1] += tmp[1]; out[2] += tmp[2]; }
      out[0] /= 3; out[1] /= 3; out[2] /= 3;
    }

    function paintMark(data, orig, w, h, mark, cropLeft, cropTop, scale) {
      const ax = mark.x0 * scale - cropLeft, ay = mark.y0 * scale - cropTop;
      const bx = mark.x1 * scale - cropLeft, by = mark.y1 * scale - cropTop;
      const half = mark.half * scale;
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      if (len < 0.001) return;
      const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      const minX = Math.max(0, Math.floor(Math.min(ax, bx) - half - 20)), maxX = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + half + 20));
      const minY = Math.max(0, Math.floor(Math.min(ay, by) - half - 20)), maxY = Math.min(h - 1, Math.ceil(Math.max(ay, by) + half + 20));
      const samplePlus = [0, 0, 0], sampleMinus = [0, 0, 0];

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const px = x + 0.5, py = y + 0.5, rx = px - ax, ry = py - ay;
          const along = rx * ux + ry * uy, n = rx * nx + ry * ny;
          const out = Math.max(-3 - along, along - len - 3, 0);
          const band = clamp((half + 1.5 - Math.abs(n)) / 2.5, 0, 1);
          const weight = band * Math.max(0, 1 - out / 4);
          if (weight <= 0.0001) continue;
          const projx = ax + ux * along, projy = ay + uy * along;
          avgAlong(orig, w, h, projx + nx * (half + 2), projy + ny * (half + 2), ux, uy, samplePlus);
          avgAlong(orig, w, h, projx - nx * (half + 2), projy - ny * (half + 2), ux, uy, sampleMinus);
          const mix = clamp((n + half) / (2 * half), 0, 1), idx = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) {
            const fill = sampleMinus[c] * (1 - mix) + samplePlus[c] * mix;
            data[idx + c] = data[idx + c] * (1 - weight) + fill * weight;
          }
        }
      }
    }

    // বাইকের নিচের ছায়া আঁকা
    function drawShadow(ctx, cx, cy, rx, ry, a) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgba(10,7,10,' + a + ')');
      g.addColorStop(0.45, 'rgba(10,7,10,' + (a * 0.55) + ')');
      g.addColorStop(1, 'rgba(10,7,10,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    // মূল ছবি থেকে ৪টি বাইক কেটে আলাদা টেক্সচার বানানো
    function buildTextures(img) {
      const scale = img.naturalWidth / 3840;
      return SLIDES.slice(0, 4).map(slide => {
        const l = Math.round(slide.bounds[0] * scale), t = Math.round(slide.bounds[1] * scale);
        const r = Math.round(slide.bounds[2] * scale), b = Math.round(slide.bounds[3] * scale);
        const cw = Math.max(1, r - l), ch = Math.max(1, b - t);
        const crop = document.createElement('canvas'); crop.width = cw; crop.height = ch;
        const cctx = crop.getContext('2d'); cctx.drawImage(img, l, t, cw, ch, 0, 0, cw, ch);
        const imageData = cctx.getImageData(0, 0, cw, ch);
        const original = new Uint8ClampedArray(imageData.data), data = imageData.data;

        for (let i = 3; i < data.length; i += 4) {
          const a = data[i]; data[i] = a < 8 ? 0 : Math.min(255, Math.round((a - 6) * 255 / 236));
        }
        for (const mark of slide.marks) paintMark(data, original, cw, ch, mark, l, t, scale);
        cctx.putImageData(imageData, 0, 0);

        const out = document.createElement('canvas'); out.width = 2048; out.height = 1024;
        const octx = out.getContext('2d');
        drawShadow(octx, 1024, 954, 1010, 58, 0.30); drawShadow(octx, 1024, 956, 720, 34, 0.26);
        drawShadow(octx, 134 + 0.158 * 1780, 957, 300, 26, 0.85); drawShadow(octx, 134 + 0.843 * 1780, 957, 300, 26, 0.85);
        const bikeW = 1780; const bikeH = ch * (bikeW / cw);
        octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
        octx.drawImage(crop, 134, 960 - bikeH, bikeW, bikeH);
        out.contentW = bikeW; out.contentH = bikeH;
        return out;
      });
    }

    // নিজের ছবি (tas, mead, himal, jihad, omor) প্রস্তুত করা: সাদা ব্যাকগ্রাউন্ড মোছা, বাইকের মাপে কাটা, ছায়া যোগ করা। safe=true হলে শুধু কিনারার সাদা মোছে
    function processCustomBike(img, safe) {
      const temp = document.createElement('canvas');
      temp.width = img.naturalWidth; temp.height = img.naturalHeight;
      const tCtx = temp.getContext('2d'); tCtx.drawImage(img, 0, 0);

      const imgData = tCtx.getImageData(0, 0, temp.width, temp.height);
      const data = imgData.data;
      let hasAlpha = false;
      for (let i = 3; i < data.length; i += 4) { if (data[i] < 250) { hasAlpha = true; break; } }
      if (!hasAlpha && safe) {
        const w = temp.width, h = temp.height;
        const seen = new Uint8Array(w * h);
        const stack = [];
        const isBg = p => data[p*4] >= 232 && data[p*4+1] >= 232 && data[p*4+2] >= 232;
        for (let x = 0; x < w; x++) { stack.push(x); stack.push((h - 1) * w + x); }
        for (let y = 0; y < h; y++) { stack.push(y * w); stack.push(y * w + w - 1); }
        while (stack.length) {
          const p = stack.pop();
          if (seen[p] || !isBg(p)) continue;
          seen[p] = 1; data[p*4+3] = 0;
          const x = p % w, y = (p - x) / w;
          if (x > 0) stack.push(p - 1);
          if (x < w - 1) stack.push(p + 1);
          if (y > 0) stack.push(p - w);
          if (y < h - 1) stack.push(p + w);
        }
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] >= 251 && data[i+1] >= 251 && data[i+2] >= 251) data[i+3] = 0;
        }
      }
      for (let i = 0; i < data.length; i += 4) {
        if (!hasAlpha && !safe && data[i] > 240 && data[i+1] > 240 && data[i+2] > 240) data[i+3] = 0;
      }
      tCtx.putImageData(imgData, 0, 0);

      let minX = temp.width, minY = temp.height, maxX = 0, maxY = 0;
      for (let y = 0; y < temp.height; y++) {
        for (let x = 0; x < temp.width; x++) {
          if (data[(y * temp.width + x) * 4 + 3] > 10) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
      }

      const cropW = maxX - minX + 1; const cropH = maxY - minY + 1;
      if (cropW <= 0 || cropH <= 0) return temp;

      const out = document.createElement('canvas'); out.width = 2048; out.height = 1024;
      const ctx = out.getContext('2d');

      drawShadow(ctx, 1024, 954, 1010, 58, 0.30); drawShadow(ctx, 1024, 956, 720, 34, 0.26);
      drawShadow(ctx, 134 + 0.158 * 1780, 957, 300, 26, 0.85); drawShadow(ctx, 134 + 0.843 * 1780, 957, 300, 26, 0.85);

      const maxW = 1780; const maxH = 960;
      const scale = Math.min(maxW / cropW, maxH / cropH);
      const drawW = cropW * scale; const drawH = cropH * scale;
      const drawX = 134 + (maxW - drawW) / 2;
      const drawY = 960 - drawH;

      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(temp, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);
      out.contentW = drawW; out.contentH = drawH;

      return out;
    }

    // কোন বাইক স্ক্রিনের কোথায় কত বড় আঁকা হবে তা হিসাব করা (মাঝেরটা বড়, পাশেরগুলো ছোট ও ঝাপসা)
    function getQuads(p, layout) {
      if (!layout) return [];
      const bikeCenterX = layout.bikeCenterX, bikeCenterY = layout.bikeCenterY, bikeWidth = layout.bikeWidth;
      const step = Math.max(0.000001, layout.step);
      const reach = Math.ceil((W / 2 + 0.4 * bikeWidth) / step) + 1;
      const base = Math.floor(p), items = [];

      for (let i = base - reach; i <= base + reach; i++) {
        const o = i - p; const t = Math.min(1, Math.abs(o));
        const s = 1 + (SIDE_SCALE - 1) * t;
        const cx = bikeCenterX + o * step; const q0 = bikeWidth * s / 1780;
        const tx = mod(i, COUNT); if (!textures || !textures[tx]) continue; const contentW = textures[tx].contentW || 1780;
        const f = layout.tall ? Math.min(TEX_SCALE[tx], (0.94 * W) / (contentW * q0)) : 1; const q = q0 * f;
        const left = cx - 1024 * q; const top = (bikeCenterY + 469.5 * q0) - 960 * q;
        const w = 2048 * q; const h = 1024 * q; const sigma = SIDE_BLUR * (bikeWidth / 762) * t;

        if (left > W + 20 || left + w < -20 || top > H + 20 || top + h < -20) continue;
        items.push({ tex: mod(i, COUNT), o, left, top, w, h, sigma });
      }
      items.sort((a, b) => Math.abs(b.o) - Math.abs(a.o));
      return items;
    }

    // WebGL শেডার সেটআপ (দ্রুত ছবি আঁকার জন্য)
    function compileShader(gl, type, src) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(sh); gl.deleteShader(sh); throw new Error(log || 'shader compile failed'); }
      return sh;
    }

    function createProgram(gl, vsSrc, fsSrc) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc); const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
      const program = gl.createProgram(); gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
      gl.deleteShader(vs); gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { const log = gl.getProgramInfoLog(program); gl.deleteProgram(program); throw new Error(log || 'program link failed'); }
      return program;
    }

    // WebGL না চললে সাধারণ 2D ক্যানভাস দিয়ে আঁকার ব্যবস্থা
    function create2DRenderer(canvases) {
      const ctx = bikeCanvas.getContext('2d'); if (!ctx) return null;
      return {
        resize() {},
        draw(p, layout) {
          ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, bikeCanvas.width, bikeCanvas.height);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const items = getQuads(p, layout);
          for (const it of items) {
            ctx.save(); ctx.filter = it.sigma > 0.06 ? 'blur(' + it.sigma + 'px)' : 'none';
            ctx.drawImage(canvases[it.tex], it.left, it.top, it.w, it.h); ctx.restore();
          }
        }
      };
    }

    // WebGL দিয়ে বাইক আঁকা: ঝাপসা ইফেক্ট সহ
    function createRenderer(canvases) {
      const gl = bikeCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return create2DRenderer(canvases);

      try {
        const vsSrc = [
          'attribute vec2 a_pos; uniform vec2 u_res; uniform vec4 u_rect; uniform vec4 u_uv; varying vec2 v_uv;',
          'void main(){ vec2 p = u_rect.xy + a_pos * u_rect.zw;',
          'vec2 clip = vec2(p.x / u_res.x * 2.0 - 1.0, 1.0 - p.y / u_res.y * 2.0);',
          'gl_Position = vec4(clip, 0.0, 1.0); v_uv = mix(u_uv.xy, u_uv.zw, a_pos); }'
        ].join('\n');
        const fsSrc = [
          'precision highp float; varying vec2 v_uv; uniform sampler2D u_tex;',
          'uniform vec2 u_sigmaUV; uniform float u_blur; uniform float u_mipBias;',
          'void main(){ if (u_blur < 0.5) { gl_FragColor = texture2D(u_tex, v_uv, u_mipBias); }',
          'else { float total = 0.0; vec4 sum = vec4(0.0);',
          'for (int i = 0; i < 28; i++) { float f = float(i) + 0.5; float r = sqrt(f / 28.0);',
          'float a = f * 2.399963; float w = exp(-2.0 * r * r); vec2 off = vec2(cos(a), sin(a)) * r * u_sigmaUV;',
          'sum += texture2D(u_tex, v_uv + off, u_mipBias) * w; total += w; } gl_FragColor = sum / total; } }'
        ].join('\n');

        const program = createProgram(gl, vsSrc, fsSrc);
        const loc = { res: gl.getUniformLocation(program, 'u_res'), rect: gl.getUniformLocation(program, 'u_rect'), uv: gl.getUniformLocation(program, 'u_uv'), tex: gl.getUniformLocation(program, 'u_tex'), sigma: gl.getUniformLocation(program, 'u_sigmaUV'), blur: gl.getUniformLocation(program, 'u_blur'), bias: gl.getUniformLocation(program, 'u_mipBias') };
        const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(program, 'a_pos'); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
        const uploadTex = canvas => {
          const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          if (anisoExt) { const max = gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT); gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, max)); }
          return tex;
        };
        const glTextures = [], glSrc = [];
        const syncTextures = () => {
          for (let i = 0; i < canvases.length; i++) {
            const cv = canvases[i];
            if (glSrc[i] === cv) continue;
            if (glTextures[i]) gl.deleteTexture(glTextures[i]);
            glTextures[i] = cv ? uploadTex(cv) : null; glSrc[i] = cv;
          }
        };
        syncTextures();

        return {
          resize() {},
          draw(p, layout) {
            syncTextures();
            gl.viewport(0, 0, bikeCanvas.width, bikeCanvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            const items = getQuads(p, layout); if (!items.length) return;
            gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

            for (const it of items) {
              if (!glTextures[it.tex]) continue;
              const sigma = it.sigma; let pad = 0, uvL = 0, uvT = 0, uvR = 1, uvB = 1, blur = 0, sx = 0, sy = 0, bias = -0.35;
              if (sigma > 0.06) {
                pad = 2.2 * sigma; uvL = -pad / it.w; uvT = -pad / it.h; uvR = 1 + pad / it.w; uvB = 1 + pad / it.h;
                blur = 1; sx = 2 * sigma / it.w; sy = 2 * sigma / it.h; bias = Math.log2(Math.max(1, sigma * dpr * 0.55));
              }
              gl.uniform2f(loc.res, W, H); gl.uniform4f(loc.rect, it.left - pad, it.top - pad, it.w + 2 * pad, it.h + 2 * pad);
              gl.uniform4f(loc.uv, uvL, uvT, uvR, uvB); gl.uniform1f(loc.blur, blur); gl.uniform2f(loc.sigma, sx, sy); gl.uniform1f(loc.bias, bias);
              gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glTextures[it.tex]); gl.uniform1i(loc.tex, 0);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
            }
          }
        };
      } catch (err) { return create2DRenderer(canvases); }
    }

    // ছবি লোড করা; নিজের ছবি না পেলে সমস্যা না করে বাদ দেয়
    function loadImage(url, custom) {
      return new Promise((resolve, reject) => {
        const img = new Image(); img.crossOrigin = 'anonymous';
        let triedPng = false; let isCustom = (custom || url === CUSTOM_BIKE_URL || url === CUSTOM_MEAD_URL || url === CUSTOM_HIMAL_URL || url === CUSTOM_JIHAD_URL || url === CUSTOM_OMOR_URL);
        img.onload = () => resolve(img);
        img.onerror = () => {
          if (!isCustom && !triedPng) { triedPng = true; img.src = PNG_URL; }
          else reject(new Error('image failed: ' + url));
        };
        img.src = url;
      });
    }

    // ফন্ট ও ছবি দুটোই লোড হলে পেজ দেখানো
    function checkReady() { if (fontLoaded && imageReady && !revealed) reveal(); }

    // পেজ দেখানো: সব এলিমেন্ট নিচ থেকে fade-in হয়ে আসে
    function reveal() {
      if (revealed) return; revealed = true; hero.classList.remove('pending');
      if (!reduced) {
        const items = [[wordEl, 0], [bikeCanvas, 60], [document.querySelector('.nav'), 120], [document.querySelector('.searchBox'), 120], [document.querySelector('.acctBtn'), 120], [prevBtn, 150], [nextBtn, 150], [storyBtn, 150], [specPanel, 150]];
        for (const [el, delay] of items) {
          if (!el) continue;
          el.animate([{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], { duration: 850, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        }
      }
      startFirstAutoplay();
    }

    // বাটনে কিবোর্ড ফোকাস থাকলে অটোপ্লে থামানো
    function updateFocusPause() {
      const focused = [specsBtn, prevBtn, nextBtn, storyBtn].some(btn => { try { return btn.matches(':focus-visible'); } catch (err) { return false; } });
      if (searchInput === document.activeElement) return;
      if (focused !== pausedFocus) { pausedFocus = focused; if (pausedFocus) clearTimeout(autoplayTimer); else if (settled) scheduleAutoplay(2000); }
    }

    // স্টোরি শেয়ার: স্টোরির ছবিতে বসানো লেখা ও স্পেক (এখানে বদলালে স্টোরিতেও বদলাবে)
    const STORY_WORDS = ['RIDE OUT', 'Taswaf', 'Mead', 'Himal', 'Jihad', 'Omor'];
    let storyBlob = null, storyUrl = '', storyName = 'halvenmotos.png', storyIdx = 0;

    // গোল কোণা বক্স আঁকার হেল্পার
    function roundRectPath(ctx, x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    // বর্তমান স্লাইড থেকে ১০৮০x১৯২০ স্টোরি ছবি বানানো (Instagram/Facebook স্টোরির সাইজ)। উপর-নিচের ~২৫০px খালি রাখা হয়, কারণ অ্যাপ ওখানে বাটন দেখায়
    function renderStory(idx) {
      return new Promise(resolve => {
        const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
        const ctx = c.getContext('2d');
        const FONT = '"Albert Sans", Arial, sans-serif';

        const base = hexToRgb(SLIDES[idx].color);
        // ব্যাকগ্রাউন্ড: স্লাইডের রং অনুযায়ী গ্র্যাডিয়েন্ট
        const bg = ctx.createLinearGradient(0, 0, 0, 1920);
        [[0, -0.34], [0.14, -0.2], [0.3, 0], [0.55, 0.3], [0.78, 0.62], [1, 0.82]].forEach(([p, t]) => {
          const cc = colorForAmount(base, t); bg.addColorStop(p, 'rgb(' + cc.join(',') + ')');
        });
        ctx.fillStyle = bg; ctx.fillRect(0, 0, 1080, 1920);

        // উপরের ডট প্যাটার্ন
        for (let y = 30, r = 0; y < 900; y += 50, r++) {
          for (let x = (r % 2) * 27; x < 1080; x += 54) {
            ctx.fillStyle = 'rgba(255,255,255,' + (0.29 * (1 - y / 900)).toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
          }
        }

        ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.font = '400 46px ' + FONT;
        // উপরে ব্র্যান্ড নাম
        ctx.fillText('HalvenMotos®', 540, 330);

        // বড় লেখা ও বাইক বসানো: দুটো একসাথে মাঝামাঝি জায়গায় আনা হয়
        const tex = textures[idx];
        const cw = tex.contentW || 1780, ch = tex.contentH || 940;
        const sc = Math.min(1000 / cw, 780 / ch);
        const word = STORY_WORDS[idx];
        let size = 360;
        ctx.font = '450 ' + size + 'px ' + FONT;
        const ww = ctx.measureText(word).width;
        if (ww > 960) { size = size * 960 / ww; ctx.font = '450 ' + size + 'px ' + FONT; }
        const wordBase = 700, bikeTop = 620;
        const ground = bikeTop + ch * sc;
        const off = Math.max(0, (450 + 1420) / 2 - (wordBase - size * 0.7 + ground) / 2);

        ctx.fillStyle = '#fff';
        ctx.fillText(word, 540, wordBase + off);
        ctx.drawImage(tex, 540 - 1024 * sc, ground + off - 960 * sc, 2048 * sc, 1024 * sc);

        // নিচে স্পেক প্যানেল (Top Speed, Acceleration, Engine)
        const stats = storyStats(idx);
        if (stats.length) { roundRectPath(ctx, 60, 1460, 960, 190, 44); ctx.fillStyle = 'rgba(246,246,246,0.95)'; ctx.fill(); }
        stats.forEach((st, i) => {
          const x = 220 + i * 320;
          ctx.fillStyle = '#1d222b'; ctx.font = '560 46px ' + FONT; ctx.fillText(st[0], x, 1545);
          ctx.fillStyle = '#4b4f57'; ctx.font = '400 30px ' + FONT; ctx.fillText(st[1], x, 1595);
          if (i) { ctx.fillStyle = 'rgba(29,34,43,0.12)'; ctx.fillRect(x - 160, 1495, 2, 110); }
        });

        // ছবিকে PNG ফাইলে রূপান্তর
        c.toBlob(b => resolve(b), 'image/png');
      });
    }

    // শেয়ারের জন্য PNG ফাইল অবজেক্ট বানানো
    function storyFile() { return new File([storyBlob], storyName, { type: 'image/png' }); }

    // ফোনের নিজস্ব শেয়ার মেনু ছবি ফাইল শেয়ার করতে পারে কিনা যাচাই (কম্পিউটারে সাধারণত পারে না)
    function canShareStory() {
      try { return !!(storyBlob && navigator.share && navigator.canShare && navigator.canShare({ files: [storyFile()] })); }
      catch (err) { return false; }
    }

    // Add Story চাপলে: অটোপ্লে থামিয়ে স্টোরি ছবি বানানো ও প্রিভিউ দেখানো
    async function openStory() {
      if (!textures || !textures[mod(Math.round(pos), COUNT)] || !storyModal.hidden) return;
      storyIdx = mod(Math.round(pos), COUNT);
      pausedModal = true; clearTimeout(autoplayTimer);
      storyBlob = null; storyPreview.removeAttribute('src');
      storyShare.hidden = true; storySave.hidden = true;
      storyHint.textContent = 'Preparing your story…';
      storyModal.hidden = false;
      const blob = await renderStory(storyIdx);
      if (storyModal.hidden || !blob) return;
      storyBlob = blob;
      storyName = 'halvenmotos-' + STORY_WORDS[storyIdx].toLowerCase().replace(/\s+/g, '-') + '.png';
      if (storyUrl) URL.revokeObjectURL(storyUrl);
      storyUrl = URL.createObjectURL(blob); storyPreview.src = storyUrl;
      const canShare = canShareStory();
      storyShare.hidden = !canShare; storySave.hidden = false;
      storyHint.textContent = canShare
        ? 'Tap Share, pick Instagram or Facebook, then choose Story.'
        : 'Save the image, then add it to your Instagram or Facebook story from the app.';
    }

    // পপআপ বন্ধ করে অটোপ্লে আবার চালু
    function closeStory() {
      storyModal.hidden = true; pausedModal = false;
      if (settled) scheduleAutoplay(2000);
    }

    // স্টোরি বাটনগুলোর ক্লিক সংযোগ: Share = ফোনের শেয়ার মেনু (সেখান থেকে Instagram/Facebook বেছে Story নেওয়া যায়), Save = ছবি ডাউনলোড
    function setupStory() {
      storyBtn.addEventListener('click', openStory);
      storyClose.addEventListener('click', closeStory);
      storyModal.addEventListener('click', e => { if (e.target === storyModal) closeStory(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !storyModal.hidden) closeStory(); });
      storyShare.addEventListener('click', async () => {
        if (!storyBlob) return;
        try { await navigator.share({ files: [storyFile()], title: 'HalvenMotos', text: 'HalvenMotos ' + STORY_WORDS[storyIdx] }); } catch (err) {}
      });
      storySave.addEventListener('click', () => {
        if (!storyBlob) return;
        const a = document.createElement('a'); a.href = storyUrl; a.download = storyName;
        document.body.appendChild(a); a.click(); a.remove();
      });
    }

    // বাইকের তথ্য (অনলাইন থেকে সংগৃহীত, আনুমানিক)। index = স্লাইড নম্বর। নতুন/ভুল তথ্য এখানেই বদলাও
    // model = প্যানেলের শিরোনাম, tag = ছোট বর্ণনা, specs = প্যানেলের ৬টি আইটেম [আইকন, লেবেল, মান]
    // story = স্টোরি ছবিতে যে ৩টি specs আইটেম দেখাবে (specs এর index), more = পূর্ণ স্পেক শিটের সারি, note = নিচের টীকা
    const R15_V3 = {
      model: 'Yamaha R15 V3', tag: 'Full-faired sports · 155 cc',
      specs: [['engine', 'Engine', '155 cc'], ['bolt', 'Power', '19 PS'], ['fan', 'Torque', '14.7 Nm'], ['gauge', 'Top Speed', '~140 km/h'], ['drop', 'Fuel Tank', '11 L'], ['weight', 'Weight', '142 kg']],
      story: [3, 1, 0],
      more: [['Engine', 'Liquid-cooled, 4-stroke, SOHC, 4-valve'], ['Displacement', '155 cc'], ['Max power', '~19 PS @ 10,000 rpm'], ['Max torque', '14.7 Nm @ 8,500 rpm'], ['Fuel system', 'Fuel injection'], ['Gearbox', '6-speed, assist & slipper clutch'], ['Top speed', '~140 km/h (approx.)'], ['Mileage', '~40–45 km/l (approx.)'], ['Fuel tank', '11 L'], ['Kerb weight', '137–142 kg'], ['Brakes', 'Disc front & rear, dual-channel ABS (Indian version)'], ['Seat height', '815 mm'], ['Wheelbase', '1,325 mm'], ['Ground clearance', '155–170 mm']],
      note: 'Figures are approximate and vary by variant and market. Sources: Yamaha Motor, BikeBD, MotorcycleValley, DeshiBiker.'
    };
    const BIKES = [
      {
        model: 'HalvenMotos Ride Out', tag: 'Concept superbike',
        specs: [['pin', 'Range (per tank)', '310 km'], ['gauge', 'Top Speed', '299 km/h'], ['bolt', 'Acceleration', '2.9 seconds'], ['fan', 'Cooling', 'Liquid'], ['engine', 'Engine Layout', '1200 cc V4'], ['seat', 'Seat Capacity', '2 seats']],
        story: [1, 2, 4],
        more: [['Range (per tank)', '310 km'], ['Top speed', '299 km/h'], ['Acceleration', '2.9 seconds'], ['Cooling', 'Liquid'], ['Engine layout', '1200 cc V4'], ['Seat capacity', '2 seats']],
        note: 'HalvenMotos concept bike. Figures are indicative.'
      },
      {
        model: 'Taswaf’s bike', tag: 'Details coming soon',
        specs: [['engine', 'Engine', '—'], ['bolt', 'Power', '—'], ['fan', 'Torque', '—'], ['gauge', 'Top Speed', '—'], ['drop', 'Fuel Tank', '—'], ['weight', 'Weight', '—']],
        story: [],
        more: [],
        note: 'The model details for this bike have not been added yet.'
      },
      R15_V3,
      {
        model: 'Yamaha R15 V4', tag: 'Full-faired sports · 155 cc',
        specs: [['engine', 'Engine', '155 cc'], ['bolt', 'Power', '18.4 PS'], ['fan', 'Torque', '14.2 Nm'], ['gauge', 'Top Speed', '~140 km/h'], ['drop', 'Fuel Tank', '11 L'], ['weight', 'Weight', '142 kg']],
        story: [3, 1, 0],
        more: [['Engine', 'Liquid-cooled, 4-stroke, SOHC, 4-valve, VVA'], ['Displacement', '155 cc'], ['Max power', '18.4 PS @ 10,000 rpm'], ['Max torque', '14.2 Nm @ 7,500 rpm'], ['Fuel system', 'Fuel injection'], ['Gearbox', '6-speed, assist & slipper clutch'], ['Top speed', '~140–145 km/h (approx.)'], ['Mileage', '~40–45 km/l (approx.)'], ['Fuel tank', '11 L'], ['Kerb weight', '142 kg (with oil & full tank)'], ['Suspension', 'USD front fork, linked-type monoshock'], ['Brakes', '282 mm front disc, dual-channel ABS'], ['Seat height', '815 mm'], ['Wheelbase', '1,325 mm'], ['Ground clearance', '170 mm']],
        note: 'Figures are approximate and vary by market. Sources: Yamaha Motor, BikeBD, MotorcycleValley, DeshiBiker, Autocar India.'
      },
      R15_V3,
      {
        model: 'Bajaj Pulsar NS160', tag: 'Naked sports · 160 cc',
        specs: [['engine', 'Engine', '160 cc'], ['bolt', 'Power', '~16 PS'], ['fan', 'Torque', '14.6 Nm'], ['gauge', 'Top Speed', '~120 km/h'], ['drop', 'Fuel Tank', '12 L'], ['weight', 'Weight', '~148 kg']],
        story: [3, 1, 0],
        more: [['Engine', 'Oil-cooled, 4-stroke, single cylinder'], ['Displacement', '160.3 cc'], ['Max power', '~15.5–17 PS @ 8,500–9,000 rpm'], ['Max torque', '14.6 Nm @ 6,500–7,250 rpm'], ['Gearbox', '5-speed'], ['Top speed', '~120 km/h (approx.)'], ['Mileage', '~40–42 km/l (approx.)'], ['Fuel tank', '12 L'], ['Kerb weight', '148–152 kg'], ['Brakes', 'Disc brakes, ABS on Fi ABS variant'], ['Seat height', '805 mm'], ['Wheelbase', '~1,370 mm'], ['Ground clearance', '~167 mm']],
        note: 'Figures are approximate and vary by version (DTSi / Fi ABS). Sources: BikeBD, MotorcycleBD, MotorcycleValley, Autocar India.'
      }
    ];

    // স্পেক আইটেমের আইকন: [viewBox, SVG পাথ]
    const ICONS = {
      pin: ['-1 0 22 22', '<path d="M10 20.5S2 13.4 2 8.6a8 8 0 0 1 16 0c0 4.8-8 11.9-8 11.9z"/><path d="M10 13.6s-4.2-2.2-4.2-5.2a4.2 4.2 0 0 1 8.4 0c0 3-4.2 5.2-4.2 5.2z"/><circle cx="10" cy="8.5" r=".9"/>'],
      gauge: ['-1 0 22 22', '<path d="M10 11.5V2.8a8.7 8.7 0 1 1-6.6 3z"/>'],
      bolt: ['-1 0 22 22', '<path d="M7.2 2h7.3l-2.4 6.6h5.2L6.8 20.4l2.1-7.8H3.3z"/>'],
      fan: ['-1 0 22 22', '<circle cx="10" cy="11" r="2"/><path d="M10 9C6 7 6.2 2.6 9.4 2.4c3.4-.2 3.5 4 .6 6.6zM12 11c2-4 6.4-3.8 6.6-.6.2 3.4-4 3.5-6.6.6zM10 13c4 2 3.8 6.4.6 6.6-3.4.2-3.5-4-.6-6.6zM8 11c-2 4-6.4 3.8-6.6.6C1.2 8.2 5.4 8.1 8 11z"/>'],
      engine: ['0 0 22 22', '<path d="m8.6 14.4-6-7.3 4.6-3.8 3.8 4.6 3.8-4.6 4.6 3.8-6 7.3M4.5 9.4l4.6-3.8M17.5 9.4l-4.6-3.8"/><circle cx="11" cy="15.8" r="3.6"/><circle cx="11" cy="15.8" r=".9"/>'],
      seat: ['-1 0 22 22', '<path d="M5.4 12.2V5.6A3.6 3.6 0 0 1 9 2h2a3.6 3.6 0 0 1 3.6 3.6v6.6"/><path d="M5.4 12.2h9.2l2 3.2a1.5 1.5 0 0 1-1.3 2.3H4.7a1.5 1.5 0 0 1-1.3-2.3zM7.4 17.7v2.6M12.6 17.7v2.6"/>'],
      drop: ['0 0 22 22', '<path d="M11 2.5S5 9.4 5 13.6a6 6 0 0 0 12 0C17 9.4 11 2.5 11 2.5z"/><path d="M8.6 14.2a2.6 2.6 0 0 0 2.4 2.4"/>'],
      weight: ['0 0 22 22', '<circle cx="11" cy="5.2" r="2.2"/><path d="M7.6 8.4h6.8l2.4 10.6H5.2z"/>']
    };

    const specList = document.getElementById('specList');
    const specTitle = document.getElementById('specTitle');
    const socialLink = document.getElementById('socialLink');
    const specModal = document.getElementById('specModal');
    const sheetTag = document.getElementById('sheetTag');
    const sheetTitle = document.getElementById('sheetTitle');
    const sheetGrid = document.getElementById('sheetGrid');
    const sheetNote = document.getElementById('sheetNote');
    let shownSpec = -1;

    // কমিউনিটি স্লাইডের সোশ্যাল লোগো: লিংক থাকলে আইকন, না থাকলে সম্পূর্ণ লুকানো
    function renderSocial(idx) {
      const meta = window.HMSocial && SLIDES[idx] ? window.HMSocial.info(SLIDES[idx].social) : null;
      if (!meta) {
        socialLink.hidden = true;
        socialLink.removeAttribute('href');
        socialLink.removeAttribute('title');
        socialLink.removeAttribute('aria-label');
        socialLink.removeAttribute('data-platform');
        socialLink.innerHTML = '';
        return;
      }
      socialLink.hidden = false;
      socialLink.href = meta.url;
      socialLink.dataset.platform = meta.id;
      socialLink.title = 'Open ' + meta.name + ' profile';
      socialLink.setAttribute('aria-label', 'Open ' + meta.name + ' profile');
      socialLink.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + meta.path + '"/></svg>';
    }

    // প্যানেলে এই স্লাইডের বাইকের নাম ও ৬টি স্পেক বসানো; accent রং স্লাইডের রং থেকে নেওয়া
    function renderSpecs(idx) {
      const b = BIKES[idx]; if (!b) return;
      const first = shownSpec === -1; shownSpec = idx;
      specTitle.textContent = b.model;
      renderSocial(idx);
      specList.innerHTML = b.specs.map(r => {
        const ic = ICONS[r[0]];
        return '<li class="specItem"><svg class="specIcon" viewBox="' + ic[0] + '" aria-hidden="true">' + ic[1] + '</svg><div class="specText"><dl><dt class="specLabel">' + esc(r[1]) + '</dt><dd class="specValue">' + esc(r[2]) + '</dd></dl></div></li>';
      }).join('');
      const ac = colorForAmount(hexToRgb(SLIDES[idx].color), 0.12);
      document.documentElement.style.setProperty('--accent', 'rgb(' + ac.join(',') + ')');
      if (!first) { specPanel.classList.remove('swap'); void specPanel.offsetWidth; specPanel.classList.add('swap'); }
      if (!specModal.hidden) fillSheet(idx);
    }

    // প্রতি ফ্রেমে চলে: স্লাইড বদলালে (মাঝপথ পেরোলে) প্যানেল আপডেট
    function renderSpecIfChanged() {
      const i = mod(Math.round(pos), COUNT);
      if (i !== shownSpec) renderSpecs(i);
    }

    // পূর্ণ স্পেক শিটের ভেতরের লেখা বসানো
    function fillSheet(idx) {
      const b = BIKES[idx];
      sheetTag.textContent = b.tag; sheetTitle.textContent = b.model;
      sheetGrid.innerHTML = b.more.map(r => '<div class="sheetRow"><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('');
      sheetNote.textContent = b.note;
    }

    function openSheet() {
      fillSheet(shownSpec < 0 ? 0 : shownSpec);
      specModal.hidden = false; pausedModal = true; clearTimeout(autoplayTimer);
    }

    function closeSheet() {
      specModal.hidden = true; pausedModal = false;
      if (settled) scheduleAutoplay(2000);
    }

    function setupSpecs() {
      specsBtn.addEventListener('click', openSheet);
      document.getElementById('specClose').addEventListener('click', closeSheet);
      specModal.addEventListener('click', e => { if (e.target === specModal) closeSheet(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !specModal.hidden) closeSheet(); });
    }

    // স্টোরি ছবির নিচের ৩টি স্পেক [মান, লেবেল] বের করা
    function storyStats(idx) {
      const b = BIKES[idx];
      return (b.story || []).map(k => [b.specs[k][2], b.specs[k][1]]);
    }

    // ===== অ্যাকাউন্ট ও কমিউনিটি স্লাইড =====
    // ব্যবহারকারী username/password দিয়ে লগইন করে PNG আপলোড করলে সেটা সবার জন্য নতুন স্লাইড হয়ে যায়
    let sb = null, me = null, myRecord = null, pendingFile = null, pendingInfo = null;
    const pendingSlides = [];
    const loadingTex = new Set();
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const BUILTIN_WORD_IDS = ['wordRideOut', 'wordTaswaf', 'wordMead', 'wordHimal', 'wordJihad', 'wordOmor'];
    let wordEls = [];
    let frameN = 0;

    const acctBtn = document.getElementById('acctBtn');
    const acctBtnIcon = document.getElementById('acctBtnIcon');
    const acctBtnInitial = document.getElementById('acctBtnInitial');
    const acctModal = document.getElementById('acctModal');
    const acctOut = document.getElementById('acctOut');
    const acctIn = document.getElementById('acctIn');
    const acctTitle = document.getElementById('acctTitle');
    const acctHint = document.getElementById('acctHint');
    const acctSignIn = document.getElementById('acctSignIn');
    const acctInitial = document.getElementById('acctInitial');
    const acctName = document.getElementById('acctName');
    const acctEmail = document.getElementById('acctEmail');
    const acctDisplay = document.getElementById('acctDisplay');
    const acctBike = document.getElementById('acctBike');
    const acctSocial = document.getElementById('acctSocial');
    const acctFile = document.getElementById('acctFile');
    const acctProgress = document.getElementById('acctProgress');
    const acctBar = document.getElementById('acctBar');
    const acctStage = document.getElementById('acctStage');
    const acctCancel = document.getElementById('acctCancel');
    const acctPreviewWrap = document.getElementById('acctPreviewWrap');
    const acctPreview = document.getElementById('acctPreview');
    const acctRetry = document.getElementById('acctRetry');
    const acctMsg = document.getElementById('acctMsg');
    const acctUpload = document.getElementById('acctUpload');
    const acctSave = document.getElementById('acctSave');
    const acctRemove = document.getElementById('acctRemove');
    const acctSignOut = document.getElementById('acctSignOut');
    const acctClose = document.getElementById('acctClose');

    // লেখা সুরক্ষিত করা: HTML এ বসানোর আগে বিশেষ চিহ্ন এড়ানো, আর ব্যবহারকারীর নাম ছোট ও পরিষ্কার রাখা
    function esc(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
    function cleanText(t, n) { return String(t || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }

    // বড় লেখার SVG: কমিউনিটি স্লাইডের নাম বসানো (লম্বা নাম হলে ফন্ট ছোট করে ফিট করা)
    function wordFontSize(name) {
      const c = document.createElement('canvas').getContext('2d');
      c.font = '450 283px "Albert Sans", Arial, sans-serif';
      const w = c.measureText(name).width || 1;
      return Math.min(283, 283 * 1250 / w);
    }

    function addWordGroup(i, name) {
      const old = document.getElementById('wordU' + i); if (old) old.remove();
      const g = document.createElementNS(SVG_NS, 'g'); g.setAttribute('id', 'wordU' + i); g.style.opacity = '0';
      const t = document.createElementNS(SVG_NS, 'text');
      t.setAttribute('x', '678.5'); t.setAttribute('y', '198.5'); t.setAttribute('font-size', wordFontSize(name));
      t.setAttribute('font-family', 'Albert Sans, Arial, sans-serif'); t.setAttribute('font-weight', '450');
      t.setAttribute('fill', '#fff'); t.setAttribute('text-anchor', 'middle');
      t.textContent = name; g.appendChild(t); wordSvg.appendChild(g); wordEls[i] = g;
    }

    // লেখার SVG নতুন করে সাজালে (ফন্ট লোডের পর) সব স্লাইডের লেখার গ্রুপ আবার তালিকাভুক্ত করা
    function rebuildWords() {
      wordEls = BUILTIN_WORD_IDS.map(id => document.getElementById(id));
      for (let i = BUILTIN; i < SLIDES.length; i++) addWordGroup(i, SLIDES[i].name);
    }

    // ব্যবহারকারীর বাইকের জন্য স্পেক প্যানেলের তথ্য (নাম, বাইক, আকার ইত্যাদি)
    function userBike(name, bike, rec) {
      const added = rec.created_at ? new Date(rec.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
      const res = (rec.width && rec.height) ? rec.width + ' × ' + rec.height : '—';
      const social = window.HMSocial ? window.HMSocial.normalizeUrl(rec.social_url) : '';
      const more = [['Rider', name], ['Bike', bike || 'Not specified'], ['Added', added], ['Image', res + ' px PNG'], ['Source', 'Uploaded by a HalvenMotos visitor']];
      if (social) more.push(['Social', social]);
      return {
        model: bike || (name + '’s bike'), tag: 'Community rider · ' + name,
        specs: [['seat', 'Rider', name], ['engine', 'Bike', bike || '—'], ['bolt', 'Source', 'Community'], ['gauge', 'Resolution', res], ['pin', 'Added', added], ['weight', 'Format', 'PNG']],
        story: [],
        more,
        note: 'The photo and details were added by the rider. HalvenMotos does not verify them.'
      };
    }

    function slideUrl(rec) {
      return sb.storage.from(SLIDES_BUCKET).getPublicUrl(rec.image_path).data.publicUrl + '?v=' + encodeURIComponent(rec.updated_at || rec.created_at || '');
    }

    // একটি ডাটাবেস রেকর্ড থেকে স্লাইড যোগ করা (আগে থেকে থাকলে সেটাই আপডেট)। স্লাইডের index ফেরত দেয়
    // refreshImage শুধু নতুন ছবি আপলোডের সময় true — নাম/লিংক বদলালে পুরোনো টেক্সচারই থাকে
    function applySlideRecord(rec, refreshImage) {
      const name = cleanText(rec.name, 20) || 'Rider', bike = cleanText(rec.bike, 30), url = slideUrl(rec);
      const social = window.HMSocial ? window.HMSocial.normalizeUrl(rec.social_url) : '';
      const keys = [name.toLowerCase()].concat(name.toLowerCase().split(' '), bike ? [bike.toLowerCase()] : []).filter(Boolean);
      const idx = SLIDES.findIndex(x => x.userId === rec.user_id);
      if (idx >= 0) {
        SLIDES[idx].name = name; SLIDES[idx].social = social;
        if (refreshImage) { SLIDES[idx].url = url; textures[idx] = undefined; loadingTex.delete(idx); }
        BIKES[idx] = userBike(name, bike, rec); STORY_WORDS[idx] = name; SEARCH_KEYS[idx] = keys;
        addWordGroup(idx, name);
        if (shownSpec === idx) renderSpecs(idx);
        return idx;
      }
      const i = SLIDES.length;
      SLIDES.push({ name, color: USER_COLORS[(i - BUILTIN) % USER_COLORS.length], bounds: [0, 0, 1, 1], marks: [], userId: rec.user_id, url, social });
      COUNT = SLIDES.length;
      TEX_SCALE.push(1.5); BIKES.push(userBike(name, bike, rec)); STORY_WORDS.push(name); SEARCH_KEYS.push(keys);
      addWordGroup(i, name);
      return i;
    }

    // স্লাইড চলাকালীন নতুন স্লাইড যোগ করলে গোলমাল হয়, তাই থামা পর্যন্ত অপেক্ষায় রাখা
    function queueSlide(rec) {
      if (move || dragState.active) pendingSlides.push(rec); else applySlideRecord(rec);
    }

    function flushPending() {
      while (pendingSlides.length) applySlideRecord(pendingSlides.shift());
    }

    // সবার আপলোড করা স্লাইড ডাটাবেস থেকে আনা (সর্বশেষ ৪০টি)
    async function loadCommunity() {
      if (!sb) return;
      const base = 'user_id,name,bike,image_path,width,height,created_at,updated_at';
      try {
        let res = await sb.from('slides').select(base + ',social_url').order('created_at', { ascending: false }).limit(40);
        // পুরোনো ডাটাবেসে social_url কলাম না থাকলে লোগো ছাড়াই স্লাইড দেখাও
        if (res.error && /social_url/i.test(res.error.message || '')) {
          res = await sb.from('slides').select(base).order('created_at', { ascending: false }).limit(40);
        }
        if (res.error || !res.data) return;
        res.data.slice().reverse().forEach(queueSlide);
      } catch (err) { console.error('Community slides failed', err); }
    }

    // মেমরি বাঁচাতে: কমিউনিটি স্লাইডের ছবি শুধু কাছের (±২) স্লাইডের জন্য লোড হয়, দূরেরগুলো মুছে ফেলা হয়
    function ensureNearTextures() {
      if (!textures || COUNT <= BUILTIN) return;
      const c = mod(Math.round(pos), COUNT);
      for (let i = BUILTIN; i < COUNT; i++) {
        let d = Math.abs(i - c); d = Math.min(d, COUNT - d);
        if (d <= 2) { if (!textures[i] && !loadingTex.has(i) && performance.now() > (SLIDES[i].retryAt || 0)) loadUserTexture(i); }
        else if (d > 4 && textures[i]) textures[i] = undefined;
      }
    }

    function loadUserTexture(i) {
      const url = SLIDES[i].url; loadingTex.add(i);
      loadImage(url, true)
        .then(img => { if (SLIDES[i] && SLIDES[i].url === url) textures[i] = processCustomBike(img, true); })
        .catch(() => { if (SLIDES[i]) SLIDES[i].retryAt = performance.now() + 10000; })
        .then(() => loadingTex.delete(i));
    }

    // ===== লগইন অবস্থা ও পপআপ =====
    function setMsg(t, kind) { acctMsg.textContent = t || ''; acctMsg.className = 'acctMsg' + (kind ? ' ' + kind : ''); }

    // সোশ্যাল ইনপুট থেকে শুধু নিরাপদ http(s) লিংক নেওয়া; ভুল হলে null
    function readSocial(showError) {
      const raw = String(acctSocial.value || '').trim();
      if (!raw) return '';
      const url = window.HMSocial ? window.HMSocial.normalizeUrl(raw) : '';
      if (!url) {
        if (showError) {
          setMsg('Enter a full social profile link, like instagram.com/yourname.', 'err');
          acctSocial.focus();
        }
        return null;
      }
      return url;
    }

    // পুরোনো ডাটাবেসে social_url কলাম না থাকলে নাম/বাইক তবুও সেভ করার জন্য
    function missingSocialColumn(error) {
      const msg = error && error.message ? error.message : '';
      return /social_url/i.test(msg) && /(column|schema)/i.test(msg);
    }

    async function upsertSlideRow(row) {
      let res = await sb.from('slides').upsert(row, { onConflict: 'user_id' }).select().single();
      let socialDropped = false;
      if (missingSocialColumn(res.error)) {
        socialDropped = true;
        const copy = Object.assign({}, row); delete copy.social_url;
        res = await sb.from('slides').upsert(copy, { onConflict: 'user_id' }).select().single();
      }
      return { res, socialDropped };
    }

    async function updateSlideRow(patch) {
      let res = await sb.from('slides').update(patch).eq('user_id', me.id).select().single();
      let socialDropped = false;
      if (missingSocialColumn(res.error)) {
        socialDropped = true;
        const copy = Object.assign({}, patch); delete copy.social_url;
        res = await sb.from('slides').update(copy).eq('user_id', me.id).select().single();
      }
      return { res, socialDropped };
    }

    function currentUsername() {
      if (!me) return '';
      const m = me.user_metadata || {};
      const raw = m.username || m.display_name || (me.email || '').split('@')[0] || '';
      return HM.normalizeUsername ? HM.normalizeUsername(raw) : String(raw).toLowerCase();
    }

    function updateAcctUI() {
      const username = currentUsername();
      const initial = (username[0] || '?').toUpperCase();
      acctBtnIcon.style.display = me ? 'none' : '';
      acctBtnInitial.hidden = !me;
      if (me) acctBtnInitial.textContent = initial;
      acctOut.hidden = !!me; acctIn.hidden = !me;
      acctTitle.textContent = me ? (myRecord ? 'Your slide is live' : 'Add your bike photo') : 'Sign in to add your bike';
      if (!me) return;
      acctInitial.textContent = initial;
      acctName.textContent = (myRecord && myRecord.name) || username || 'Rider';
      acctEmail.textContent = username ? '@' + username : '';
      if (!acctDisplay.value) acctDisplay.value = (myRecord && myRecord.name) || username;
      if (myRecord && !acctBike.value) acctBike.value = myRecord.bike || '';
      if (myRecord && !acctSocial.value) acctSocial.value = myRecord.social_url || '';
      acctUpload.textContent = myRecord ? 'Replace my slide' : 'Upload & add slide';
      acctSave.hidden = !myRecord;
      acctRemove.hidden = !myRecord;
    }

    async function loadMyRecord() {
      if (!sb || !me) return;
      const { data, error } = await sb.from('slides').select('*').eq('user_id', me.id).maybeSingle();
      if (!error) myRecord = data || null;
      updateAcctUI();
    }

    function openAcct() {
      acctModal.hidden = false; pausedModal = true; clearTimeout(autoplayTimer);
      if (!sb) {
        acctOut.hidden = false; acctIn.hidden = true; acctSignIn.hidden = true;
        acctTitle.textContent = 'Accounts';
        acctHint.textContent = 'The account system is not set up yet. Add your Supabase URL and anon key in js/config.js.';
      } else {
        acctSignIn.hidden = !!me;
        acctHint.textContent = 'Sign in or create an account to add your own bike photo. Any photo works — the background is removed automatically on your device.';
        if (me) {
          acctDisplay.value = (myRecord && myRecord.name) || currentUsername() || '';
          acctBike.value = (myRecord && myRecord.bike) || '';
          acctSocial.value = (myRecord && myRecord.social_url) || '';
        }
        updateAcctUI();
      }
    }

    function closeAcct() {
      acctModal.hidden = true; pausedModal = false;
      if (settled) scheduleAutoplay(2000);
    }

    // Username/password auth is handled on login.html.

    // ===== ছবি প্রস্তুত: ব্যাকগ্রাউন্ড সরানো, ট্রিম ও সাইটের মাপে ফিট =====
    let uploadToken = null;

    function setUploadBusy(busy) {
      acctDrop.classList.toggle('isBusy', busy);
      acctFile.disabled = busy;
      acctUpload.disabled = busy || !pendingFile;
      acctSave.disabled = busy;
      acctCancel.hidden = !busy;
    }

    function showProgress(label, pct, indeterminate) {
      acctProgress.hidden = false;
      acctStage.textContent = label;
      if (indeterminate || typeof pct !== 'number') {
        acctBar.classList.add('isIndeterminate');
        acctBar.style.width = '';
      } else {
        acctBar.classList.remove('isIndeterminate');
        acctBar.style.width = Math.max(0, Math.min(100, pct)) + '%';
      }
    }

    function hideProgress() {
      acctProgress.hidden = true;
      acctBar.classList.remove('isIndeterminate');
      acctBar.style.width = '0%';
      acctCancel.hidden = true;
    }

    async function onPickFile() {
      if (pendingInfo && pendingInfo.previewUrl) URL.revokeObjectURL(pendingInfo.previewUrl);
      if (uploadToken) uploadToken.cancelled = true;
      pendingFile = null; pendingInfo = null;
      acctUpload.disabled = true;
      acctPreview.hidden = true; acctPreviewWrap.hidden = true;
      const f = acctFile.files && acctFile.files[0];
      if (!f) { setMsg(''); hideProgress(); setUploadBusy(false); return; }
      if (!window.HMBG || typeof window.HMBG.prepareBikePhoto !== 'function') {
        setMsg('The background remover is not available. Reload the page and try again.', 'err');
        acctFile.value = '';
        return;
      }

      const token = { cancelled: false };
      uploadToken = token;
      setMsg('');
      setUploadBusy(true);
      showProgress('Preparing your photo…', null, true);

      const stages = {
        prepare: 'Preparing your photo…',
        local: 'Removing background…',
        ai: 'Removing background…',
        fit: 'Finishing…'
      };

      try {
        const result = await window.HMBG.prepareBikePhoto(f, {
          token,
          onStage: stage => {
            if (token.cancelled) return;
            showProgress(stages[stage] || 'Working…', null, true);
          },
          onProgress: pct => {
            if (token.cancelled) return;
            if (pct >= 100) showProgress('Removing background…', null, true);
            else showProgress('Downloading the one-time model (~80 MB)… ' + Math.round(pct) + '%', pct, false);
          }
        });

        if (token.cancelled) { URL.revokeObjectURL(result.previewUrl); return; }
        pendingFile = result.blob;
        pendingInfo = result;
        acctFile.value = '';
        acctPreview.src = result.previewUrl;
        acctPreview.hidden = false;
        acctPreviewWrap.hidden = false;
        hideProgress();
        setUploadBusy(false);
        acctUpload.disabled = false;
        const how = result.engine === 'transparent' ? 'Already transparent' : 'Background removed';
        setMsg(how + ' · ' + result.width + ' × ' + result.height + ' px. Looks good.', 'ok');
      } catch (err) {
        if (err && err.code === 'cancelled') {
          hideProgress(); setUploadBusy(false); setMsg('Cancelled.');
          return;
        }
        console.error('Photo preparation failed', err);
        hideProgress();
        setUploadBusy(false);
        acctFile.value = '';
        setMsg((err && err.message) || 'That photo could not be prepared. Try another one.', 'err');
      }
    }

    // ===== আপলোড, বদল ও মুছে ফেলা =====
    async function uploadSlide() {
      if (!sb || !me || !pendingFile || !pendingInfo) return;
      const social = readSocial(true);
      if (social === null) { acctUpload.disabled = false; return; }
      acctUpload.disabled = true; setMsg('Uploading…');
      const path = me.id + '/bike.png';
      const up = await sb.storage.from(SLIDES_BUCKET).upload(path, pendingFile, { upsert: true, contentType: 'image/png', cacheControl: '3600' });
      if (up.error) { setMsg('Upload failed: ' + up.error.message, 'err'); acctUpload.disabled = false; return; }
      const row = {
        user_id: me.id,
        name: cleanText(acctDisplay.value, 20) || currentUsername() || 'Rider',
        bike: cleanText(acctBike.value, 30) || null,
        social_url: social || null,
        image_path: path, width: pendingInfo.width, height: pendingInfo.height, updated_at: new Date().toISOString()
      };
      const { res, socialDropped } = await upsertSlideRow(row);
      if (res.error) { setMsg('Could not save your slide: ' + res.error.message, 'err'); acctUpload.disabled = false; return; }
      if (socialDropped) console.warn('social_url column is missing; social link was not saved.');
      myRecord = res.data;
      acctSocial.value = social || '';
      if (move) { pos = move.to; move = null; settled = true; }
      const idx = applySlideRecord(myRecord, true);
      textures[idx] = processCustomBike(pendingInfo.img, true);
      pendingFile = null; acctFile.value = ''; acctPreview.hidden = true; acctPreviewWrap.hidden = true;
      updateAcctUI();
      if (socialDropped && social) {
        setMsg('Photo saved. Social links need the one-time database update in SETUP-GUIDE.', 'err');
      } else {
        setMsg('');
        closeAcct();
      }
      goToIndex(idx);
    }

    // নাম, বাইক ও সোশ্যাল লিংক আলাদাভাবে সেভ (ছবি আবার আপলোড না করেই)
    async function saveDetails() {
      if (!sb || !me || !myRecord) return;
      const social = readSocial(true);
      if (social === null) return;
      const name = cleanText(acctDisplay.value, 20) || currentUsername() || 'Rider';
      const bike = cleanText(acctBike.value, 30) || null;
      acctSave.disabled = true; setMsg('Saving…');
      const patch = { name, bike, social_url: social || null, updated_at: new Date().toISOString() };
      const { res, socialDropped } = await updateSlideRow(patch);
      acctSave.disabled = false;
      if (res.error) { setMsg('Could not save: ' + res.error.message, 'err'); return; }
      myRecord = res.data;
      acctDisplay.value = name;
      acctBike.value = bike || '';
      acctSocial.value = social || '';
      const idx = applySlideRecord(myRecord);
      updateAcctUI();
      if (shownSpec === idx) renderSpecs(idx);
      if (socialDropped) console.warn('social_url column is missing; social link was not saved.');
      if (socialDropped && social) {
        setMsg('Name saved. Social links need the one-time database update in SETUP-GUIDE.', 'err');
      } else {
        setMsg('Saved. Your name and social link are up to date.', 'ok');
      }
    }

    async function removeSlide() {
      if (!sb || !me || !myRecord) return;
      setMsg('Removing…');
      await sb.storage.from(SLIDES_BUCKET).remove([myRecord.image_path]);
      const r = await sb.from('slides').delete().eq('user_id', me.id);
      if (r.error) { setMsg('Could not remove: ' + r.error.message, 'err'); return; }
      location.reload();
    }

    // অ্যাকাউন্টের সব বাটন ও লগইন পরিবর্তনের নজরদারি চালু করা
    function setupAccount() {
      let accountRequested = /[?&]account=1\b/.test(location.search);

      acctBtn.addEventListener('click', async () => {
        if (me) { openAcct(); return; }
        if (sb) {
          try {
            const { data } = await sb.auth.getSession();
            if (data && data.session) { me = data.session.user; updateAcctUI(); openAcct(); return; }
          } catch (err) { /* fall through to the login page */ }
        }
        location.href = 'login.html';
      });
      acctClose.addEventListener('click', closeAcct);
      acctModal.addEventListener('click', e => { if (e.target === acctModal) closeAcct(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !acctModal.hidden) closeAcct(); });
      acctSignIn.addEventListener('click', () => { location.href = 'login.html'; });
      acctFile.addEventListener('change', onPickFile);
      acctRetry.addEventListener('click', () => { acctFile.click(); });
      acctCancel.addEventListener('click', () => {
        if (uploadToken) uploadToken.cancelled = true;
        uploadToken = null;
        acctFile.value = '';
        hideProgress();
        setUploadBusy(false);
        setMsg('Cancelled.');
      });
      acctUpload.addEventListener('click', uploadSlide);
      acctSave.addEventListener('click', saveDetails);
      acctRemove.addEventListener('click', removeSlide);
      acctSignOut.addEventListener('click', async () => {
        if (sb) await sb.auth.signOut();
        myRecord = null; acctDisplay.value = ''; acctBike.value = ''; acctSocial.value = '';
        closeAcct(); location.reload();
      });

      const ok = /^https?:\/\//.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 30 && !!window.supabase;
      if (!ok) return;
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
      });

      const applySession = (session) => {
        me = session ? session.user : null;
        setTimeout(() => {
          if (!me) { myRecord = null; acctDisplay.value = ''; acctBike.value = ''; acctSocial.value = ''; }
          updateAcctUI();

          const afterRecord = () => {
            if (!accountRequested) return;
            accountRequested = false;
            const url = new URL(location.href);
            url.searchParams.delete('account');
            history.replaceState(null, '', url.pathname + url.search + url.hash);
            if (me) openAcct(); else location.href = 'login.html';
          };

          if (me) loadMyRecord().then(afterRecord); else afterRecord();
        }, 0);
      };

      sb.auth.getSession().then(({ data }) => applySession(data.session));
      sb.auth.onAuthStateChange((event, session) => applySession(session));
    }

    // পেজ চালু: সব ইভেন্ট (ক্লিক, সোয়াইপ, সার্চ, রিসাইজ) সংযুক্ত করে ছবি ও ফন্ট লোড শুরু করে
    function init() {
      renderSpecs(0);
      setWordFallback(); requestLayout();
      prevBtn.addEventListener('click', () => go(-1, true)); nextBtn.addEventListener('click', () => go(1, true));
      dragSurface.addEventListener('pointerdown', onPointerDown); window.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp); window.addEventListener('pointercancel', onPointerCancel); dragSurface.addEventListener('lostpointercapture', onLostPointerCapture);
      document.addEventListener('focusin', () => setTimeout(updateFocusPause, 0)); document.addEventListener('focusout', () => setTimeout(updateFocusPause, 0));
      document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(autoplayTimer); else if (settled) scheduleAutoplay(2000); });

      searchInput.addEventListener('input', () => runSearch(false));
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); runSearch(true); searchInput.blur(); }
      });
      searchInput.addEventListener('focus', () => { pausedFocus = true; clearTimeout(autoplayTimer); });
      searchInput.addEventListener('blur', () => { pausedFocus = false; if (settled) scheduleAutoplay(2000); });

      setupStory();
      setupSpecs();
      setupAccount();

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onReducedChange = () => {
        reduced = mq.matches;
        if (reduced) { clearTimeout(autoplayTimer); if (move) { pos = move.to; move = null; settled = true; } }
        else if (settled) scheduleAutoplay(2000);
      };
      if (mq.addEventListener) mq.addEventListener('change', onReducedChange); else if (mq.addListener) mq.addListener(onReducedChange);

      bikeCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); glContextLost = true; clearTimeout(autoplayTimer); });
      bikeCanvas.addEventListener('webglcontextrestored', () => {
        glContextLost = false;
        if (textures) { renderer = createRenderer(textures); firstAutoplayScheduled = false; if (revealed) startFirstAutoplay(); }
      });

      if (window.ResizeObserver) new ResizeObserver(() => requestLayout()).observe(hero);
      else window.addEventListener('resize', requestLayout);

      loadFont();

      // সব ছবি একসাথে লোড করে টেক্সচার বানানো। কোনো নিজের ছবি না পেলে সেই স্লাইডে প্রথম বাইক দেখায়
      Promise.all([
        loadImage(WEBP_URL),
        loadImage(CUSTOM_BIKE_URL).catch(() => null),
        loadImage(CUSTOM_MEAD_URL).catch(() => null),
        loadImage(CUSTOM_HIMAL_URL).catch(() => null),
        loadImage(CUSTOM_JIHAD_URL).catch(() => null),
        loadImage(CUSTOM_OMOR_URL).catch(() => null)
      ])
      .then(([sheet, customImg, meadImg, himalImg, jihadImg, omorImg]) => {
        try {
          textures = buildTextures(sheet);
          if (customImg) textures[1] = processCustomBike(customImg);
          if (meadImg) textures[2] = processCustomBike(meadImg);
          if (himalImg) textures[3] = processCustomBike(himalImg);
          textures[4] = jihadImg ? processCustomBike(jihadImg, true) : textures[0];
          textures[5] = omorImg ? processCustomBike(omorImg, true) : textures[0];
          renderer = createRenderer(textures);
        } catch (err) { console.error("Texture processing failed", err); renderer = null; }
        loadCommunity();
        imageReady = true; checkReady(); if (revealed) startFirstAutoplay();
      })
      .catch((err) => { console.error("Image load failed", err); imageReady = true; checkReady(); });

      // অ্যানিমেশন লুপ চালু। ৬ সেকেন্ডের মধ্যে কিছু লোড না হলেও পেজ দেখানো হবে
      requestAnimationFrame(tick); setTimeout(reveal, 6000);
    }

    init();
  })();
