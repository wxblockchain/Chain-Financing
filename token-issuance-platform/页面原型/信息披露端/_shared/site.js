/* 信息披露端 · 三个页面模块共用交互（WS-758 起）。画面切换由 disclosure.js 负责，本文件只补：
 * - 页头钱包按钮：画面写了 data-wallet-panel 时打开该面板画面；未连接时打开连接弹窗（data-connect，默认 connect）。
 * - 弹层：带 data-close 的画面按 Esc、点 × 或点钱包面板以外区域，回到 data-close 指定的画面。
 * - 打开弹层时焦点移入；画面目录高亮当前画面。
 * - 中英文（DISC-08-F04）：画面 ID 以 zh/ 开头为中文版，否则为英文版。打开页面时按默认语言改写地址（在画面显示之前）：
 *   当前浏览器保存过所选语言（localStorage disc-lang）时按所选，否则跟随浏览器首选语言（zh 开头为中文，其他或取不到为英文）。页头语言入口 [data-lang-btn] 显示当前语言缩写，
 *   点击展开下拉浮层 #lang-menu（English／简体中文，当前项标为已选）；选择后切到该语言的同一画面并保持滚动位置。
 *   画面带 data-lang-open 时浮层默认展开（画面目录中的“下拉展开”状态），选择或关闭后回到 data-close 画面。
 *   <html data-lang> 控制页头页脚的双语文字，钱包按钮文字与画面目录链接随语言改写。
 * - 模态弹层内循环键盘焦点，关闭后恢复到仍可见的入口。
 * - 页头固定在顶部，滚动后加底色。
 * - 画面目录（评审工具，参照面客端）：按构建写入的 window.DISC_DEMO（_shared/演示身份.json）渲染。
 *   演示身份（公众／资金方／未匹配到账户／暂时无法确认可查看的内容）跨页面保持：地址参数 ?who=，跨页面链接点击时带上。
 *   页头导航、页面内链接、页面入口按当前身份进入同一页面的对应画面（variants）；某身份没有单独画面时进入公众画面，页头仍显示已连接地址，
 *   点地址打开该身份的当前钱包面板（panels），关闭后回到原画面。连接、断开、核实结果等弹层里的操作以目标画面的身份为准。
 *   从目录选画面时身份切到该画面的身份（与身份无关的画面保持当前身份），目录保持展开。 */
(function () {
  function cur() { return document.querySelector('.screen.on'); }
  function lang() { var s = cur(); return s && s.dataset.screen.indexOf('zh/') === 0 ? 'zh' : 'en'; }
  function base(id) { return id.replace(/^zh\//, ''); }
  function inLang(id, l) { return (l || lang()) === 'zh' ? 'zh/' + base(id) : base(id); }
  function has(id) { return !!document.querySelector('.screen[data-screen="' + id + '"]'); }
  /* ---------- 演示身份（画面目录评审工具） ---------- */
  var D = window.DISC_DEMO || { identities: [], variants: {}, panels: {}, pages: [], flow: [], screens: [] };
  var META = {}, VAR_OF = {}, WHO_NAME = {};
  D.screens.forEach(function (x) { META[x[0]] = { title: x[1], group: x[2], mod: x[3], who: x[4] }; });
  Object.keys(D.variants).forEach(function (k) { Object.keys(D.variants[k]).forEach(function (w) { VAR_OF[D.variants[k][w]] = k; }); });
  D.identities.forEach(function (x) { WHO_NAME[x[0]] = x; });
  /* 画面所在页面：同页面各身份画面表的键；不在表中的按目录分组找同组的页面（如 token-fail → token） */
  var GROUP_KEY = {};
  Object.keys(D.variants).forEach(function (k) { var m = META[D.variants[k].public]; if (m && !GROUP_KEY[m.group]) GROUP_KEY[m.group] = k; });
  function pageKey(id) { id = base(id); return VAR_OF[id] || GROUP_KEY[(META[id] || {}).group] || id; }
  var qs = new URLSearchParams(location.search);
  var who = WHO_NAME[qs.get('who')] ? qs.get('who') : null;
  var keepCat = qs.get('cat') === '1';
  var panelReturn = null;   // [面板画面, 关闭后回到的画面]
  var activeOverlay = null, overlayOpener = null, lastControl = null;
  function whoOf(id) { var m = META[base(id)]; return m ? m.who : null; }
  function setWho(w) {
    if (!WHO_NAME[w]) return;
    who = w;
    var u = new URL(location.href); u.searchParams.set('who', w); u.searchParams.delete('cat');
    if (u.href !== location.href) history.replaceState(history.state, '', u.href);
  }
  function adopt(id) { var w = whoOf(id); if (w) setWho(w); }
  /* 同一页面按当前身份取画面；该身份没有单独画面时取公众画面 */
  function resolve(id) {
    var k = VAR_OF[base(id)]; if (!k) return id;
    var v = D.variants[k][who] || D.variants[k].public || base(id);
    return id.indexOf('zh/') === 0 ? 'zh/' + v : v;
  }
  function isModal(s) { return !!(s && s.dataset.bg && !s.hasAttribute('data-lang-open')); }
  /* 本页没有该画面时（如企业页未连接时的“连接钱包”默认弹窗在首页），按构建写入的 DISC_ROUTES 跳到对应页面，并带上当前身份。 */
  function hrefOf(id, cat) {
    if (has(id)) return '#/' + id;
    var r = (window.DISC_ROUTES || {})[id];
    return r ? r + '?who=' + (who || 'public') + (cat ? '&cat=1' : '') + '#/' + id : '#/' + id;
  }
  function go(id) {
    if (has(id)) { location.hash = '#/' + id; return; }
    if ((window.DISC_ROUTES || {})[id]) location.href = hrefOf(id);
  }
  /* 弹层关闭或其中的链接：以目标画面的身份为准；从“与身份无关的画面”打开的当前钱包面板，关闭后回到原画面 */
  function leave(s, id) {
    if (panelReturn && panelReturn[0] === s.dataset.screen && base(id) === base(s.dataset.close || '')) { var r = panelReturn[1]; panelReturn = null; return r; }
    if (isModal(s)) adopt(id);
    return id;
  }
  function walletTarget(s) {
    if (s.dataset.wallet) return s.dataset.walletPanel || 'wallet';
    if (who && who !== 'public') {
      var m = (META[base(s.dataset.screen)] || {}).mod, p = (D.panels[m] || {})[who] || (D.panels['P1-首页'] || {})[who];
      if (p) { p = inLang(p); panelReturn = [p, s.dataset.screen]; return p; }
    }
    return s.dataset.connect || 'connect';
  }
  var LANG_KEY = 'disc-lang';
  function saved() { try { var v = localStorage.getItem(LANG_KEY); return v === 'zh' || v === 'en' ? v : null; } catch (e) { return null; } }
  function save(l) { try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* 浏览器禁止存储时只切换本次 */ } }
  function browserLang() {
    var first = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return /^zh\b/i.test(first) ? 'zh' : 'en';
  }
  /* 默认语言：首次显示画面之前改写地址，不闪现另一语言 */
  (function () {
    var want = saved() || browserLang();
    var id = decodeURIComponent((location.hash || '').replace(/^#\/?/, ''));
    if (!id || !document.querySelector('.screen[data-screen="' + id + '"]')) {
      var first = document.querySelector('.screen[data-screen]'); if (!first) return;
      id = first.dataset.screen;
    }
    var target = inLang(id, want);
    if (target !== id && document.querySelector('.screen[data-screen="' + target + '"]')) history.replaceState(null, '', '#/' + target);
  })();
  var keepY = null;
  function menu() { return document.getElementById('lang-menu'); }
  function setMenu(open) {
    var m = menu(), b = document.querySelector('[data-lang-btn]'); if (!m || !b) return;
    m.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeMenu() {
    var s = cur();
    if (s && s.hasAttribute('data-lang-open') && s.dataset.close) { go(s.dataset.close); return; }
    setMenu(false);
  }
  document.addEventListener('click', function (e) {
    var s = cur(); if (!s) return;
    var to = e.target.closest('[data-lang-to]');
    if (to) {
      var target = s.hasAttribute('data-lang-open') && s.dataset.close ? s.dataset.close : s.dataset.screen;
      setMenu(false);
      keepY = window.scrollY;
      save(to.dataset.langTo);
      go(inLang(target, to.dataset.langTo));
      return;
    }
    if (e.target.closest('[data-lang-btn]')) {
      if (menu().hidden) setMenu(true); else closeMenu();
      return;
    }
    if (menu() && !menu().hidden && !e.target.closest('[data-lang-wrap]') && !e.target.closest('#catalogue')) { closeMenu(); return; }
    if (e.target.closest('[data-wallet-btn]')) {
      go(inLang(walletTarget(s)));
      return;
    }
    var pop = s.querySelector('.wpop');
    if (pop && s.dataset.close && !pop.contains(e.target) && !e.target.closest('#catalogue') && !e.target.closest('[data-lang-wrap]')) go(leave(s, s.dataset.close));
  });
  document.addEventListener('keydown', function (e) {
    var s = cur();
    var dialog = activeOverlay;
    if (e.key === 'Tab' && dialog && dialog.getAttribute('aria-modal') === 'true' && dialog.contains(document.activeElement)) {
      var controls = Array.from(dialog.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), [tabindex="0"]'))
        .filter(function (control) { return control.getClientRects().length && control.tabIndex >= 0; });
      var first = controls[0], last = controls[controls.length - 1];
      var atBoundary = e.shiftKey ? document.activeElement === first || document.activeElement === dialog : document.activeElement === last;
      if (!first || atBoundary) {
        e.preventDefault();
        (e.shiftKey ? last || dialog : first || dialog).focus();
      }
    }
    if (e.key === 'Escape' && menu() && !menu().hidden) { closeMenu(); var b = document.querySelector('[data-lang-btn]'); if (b) b.focus(); return; }
    if (e.key === 'Escape' && s && s.dataset.close && s.querySelector('.scrim,.wpop,.viewer')) go(leave(s, s.dataset.close));
  });
  /* 页面内链接（含页头导航、页脚）沿用当前语言与身份。弹层内链接以目标画面的身份为准。画面目录自己处理。 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.closest('#catalogue')) return;
    var m = a.getAttribute('href').match(/^(?:\.\.\/[^?#]+(?:\?[^#]*)?)?#\/(.+)$/); if (!m) return;
    var s = cur(), id = inLang(decodeURIComponent(m[1]));
    id = s && isModal(s) ? leave(s, id) : resolve(id);
    a.setAttribute('href', hrefOf(id));
  }, true);
  /* ---------- 画面目录 ---------- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function renderCatalogue() {
    var box = document.querySelector('#catalogue .cat'), s = cur(); if (!box || !s) return;
    var id = base(s.dataset.screen), meta = META[id] || {}, mod = meta.mod;
    var flowAt = D.flow.indexOf(id), next = flowAt >= 0 ? D.flow[flowAt + 1] : null;
    var pageNow = pageKey(id);
    var h = ['<p class="cat-top"><b>画面目录</b><span>评审工具 · 演示数据</span></p>'];
    h.push('<p class="cat-g">演示身份</p><p class="cat-chips" role="group" aria-label="演示身份">');
    D.identities.forEach(function (x) {
      h.push('<button type="button" class="cat-chip" data-who-set="' + x[0] + '"' + (who === x[0] ? ' aria-current="true"' : '') + '>' + esc(x[1]) + '</button>');
    });
    h.push('</p><p class="cat-g">页面</p><p class="cat-chips" role="group" aria-label="页面">');
    D.pages.forEach(function (x) {
      h.push('<a class="cat-chip" href="' + esc(hrefOf(inLang(resolve(x[1])), true)) + '" data-cat-page="' + x[1] + '"' + (pageNow === x[1] ? ' aria-current="true"' : '') + '>' + esc(x[0]) + '</a>');
    });
    h.push('</p>');
    if (next) h.push('<a class="cat-next" href="' + esc(hrefOf(inLang(next), true)) + '" data-cat-go="' + next + '">主流程下一屏：' + esc(META[next] ? META[next].group + ' · ' + META[next].title : next) + '</a>');
    h.push('<p class="cat-g cat-sep">本页画面</p>');
    var groups = [], by = {};
    D.screens.forEach(function (x) { if (mod && x[3] !== mod) return; if (!by[x[2]]) { by[x[2]] = []; groups.push(x[2]); } by[x[2]].push(x); });
    groups.forEach(function (g) {
      h.push('<h4>' + esc(g) + '</h4>');
      by[g].forEach(function (x) {
        var tag = x[4] && WHO_NAME[x[4]] ? '<small>' + esc(WHO_NAME[x[4]][2]) + '</small>' : '';
        h.push('<a href="' + esc(hrefOf(inLang(x[0]), true)) + '" data-cat-go="' + x[0] + '"' + (x[0] === id ? ' aria-current="true"' : '') + '><span>' + esc(x[1]) + '</span>' + tag + '</a>');
      });
    });
    box.innerHTML = h.join('');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#catalogue [data-who-set], #catalogue [data-cat-go], #catalogue [data-cat-page]'); if (!t) return;
    var s = cur(); keepCat = true;
    if (t.dataset.whoSet) {
      setWho(t.dataset.whoSet);
      var target = isModal(s) ? s.dataset.close : s.dataset.screen;
      /* 当前画面只属于另一身份（如资金方的读取失败画面）时，回到该页面在新身份下的画面 */
      var w = whoOf(target);
      if (w && w !== who && D.variants[pageKey(target)]) target = inLang(pageKey(target));
      target = resolve(target);
      if (target === s.dataset.screen) { sync(); return; }
      go(target); return;
    }
    if (t.dataset.catGo) adopt(t.dataset.catGo);
    var id = t.dataset.catGo ? inLang(t.dataset.catGo) : inLang(resolve(t.dataset.catPage));
    t.setAttribute('href', hrefOf(id, true));
  }, true);
  document.addEventListener('click', function (e) {
    if (!activeOverlay) lastControl = e.target.closest('a[href],button');
  }, true);
  function sync() {
    var s = cur(); if (!s) return;
    var l = lang();
    document.documentElement.dataset.lang = l;
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
    var btn = document.querySelector('[data-wallet-btn]');
    if (btn && !s.dataset.wallet) btn.textContent = who && who !== 'public' && D.wallet ? D.wallet : (l === 'zh' ? '连接钱包' : 'Connect wallet');
    var lb = document.querySelector('[data-lang-btn]');
    if (lb) lb.setAttribute('aria-label', l === 'zh' ? '语言：简体中文' : 'Language: English');
    document.querySelectorAll('[data-lang-to]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.langTo === l ? 'true' : 'false'); });
    setMenu(s.hasAttribute('data-lang-open'));
    if (panelReturn && panelReturn[0] !== s.dataset.screen) panelReturn = null;
    renderCatalogue();
    var cat = document.getElementById('catalogue');
    if (cat && keepCat) { cat.open = true; keepCat = false; }
    if (keepY !== null) { var y = keepY; keepY = null; window.scrollTo(0, y); }
    var d = s.querySelector('.dlg,.wpop,.viewer');
    if (d && !activeOverlay) overlayOpener = lastControl || document.activeElement;
    if (d) {
      setTimeout(function () { if (activeOverlay === d) d.focus({ preventScroll: true }); }, 0);
    } else if (activeOverlay) {
      if (overlayOpener && overlayOpener.getClientRects().length) overlayOpener.focus();
      overlayOpener = null;
    }
    activeOverlay = d;
    lastControl = null;
  }
  function init() {
    if (!who) { var s = cur(); setWho((s && whoOf(s.dataset.screen)) || 'public'); }
    else { var u = new URL(location.href); if (u.searchParams.has('cat')) { u.searchParams.delete('cat'); history.replaceState(history.state, '', u.href); } }
    sync();
  }
  window.addEventListener('hashchange', sync);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  function scrolled() { document.documentElement.classList.toggle('scrolled', window.scrollY > 4); }
  window.addEventListener('scroll', scrolled, { passive: true }); scrolled();
})();
/* 阶段 3（WS-760）：代币详情分段导航，页面内定位到同一画面中的分区（[data-jump] → [data-sec]），不切换画面。 */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-jump]'); if (!a) return;
    var s = document.querySelector('.screen.on'); if (!s) return;
    var t = s.querySelector('[data-sec="' + a.dataset.jump + '"]'); if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    var nav = a.closest('.seg');
    if (nav) nav.querySelectorAll('a').forEach(function (x) { if (x === a) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
  });
})();
/* WS-760：代币列表筛选下拉（展开态为独立画面，带 data-close）：点下拉外部或 Esc 回到收起态；原发行企业下拉可输入搜索。
 * 链上地址、合约地址、交易哈希：[data-copy] 复制完整值并短暂提示；[data-explorer] 打开区块链浏览器（原型不跳转，地址由网络配置提供）。 */
(function () {
  function cur() { return document.querySelector('.screen.on'); }
  function copy(btn) {
    var v = btn.dataset.copy;
    function done() { btn.classList.add('copied'); setTimeout(function () { btn.classList.remove('copied'); }, 1200); }
    function fallback() {
      var t = document.createElement('textarea'); t.value = v; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) { /* 浏览器不允许时只给提示 */ } t.remove(); done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, fallback); else fallback();
  }
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-copy]');
    if (c) { e.preventDefault(); copy(c); return; }
    if (e.target.closest('[data-explorer]')) { e.preventDefault(); return; }
    var s = cur(); if (!s || !s.dataset.close) return;
    var m = s.querySelector('.dd.open');
    if (m && !m.contains(e.target) && !e.target.closest('#catalogue') && !e.target.closest('[data-lang-wrap]') && !e.target.closest('a[href]')) location.hash = '#/' + s.dataset.close;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var s = cur(); if (s && s.dataset.close && s.querySelector('.dd.open')) location.hash = '#/' + s.dataset.close;
  });
  document.addEventListener('input', function (e) {
    var i = e.target.closest('[data-dd-search]'); if (!i) return;
    var q = i.value.trim().toLowerCase(), m = i.closest('.ddm'), n = 0;
    m.querySelectorAll('[role="option"]').forEach(function (o) { var hit = !q || o.textContent.toLowerCase().indexOf(q) >= 0; o.hidden = !hit; if (hit) n++; });
    var em = m.querySelector('.dd-empty'); if (em) em.hidden = n > 0;
  });
  window.addEventListener('hashchange', function () {
    setTimeout(function () { var s = cur(), i = s && s.querySelector('.dd.open [data-dd-search]'); if (i) i.focus(); }, 0);
  });
})();

/* WS-760：代币列表滚动加载。[data-autoload] 进入视口后短暂显示“正在加载”，再显示同一画面中预置的 [data-more] 卡片并显示“已全部加载”。
 * 离开该画面后恢复初始状态，便于重复演示；加载失败状态见独立画面。 */
(function () {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('[data-autoload]').forEach(function (s) { done(s); });
    return;
  }
  function done(s) {
    var scr = s.closest('.screen');
    scr.querySelectorAll('[data-more]').forEach(function (c) { c.hidden = false; });
    s.hidden = true;
    var end = s.nextElementSibling; if (end && end.classList.contains('ld-end')) end.hidden = false;
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var s = e.target;
      if (!e.isIntersecting || s.dataset.loading) return;
      s.dataset.loading = '1';
      setTimeout(function () { if (s.dataset.loading) { done(s); io.unobserve(s); } }, 700);
    });
  }, { rootMargin: '0px 0px 120px 0px' });
  function arm() {
    document.querySelectorAll('[data-autoload]').forEach(function (s) {
      var scr = s.closest('.screen');
      if (scr.classList.contains('on')) { if (!s.dataset.armed) { s.dataset.armed = '1'; io.observe(s); } return; }
      if (!s.dataset.armed) return;
      io.unobserve(s); delete s.dataset.armed; delete s.dataset.loading; s.hidden = false;
      scr.querySelectorAll('[data-more]').forEach(function (c) { c.hidden = true; });
      var end = s.nextElementSibling; if (end && end.classList.contains('ld-end')) end.hidden = true;
    });
  }
  window.addEventListener('hashchange', function () { setTimeout(arm, 0); });
  window.addEventListener('load', function () { setTimeout(arm, 0); });
  arm();
})();

/* WS-760：代币列表卡片 / 列表切换，默认列表。所选方式记在本次会话中，跨画面保持（含滚动加载、筛选下拉）；
 * 画面带 data-tview 时进入即切到该方式（画面目录中的“列表展示”）。列表视图整行进入代币详情，行内链接各自生效。 */
(function () {
  var KEY = 'disclosure.tview';
  function set(v) {
    v = v === 'cards' ? 'cards' : 'table';
    document.documentElement.setAttribute('data-tview', v);
    try { sessionStorage.setItem(KEY, v); } catch (x) { /* 隐私模式不记忆 */ }
    document.querySelectorAll('[data-tview]').forEach(function (b) { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.tview === v)); });
  }
  var saved = 'table'; try { saved = sessionStorage.getItem(KEY) || 'table'; } catch (x) {}
  set(saved);
  function fromScreen() {
    var s = document.querySelector('.screen.on');
    if (s && s.dataset.tview) set(s.dataset.tview);
  }
  window.addEventListener('hashchange', function () { setTimeout(fromScreen, 0); });
  window.addEventListener('load', function () { setTimeout(fromScreen, 0); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-tview]');
    if (b) { set(b.dataset.tview); return; }
    var tr = e.target.closest('.tt tr[data-href]');
    if (tr && !e.target.closest('a,button')) { var a = tr.querySelector('a.tt-name'); if (a) location.hash = a.getAttribute('href').replace(/^#/, ''); }
  });
})();

/* 图表内切换（如企业经营统计的来源单据类型）：[data-panes] 内的 [data-pane] 按钮显示同名 [data-pane-id] 图表，其余隐藏 */
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-panes] [data-pane]'); if (!b) return;
    var box = b.closest('[data-panes]');
    box.querySelectorAll('[data-pane]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    box.querySelectorAll('[data-pane-id]').forEach(function (p) { p.hidden = p.getAttribute('data-pane-id') !== b.getAttribute('data-pane'); });
  });
})();

/* WS-760：业务资料车辆表，“履约记录”展开或收起该车的履约记录（紧随其后的一行）。 */
document.addEventListener('click', function (e) {
  var b = e.target.closest('.vx-t'); if (!b) return;
  var row = b.closest('tr'), x = row && row.nextElementSibling;
  if (!x || !x.classList.contains('vx')) return;
  var open = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(open)); x.hidden = !open;
});

/* 同月对读。复用图形已有的双语 title，避免金额和异常提示出现第二套格式。 */
(function () {
  let dismiss;
  function hideTip() { if (dismiss) dismiss(); }
  window.addEventListener('hashchange', hideTip);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-pane]')) hideTip(); });
  document.querySelectorAll('.screen[data-nav="issuers"] svg.chart').forEach(function (svg) {
    const ticks = Array.from(svg.querySelectorAll('text[data-month]'));
    if (ticks.length < 2) return;
    const series = Array.from(svg.querySelectorAll('title'));
    const width = svg.viewBox.baseVal.width;
    const centers = ticks.map(t => Number(t.getAttribute('x')));
    const step = centers[1] - centers[0];
    const box = document.createElement('div');
    box.className = 'month-plot';
    svg.before(box);
    const tip = document.createElement('div');
    tip.className = 'month-tip';
    tip.setAttribute('role', 'status');
    tip.setAttribute('aria-atomic', 'true');
    box.append(svg, tip);
    if (svg.closest('[inert]')) return;
    const zh = !!svg.closest('[lang="zh-CN"]');
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-description', zh ? '按左右键逐月查看，Esc 收起' : 'Use left and right arrows to inspect months. Escape to close.');
    let current = -1;
    function close() {
      if (dismiss === close) dismiss = null;
      current = -1;
      tip.replaceChildren();
      box.classList.remove('reading');
      table?.querySelectorAll('.is-month').forEach(c => c.classList.remove('is-month'));
    }
    const table = box.nextElementSibling;
    function read(index) {
      if (index === current) return;
      if (index < 0 || index >= ticks.length) return close();
      const month = ticks[index].dataset.month;
      const rows = series.filter(t => t.textContent.startsWith(month));
      if (!rows.length) return close();
      if (dismiss && dismiss !== close) dismiss();
      dismiss = close;
      current = index;
      if (table?.matches('.point-values')) {
        table.querySelectorAll('tr > *').forEach(c => c.classList.toggle('is-month', c.cellIndex === index + 1));
      }
      const label = document.createElement('b');
      label.textContent = month;
      const items = rows.map((t,i) => {
        const row = document.createElement('span');
        row.textContent = t.textContent.slice(month.length).replace(/^\s*·\s*/, '');
        if (rows.length === 2) row.className = i ? 'second' : 'first';
        return row;
      });
      tip.replaceChildren(label, ...items);
      box.style.setProperty('--center', centers[index] / width * 100 + '%');
      box.style.setProperty('--band', step / width * 100 + '%');
      box.classList.toggle('at-end', centers[index] > width / 2);
      box.classList.add('reading');
    }
    svg.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect();
      read(Math.round(((e.clientX - r.left) * width / r.width - centers[0]) / step));
    });
    svg.addEventListener('pointerleave', close);
    svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) read(0); });
    svg.addEventListener('blur', close);
    svg.addEventListener('keydown', e => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const last = ticks.length - 1;
      read(e.key === 'Home' ? 0 : e.key === 'End' ? last :
        Math.max(0, Math.min(last, current + (e.key === 'ArrowRight' ? 1 : -1))));
    });
  });
})();
