/* 信息披露端 · 共用画面运行时（WS-757 基线）
 * 每个画面写成 <div class="screen" data-screen="画面ID" data-nav="home|issuers|tokens" [data-wallet="0x8A…3F21"]>。
 * - 按 location.hash（#/画面ID）显示画面；无匹配时显示文档中第一个画面。
 * - 主导航中 data-nav 相同的链接标记 aria-current="page"。
 * - 页头 [data-wallet-btn] 按钮：画面带 data-wallet 时显示该地址（已连接），否则显示“连接钱包”。
 * - 切换画面时关闭画面目录 #catalogue 并回到顶部。
 * 模块页面以 script 标签引用 ../_shared/disclosure.js，不在模块内复制或改写。 */
(function () {
  function screens() { return Array.prototype.slice.call(document.querySelectorAll('.screen[data-screen]')); }
  function show() {
    var all = screens(); if (!all.length) return;
    var id = decodeURIComponent((location.hash || '').replace(/^#\/?/, ''));
    var cur = all.filter(function (s) { return s.dataset.screen === id; })[0] || all[0];
    all.forEach(function (s) { s.classList.toggle('on', s === cur); });
    var nav = cur.dataset.nav || '';
    document.querySelectorAll('.nav a[data-nav]').forEach(function (a) {
      if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var btn = document.querySelector('[data-wallet-btn]');
    if (btn) btn.textContent = cur.dataset.wallet || '连接钱包';
    document.body.dataset.screen = cur.dataset.screen;
    var cat = document.getElementById('catalogue'); if (cat) cat.open = false;
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', show);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
