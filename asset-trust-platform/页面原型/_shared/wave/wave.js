/* WAVE 登录视觉层（资产可信平台 · 未登录画面）。
   须在 liquid-car.js 之前加载（建立 window.CF）。frame.js 在每次切屏时调用 TP.waveLogin(on)：on 为 true 的条件是 focus 骨架且 data-who="none"
   （登录、找回密码、未登录时的改密），此时给 #focus 加 is-wave，并在页头与表单之间放入左侧主视觉：
   标语 + liquid-car.js 绘制的液态主体（车辆 → 链上区块 → 资金）+ 三个与之同步的数据气泡。
   只做展示，不改变画面、字段、文案与跳转；主视觉对读屏隐藏。
   主登录画面（id="login"）按设计稿首页（.is-home）：标语 + 居中的车，去掉气泡；右上角“登录”按钮打开登录弹窗（.is-sheet），
   弹窗内容就是原 login 画面的表单卡片。只有这一屏播放动画；其余未登录画面（错误、锁定、找回密码等）为静态参考：
   左侧主视觉 + 右侧表单，主体为预渲染静态图，气泡不浮动（.is-static），不创建 WebGL。
   加载：先显示 car-poster.webp（约 12 KB）；页面 load 后空闲时再建 WebGL，着色器后台编译完成后画布淡入（.is-live）。
   不支持 WebGL 或 prefers-reduced-motion 时一直显示静态图；离开主登录画面时动画暂停。 */
(function(TP){
  'use strict';
  var CF = window.CF = window.CF || {};
  if(TP.addCopy) TP.addCopy({
    '登录':'Sign in','关闭登录弹窗':'Close sign-in dialog','车辆资产':'Vehicle assets','台':'units','上链存证':'On-chain record','确权金额':'Confirmed amount'
  });

  var SVG = {
    car:'<svg viewBox="0 0 32 32"><path class="f" d="M5.5 20.5v-2.6c0-1.3.9-2.4 2.2-2.7l2.4-.5 2.6-3.6c.5-.7 1.3-1.1 2.2-1.1h4.4c.9 0 1.7.4 2.2 1.1l2.4 3.4 1.9.4c1.3.3 2.2 1.4 2.2 2.7v2.9z"/><circle class="f s" cx="10.6" cy="21" r="2.9"/><circle class="f s" cx="21.4" cy="21" r="2.9"/></svg>',
    block:'<svg viewBox="0 0 32 32"><path class="f" d="M16 6.5l8.5 4.6v9.8L16 25.5l-8.5-4.6v-9.8z"/><path class="l" d="M16 16v9.5M16 16l8.5-4.9M16 16l-8.5-4.9"/></svg>',
    coin:'<svg viewBox="0 0 32 32"><circle class="f" cx="16" cy="16" r="8.5"/><path class="l" d="M12.4 13.1h7.2M16 13.1v7.4"/></svg>'
  };
  function bubble(act, kind, label, value){
    return '<div class="wave-bubble" data-act="'+act+'"><span class="wave-ic wave-ic-'+kind+'">'+SVG[kind]+'</span>'+
      '<span class="wave-tx"><b>'+label+'</b><i>'+value+'</i></span></div>';
  }
  var HERO =
    '<p class="wave-slogan" aria-label="Worldwide Asset Verification Engine"><em>W</em>orldwide <em>A</em>sset <em>V</em>erification <em>E</em>ngine</p>'+
    '<div class="wave-stage">'+
      '<div class="wave-object"></div>'+
      '<div class="wave-bubbles">'+
        bubble(0,'car','车辆资产','128 <small>台</small>')+
        bubble(1,'block','上链存证','AR-DEMO-0012')+
        bubble(2,'coin','确权金额','350,000.00 <small>USD</small>')+
      '</div>'+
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
    hero.querySelector('.wave-bubble').classList.add('on');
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

  function card(){ var sec = document.getElementById('login'); return sec && sec.querySelector('.focus-card'); }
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
    var ok = CF.HomeLiquid.mount(object, !home, function(ready){ live = !!ready; sync(); });
    if(!ok) CF.HomeLiquid = null;
  }
  function schedule(){
    var go = function(){ (window.requestIdleCallback || function(f){ return setTimeout(f, 200); })(function(){ if(home) start(); }, {timeout:1500}); };
    if(document.readyState === 'complete') go(); else window.addEventListener('load', go, {once:true});
  }
  function sync(){
    var still = !home || !!(reduce && reduce.matches);
    hero.classList.toggle('is-static', still);
    hero.classList.toggle('is-live', live && !still);
    if(CF.HomeLiquid && live) CF.HomeLiquid.setPaused(still);
    if(!still && !started) schedule();
  }

  /* on：是否未登录 focus 画面；screenId：当前画面 id */
  TP.waveLogin = function(on, screenId){
    var focus = document.getElementById('focus');
    if(!focus) return;
    var prev = lastId; lastId = on ? screenId : null;
    focus.classList.toggle('is-wave', !!on);
    if(!on){ focus.classList.remove('is-home'); if(focusEl) closeSheet(false); home = false; if(hero) sync(); return; }
    if(!hero) build(focus);
    home = screenId === 'login';
    focus.classList.toggle('is-home', home);
    if(!home) closeSheet(false);
    sync();
    /* 从其他未登录画面（找回密码、错误提示等）回到登录时直接展开弹窗；首次打开只显示首页 */
    if(home && prev && prev !== 'login') openSheet();
  };
})(window.TP = window.TP || {});
