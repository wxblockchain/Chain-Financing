/* WAVE 登录视觉层（路明金融科技资产可信平台 · 未登录画面）。
   须在 liquid-door.js 之前加载（建立 window.CF）。frame.js 在每次切屏时调用 TP.waveLogin(on)：on 为 true 的条件是 focus 骨架且 data-who="none"
   （登录、找回密码、未登录时的改密），此时给 #focus 加 is-wave，并在页头与表单之间放入左侧主视觉：
   标语 + 居中的液态主体（liquid-door.js：LumenFront 标志 → 链上区块 → 资金）。所有画面都不放数据气泡（WS-755 第三轮去掉）。
   只做展示，不改变画面、字段、文案与跳转；主视觉对读屏隐藏。
   主登录画面（id="login"）按设计稿首页（.is-home）：标语 + 居中的 LumenFront 标志；右上角“登录”按钮打开登录弹窗（.is-sheet），
   弹窗内容就是原 login 画面的表单卡片。所有未登录画面都播放同一段动画（WS-756 第九轮）；其余未登录画面（错误、锁定、找回密码等）为
   左侧主视觉（LumenFront 标志在其中居中）+ 右侧表单。
   加载：先显示 logo-poster.webp（约 12 KB）；页面 load 后空闲时再建 WebGL，着色器后台编译完成后画布淡入（.is-live）。
   不支持 WebGL 或 prefers-reduced-motion 时一直显示静态图；离开未登录画面时动画暂停。 */
(function(TP){
  'use strict';
  var CF = window.CF = window.CF || {};
  if(TP.addCopy) TP.addCopy({
    '登录':'Sign in','关闭登录弹窗':'Close sign-in dialog'
  });

  var HERO =
    /* 口号与说明（WS-756 第十一轮）：中英两版都在页面里，按 <html lang> 显示其一；关键词用品牌蓝渐变 */
    '<div class="wave-copy">'+
      '<p class="wave-slogan">'+
        '<span class="wave-en">Verify <em>assets</em>. Build <em>trust</em>. Connect <em>value</em>.</span>'+
        '<span class="wave-zh">以<em>真实</em>建立信任，以<em>信任</em>连接<em>价值</em></span>'+
      '</p>'+
      '<p class="wave-tagline">'+
        '<span class="wave-zh">通过资产核验、全程追溯与链上存证，为现实资产链接全球资本建立信任基础。</span>'+
        '<span class="wave-en">Building trust between real-world assets and global capital through verification, traceability, and onchain records.</span>'+
      '</p>'+
    '</div>'+
    '<div class="wave-stage">'+
      '<div class="wave-object"></div>'+
    '</div>';

  var hero = null, object = null, focusEl = null, loginBtn = null;
  var started = false, live = false, home = false, lastId = null, opener = null;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function build(focus){
    focusEl = focus;
    hero = document.createElement('aside');
    hero.className = 'wave-hero is-static'; hero.setAttribute('aria-hidden','true'); hero.innerHTML = HERO;
    focus.insertBefore(hero, document.getElementById('focusMain'));
    object = hero.querySelector('.wave-object');
    /* 右上角登录按钮：放在语言入口之后（#focusTools 由 frame.js 每屏重绘，按钮放在它外面） */
    loginBtn = document.createElement('button');
    loginBtn.type = 'button'; loginBtn.className = 'wave-login-btn'; loginBtn.textContent = '登录';
    loginBtn.setAttribute('aria-haspopup','dialog');
    var tools = document.getElementById('focusTools');
    tools.parentNode.insertBefore(loginBtn, tools.nextSibling);
    loginBtn.addEventListener('click', function(){ openSheet(); });
    var main = document.getElementById('focusMain');
    main.addEventListener('click', function(e){ if(e.target === main || e.target.closest('.wave-sheet-close')) closeSheet(true); });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && focusEl.classList.contains('is-sheet')){ e.stopPropagation(); closeSheet(true); }
    }, true);
    if(reduce && reduce.addEventListener) reduce.addEventListener('change', sync);
  }

  function card(){ var sec = lastId && document.getElementById(lastId); return sec && sec.querySelector('.focus-card'); }
  function openSheet(){
    var c = card(); if(!c) return;
    if(!c.querySelector('.wave-sheet-close')){
      var x = document.createElement('button'); x.type = 'button'; x.className = 'wave-sheet-close';
      x.setAttribute('aria-label','关闭登录弹窗'); x.title = '关闭登录弹窗'; x.innerHTML = CLOSE;
      c.insertBefore(x, c.firstChild);
      if(TP.renderDisplay) TP.renderDisplay();
    }
    var main = document.getElementById('focusMain'), h = c.querySelector('h1');
    if(h && !h.id) h.id = 'wave-sheet-title';
    main.setAttribute('role','dialog'); main.setAttribute('aria-modal','true'); if(h) main.setAttribute('aria-labelledby', h.id);
    opener = document.activeElement;
    focusEl.classList.add('is-sheet');
    var first = c.querySelector('input,button.btn.primary'); if(first) first.focus({preventScroll:true});
  }
  function closeSheet(returnFocus){
    if(!focusEl || !focusEl.classList.contains('is-sheet')) return;
    focusEl.classList.remove('is-sheet');
    var main = document.getElementById('focusMain');
    main.removeAttribute('role'); main.removeAttribute('aria-modal'); main.removeAttribute('aria-labelledby');
    if(returnFocus && home) loginBtn.focus();
  }

  /* 动画只在主登录画面、页面加载完且浏览器空闲后启动，不和首屏抢主线程 */
  function start(){
    if(started || !CF.HomeLiquid) return;
    started = true;
    var ok = CF.HomeLiquid.mount(object, false, function(ready){ live = !!ready; sync(); });
    if(!ok) CF.HomeLiquid = null;
  }
  function schedule(){
    var go = function(){ (window.requestIdleCallback || function(f){ return setTimeout(f, 200); })(function(){ if(lastId) start(); }, {timeout:1500}); };
    if(document.readyState === 'complete') go(); else window.addEventListener('load', go, {once:true});
  }
  function sync(){
    /* WS-756 第九轮：所有未登录画面（主页、登录弹窗、找回密码、错误与锁定提示等）都播放同一段 LumenFront 动画；只有减少动态效果时为静态图 */
    var still = !lastId || !!(reduce && reduce.matches);
    hero.classList.toggle('is-static', still);
    hero.classList.toggle('is-live', live && !still);
    if(CF.HomeLiquid && live) CF.HomeLiquid.setPaused(still);
    if(!still && !started) schedule();
  }

  /* on：是否未登录 focus 画面；screenId：当前画面 id */
  TP.waveLogin = function(on, screenId){
    var focus = document.getElementById('focus');
    if(!focus) return;
    lastId = on ? screenId : null;
    focus.classList.toggle('is-wave', !!on);
    if(!on){ focus.classList.remove('is-home'); if(focusEl) closeSheet(false); home = false; if(hero) sync(); return; }
    if(!hero) build(focus);
    /* 登录及其各种提示（退出登录、重置 / 修改密码后、登录已结束、错误与锁定等，id 以 login 开头）都用首页布局：
       标语 + 动画，点“登录”才弹出该画面的登录卡片（WS-756 反馈）；首次登录改密、找回密码仍是左侧主视觉 + 右侧表单 */
    home = /^login(?!-initial)/.test(screenId);
    focus.classList.toggle('is-home', home);
    if(!home) closeSheet(false);
    sync();
    /* 退出登录、重置密码完成等回到登录时，统一停在首页（标语 + 动画），点右上角“登录”才打开登录弹窗（WS-756 反馈）。
       弹窗已打开时在登录各提示之间切换（如提交后显示“密码错误”），弹窗保持打开并换成新画面的卡片 */
    if(home && focus.classList.contains('is-sheet')) openSheet();
  };
})(window.TP = window.TP || {});
