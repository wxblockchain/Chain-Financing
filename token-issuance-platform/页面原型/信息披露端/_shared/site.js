/* 信息披露端 · 三个页面模块共用交互（WS-758 起）。画面切换由 disclosure.js 负责，本文件只补：
 * - 页头钱包按钮：画面写了 data-wallet-panel 时打开该面板画面；未连接时打开连接弹窗（data-connect，默认 connect）。
 * - 弹层：带 data-close 的画面按 Esc、点 × 或点钱包面板以外区域，回到 data-close 指定的画面。
 * - 打开弹层时焦点移入；画面目录高亮当前画面。 */
(function () {
  function cur() { return document.querySelector('.screen.on'); }
  /* 本页没有该画面时（如企业页未连接时的“连接钱包”默认弹窗在首页），按构建写入的 DISC_ROUTES 跳到对应页面。 */
  function go(id) {
    var r = window.DISC_ROUTES || {};
    if (!document.querySelector('.screen[data-screen="' + id + '"]') && r[id]) { location.href = r[id] + '#/' + id; return; }
    location.hash = '#/' + id;
  }
  document.addEventListener('click', function (e) {
    var s = cur(); if (!s) return;
    if (e.target.closest('[data-wallet-btn]')) {
      go(s.dataset.wallet ? (s.dataset.walletPanel || 'wallet') : (s.dataset.connect || 'connect'));
      return;
    }
    var pop = s.querySelector('.wpop');
    if (pop && s.dataset.close && !pop.contains(e.target) && !e.target.closest('#catalogue')) go(s.dataset.close);
  });
  document.addEventListener('keydown', function (e) {
    var s = cur();
    if (e.key === 'Escape' && s && s.dataset.close && s.querySelector('.scrim,.wpop,.viewer')) go(s.dataset.close);
  });
  function sync() {
    var s = cur(); if (!s) return;
    var d = s.querySelector('.dlg,.wpop,.viewer');
    if (d) setTimeout(function () { d.focus(); }, 0);
    document.querySelectorAll('#catalogue a').forEach(function (a) {
      if (a.getAttribute('href') === '#/' + s.dataset.screen) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('hashchange', sync);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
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
