/* ==========================================================================
   wave-app.js — 企业端与运营端业务页面的 WAVE 数据卡片与侧栏工具区（WS-756），与 wave-app.css 配套。
   在模块的 TP.boot 之前加载；只往已有画面里插入展示用的卡片，不改变画面、字段、跳转与业务规则。
   1. 列表概览：在列表画面的筛选卡片上方插入一行指标卡（数量 + 分段条 / 环形图）。
      - M7b 确权申请、M10 消息中心：数字由本模块演示数据推出（列表行、消息数据），与画面一致。
      - M7a 应收账款：列表只给出第 1 页，合计 24 笔按页数推出；分布为演示数据，口径待 PRD 确认。
   2. 回款进度：详情摘要中同时有“已收款金额（美元）”“待收款金额（美元）”时，按两者计算回款比例，画成进度条。
   概览只在有数据的列表画面出现；空列表、读取失败与筛选无结果画面不加。
   ========================================================================== */
(function(TP){
  'use strict';
  var $$ = function(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
  var esc = function(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); };
  var icon = function(n){ return TP.icon ? TP.icon(n) : ''; };

  if(TP.addCopy) TP.addCopy({
    '数据概览':'Overview','应收账款':'Receivables','笔':'items','条':'items','项':'items',
    '可发起确权':'Ready to request','满足条件、尚未发起申请':'Eligible, no request submitted yet',
    '确权进行中':'Requests in progress','待债务人确认':'Pending debtor confirmation','待运营审核':'Pending operations review',
    '到期状态':'Due status','未到期':'Not due','已到期':'Due','到期日未确定':'Due date unknown',
    '回款状态':'Collection status','未收款':'Not collected','部分收款':'Partly collected','已收清':'Fully collected',
    '待处理':'Pending','需在到期前确认或驳回':'Confirm or reject before the due date','已处理':'Processed',
    '处理结果':'Outcomes','运营审核通过':'Operations review approved','债务人已驳回':'Rejected by debtor','已关闭':'Closed',
    '全部消息':'All messages','未读':'Unread','已读':'Read','分类':'Categories',
    '业务办理进度':'Business progress','待处理事项':'Pending tasks','业务提醒':'Reminders','运营告警':'Operations alerts','其他':'Other',
    '回款进度':'Collection progress','已收款':'Collected','待收款':'Outstanding',
    '当前阶段':'Current stage','物流阶段':'Logistics stages'
  });

  /* ---------- 组件 ---------- */
  function legend(parts){
    return '<ul class="wv-legend">'+parts.map(function(p,i){
      return '<li><i class="wv-c'+(p.c||i+1)+'" aria-hidden="true"></i><span>'+esc(p.label)+'</span> <b>'+p.n+'</b></li>';
    }).join('')+'</ul>';
  }
  function bar(parts){
    var total = parts.reduce(function(s,p){ return s+p.n; },0) || 1;
    return '<div class="wv-bar" aria-hidden="true">'+parts.filter(function(p){ return p.n>0; }).map(function(p,i){
      return '<span class="wv-c'+(p.c||i+1)+'" style="flex:'+p.n+' 1 0"></span>';
    }).join('')+'</div>';
  }
  var RING = ['var(--wave-violet)','var(--wave-sky)','var(--wave-chart-navy)','var(--wave-line)'];
  function ring(parts){
    var total = parts.reduce(function(s,p){ return s+p.n; },0) || 1, at = 0;
    var stops = parts.map(function(p,i){
      var from = at; at += p.n/total*360;
      return RING[(p.c||i+1)-1]+' '+from.toFixed(1)+'deg '+at.toFixed(1)+'deg';
    }).join(',');
    return '<div class="wv-ring-row"><div class="wv-ring" style="background:conic-gradient('+stops+')" aria-hidden="true"><b>'+total+'</b></div>'+legend(parts)+'</div>';
  }
  /* 指标卡：label · 数字（unit）· 说明 / 分布 */
  function kpi(o){
    return '<article class="wv-kpi'+(o.tone?' is-'+o.tone:'')+'">'+
      '<div class="wv-kpi-label">'+(o.icon?icon(o.icon):'')+'<span>'+esc(o.label)+'</span></div>'+
      (o.num!==undefined?'<div class="wv-kpi-num">'+(o.em?'<em>'+o.num+'</em>':o.num)+(o.unit?'<small>'+esc(o.unit)+'</small>':'')+'</div>':'')+
      (o.sub?'<div class="wv-kpi-sub">'+esc(o.sub)+'</div>':'')+
      (o.bar?bar(o.bar)+legend(o.bar):'')+(o.ring?ring(o.ring):'')+'</article>';
  }
  function mount(sec, cards){
    if(!sec || sec.querySelector('.wv-overview')) return;
    var host = sec.querySelector('.content-in'), head = host && host.querySelector(':scope > .page-head');
    if(!head) return;
    var box = document.createElement('section');
    box.className = 'wv-overview'; box.setAttribute('aria-label','数据概览');
    box.innerHTML = cards.map(kpi).join('');
    head.insertAdjacentElement('afterend', box);
  }

  /* ---------- 各模块概览 ---------- */
  var MODULE = document.documentElement.dataset.module;
  function tagsIn(sec){
    var n = {};
    $$('.tbl tbody tr .tag', sec).forEach(function(t){ var k = t.textContent.trim(); n[k] = (n[k]||0)+1; });
    return n;
  }
  function pagerCount(sec){ var c = sec.querySelector('[data-pager]'); return c ? Number(c.dataset.pager) || 0 : 0; }

  /* M7a 债权人 · 应收账款：合计按分页总数；分布为演示数据（合计与 24 笔一致），口径待 PRD 确认 */
  function claims(){
    var lists = ['l-list','l-batch','l-selected','l-selected-fx','l-limit','s-done','b-done','b-partial'];
    lists.forEach(function(id){
      var sec = document.getElementById(id); if(!sec || !sec.querySelector('.tbl tbody tr')) return;
      var total = pagerCount(sec) || 24;
      mount(sec, [
        {tone:'ink', icon:'receivable', label:'应收账款', num:total, unit:'笔',
          bar:[{label:'未到期',n:18,c:1},{label:'已到期',n:4,c:3},{label:'到期日未确定',n:2,c:4}]},
        {icon:'send', label:'可发起确权', num:6, em:true, unit:'笔', sub:'满足条件、尚未发起申请'},
        {icon:'confirm', label:'确权进行中', num:5, unit:'笔',
          bar:[{label:'待债务人确认',n:3,c:2},{label:'待运营审核',n:2,c:3}]},
        {tone:'sky', icon:'chart', label:'回款状态',
          ring:[{label:'未收款',n:11,c:1},{label:'部分收款',n:9,c:3},{label:'已收清',n:4,c:4}]}
      ]);
    });
  }

  /* M7b 债务人 · 确权申请：待处理来自待处理列表，处理结果来自已处理列表的状态（均为本模块演示数据） */
  function confirmations(){
    var pending = document.getElementById('m-pending'), done = document.getElementById('m-done');
    if(!pending || !done) return;
    var nPending = pendingRows(pending), d = tagsIn(done), nDone = pendingRows(done);
    function pendingRows(sec){ return pagerCount(sec) || $$('.tbl tbody tr', sec).length; }
    var outcomes = [
      {label:'运营审核通过', n:d['运营审核通过']||0, c:1},
      {label:'待运营审核', n:d['待运营审核']||0, c:2},
      {label:'债务人已驳回', n:d['债务人已驳回']||0, c:3},
      {label:'已关闭', n:d['已关闭']||0, c:4}
    ];
    var cards = [
      {tone:'ink', icon:'confirm', label:'待处理', num:nPending, unit:'笔', sub:'需在到期前确认或驳回'},
      {icon:'check', label:'已处理', num:nDone, unit:'笔', bar:outcomes},
      {tone:'sky', icon:'chart', label:'处理结果', ring:outcomes}
    ];
    ['m-pending','m-done','m-both'].forEach(function(id){
      var sec = document.getElementById(id);
      if(sec && sec.querySelector('.tbl tbody tr')) mount(sec, cards);
    });
  }

  /* M10 消息中心：由 inbox.js 的企业端演示消息推出总数、未读与分类；未读优先取画面的 data-unread */
  function messages(){
    var IB = TP.inbox; if(!IB || !IB.DATA) return;
    $$('[data-screen]').forEach(function(sec){
      var view = sec.querySelector('[data-inbox-view]');
      if(!view || view.dataset.state || !view.dataset.items) return;
      var role = view.dataset.role || 'client', all = IB.DATA[role]; if(!all) return;
      var cats = {};
      all.forEach(function(m){ cats[m.cat] = (cats[m.cat]||0)+1; });
      var catParts = Object.keys(IB.CATS).filter(function(k){ return cats[k]; }).map(function(k,i){ return {label:IB.CATS[k], n:cats[k], c:Math.min(i+1,4)}; });
      var unread = sec.dataset.unread !== undefined ? Number(sec.dataset.unread) : IB.unread(role);
      mount(sec, [
        {tone:'ink', icon:'bell', label:'全部消息', num:all.length, unit:'条',
          bar:[{label:'未读',n:unread,c:1},{label:'已读',n:all.length-unread,c:4}]},
        {icon:'msg', label:'未读', num:unread, em:unread>0, unit:'条'},
        {tone:'sky', icon:'chart', label:'分类', ring:catParts}
      ]);
    });
  }

  /* ---------- 详情摘要：回款进度 ---------- */
  function amountAfter(meta, label){
    var span = $$(':scope > span', meta).filter(function(s){ return s.textContent.trim().indexOf(label) === 0; })[0];
    var v = span && span.querySelector('.mono');
    return v ? Number(v.textContent.replace(/,/g,'')) : NaN;
  }
  function collection(){
    $$('.receivable-summary .asset-sum').forEach(function(sum){
      var meta = sum.querySelector('.meta'); if(!meta || sum.querySelector('.wv-progress')) return;
      var got = amountAfter(meta, '已收款金额（美元）'), due = amountAfter(meta, '待收款金额（美元）');
      if(!isFinite(got) || !isFinite(due) || got + due <= 0) return;
      var pct = Math.round(got / (got + due) * 100);
      var money = function(v){ return v.toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2})+' USD'; };
      var el = document.createElement('div'); el.className = 'wv-progress';
      el.innerHTML = '<div class="wv-progress-top"><span>回款进度</span><b>'+pct+'%</b></div>'+
        bar([{n:got, c:2},{n:due, c:4}])+
        '<ul class="wv-legend"><li><i class="wv-c2" aria-hidden="true"></i><span>已收款</span> <b>'+money(got)+'</b></li>'+
        '<li><i class="wv-c4" aria-hidden="true"></i><span>待收款</span> <b>'+money(due)+'</b></li></ul>';
      sum.appendChild(el);
    });
  }

  /* ---------- 物流节点进度（M5 车辆履约详情）：在逐条记录上方加“阶段进度条” ----------
     六个阶段取自列表“当前物流节点”的筛选项；当前阶段 = 最新一条记录所属阶段（如销售退库后回到“已入库”）。
     记录本身不变，只把每条记录画成带序号的小卡片（见 wave-app.css）。 */
  var STAGES = [['外采交货','已外采交货'],['装船','在途'],['到港','已到港'],['清关','已清关'],['入库','已入库'],['外销出库','已外销出库']];
  function logistics(){
    $$('.fulfil-progress').forEach(function(card){
      var track = card.querySelector('.fulfil-track'); if(!track || card.querySelector('.wv-stages')) return;
      var items = $$(':scope > li', track); if(!items.length) return;
      var latest = track.querySelector(':scope > li.is-latest') || items[items.length-1];
      var name = function(li){ var h = li.querySelector('h4'); return h ? h.textContent.trim() : ''; };
      var idx = function(n){ for(var i=0;i<STAGES.length;i++){ if(STAGES[i][0]===n) return i; } return -1; };
      var cur = idx(name(latest)); if(cur < 0) return;
      var seen = {}; items.forEach(function(li){ var i = idx(name(li)); if(i>=0) seen[i] = (seen[i]||0)+1; });
      var pct = Math.round(cur / (STAGES.length-1) * 100);
      var el = document.createElement('div'); el.className = 'wv-stages';
      el.innerHTML = '<div class="wv-stages-top"><span>当前阶段</span><b>'+esc(STAGES[cur][1])+'</b><span class="wv-stages-n">'+(cur+1)+' / '+STAGES.length+'</span></div>'+
        '<ol class="wv-stages-row" style="--wv-pct:'+pct+'" aria-label="物流阶段">'+STAGES.map(function(st,i){
          var cls = i<cur ? 'is-done' : i===cur ? 'is-current' : '';
          return '<li class="'+cls+'"'+(i===cur?' aria-current="step"':'')+'><i aria-hidden="true">'+(i<cur?'✓':i+1)+'</i><span>'+esc(st[1])+'</span>'+
            (seen[i]>1?'<small>×'+seen[i]+'</small>':'')+'</li>';
        }).join('')+'</ol>';
      var head = card.querySelector('.card-head');
      if(head) head.insertAdjacentElement('afterend', el); else card.insertBefore(el, track);
    });
  }

  if(MODULE === 'ops-fulfilment') logistics();
  if(MODULE === 'enterprise-claims') claims();
  if(MODULE === 'debtor-confirmations') confirmations();
  if(MODULE === 'messages') messages();
  collection();

  /* 侧栏名称只排一行：英文全称较长时省略号收尾，悬停时提示全称（文案在切换语言后才确定，所以悬停时再取） */
  (function(){
    var n = document.querySelector('.sidebar .brand-name');
    if(n) n.addEventListener('mouseenter', function(){ n.title = n.scrollWidth > n.clientWidth ? n.textContent.trim() : ''; });
  })();

  /* 顶栏工具（语言、消息、账号）移到侧栏左下角（WS-756 第二轮）；frame.js 仍按 #tools 渲染与定位 */
  (function(){
    var bar = document.querySelector('.main>.topbar'), side = document.querySelector('.app>.sidebar');
    if(bar && side) side.appendChild(bar);
  })();
})(window.TP = window.TP || {});
