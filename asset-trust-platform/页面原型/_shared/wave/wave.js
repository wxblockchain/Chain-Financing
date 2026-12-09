/* WAVE 登录视觉层（资产可信平台 · 未登录画面）。
   须在 liquid-car.js 之前加载（建立 window.CF）。frame.js 在每次切屏时调用 TP.waveLogin(on)：on 为 true 的条件是 focus 骨架且 data-who="none"
   （登录、找回密码、未登录时的改密），此时给 #focus 加 is-wave，并在页头与表单之间放入左侧主视觉：
   标语 + liquid-car.js 绘制的液态主体（车辆 → 链上区块 → 资金）+ 三个与之同步的数据气泡。
   只做展示，不改变画面、字段、文案与跳转；主视觉对读屏隐藏。
   动态效果只在主登录画面（id="login"）播放；其余未登录画面（错误、锁定、找回密码等）为静态参考：
   主体停在车辆形态、气泡不浮动（.is-static）。
   不支持 WebGL 时退回 CSS 静态形体；prefers-reduced-motion 时一律静态；离开未登录画面时动画随宿主隐藏自动暂停。 */
(function(TP){
  'use strict';
  var CF = window.CF = window.CF || {};
  if(TP.addCopy) TP.addCopy({
    '车辆资产':'Vehicle assets','台':'units','上链存证':'On-chain record','确权金额':'Confirmed amount'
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

  var hero = null, stage = null, mounted = false;
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function build(focus){
    hero = document.createElement('aside');
    hero.className = 'wave-hero'; hero.setAttribute('aria-hidden','true'); hero.innerHTML = HERO;
    focus.insertBefore(hero, document.getElementById('focusMain'));
    stage = hero.querySelector('.wave-stage');
    stage.addEventListener('wave-act', function(e){
      hero.querySelectorAll('.wave-bubble').forEach(function(b){ b.classList.toggle('on', +b.dataset.act === e.detail.act); });
    });
    if(reduce && reduce.addEventListener) reduce.addEventListener('change', function(){ apply(); });
  }

  var animated = false;
  function apply(){
    var still = !animated || !!(reduce && reduce.matches);
    hero.classList.toggle('is-static', still);
    if(!CF.HomeLiquid) return;
    CF.HomeLiquid.setPaused(still);
    if(still) CF.HomeLiquid.seek(0, 0.5); /* 静态参考统一停在车辆形态 */
  }

  /* on：是否未登录 focus 画面；screenId：当前画面 id，只有主登录画面 login 播放动画 */
  TP.waveLogin = function(on, screenId){
    var focus = document.getElementById('focus');
    if(!focus) return;
    focus.classList.toggle('is-wave', !!on);
    if(!on) return;
    if(!hero) build(focus);
    animated = screenId === 'login';
    if(!mounted){
      mounted = true;
      var ok = CF.HomeLiquid && CF.HomeLiquid.mount(stage.querySelector('.wave-object'), true);
      if(!ok){ hero.querySelector('.wave-bubble').classList.add('on'); CF.HomeLiquid = null; }
    }
    apply();
  };
})(window.TP = window.TP || {});
