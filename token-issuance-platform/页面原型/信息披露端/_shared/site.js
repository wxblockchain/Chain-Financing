/* 信息披露端 · 三个页面模块共用交互（WS-758 起）。画面切换由 disclosure.js 负责，本文件只补：
 * - 页头钱包按钮：画面写了 data-wallet-panel 时打开该面板画面；未连接时打开连接弹窗（data-connect，默认 connect）。
 * - 弹层：带 data-close 的画面按 Esc、点 × 或点钱包面板以外区域，回到 data-close 指定的画面。
 * - 打开弹层时焦点移入；画面目录高亮当前画面。
 * - 中英文（DISC-08-F04）：画面 ID 以 zh/ 开头为中文版，否则为英文版。打开页面时按默认语言改写地址（在画面显示之前）：
 *   当前浏览器保存过所选语言（localStorage disc-lang）时按所选，否则跟随浏览器首选语言（zh 开头为中文，其他或取不到为英文）。页头语言入口 [data-lang-btn] 显示当前语言缩写，
 *   点击展开下拉浮层 #lang-menu（English／简体中文，当前项标为已选）；选择后切到该语言的同一画面并保持滚动位置。
 *   画面带 data-lang-open 时浮层默认展开（画面目录中的“下拉展开”状态），选择或关闭后回到 data-close 画面。
 *   <html data-lang> 控制页头页脚的双语文字，钱包按钮文字与画面目录链接随语言改写。
 * - 页头固定在顶部（position: sticky）；页面滚动后 <html class="scrolled"> 给页头加底色。 */
(function () {
  function cur() { return document.querySelector('.screen.on'); }
  function lang() { var s = cur(); return s && s.dataset.screen.indexOf('zh/') === 0 ? 'zh' : 'en'; }
  function base(id) { return id.replace(/^zh\//, ''); }
  function inLang(id, l) { return (l || lang()) === 'zh' ? 'zh/' + base(id) : base(id); }
  /* 本页没有该画面时（如企业页未连接时的“连接钱包”默认弹窗在首页），按构建写入的 DISC_ROUTES 跳到对应页面。 */
  function go(id) {
    var r = window.DISC_ROUTES || {};
    if (!document.querySelector('.screen[data-screen="' + id + '"]') && r[id]) { location.href = r[id] + '#/' + id; return; }
    location.hash = '#/' + id;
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
      go(inLang(s.dataset.wallet ? (s.dataset.walletPanel || 'wallet') : (s.dataset.connect || 'connect')));
      return;
    }
    var pop = s.querySelector('.wpop');
    if (pop && s.dataset.close && !pop.contains(e.target) && !e.target.closest('#catalogue') && !e.target.closest('[data-lang-wrap]')) go(s.dataset.close);
  });
  document.addEventListener('keydown', function (e) {
    var s = cur();
    if (e.key === 'Escape' && menu() && !menu().hidden) { closeMenu(); var b = document.querySelector('[data-lang-btn]'); if (b) b.focus(); return; }
    if (e.key === 'Escape' && s && s.dataset.close && s.querySelector('.scrim,.wpop,.viewer')) go(s.dataset.close);
  });
  function sync() {
    var s = cur(); if (!s) return;
    var l = lang();
    document.documentElement.dataset.lang = l;
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
    var btn = document.querySelector('[data-wallet-btn]');
    if (btn && !s.dataset.wallet) btn.textContent = l === 'zh' ? '连接钱包' : 'Connect wallet';
    var lb = document.querySelector('[data-lang-btn]');
    if (lb) lb.setAttribute('aria-label', l === 'zh' ? '语言：简体中文' : 'Language: English');
    document.querySelectorAll('[data-lang-to]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.langTo === l ? 'true' : 'false'); });
    setMenu(s.hasAttribute('data-lang-open'));
    document.querySelectorAll('#catalogue a').forEach(function (a) {
      if (!a.dataset.base) a.dataset.base = a.getAttribute('href');
      var m = a.dataset.base.match(/^(.*#\/)(.+)$/);
      if (m) a.setAttribute('href', m[1] + inLang(m[2], l));
      if (a.getAttribute('href') === '#/' + s.dataset.screen) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (keepY !== null) { var y = keepY; keepY = null; window.scrollTo(0, y); }
    var d = s.querySelector('.dlg,.wpop,.viewer');
    if (d) setTimeout(function () { d.focus({ preventScroll: true }); }, 0);
  }
  window.addEventListener('hashchange', sync);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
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
