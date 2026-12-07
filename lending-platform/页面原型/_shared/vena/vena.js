/* ==========================================================================
   vena.js — 面客端 Vena WAVE 外壳装饰与看板组件（WS-738）
   只由 portal-entry.js 加载。不改路由、不改业务状态：
   每次渲染后补上星空底、品牌字标与宇航员图层；
   业务模块用 CF.Vena.* 拼 WS-736 风格的看板块（图表、校验卡、链上哈希、时间线）。
   ========================================================================== */
(function (CF) {
  'use strict';
  var S = CF.S;
  function L(en, zh) { return S.lang === 'en' ? en : zh; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var V = CF.Vena = {};
  V.esc = esc;
  V.EXPLORER = 'https://etherscan.io/';
  var MACARON = ['#ffb5d8', '#a8f5df', '#c7a8ff', '#ffd09a', '#9fd8ff'];
  V.PALETTE = ['#3fb8ff', '#a6e3ff', '#c7a8ff', '#a8f5df', '#ffd09a', '#ffb5d8', '#6f86ff', '#55627a'];

  /* ------------------------------------------------------------ 品牌 */
  V.wordmark = function (cls) {
    return '<span class="vw-brand' + (cls ? ' ' + cls : '') + '"><span class="vena">Vena</span> <span class="vw-wave">' +
      '<span class="c-w">W</span><span class="c-a">A</span><span class="c-v">V</span><span class="c-e">E</span></span></span>';
  };
  V.slogan = function () {
    return '<span class="vw-slogan">Where <span class="c-w">World</span>-<span class="c-a">Assets</span> are ' +
      '<span class="c-v">Verified</span> and <span class="c-e">Exflowed</span>.</span>';
  };

  /* ------------------------------------------------------------ 星空底：缓慢漂移的星点 + 电波纹 */
  function mountSpace() {
    if (document.querySelector('.vw-space')) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'vw-space'; canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)');
    var w, h, stars = [], seed = 91;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; seed = 91;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round(w * h / 5200) }, function () {
        return { x: rnd() * w, y: rnd() * h, r: .4 + rnd() * 1.1, a: .25 + rnd() * .6, tw: rnd() * 6,
          c: rnd() < .14 ? MACARON[Math.floor(rnd() * MACARON.length)] : '#d4e0f5' };
      });
    }
    function wave(cx, cy, radius, lobes, amp, t, color, alpha) {
      ctx.beginPath();
      for (var j = 0; j <= 180; j++) {
        var th = j / 180 * Math.PI * 2, r = radius + amp * Math.sin(lobes * th + t) * Math.sin(th * 2 + t * .3);
        var x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r * .42;
        if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
    }
    function frame(now) {
      var t = reduce.matches ? 0 : now / 1000;
      ctx.clearRect(0, 0, w, h);
      var glow = ctx.createRadialGradient(w * .74, h * .18, 0, w * .74, h * .18, Math.max(w, h) * .6);
      glow.addColorStop(0, 'rgba(63,184,255,.16)'); glow.addColorStop(1, 'rgba(5,8,15,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      stars.forEach(function (s) {
        ctx.globalAlpha = s.a * (.65 + .35 * Math.sin(t * 1.3 + s.tw)); ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.arc(s.x, (s.y - t * 4 * s.r + h * 10) % h, s.r, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;
      for (var k = 0; k < 4; k++) {
        var cyc = (t * .05 + k / 4) % 1;
        wave(w * .74, h * .2, 120 + cyc * Math.max(w, h) * .55, 9 + k * 3, 6 + cyc * 14, t * 1.6 + k,
          k % 2 ? '#8fdcff' : MACARON[k], Math.sin(cyc * Math.PI) * .26);
      }
      if (!reduce.matches && !document.hidden) requestAnimationFrame(frame);
    }
    resize();
    addEventListener('resize', function () { resize(); if (reduce.matches) frame(0); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) requestAnimationFrame(frame); });
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------ 外壳装饰 */
  function decorateBrand() {
    document.querySelectorAll('.portal-head .brand, .focus-head .brand').forEach(function (brand) {
      if (!brand.querySelector('.vw-brand')) brand.innerHTML = V.wordmark();
      brand.setAttribute('aria-label', 'Vena WAVE · ' + L('Home', '首页'));
    });
    document.querySelectorAll('.focus-foot').forEach(function (el) { if (!el.querySelector('.vw-brand')) el.innerHTML = V.wordmark(); });
    if (/Harbour Credit/.test(document.title)) document.title = document.title.replace(/Harbour Credit/g, 'Vena WAVE');
  }
  function isListPage() { return (CF.NAV.asset || []).indexOf(S.page) >= 0; }
  /* 宇航员只放在一级页面（广场、控制台、消息、账户）；详情页由看板首卡承担视觉，避免压住右侧办理栏。 */
  V.TOP_PAGES = ['P-F-MC-01', 'P-F-EA-01', 'P-L12', 'P-L14', 'P-L21', 'P-L22', 'P-L23', 'P-DOCS-01'];
  function isTopPage() { return isListPage() || V.TOP_PAGES.indexOf(S.page) >= 0; }
  function decorateAstro() {
    var main = document.querySelector('.portal-main');
    if (!main) return;
    var astro = main.querySelector(':scope > .vw-astro');
    var show = S.page !== 'P-HOME-01' && isTopPage();
    if (!show) { if (astro) astro.remove(); document.body.classList.remove('vw-list'); return; }
    if (!astro) { astro = document.createElement('span'); astro.className = 'vw-astro'; astro.setAttribute('aria-hidden', 'true'); main.prepend(astro); }
    document.body.classList.toggle('vw-list', isListPage());
  }
  /* 演示入口在 vena.css 里收成纯图标：文案仍是可访问名称，这里同步成 title 作悬停提示。
     shell 在 afterRender 之后才写按钮文案，所以挂一次 observer 跟随后续改写。 */
  var demoObserved = null;
  function syncDemoTitle() {
    var btn = document.getElementById('demoBtn');
    if (!btn || demoObserved === btn) return;
    demoObserved = btn;
    var sync = function () { var t = btn.textContent.trim(); if (t && btn.title !== t) btn.title = t; };
    sync();
    new MutationObserver(sync).observe(btn, { childList: true, characterData: true, subtree: true });
  }
  V.afterRender = function () {
    document.documentElement.setAttribute('data-vena', '');
    mountSpace(); decorateBrand(); decorateAstro(); syncDemoTitle();
    /* 账户类页面自身不渲染页脚：补上统一页脚，避免底部留空带 */
    var foot = document.getElementById('foot');
    var lang = (CF.S && CF.S.lang) || '';
    if (foot && foot.offsetParent !== null && CF.marketplaceFooterContent &&
        (!foot.innerHTML.trim() || (foot.hasAttribute('data-vw-foot') && foot.getAttribute('data-vw-foot') !== lang))) {
      foot.innerHTML = CF.marketplaceFooterContent(); foot.setAttribute('data-vw-foot', lang); /* 切换语言时重绘补上的页脚 */
    }
  };

  /* ------------------------------------------------------------ 链上数据：哈希 / 地址 + 复制 + 区块浏览器 */
  var COPY_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>';
  var OUT_ICO = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
  var EXPLORER_ICO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg>';
  V.short = function (v) { v = String(v || ''); return v.length > 14 ? v.slice(0, 6) + '…' + v.slice(-4) : v; };
  /* kind: 'tx' | 'address' | 'block' | null */
  V.explorerUrl = function (kind, value) {
    if (!value || !kind) return '';
    return V.EXPLORER + (kind === 'block' ? 'block/' : kind === 'address' ? 'address/' : 'tx/') + encodeURIComponent(value);
  };
  V.hashPill = function (value, kind, opts) {
    opts = opts || {};
    if (!value) return '<span class="faint">—</span>';
    var url = V.explorerUrl(kind, value);
    return '<span class="nw"><button type="button" class="vw-hashpill" data-vw-copy="' + esc(value) + '" title="' + esc(value) + '" aria-label="' +
      esc(L('Copy ', '复制 ') + (opts.label || value)) + '">' + esc(opts.full ? value : V.short(value)) + COPY_ICO + '</button>' +
      (url ? '<a class="vw-explorer" href="' + esc(url) + '" target="_blank" rel="noopener" aria-label="' + esc(L('View on Etherscan', '在 Etherscan 查看')) + '" title="' + esc(L('View on Etherscan', '在 Etherscan 查看')) + '">' + OUT_ICO + '</a>' : '') + '</span>';
  };
  /* 只有图标的外链（区块浏览器等）：文案进 title / aria-label */
  V.outLink = function (href, label) {
    return href ? '<a class="vw-explorer" href="' + esc(href) + '" target="_blank" rel="noopener" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + OUT_ICO + '</a>' : '';
  };
  /* 弹窗底栏里的"去区块浏览器"主按钮：图标打头，文案保持简短 */
  V.explorerBtn = function (href, label, cls) {
    return href ? '<a class="btn ' + (cls || 'primary') + ' vw-btn-ico" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' +
      EXPLORER_ICO + '<span>' + esc(label || L('Open explorer', '打开浏览器')) + '</span>' + OUT_ICO + '</a>' : '';
  };
  /* 网络 / 币种：logo + 名称，图标取全平台唯一来源 asset-icons.js */
  V.net = function (code) {
    code = String(code || 'ETH'); var key = /^eth/i.test(code) ? 'ETH' : /^tron/i.test(code) ? 'TRON' : code.toUpperCase();
    var name = { ETH: 'Ethereum', TRON: 'TRON' }[key] || code, svg = CF.assetIconSvg ? CF.assetIconSvg(key) : '';
    return '<span class="vw-logo">' + (svg ? '<i aria-hidden="true">' + svg + '</i>' : '') + '<span>' + esc(name) + '</span></span>';
  };
  V.coin = function (code) {
    code = String(code || '').toUpperCase(); var svg = CF.assetIconSvg ? CF.assetIconSvg(code) : '';
    return '<span class="vw-logo">' + (svg ? '<i aria-hidden="true">' + svg + '</i>' : '') + '<span>' + esc(code) + '</span></span>';
  };
  document.addEventListener('click', function (event) {
    var btn = event.target.closest && event.target.closest('[data-vw-copy]');
    if (!btn) return;
    event.preventDefault(); event.stopPropagation();
    var v = btn.getAttribute('data-vw-copy');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(v).then(function () { CF.toast(L('Copied.', '已复制。')); },
        function () { CF.toast(L('Copy failed. Select and copy manually.', '复制失败，请手动选择后复制。')); });
    } else CF.toast(L('Copy failed. Select and copy manually.', '复制失败，请手动选择后复制。'));
  }, true);

  /* ------------------------------------------------------------ 看板块 */
  V.tile = function (span, inner, cls) { return '<section class="vw-tile vw-span-' + span + (cls ? ' ' + cls : '') + '">' + inner + '</section>'; };
  V.head = function (title, desc, right) {
    return '<div class="vw-tile-head"><div><h2>' + title + '</h2>' + (desc ? '<p class="vw-desc">' + desc + '</p>' : '') + '</div>' + (right || '') + '</div>';
  };
  V.kpi = function (label, value, sub, color) {
    return '<div class="vw-kpi"><label>' + (color ? '<i style="background:' + color + '"></i>' : '') + label + '</label><div class="vw-mid">' + value + '</div>' +
      (sub ? '<span>' + sub + '</span>' : '') + '</div>';
  };
  V.rows = function (pairs) {
    return '<dl class="vw-rows">' + pairs.filter(Boolean).map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + p[1] + '</dd></div>'; }).join('') + '</dl>';
  };
  V.chip = function (text, tone) { return '<span class="vw-chip' + (tone ? ' ' + tone : '') + '">' + text + '</span>'; };
  var SEAL = '<svg viewBox="0 0 24 24" fill="none" stroke="#a6e3ff" stroke-width="1.5" aria-hidden="true"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>';
  /* 链上校验卡：标题、几行事实、底部左右两个标注；数字流只作装饰。 */
  V.verifyCard = function (opts) {
    var bits = '1 0 1 0 1 1 0 0 1 1 0 0 1 0 1 1 0 1 0 0 1 1 1 0 ';
    return '<section class="vw-tile vw-verify"><div class="vw-seal">' + SEAL + '<span>' + (opts.title || 'Vena WAVE Verified') + '</span></div>' +
      '<div class="vw-stream" aria-hidden="true"><span>' + bits + bits + bits + bits + '</span></div>' +
      '<div class="vw-vlines">' + (opts.lines || []).join('') + '</div>' +
      '<footer><span>● ' + (opts.status || L('VERIFIED ON CHAIN', '链上已校验')) + '</span>' + (opts.right || '') + '</footer></section>';
  };
  V.timeline = function (items) {
    if (!items.length) return '<p class="vw-desc">' + L('No records yet.', '暂无记录。') + '</p>';
    return '<ul class="vw-timeline">' + items.map(function (it) {
      return '<li><i class="' + (it.tone || '') + '"></i><div><b>' + it.title + '</b>' + (it.sub ? '<small>' + it.sub + '</small>' : '') + '</div><time>' + (it.time || '') + '</time></li>';
    }).join('') + '</ul>';
  };
  V.faq = function (items) {
    return '<div class="vw-faq">' + items.map(function (q, i) {
      return '<details' + (i === 0 ? ' open' : '') + '><summary>' + q[0] + '</summary><p>' + q[1] + '</p></details>';
    }).join('') + '</div>';
  };
  V.alloc = function (parts) {
    var total = parts.reduce(function (n, p) { return n + Math.max(0, p.value); }, 0) || 1;
    return '<div class="vw-alloc" role="img" aria-label="' + esc(parts.map(function (p) { return p.label + ' ' + Math.round(p.value / total * 100) + '%'; }).join(', ')) + '">' +
      parts.map(function (p, i) {
        return '<span style="flex:' + Math.max(p.value / total, .01) + ';background:' + (p.color || V.PALETTE[i % V.PALETTE.length]) + '" title="' + esc(p.label) + '"></span>';
      }).join('') + '</div>';
  };
  V.compare = function (a, b) {
    /* a/b: {label, value, display, color} — 两根柱按较大值归一 */
    var max = Math.max(a.value, b.value, 1);
    function bar(x) { return '<div style="height:' + Math.max(8, x.value / max * 100) + '%;background:' + x.color + '">' + (x.display || '') + '</div>'; }
    return '<div class="vw-compare">' + bar(a) + bar(b) + '</div><div class="vw-compare-labels"><span>' + a.label + '</span><span>' + b.label + '</span></div>';
  };

  /* 折线 / 面积图：series=[{label,color,values:[n...]}]，labels=[x 轴文字]；悬停显示该点各系列数值。 */
  var charts = {}, chartSeq = 0;
  V.lineChart = function (series, labels, opts) {
    opts = opts || {};
    var W = 640, H = opts.height || 220, P = { l: 46, r: 12, t: 12, b: 26 };
    var all = []; series.forEach(function (s) { all = all.concat(s.values); });
    var max = Math.max.apply(null, all.concat([1])) * 1.08, min = opts.zero === false ? Math.min.apply(null, all) * .95 : 0;
    var n = labels.length, id = 'vwc' + (++chartSeq);
    function x(i) { return P.l + (n < 2 ? 0 : i / (n - 1) * (W - P.l - P.r)); }
    function y(v) { return P.t + (1 - (v - min) / ((max - min) || 1)) * (H - P.t - P.b); }
    var fmt = opts.axisFmt || function (v) { return v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'K' : (Math.round(v * 100) / 100) + ''; };
    var grid = '';
    for (var g = 0; g <= 3; g++) {
      var gv = min + (max - min) * g / 3;
      grid += '<line class="grid" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(gv) + '" y2="' + y(gv) + '"/><text class="axis" x="' + (P.l - 8) + '" y="' + (y(gv) + 4) + '" text-anchor="end">' + fmt(gv) + '</text>';
    }
    var step = Math.max(1, Math.ceil(n / 7)), xl = '';
    labels.forEach(function (lb, i) { if (i % step === 0 || i === n - 1) xl += '<text class="axis" x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(lb) + '</text>'; });
    var paths = series.map(function (s, si) {
      var d = s.values.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
      var area = opts.area === false ? '' : '<path d="' + d + ' L' + x(n - 1) + ' ' + y(min) + ' L' + x(0) + ' ' + y(min) + 'Z" fill="url(#' + id + 'g' + si + ')"/>';
      return '<defs><linearGradient id="' + id + 'g' + si + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.color + '" stop-opacity=".42"/><stop offset="1" stop-color="' + s.color + '" stop-opacity="0"/></linearGradient></defs>' +
        area + '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2"/>';
    }).join('');
    charts[id] = { series: series, labels: labels, x: x, W: W, fmt: opts.tipFmt || function (v) { return v.toLocaleString('en-US', { maximumFractionDigits: 2 }); } };
    return '<div class="vw-chart-wrap" data-vw-chart="' + id + '"><svg class="vw-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.label || '') + '">' +
      grid + paths + xl + '<line class="cursor" x1="0" x2="0" y1="' + P.t + '" y2="' + (H - P.b) + '" visibility="hidden"/></svg>' +
      '<div class="vw-chart-tip" hidden></div></div>' +
      '<div class="vw-legend">' + series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + s.label + '</span>'; }).join('') + '</div>';
  };
  document.addEventListener('mousemove', function (event) {
    var wrap = event.target.closest && event.target.closest('[data-vw-chart]');
    document.querySelectorAll('.vw-chart-tip:not([hidden])').forEach(function (tip) {
      if (!wrap || !wrap.contains(tip)) { tip.hidden = true; var c = tip.parentNode.querySelector('.cursor'); if (c) c.setAttribute('visibility', 'hidden'); }
    });
    if (!wrap) return;
    var c = charts[wrap.getAttribute('data-vw-chart')];
    if (!c) return;
    var svg = wrap.querySelector('svg'), r = svg.getBoundingClientRect();
    var px = (event.clientX - r.left) / r.width * c.W, best = 0, bd = Infinity;
    c.labels.forEach(function (_, i) { var d = Math.abs(c.x(i) - px); if (d < bd) { bd = d; best = i; } });
    var cur = svg.querySelector('.cursor'); cur.setAttribute('x1', c.x(best)); cur.setAttribute('x2', c.x(best)); cur.setAttribute('visibility', 'visible');
    var tip = wrap.querySelector('.vw-chart-tip'); tip.hidden = false;
    tip.innerHTML = '<b>' + esc(c.labels[best]) + '</b>' + c.series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + s.label + ': <b>' + c.fmt(s.values[best]) + '</b></span>';
    }).join('');
    var left = c.x(best) / c.W * r.width;
    tip.style.left = Math.min(Math.max(0, left + 12), r.width - 190) + 'px';
  });
  /* 柱状图：bars=[{label,value,color}] */
  V.barChart = function (bars, opts) {
    opts = opts || {};
    var W = 640, H = opts.height || 200, P = { l: 46, r: 10, t: 10, b: 26 };
    var max = Math.max.apply(null, bars.map(function (b) { return b.value; }).concat([1])) * 1.1, n = bars.length;
    var bw = (W - P.l - P.r) / Math.max(n, 1);
    var fmt = opts.axisFmt || function (v) { return v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'K' : Math.round(v) + ''; };
    var g = '';
    for (var k = 0; k <= 3; k++) {
      var gv = max * k / 3, gy = P.t + (1 - k / 3) * (H - P.t - P.b);
      g += '<line class="grid" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + gy + '" y2="' + gy + '"/><text class="axis" x="' + (P.l - 8) + '" y="' + (gy + 4) + '" text-anchor="end">' + fmt(gv) + '</text>';
    }
    var rects = bars.map(function (b, i) {
      var h = b.value / max * (H - P.t - P.b), bx = P.l + i * bw + bw * .18;
      return '<rect x="' + bx.toFixed(1) + '" y="' + (H - P.b - h).toFixed(1) + '" width="' + (bw * .64).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" fill="' + (b.color || '#3fb8ff') + '"><title>' + esc(b.label + ': ' + (b.display || b.value)) + '</title></rect>' +
        '<text class="axis" x="' + (bx + bw * .32).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(b.label) + '</text>';
    }).join('');
    return '<svg class="vw-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.label || '') + '">' + g + rects + '</svg>';
  };
})(window.CF = window.CF || {});
