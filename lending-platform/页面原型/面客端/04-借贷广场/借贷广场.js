/* WS-351 · module views. Shared tokens/components/shell remain the only source. */
(function(CF){
  'use strict';
  const S=CF.S,D=CF.LS,L=CF.L,E=CF.esc,Q=CF.CQ;
  const LIST='P-LS-01',DETAIL='P-LS-02',NEW='P-LS-03';
  CF.PAGES[DETAIL]={end:'asset',layout:'portal',crumbKey:'lsDetail',parent:LIST};
  CF.PAGES[NEW]={end:'asset',layout:'portal',crumbKey:'lsNew',parent:LIST,auth:true};
  CF.ENTRY[DETAIL]='/project/'+D.projects[0].id;CF.ENTRY[NEW]='/project/new';
  let selection=[],name='',kind='',rate='',expiry='',settle=[],editing=null,error='',amount='',busy=false,appId=null,operation='deposit',pages={tokens:1,demands:1,select:1},filter={},pendingAction=null;
  let reviewFilter={},reviewLoad='default',historyToken=null,feeQuote=[],confirmationChanges=[];
  let outcome='success',executionGate='normal',submitFail=false,closeRace=false,refocus=null,fromConsole=false;
  /* 演示开关：创建页代币类型候选（正常 / 组合未配置 / 参数读取失败）、授权结果、冻结结果、收款账户读取。 */
  let typeScene='configured',approvalOutcome='success',freezeOutcome='success',payeeScene='ready',withdrawWallet='pledge',contractScene='ready',step=1,skipApprove=false;
  try{fromConsole=sessionStorage.getItem('hc-ls-origin')==='console';}catch(_){}
  const stateNames={projectReview:['Under review','待审核'],returned:['Returned','已退回'],available:['Available','可用'],raising:['Fundraising','募集中'],locked:['Locked','已锁定'],financing:['Financing','融资中'],closed:['Closed','已关闭'],settled:['Settled','已结清'],review:['Under review','审核中'],approved:['Approved','审核通过'],rejected:['Rejected','已驳回'],withdrawn:['Withdrawn','已撤回'],void:['Ended with the project','随项目终结'],executing:['Execution in progress','执行处理中'],recorded:['Results recorded','结果已回写'],processing:['Processing','处理中'],success:['Succeeded','成功'],failure:['Failed','失败'],noFee:['Failed','失败'],open:['Awaiting quotes','待报价'],quoted:['Quoted · awaiting confirmation','已报价待确认'],funding:['Funding in progress','放款中'],funded:['Funded','已放款'],ended:['Expired / closed','已失效／已关闭'],surplus:['Pledge surplus','质押充足'],balanced:['Pledge balanced','质押持平'],short:['Pledge shortfall','质押不足']};
  const unfinishedNames={quoted:['A quote is awaiting your confirmation','有报价待资产方确认'],funding:['A quote has been accepted and its on-chain disbursement is processing','有已签名接受、链上放款处理中的报价'],unsettled:['Financing is not yet settled (including overdue)','有尚未结清的融资业务（含逾期）'],processing:['On-chain operations are still processing','有处理中的链上操作']};
  const reasons={closed:['The project is closed.','项目已关闭。'],coverage:['Automatically invalidated · pledge water level insufficient','自动失效·质押水位不足'],withdrawn:['Withdrawn by asset holder','资产方撤下'],expiry:['Project term expired','有效期到期'],owner:['Closed by asset holder','资产方主动关闭']};
  const errors={withdrawSigner:['Switch your wallet to an address you used for pledging in this project, then sign again.','当前钱包地址不是本项目质押时使用的地址，请在钱包中切换后再签名。'],projectExpired:['This project has reached its valid-until date and was closed. The approval did not take effect and no contract was configured.','项目已到达有效期至并关闭，本次通过未成立，未配置合约。'],deploying:['This project is being processed for review and cannot be closed right now. Please try again later.','本项目正在处理审核，暂不可关闭，请稍后再试。'],expiry:['Choose an expiry date within the selectable range.','请在可选范围内选择项目到期日。'],termCap:['This token type is not open for financing yet.','该代币类型暂未开放融资。'],comboClosed:['This token type is not open for financing yet.','该代币类型暂未开放融资。'],batchLimit:['One transaction can include at most '+D.BATCH_MAX+' shares. Sign the rest separately.','一笔交易最多 '+D.BATCH_MAX+' 份，其余份额请另行发起。'],approvalRequired:['Approve the pledge contract for the selected tokens first.','请先完成所选代币的授权。'],approvalChanged:['This approval is already processing or complete.','该授权已在处理中或已完成。'],payee:['Choose a financing receiving address.','请选择融资收款地址。'],rate:['Enter a pledge rate above 0, within the limit, with no more than 2 decimal places.','请输入大于 0、不超过上限且最多两位小数的质押率。'],permission:['You cannot perform this action for this entity.','你无权代表该企业执行此操作。'],selectionChanged:['The selection is no longer available. Select eligible tokens again.','所选代币已被占用或不再可质押，请重新选择。'],name:['Enter a project name of 1–60 characters.','请输入 1～60 字符的项目名称。'],kind:['Select a token type.','请选择代币类型。'],reviewChanged:['This application already has a decision and cannot be withdrawn.','该申请已有结论，无法撤回。'],approvalChanged:['This approval is no longer available. Check the application history.','该审核结论已不可用，请查看审核历史。'],publishChanged:['The project cannot be published now. Refresh the amount and project status.','当前无法发布，请检查最新额度和项目状态。'],demandChanged:['The financing request has changed and cannot be edited.','融资需求状态已变化，当前不可修改。'],cannotClose:['This project still has unfinished business. It can be closed, and its tokens released, only after all of it is completed:','本项目还有未处理完成的业务，全部处理完成后才能关闭并释放代币：'],amount:['Enter a positive USDT amount with no more than 2 decimal places, within the available amount.','请输入大于 0、最多两位小数且不超过可融金额的 USDT 金额。'],withdrawLimit:['The selected value exceeds the current withdrawable limit. Reduce the selection, or wait for repayment to release more.','拟撤回价值超过当前上限，请减少勾选或等待还款释放余额。']};
  const txt=a=>a?L(a[0],a[1]):'—',usd=n=>CF.fmtAmt(n)+' USD',usdt=n=>CF.fmtAmt(n)+' USDT',time=v=>v?CF.fmtStamp(v)+':'+String(new Date(v).getUTCSeconds()).padStart(2,'0')+' ('+E(S.tz||'UTC')+')':'—',date=v=>v?CF.fmtDate(v):'—';
  const stampCell=v=>v?'<time class="ls-stamp mono" datetime="'+E(v)+'" title="'+time(v)+'">'+E(CF.fmtStamp(v))+'</time>':'—';
  const label=k=>txt(stateNames[k]||[k,k]);
  /* 业务日期按 UTC 判定，取当日正午格式化，任何展示时区都落在同一天。 */
  const day=v=>v?CF.fmtDate(v.slice(0,10)+'T12:00:00Z'):'—';
  const termText=p=>day(p.created)+' ～ '+day(p.expiry)+' (UTC)';
  const copyIcon=(value,labelText)=>CF.copyBtn('ls-copy',value,labelText);
  /* 网络一律展示英文全名 Ethereum（中文界面同样不译），不用 ETH 缩写，避免与同名的币混淆。 */
  const netName=c=>c==='ETH'?'Ethereum':E(c);
  const netChip=c=>CF.market.network(c).replace(/<span>[^<]*<\/span><\/span>$/,'<span>'+netName(c)+'</span></span>');
  /* 本项目质押合约：本平台为项目配置，完整地址可复制、可在区块链浏览器打开；配置前只说明，不给占位地址。 */
  function contractBlock(p,compact){
    if(!p.contract)return '<div class="ls-contract is-pending"><span class="ls-contract-k">'+L('Pledge contract','质押合约')+'</span><p class="ls-contract-wait">'+L('The platform configures this project\'s pledge contract once the review is approved.','审核通过后由平台为本项目配置质押合约。')+'</p></div>';
    return '<div class="ls-contract"><div class="ls-contract-top"><span class="ls-contract-k">'+L('Pledge contract','质押合约')+'</span>'+netChip(D.PLEDGE_CHAIN)+'<span class="ls-contract-tools">'+copyIcon(p.contract,L('Copy pledge contract address','复制质押合约地址'))+CF.linkOut('https://etherscan.io/address/'+encodeURIComponent(p.contract),L('Open the contract in a blockchain explorer (new window)','在区块链浏览器打开该合约（新窗口）'))+'</span></div>'
      +'<p class="ls-contract-full mono">'+E(p.contract)+'</p>'
      +'<p class="ls-contract-meta"><span>'+L('Configured ','配置完成 ')+time(p.deployedAt)+'</span></p></div>';
  }
  /* 交易哈希：缩写展示，点击即复制完整值；另可在新窗口打开区块链浏览器。复制与跳转都用完整值。 */
  const explorerTx=h=>'https://etherscan.io/tx/'+encodeURIComponent(h);
  function hashChip(h){if(!h)return '<span class="muted">—</span>';return '<span class="ls-hash"><button type="button" class="ls-hash-copy mono" data-act="ls-copy" data-v="'+E(h)+'" title="'+E(h)+'" aria-label="'+L('Copy transaction hash ','复制交易哈希 ')+E(h)+'">'+E(h.slice(0,6)+'…'+h.slice(-4))+'</button>'+CF.linkOut(explorerTx(h),L('Open the transaction in a blockchain explorer (new window)','在区块链浏览器打开该交易（新窗口）'))+'</span>';}
  CF.LSHash=hashChip;
  /* 签名前核对：本次交互的质押合约（名称、网络、完整地址）。合约读取失败时不能签名，可重试。 */
  const contractOk=()=>contractScene!=='fail';
  function signContract(p){
    if(!contractOk())return '<div class="ls-inline-fail" role="alert"><span>'+L('The pledge contract is temporarily unavailable, so you cannot sign right now.','质押合约信息暂时不可用，暂不能签名。')+'</span>'+btn('ls-contract-retry',L('Retry','重试'))+'</div>';
    return '<div class="ls-signing-contract"><dt><span class="ls-signing-label">'+L('Pledge contract','质押合约')+netChip(D.PLEDGE_CHAIN)+'</span><span class="ls-signing-tools">'+copyIcon(p.contract,L('Copy pledge contract address','复制质押合约地址'))+CF.linkOut('https://etherscan.io/address/'+encodeURIComponent(p.contract),L('Open the contract in a blockchain explorer (new window)','在区块链浏览器打开该合约（新窗口）'))+'</span></dt><dd><span class="mono ls-signing-address">'+E(p.contract)+'</span></dd></div>';
  }
  const signCheck=(p,purpose)=>'<div class="ls-sign-check"><dl class="ls-signing-facts">'+signContract(p)+'</dl><p class="ls-sign-purpose">'+purpose+'</p></div>';
  const tag=k=>CF.tag(['short','failure','timeout','rejected'].includes(k)?'danger':['approved','success','surplus'].includes(k)?'ok':['review','processing','executing'].includes(k)?'warn':'',label(k));
  /* 已关闭项目按关闭原因补充说明；有效期到期与资产方主动关闭区分。 */
  const projectTag=p=>tag(p.state)+(p.state==='closed'&&p.closeReason==='expiry'?' <span class="muted ls-close-reason">'+L('Valid-until date reached','有效期到期')+'</span>':'');
  /* 提示正文包一层：note 是弹性容器，公共脚本把金额拆成独立元素后不会再被排成多列。 */
  const note=(s,t='accent')=>CF.note(t==='danger'?'red':t,'<div class="ls-note-body">'+s+'</div>');
  const btn=(act,text,value='',primary=false,disabled=false)=>'<button type="button" class="btn'+(primary?' primary':'')+'" data-act="'+act+'" data-v="'+E(value)+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
  const card=(title,body)=>'<section class="card"><div class="card-head"><h2 class="ls-subheading">'+title+'</h2></div><div class="card-b">'+body+'</div></section>';
  const small=s=>'<div class="cell-sub">'+s+'</div>';
  const err=()=>error?'<div class="ls-error" role="alert">'+note(error,'danger')+'</div>':'';
  const path=()=>location.hash.replace(/^#/,'');
  const viewCache={},detailCache={},actionTabs={},actionNodes={};
  let reviewReturn=false,focusReview=false,railExpanded=false,tokenView='list';
  const expandedRecords=new Set();let reviewScroll=0;
  let listRoute='/marketplace';
  function readFilters(route){const q=new URLSearchParams(route.split('?')[1]||'');const v={};['currency','tenor','keyword','type','vmin','vmax','amin','amax','status','quote','coverage','sort'].forEach(k=>{if(q.has(k))v[k]=q.get(k);});return v;}
  function savePosition(){const box=document.querySelector('#content .listbox');if(S.page===LIST&&box)viewCache[listRoute]={shown:S.shown,top:box.scrollTop,y:window.scrollY,focus:document.activeElement?.closest('.ls-project-row')?.dataset.v||viewCache[listRoute]?.focus||''};}
  // A local list snapshot also survives refresh and opening a detail in a new context.
  function listSnapshot(){savePosition();const c=viewCache[listRoute]||{},q=new URLSearchParams(listRoute.split('?')[1]||'');[['shown',c.shown],['scroll',c.top],['pageScroll',c.y],['focus',c.focus]].forEach(([k,v])=>{if(v)q.set(k,v);else q.delete(k);});return '/marketplace'+(q.size?'?'+q:'');}
  function listState(){const q=new URLSearchParams(listRoute.split('?')[1]||''),num=(k,max)=>Math.min(max,Math.max(0,Number(q.get(k))||0));return {shown:Math.max(20,num('shown',2000)),top:num('scroll',100000),y:num('pageScroll',100000),focus:q.get('focus')||''};}
  function writeFilters(){const q=new URLSearchParams();Object.keys(filter).forEach(k=>{if(filter[k])q.set(k,filter[k]);});const target='/marketplace'+(q.size?'?'+q.toString():'');viewCache[target]={shown:20,top:0,y:0};CF.ENTRY[LIST]=target;listRoute=target;if(path()!==target)location.hash='#'+target;CF.resetList();setTimeout(()=>window.scrollTo(0,0),0);}
  function restorePosition(){const c=viewCache[listRoute]||listState();S.shown=c.shown;S.toTop=false;CF.render();const box=document.querySelector('#content .listbox');if(box)box.scrollTop=c.top;window.scrollTo(0,c.y);if(c.focus)(document.querySelector('.ls-project-row[data-v="'+CSS.escape(c.focus)+'"]')||box||document.getElementById('ls-keyword'))?.focus({preventScroll:true});}
  function project(){const m=path().match(/^\/project\/([^?]+)/);try{return m?D.project(decodeURIComponent(m[1]))||null:null;}catch(_){return null;}}
  function syncRoute(){const h=path();if(h==='/project/new')return;if(/^\/project\/[^/?]+/.test(h)){CF.ENTRY[DETAIL]=h;const back=new URLSearchParams(h.split('?')[1]||'').get('return');if(back&&/^\/marketplace(?:\?|$)/.test(back)&&!back.includes('#')){listRoute=back;CF.ENTRY[LIST]=back;}}else if(/^\/marketplace(?:\?|$)/.test(h))CF.ENTRY[LIST]=h;}
  function goto(id){if(CF.AM)CF.AM.returnDetail=null;if(S.page===LIST){savePosition();viewCache[listRoute]=Object.assign({shown:20,top:0,y:0},viewCache[listRoute],{focus:id});const back=listSnapshot();viewCache[back]=viewCache[listRoute];listRoute=back;CF.ENTRY[LIST]=back;history.replaceState(null,'','#'+back);}CF.ENTRY[DETAIL]='/project/'+encodeURIComponent(id)+'?return='+encodeURIComponent(listRoute);location.hash='#'+CF.ENTRY[DETAIL];}
  function showError(ex){error=txt(errors[ex.message]||reasons[ex.message]||['The action could not be completed. Please retry.','操作未完成，请重试。']);}
  function publicMissing(){return CF.empty(L('Content not found or access denied','内容不存在或无权访问'),'',btn('ls-list',L('Back to marketplace','返回借贷广场')));}
  function owner(p){return p.owner==='entity-demo-a'?L('Demo Asset Company A','演示资产企业 A'):L('Demo Asset Company B','演示资产企业 B');}
  function pledgeLabel(p){return p&&D.numbers(p).valid.length?L('Add collateral','追加质押'):L('Start token pledge','发起代币质押');}
  function pager(key,count){const total=Math.max(1,Math.ceil(count/5));pages[key]=Math.min(pages[key]||1,total);return '<div class="pager"><span class="total">'+L(count+(count===1?' item':' items')+' · 5 per page','共 '+count+' 条 · 每页 5 条')+'</span>'+btn('ls-page','←',key+':'+(pages[key]-1),false,pages[key]===1)+'<span>'+pages[key]+' / '+total+'</span>'+btn('ls-page','→',key+':'+(pages[key]+1),false,pages[key]===total)+'</div>';}
  function field(id,en,zh,value='',type='text',extra=''){return '<div class="field"><label for="'+id+'">'+CF.fieldLabel(L(en,zh))+'</label><input class="inp" id="'+id+'"'+(en.endsWith('*')?' aria-required="true"':'')+' type="'+type+'" value="'+E(value)+'" '+extra+'></div>';}
  function select(id,en,zh,opts,value='',extra=''){return '<div class="field"><label for="'+id+'">'+CF.fieldLabel(L(en,zh))+'</label><select class="inp" id="'+id+'"'+(en.endsWith('*')?' aria-required="true"':'')+' '+extra+'>'+opts.map(o=>'<option value="'+o[0]+'"'+(o[0]===value?' selected':'')+(o[3]?' disabled':'')+'>'+L(o[1],o[2])+'</option>').join('')+'</select></div>';}
  function dataTable(heads,rows,rowAttrs=[],tableClass=''){return '<div class="tablewrap"><table class="tbl resp ls-table'+(tableClass?' '+E(tableClass):'')+'"><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(rowAttrs[i]||'')+'>'+r.map((c,i)=>'<td data-label="'+E(heads[i])+'"><div class="cell-wrap">'+c+'</div></td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
  function latestExecution(p,t){return [...D.executions].reverse().find(e=>e.project===p.id&&e.token===t.id);}
  /* 合约内代币按有效性分三类，与总质押额、有效质押额同一口径。 */
  const tokenTones={valid:'accent',expired:'gray',frozen:'danger',releasing:'warn'};
  const tokenNames={valid:['Valid','有效'],expired:['Expired','已失效'],frozen:['Reconciliation discrepancy','对账差异'],releasing:['Release in progress','解押处理中'],released:['Released · awaiting collection','已释放 · 待提取']};
  function tokenState(p,t){
    if(t.pledge==='released')return 'released';
    if(!t.valid)return 'expired';if(t.frozen)return 'frozen';if(t.pending)return 'releasing';return 'valid';
  }
  function hexMark(tone){return '<svg class="ls-hex" data-tone="'+tone+'" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><path class="core" d="M12 8l3.5 2v4L12 16l-3.5-2v-4z"/></svg>';}
  /* 更多筛选与主筛选条同一套控件：多选药丸即时生效，区间输入随「查询」一起提交，不另设应用按钮。 */
  /* WS-738：默认表格视图（与 WS-736 借贷广场一致），卡片视图仍可切换。 */
  let advancedOpen=false,marketView='table';
  /* 区间下限大于上限时不执行筛选：保留已生效的条件，原样回显本次输入并提示调整。 */
  let rangeError='',rangeDraft=null;
  function advancedFilters(){
    const fm=(id,label,opts,cur)=>CF.filterMenu(id,label,opts,String(cur||'').split(',').filter(Boolean));
    const range=(label,minId,maxId,minV,maxV)=>{const key=minId.slice(3,4),bad=rangeError===key,errId=minId+'-error';
      if(rangeDraft){minV=rangeDraft[minId.slice(3)];maxV=rangeDraft[maxId.slice(3)];}
      const inv=bad?' aria-invalid="true" aria-describedby="'+errId+'"':'';
      return '<span class="fb-range'+(bad?' is-invalid':'')+'"><span class="fb-label">'+label+'</span>'+
      '<input class="inp" id="'+minId+'" type="number" min="0" inputmode="numeric" placeholder="'+L('Min','最小')+'" aria-label="'+label+' · '+L('minimum','最小')+'" value="'+E(minV||'')+'"'+inv+'>'+
      '<span class="fb-dash" aria-hidden="true">–</span>'+
      '<input class="inp" id="'+maxId+'" type="number" min="0" inputmode="numeric" placeholder="'+L('Max','最大')+'" aria-label="'+label+' · '+L('maximum','最大')+'" value="'+E(maxV||'')+'"'+inv+'>'+
      (bad?'<span class="fb-range-error" id="'+errId+'" role="alert">'+L('The minimum is greater than the maximum. Adjust it and search again.','下限大于上限，请调整后再查询。')+'</span>':'')+'</span>';};
    return '<div class="filterbar ls-advanced-filters">'+
      fm('ls-type',L('Token type','代币类型'),D.TYPES.map(x=>[x.id,txt(x.label)]),filter.type)+
      fm('ls-coverage',L('Pledge shortfall','质押不足'),[['yes',L('Yes','是')],['no',L('No','否')]],filter.coverage)+
      range(L('Eligible borrowing limit (USD)','有效质押额（USD）'),'ls-vmin','ls-vmax',filter.vmin,filter.vmax)+
      range(L('Financing request (USDT)','融资需求金额（USDT）'),'ls-amin','ls-amax',filter.amin,filter.amax)+
      '</div>';}
  /* 条件、排序、更多与搜索共用紧凑横向布局；更多条件只在展开时占空间。 */
  function filters(total){
    const fm=(id,label,opts,cur)=>CF.filterMenu(id,label,opts,String(cur||'').split(',').filter(Boolean));
    const moreKeys=['type','coverage','vmin','vmax','amin','amax'],moreCount=moreKeys.filter(k=>filter[k]).length;
    const moreOpen=advancedOpen||/^filter:ls-(type|coverage)$/.test(S.menu||'');
    return '<div class="filterbar ls-primary-filters ls-toolbar">'+
    fm('ls-currency',L('Currency','币种'),[['USDT','USDT']],filter.currency)+
    fm('ls-tenor',L('Project term','项目期限'),TERM_BANDS.map(([k,en,zh])=>[k,L(en,zh)]),filter.tenor)+
    fm('ls-status',L('Project status','项目状态'),['available','raising','locked','financing','closed','settled'].map(k=>[k,txt(stateNames[k])]),filter.status)+
    fm('ls-quote',L('Open for quotes','可报价'),[['yes',L('Yes','是')],['no',L('No','否')]],filter.quote)+
    sortControl()+
    '<button type="button" class="ls-more-toggle" data-act="ls-more" aria-expanded="'+moreOpen+'" aria-controls="ls-more-panel">'+L('More','更多筛选')+(moreCount?'<span class="ls-more-count">'+moreCount+'</span>':'')+'<span class="ls-more-car" aria-hidden="true"></span></button>'+
    CF.filterSearch('ls-keyword',L('Project, request or publisher','项目、需求或发布方'),filter.keyword||'',
      L('Project name, request ID or project publisher','融资项目、需求编号或项目发布方'))+
    '<div class="fb-acts">'+
    btn('ls-clear',L('Reset','重置'))+btn('ls-filter',L('Search','查询'),'',true)+'</div>'+
    '</div>'+
    (moreOpen?'<div class="ls-more-panel" id="ls-more-panel">'+advancedFilters()+'</div>':'');}
  /* 期限筛选按项目期限（生效日～到期日，3～12 个月）分档，右端含：6 个月整归 3～6 档。
     “加 N 个月”与到期日规则一致：取目标月同一天，没有这一天取该月最后一天；按 UTC 业务日期比较。 */
  const TERM_BANDS=[['3-6','3–6 months','3～6 个月'],['6-9','Over 6 – 9 months','6 个月以上～9 个月'],['9-12','Over 9 months – 1 year','9 个月以上～1 年']];
  function termBand(p){const s=new Date(p.created),e=new Date(p.expiry);if(!Number.isFinite(+s)||!Number.isFinite(+e))return '';
    const end=Date.UTC(e.getUTCFullYear(),e.getUTCMonth(),e.getUTCDate());
    const plus=n=>{const y=s.getUTCFullYear(),m=s.getUTCMonth()+n,last=new Date(Date.UTC(y,m+1,0)).getUTCDate();return Date.UTC(y,m,Math.min(s.getUTCDate(),last));};
    return end<=plus(6)?'3-6':end<=plus(9)?'6-9':'9-12';}
  function requestInfo(p){const d=D.current(p);return {d,amount:d?d.amount:null,currency:'USDT',tenor:d?.tenorDays,rate:d?.rate,updated:D.events.find(e=>e.project===p.id)?.at||d?.at||p.published};}
  /* 是否在广场出现只看是否发布过：发布过的项目撤下后回到可用仍在列表中。 */
  function matching(){return D.projects.filter(p=>!!p.published).filter(p=>{
    const n=D.numbers(p),d=D.current(p),amount=d?d.amount:0,open=Q?Q.quoteAvailable(p):d&&d.state==='open'&&!p.expired&&n.grade==='surplus';
    const info=requestInfo(p);
    const within=(sel,value)=>{const l=String(sel||'').split(',').filter(Boolean);return !l.length||l.includes(String(value));};
    const terms=String(filter.tenor||'').split(',').filter(k=>TERM_BANDS.some(b=>b[0]===k)).join(',');
    if(!within(filter.currency,info.currency)||!within(terms,termBand(p)))return false;
    if(filter.keyword&&!([p.id,info.d?.id,...p.name,owner(p)].join(' ').toLowerCase().includes(filter.keyword.trim().toLowerCase())))return false;
    if(!within(filter.status,p.state))return false;
    if(!within(filter.type,p.kind))return false;
    if((filter.amin||filter.amax)&&!d)return false;
    if(filter.vmin&&n.limit<+filter.vmin||filter.vmax&&n.limit>+filter.vmax||filter.amin&&amount<+filter.amin||filter.amax&&amount>+filter.amax)return false;
    if(!within(filter.quote,open?'yes':'no'))return false;
    if(!within(filter.coverage,n.grade==='short'?'yes':'no'))return false;
    return true;
  }).sort((a,b)=>filter.sort==='limit'?D.numbers(b).limit-D.numbers(a).limit:filter.sort==='amount'?((D.current(b)||{}).amount||0)-((D.current(a)||{}).amount||0):Date.parse(b.published||b.created)-Date.parse(a.published||a.created));}
  function quoteReason(p){const n=D.numbers(p),d=D.current(p);return S.role==='asset'?L('Asset holders cannot submit quotes.','资产方不可提交报价。'):n.grade==='short'?L('Pledge shortfall','质押不足'):p.expired?L('Project term expired','项目已到期'):d&&d.state==='quoted'?L('An active quote already exists','已有在途报价'):L('This request is not open for quotes','当前需求不可报价');}
  function listColumns(){return [L('Network','网络'),L('Financing project','融资项目'),L('Project publisher','项目发布方'),L('Eligible borrowing limit','有效质押额'),L('Current request','当前融资需求'),L('Pledge sufficiency','质押情况'),L('Project status','项目状态'),L('Published','发布时间')];}
  function projectRow(p){const n=D.numbers(p),r=requestInfo(p),heads=listColumns();
    const money=v=>CF.market.amount(v,'USD');
    const demand=r.d?CF.market.amount(r.amount,'USDT')+small(tag(r.d.state)):'<span class="muted">'+L('No active request','暂无融资需求')+'</span>';
    const coverage=tag(n.grade)+(n.grade==='short'?small(L('Shortfall ','缺口 ')+usdt(n.gap)):'');
    const hue=n.grade==='short'?4:n.grade==='surplus'?2:1;
    const name='<span class="ls-project-name">'+CF.icoChip(txt(p.name),{glyph:CF.ICON.pool,hue:['closed','settled'].includes(p.state)?0:hue,small:true})+'</span>';
    const cells=[netChip(D.PLEDGE_CHAIN),name,E(owner(p)),money(n.limit),demand,coverage,projectTag(p),stampCell(p.published)];
    return '<tr class="ls-project-row" tabindex="0" data-act="ls-detail" data-v="'+E(p.id)+'" aria-label="'+L('Open project: ','打开项目：')+E(txt(p.name))+'">'+cells.map((c,i)=>'<td class="'+(i===0?'mk-network-cell':i===1?'mk-item-cell':i===7?'ls-col-x':[3,4].includes(i)?'ls-num':'')+'" data-label="'+E(heads[i]+(i===7?' ('+(S.tz||'UTC')+')':''))+'"><div class="cell-wrap">'+c+'</div></td>').join('')+'</tr>';
  }
  function listHead(){return '<thead><tr>'+listColumns().map((h,i)=>'<th scope="col" class="'+(i===0?'mk-network-col':i===7?'ls-col-x':[3,4].includes(i)?'ls-num':'')+'">'+h+(i===7?'<span class="ls-table-tz">'+E(S.tz||'UTC')+'</span>':'')+'</th>').join('')+'</tr></thead>';}
  /* 排序只有三种：发布时间倒序（默认）、需求金额、有效质押额；不按列表不展示的量排序。 */
  function sortControl(){const cur=['amount','limit'].includes(filter.sort)?filter.sort:'newest';return '<span class="fb ls-sort"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4.6 2.8v10.4M2.4 10.8l2.2 2.4 2.2-2.4M11.4 13.2V2.8M9.2 5.2l2.2-2.4 2.2 2.4"/></svg><select class="inp" id="ls-sort" aria-label="'+L('Sort','排序')+'"'+(cur!=='newest'?' data-on="1"':'')+'>'+[['newest','Newest first','最新发布'],['amount','Largest request','需求金额最高'],['limit','Largest eligible borrowing limit','有效质押额最高']].map(o=>'<option value="'+o[0]+'"'+(o[0]===cur?' selected':'')+'>'+L(o[1],o[2])+'</option>').join('')+'</select></span>';}
  /* 广场汇总：按当前筛选结果实时合计，数字全部来自演示数据，不额外引入口径。
     已融资余额属于项目统计，按项目详情可见范围（F-LS-82）不对所有身份公开，概览不做合计。 */
  function marketStats(rows,available){
    const open=rows.filter(p=>{const d=D.current(p);return d&&d.state==='open';});
    const demand=open.reduce((n,p)=>n+(D.current(p).amount||0),0),pool=rows.reduce((n,p)=>n+D.numbers(p).limit,0);
    const cell=(k,v,note)=>'<div class="s"><div class="k">'+k+'</div><div class="v">'+(available?v:'—')+'</div><div class="n">'+note+'</div></div>';
    const stats='<div class="stat-strip ls-market-stats">'+
      cell(L('Amount awaiting quotes','待报价需求金额'),CF.market.amount(demand,'USDT',{compact:true,icon:true}),L(open.length+' requests awaiting quotes',open.length+' 笔待报价需求'))+
      cell(L('Eligible borrowing limit','有效质押额'),CF.market.amount(pool,'USD',{compact:true,icon:true}),'')+'</div>';
    const parts=[['available','Available','可用','ok'],['raising','Fundraising','募集中','accent'],['locked','Locked','已锁定','violet'],['financing','Financing','融资中','info'],['closed','Closed','已关闭','muted'],['settled','Settled','已结清','warn']].map(x=>({key:x[0],label:L(x[1],x[2]),value:rows.filter(p=>p.state===x[0]).length,tone:x[3]}));
    return '<div class="mk-overview">'+stats+(available?CF.market.distribution(L('Projects by status','项目状态分布'),parts,'ls-chart-status',filter.status,L('projects','个项目')):'<div class="mk-distribution muted">'+L('Composition unavailable','构成暂不可用')+'</div>')+'</div>';
  }
  function listPage(){
    const rows=['empty','noresult'].includes(S.st)?[]:matching();
    let content=CF.surface({emptyTitle:L('No financing projects yet','暂无融资项目'),emptyDesc:L('Published projects will appear here.','融资项目发布后会出现在这里。'),backTo:'/marketplace'});
    const counted=content===null;
    if(content===null)content=rows.length?'<div class="tablewrap listbox listbox-contained ls-market-zone" tabindex="0" role="region" aria-label="'+L('Financing projects','融资项目列表')+'"><table class="tbl resp ls-market-table">'+listHead()+'<tbody>'+rows.slice(0,S.shown).map(projectRow).join('')+'</tbody></table>'+CF.moreFoot(rows.length)+'</div>':CF.empty(L('No results match these filters','筛选无结果'),L('Try widening or clearing the filters.','请放宽筛选条件或清空筛选。'),btn('ls-clear',L('Clear filters','清空筛选')));
    return '<div class="ls-market-page"><div class="page-head"><div><h1 class="page-title">'+L('Lending Plaza','借贷广场')+'</h1><p class="page-desc">'+L('Real assets. On-chain collateral. Find your next financing opportunity.','以真实资产为基础，查看质押池与融资机会。')+'</p></div>'+(S.role==='asset'?'<div class="page-actions">'+btn('ls-new',L('Create financing project','创建融资项目'),'',true)+'</div>':'')+'</div>'+marketStats(rows,S.st!=='loading'&&S.st!=='error'&&S.st!=='denied')+CF.market.listFrame({view:marketView,filters:filters(counted?rows.length:null),title:L('Financing pools','融资项目'),viewAction:'ls-view',tools:'<div class="ls-toolbar-end"><span class="ls-total" role="status">'+(counted?L(rows.length+' projects','共 '+rows.length+' 个'):'')+'</span>'+fullButton()+'</div>',content:content})+'</div>';
  }
  function fullButton(){const text=S.listFull?L('Back to the compact list','收起，回到精简列表'):L('Expand to show all fields','放大，查看全部信息');return '<button class="btn icon" type="button" id="ls-full" data-act="list-full" data-v="ls-full" aria-pressed="'+!!S.listFull+'" title="'+E(text)+'" aria-label="'+E(text)+'">'+(S.listFull?CF.ICON.close:CF.ICON.expand)+'</button>';}
  function tokenParts(p){
    const n=D.numbers(p),keys=['valid','expired','frozen','releasing'];
    /* 资金方只看到是否计入有效质押，不看逐张去向与有效性分类。 */
    if(!D.mine(p))return [['valid','accent',L('Counted as eligible collateral','计入有效质押'),t=>tokenState(p,t)==='valid'],['other','gray',L('Not counted','不计入有效质押'),t=>tokenState(p,t)!=='valid']].map(([key,tone,label,hit])=>{const list=n.pool.filter(hit);return {key,tone,label,count:list.length,value:list.reduce((v,t)=>v+t.value,0)};}).filter(x=>x.count);
    return keys.map(key=>{const list=n.pool.filter(t=>tokenState(p,t)===key);return {key,tone:tokenTones[key],label:txt(tokenNames[key]),count:list.length,value:list.reduce((v,t)=>v+t.value,0)};}).filter(x=>x.count);
  }
  /* 构成视图：分段环 + 六边形代币标记，三类合计等于总质押额。 */
  function ring(parts,total,center,caption){
    const r=58,c=2*Math.PI*r,gap=parts.length>1?3:0;let at=0;
    const arcs=parts.map(x=>{const len=Math.max(0,c*x.value/total-gap);const arc='<circle class="seg" data-tone="'+x.tone+'" cx="80" cy="80" r="'+r+'" stroke-dasharray="'+len.toFixed(2)+' '+(c-len).toFixed(2)+'" stroke-dashoffset="'+(-at).toFixed(2)+'"></circle>';at+=c*x.value/total;return arc;}).join('');
    return '<svg class="ls-ring" viewBox="0 0 160 160" role="img" aria-label="'+E(caption)+'"><circle class="halo" cx="80" cy="80" r="74"></circle><g transform="rotate(-90 80 80)"><circle class="track" cx="80" cy="80" r="'+r+'"></circle>'+arcs+'</g><text class="ls-ring-v" x="80" y="80" text-anchor="middle">'+E(center.value)+'</text><text class="ls-ring-k" x="80" y="99" text-anchor="middle">'+E(center.label)+'</text></svg>';
  }
  function poolChart(p){
    const n=D.numbers(p),parts=tokenParts(p),total=n.total;
    if(!parts.length||!total)return CF.empty(L('No tokens in the contract','合约内暂无代币'),'');
    const pct=v=>(v/total*100).toFixed(1)+'%';
    const rows=parts.map(x=>'<li class="ls-comp-row">'+hexMark(x.tone)+'<span class="ls-comp-name">'+E(x.label)+'<span class="muted">'+L(x.count+(x.count===1?' share':' shares'),x.count+' 份')+'</span></span><span class="ls-comp-val mono">'+usd(x.value)+'</span><span class="ls-comp-bar" aria-hidden="true"><i data-tone="'+x.tone+'" style="width:'+(x.value/total*100).toFixed(2)+'%"></i></span><span class="ls-comp-pct mono">'+pct(x.value)+'</span></li>').join('');
    return '<div class="ls-composition">'+ring(parts,total,{value:pct(n.value),label:L('Eligible','有效占比')},L('Composition of tokens in the pledge contract','质押合约内代币构成'))
      +'<div class="ls-comp-side"><div class="ls-comp-total"><span class="muted">'+L('Total pledged value','总质押额')+'</span><b class="mono">'+usd(total)+'</b></div><ul class="ls-comp-list">'+rows+'</ul></div></div>';
  }
  function tokenViewTabs(){return '<div class="ls-text-tabs ls-icon-tabs" role="tablist" aria-label="'+L('Pledged token view','质押代币视图')+'">'+[['list','List','列表'],['chart','Chart','图表']].map(([k,en,zh])=>'<button type="button" role="tab" data-act="ls-token-view" data-v="'+k+'" aria-selected="'+(tokenView===k)+'" aria-controls="ls-token-view-panel" id="ls-token-tab-'+k+'" title="'+L(en,zh)+'" aria-label="'+L(en,zh)+'">'+CF.market.icon(k)+'</button>').join('')+'</div>';}
  /* 发布处理中与发布未成功的记录只对本企业资产方显示：没有融资申请编号、不算一轮，以金额、发起时间与结果识别。 */
  function demandTable(p){
    const attempts=D.mine(p)?(p.attempts||[]):[];
    if(!p.demands.length&&!attempts.length)return CF.empty(L('No financing applications yet','尚未发布融资申请'),'');
    const rows=[...attempts.map(x=>({x,at:x.at})),...p.demands.map(d=>({d,at:d.at}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
    const tail=pager('demands',rows.length),list=rows.slice((pages.demands-1)*5,pages.demands*5);
    const editing=d=>!D.mine(p)?'':d.edit?.state==='processing'?small(L('Amount change processing → ','改额处理中 → ')+usdt(d.edit.amount)):d.withdraw?.state==='processing'?small(L('Withdrawal processing','撤下处理中')):'';
    return dataTable([L('Application ID','融资申请编号'),L('Amount / currency','申请金额 / 币种'),L('Application status','申请状态'),L('Institution / annual rate','机构 / 年化利率'),L('Published at','发布时间')+' ('+E(S.tz||'UTC')+')',L('Disbursement information','放款信息')+' ('+E(S.tz||'UTC')+')'],list.map(({x,d})=>{
      if(x)return ['<span class="muted">—</span>','<span class="mono">'+usdt(x.amount)+'</span>',x.state==='processing'?CF.tag('warn',L('Publishing · freeze processing','发布处理中 · 冻结处理中'))+small(waitText(x.at)):CF.tag('danger',L('Not published · freeze failed','发布未成功 · 冻结失败'))+(x.tx?small(hashChip(x.tx)):''),'<span class="muted">—</span>',stampCell(x.at),'<span class="muted">—</span>'];
      /* 放款编号和成功时间独立成列；沿用本企业 / 本笔资金方的可见范围。 */
      const q=Q?.currentQuote(p,d.id),loan=d.state==='funded'&&q&&Q.loanRecord?.(q),loanInfo=loan&&(D.mine(p)||Q.related(q))?'<span class="mono">'+E(loan.id)+'</span>'+small(stampCell(loan.at)):'<span class="muted">—</span>';
      return ['<span class="ls-demand-link">'+E(d.id)+' ↗</span>','<span class="mono">'+usdt(d.amount)+'</span>'+editing(d),tag(d.state)+(d.state==='ended'?small(txt(D.END_REASONS[d.reason])):''),q?E(Q.institution(q.fund))+(Q.related(q)||D.mine(p)?small(q.rate+' %'):''):'<span class="muted ls-no-quote">'+L('No active quote','暂无有效报价')+'</span>',stampCell(d.at),loanInfo];}),
      list.map(({x,d})=>x?'':' class="ls-financing-row" tabindex="0" data-act="cq-request" data-v="'+E(d.id)+'" aria-label="'+L('Open application ','查看融资申请 ')+E(d.id)+'"'),'ls-demand-table')+tail;
  }
  const applicationAmount=a=>a.tokens.reduce((sum,id)=>sum+(D.token(id)?.value||0),0);
  function todoBadge(count){return count?'<span class="ls-todo" aria-label="'+L(count+' to do',count+' 项待办')+'">'+count+'</span>':'';}
  /* 三条流程：一次只展开一条。有线性进度的画节点轴，没有的只摆固定操作。 */
  const flowOrder=['financing','repay'];
  /* 还款办理仅属项目资产方；所有资金方（含出资方）从还款信息查看进展与结果。 */
  const visibleFlows=p=>flowOrder.filter(key=>key!=='repay'||D.mine(p));
  const flowNames={global:['Collateral','质押流程'],financing:['Financing','融资流程'],repay:['Repayment','还款流程']};
  function repaySteps(p){
    const avail=CF.L8?.available(p)||[];
    const stage=!avail.length?0:CF.L8?.hasUnsettled?.(p)?1:2;
    return {ended:false,stage,labels:[['Repayment plan','生成还款计划'],['Approve & repay','授权并还款'],['Settled','结清']]};
  }
  function flowSteps(p,key){return key==='financing'?(Q?Q.financeSteps(p):null):key==='repay'?repaySteps(p):null;}
  function flowTodo(p,key){
    const a=D.actions(p),d=D.current(p);
    if(key==='global')return 0;
    if(key==='financing')return a.mine&&d?.state==='quoted'?1:0;
    return a.mine&&p.balance?1:0;
  }
  function flowSummary(p,key){
    const n=D.numbers(p),d=D.current(p);
    if(key==='global')return L(n.pool.length+' shares in the contract','合约内 '+n.pool.length+' 份');
    if(key==='financing')return d?label(d.state):p.demands.length?L('Previous round ended','上一轮已结束'):L('No active request','暂无进行中需求');
    return p.balance?L('Outstanding ','已融资余额 ')+usdt(p.balance):CF.L8?.available(p).length?(CF.L8.hasUnsettled(p)?L('Repaying','还款中'):L('All repayments settled','还款已全部结清')):L('Starts after a disbursement succeeds','放款成功后生成还款计划');
  }
  function openFlow(p){
    const chosen=actionTabs[p.id],flows=visibleFlows(p);
    if(chosen&&flows.includes(chosen))return chosen;
    if(S.role==='fund')return 'financing';
    return flows.find(k=>flowTodo(p,k))||'financing';
  }
  /* 点选的历史节点只在同一环节内有效；环节一推进（如发布成功）就回到当前环节，不留回看状态。 */
  function pickedNode(p,key,steps){const pick=actionNodes[p.id+':'+key];return pick&&pick.at===steps.stage?pick.i:steps.stage;}
  /* 节点只画点，名称靠悬停浮窗；轴上不写第几步。 */
  function flowAxis(p,key,steps){
    const sel=pickedNode(p,key,steps);
    return '<div class="ls-flow-axis" role="tablist" aria-label="'+L('Flow steps','流程节点')+'">'+steps.labels.map((s,i)=>{
      const state=steps.ended?'':i<steps.stage?'done':i===steps.stage?'now':'';
      const name=txt(s);
      return '<button type="button" class="ls-flow-node'+(state?' '+state:'')+'" role="tab" data-act="ls-node" data-v="'+key+':'+i+'"'
        +' aria-selected="'+(i===sel)+'" tabindex="'+(i===sel?0:-1)+'"><span class="ls-node-pt"></span>'
        +'<span class="ls-node-tip">'+E(name)+'</span></button>';
    }).join('')+'</div>';
  }
  /* 已完成 / 未开始的环节：不编造内容，只说明并把人带到对应清单。 */
  function stepBrief(p,key,steps,i){
    const name=txt(steps.labels[i]),anchor=key==='financing'?'ls-applications':'ls-repayments';
    const done=i<steps.stage;
    return (key==='financing'?'':'<h3>'+E(name)+CF.tag('',done?L('Completed','已完成'):L('Not started','未开始'))+'</h3>')
      +'<p class="ls-flow-note">'+(done?L('Finished. The result is in the project records.','已完成，结果见项目记录。'):L('Not started yet.','尚未开始。'))+'</p>';
  }
  /* 质押段只放动作：数字与清单都在左侧，这里不重复；有待提取代币时给一条可直接办理的提醒。 */
  function pledgeBody(p){
    const a=D.actions(p);
    if(!a.mine)return '<p class="ls-flow-note">'+L('Collateral is managed by the asset holder. Token status is in the pledged token list.','质押由资产方管理，代币状态见左侧质押代币清单。')+'</p>';
    let body='';
    if(['review','returned'].includes(p.state))body+='<p class="ls-flow-note">'+L('Pledging opens once the project is approved.','项目审核通过后即可质押。')+'</p>';
    /* 待提取的份数与金额：代币不会自动回到钱包，需本企业签名转回，gas 自担，可一次勾选多份。 */
    const sum=list=>list.reduce((v,t)=>v+t.value,0),plain=v=>usd(v).replace(/<[^>]+>/g,''),collect=D.tokens.filter(t=>t.releasedFrom===p.id&&t.pledge==='released'&&!t.pending);
    if(collect.length)body+='<div class="ls-flow-alert ls-release-due"><span>'+L(collect.length+' released share'+(collect.length>1?'s':'')+' awaiting collection · '+plain(sum(collect)),collect.length+' 份已释放待提取 · '+plain(sum(collect)))+'</span><span class="ls-flow-alert-note">'+L('Tokens do not return to your wallet automatically. Sign to transfer them back to the original holding address; gas is paid by your company. You can select several shares at once.','代币不会自动回到钱包，需签名转回原持有地址；gas 由本企业承担，可一次勾选多份。')+'</span></div>';
    if(p.l8ReleasePending)body+='<p class="ls-flow-note">'+L('Collateral release result is not yet available. Collection opens once release is confirmed.','质押释放结果暂未取得，确认已释放后可提取。')+'</p>';
    const terminal=D.terminal(p);
    body+='<div class="ls-actions-stack ls-pledge-action-group" role="group" aria-label="'+L('Pledge actions','质押操作')+'">'
      +(terminal?btn('ls-release',L('Collect released tokens','提取已释放代币'),'',true,!a.withdraw)
        :btn('ls-pledge',L('Add collateral','追加质押'),'',true,!a.pledge)+btn('ls-release',L('Release collateral','解除质押'),'',false,!a.withdraw))+'</div>';
    return body;
  }
  function flowPane(p,key){
    const steps=flowSteps(p,key);
    const sel=steps?pickedNode(p,key,steps):0;
    const heading=key==='financing'?'<h3 class="ls-stage-title" data-stage="'+sel+'">'+E(txt(steps.labels[sel]))+(sel!==steps.stage?CF.tag('',sel<steps.stage?L('Completed','已完成'):L('Not started','未开始')):'')+'</h3>':'';
    const summary=key==='financing'&&Q.financeSummary?Q.financeSummary(p,sel):'';
    if(S.role==='guest')return {plain:true,html:heading+summary+(key==='financing'?'':'<h3>'+L('Continue with this project','办理本项目业务')+'</h3>')+(Q?.turn?Q.turn('blocked',L('Sign in to take part in this project','登录后才能办理本项目业务'),L('After signing in you will see what your company can do here.','登录后可查看本企业在此可办理的业务。')):'<p class="muted">'+L('Sign in to view actions available to your company.','登录后查看本企业可办理的业务。')+'</p>')+'<div class="ls-flow-do">'+btn('signin',L('Connect wallet','连接钱包'),'',true)+'</div>'};
    if(key==='global')return {plain:true,html:pledgeBody(p)};
    if(sel!==steps.stage)return {plain:false,axis:flowAxis(p,key,steps),html:heading+summary+stepBrief(p,key,steps,sel)};
    const panel=key==='financing'?Q.financePanel(p):(CF.L8?.available(p).length?CF.L8.panel(p):null);
    let html;
    if(panel)html=panel.body+((panel.primary||panel.secondary)?'<div class="ls-flow-do">'+panel.primary+panel.secondary+'</div>':'');
    else html='<h3>'+L('Repayment plan','生成还款计划')+'</h3><p class="ls-flow-note">'+L('No disbursement has succeeded for this project yet, so there is no repayment plan.','本项目尚未放款，还没有还款计划。')+'</p>';
    return {plain:false,axis:flowAxis(p,key,steps),html:heading+(panel&&panel.turn||'')+summary+html};
  }
  function actions(p){
    const flows=visibleFlows(p),open=openFlow(p),todoAll=flows.reduce((t,k)=>t+flowTodo(p,k),0);
    const sections=flows.map(key=>{
      const on=key===open,todo=flowTodo(p,key),pane=on?flowPane(p,key):null;
      return '<section class="ls-flow" data-flow="'+key+'" data-open="'+on+'">'
        +'<button type="button" class="ls-flow-bar" data-act="ls-tab" data-v="'+key+'" id="ls-tab-'+key+'" aria-expanded="'+on+'">'
        +'<span class="t"><b>'+txt(flowNames[key])+'</b><span>'+E(flowSummary(p,key))+'</span></span>'
        +(todo?'<span class="ls-flow-flag">'+L('Action needed','待你处理')+'</span>':'')
        +'<span class="ls-flow-car" aria-hidden="true">'+(on?'▲':'▼')+'</span></button>'
        +(on?'<div class="ls-flow-open'+(pane.plain?' plain':'')+'">'+(pane.plain?'':pane.axis)+'<div class="ls-flow-info">'+pane.html+'</div></div>':'')
        +'</section>';
    }).join('');
    const collateral=D.mine(p)?'<div class="mk-collateral-actions" aria-label="'+L('Collateral actions','质押操作')+'">'+pledgeBody(p)+'</div>':'';
    return '<section class="card ls-operations" data-expanded="'+railExpanded+'"><div class="ls-operations-head"><h2>'+L('Project actions','项目办理')+'</h2>'
      +(todoAll?'<span class="ls-flow-todo"><i aria-hidden="true"></i>'+L(todoAll+' to handle',todoAll+' 项待你处理')+'</span>':'')
      +'<button type="button" class="ls-rail-toggle" data-act="ls-rail-toggle" aria-expanded="'+railExpanded+'" aria-controls="ls-flows">'+(railExpanded?L('Collapse','收起'):L('Expand','展开'))+'</button></div>'
      +collateral+'<div class="ls-flows" id="ls-flows">'+sections+'</div></section>';
  }
  /* 质押代币清单：一张代币一行、上链时间倒序。本企业资产方另见当前去向，可筛选；点开为只读代币详情。 */
  const goingNames={onchain:['On-chain processing','上链处理中'],failed:['On-chain failed','上链失败'],counted:['Counted as eligible','已计入有效质押额'],excluded:['Pledged · not counted','已质押·不计入有效质押'],collect:['Released · awaiting collection','已释放待提取'],releasing:['Release in progress','解押处理中'],returned:['Released and returned','已解押退回']};
  /* 逐币历史的结果：上链成功即质押成功；转出成功为已解押退回；项目终态整池释放。 */
  const recordNames={pledged:['Pledged','质押成功'],withdrawn:['Released and returned','已解押退回'],void:['Released with the pool','整池释放']};
  let tokenFilter={};
  const projectApps=(p,t)=>D.applications.filter(a=>a.project===p.id&&a.tokens.includes(t.id));
  const depositOf=(p,t)=>[...D.executions].reverse().find(e=>e.project===p.id&&e.token===t.id&&e.kind==='deposit');
  function tokenGoing(p,t){
    const e=latestExecution(p,t);
    if(t.pool!==p.id&&t.releasedFrom!==p.id)return e?.kind==='deposit'&&e.state==='processing'?'onchain':e?.kind==='deposit'&&['failure','noFee'].includes(e.state)?'failed':projectApps(p,t).length?'returned':null;
    if(t.pending&&e&&e.kind!=='deposit'&&e.state==='processing')return 'releasing';
    if(t.pledge==='released')return 'collect';
    /* 已质押但已失效或有对账差异的，不显示「已计入有效质押额」。 */
    return t.valid&&!t.frozen?'counted':'excluded';
  }
  /* 链上结果长期未知（超过 24 小时）、项目终态后才回写、或存在对账差异时，只提示联系客服。 */
  function verifyNote(p,t,e){return t.frozen||e?.boundary||e?.state==='processing'&&(D.terminal(p)||D.now()-Date.parse(e.at)>86400000)?L('On-chain result to be verified. Please contact platform customer service.','链上结果待核实，请联系平台客服人员'):'';}
  const opNames={deposit:['Pledge on chain','质押上链'],withdraw:['Release','解押'],redeem:['Collect','提取']};
  const gasText=e=>e.fee===null||e.fee===undefined?L('To be verified','待核实'):e.fee===0?L('No gas incurred','未产生 gas'):Number(e.fee).toFixed(6)+' '+E(e.feeCurrency||'ETH')+L(' incurred · not refunded',' 已产生 · 不退回');
  /* 逐张结果：是否成功、未成功的可读原因、是否已产生 gas 及金额、下一步。 */
  function lastOperation(p,t,e){
    const failed=['failure','noFee'].includes(e.state),why=failed&&e.reason==='contract'?['The pledge contract did not allow this transfer (pool water level or withdrawable limit in the contract). The token is still in the pledge contract.','质押合约判断本次不允许转出（合约内池水位或可撤回上限），代币仍在质押合约内。']:failed?{deposit:['The pledge transfer was not completed on chain; the token did not enter the pledge contract.','质押转入未在链上完成，代币未进入质押合约。'],withdraw:['The release transfer was not completed on chain; the token is still in the pledge contract.','解押转出未在链上完成，代币仍在质押合约内。'],redeem:['The collection transfer was not completed on chain; the token is still released and awaiting collection.','提取转出未在链上完成，代币仍为已释放待提取。']}[e.kind]:null;
    const next=e.state==='processing'?L('Wait for the result; no new action is available for this share.','请等待结果，这份暂不能发起新操作。'):failed?(e.kind==='deposit'?L('This attempt’s temporary hold was released. Recheck current holdings, undestroyed quantity, eligibility and approval before retrying; a new signature and gas are required.','本次临时占用已解除。重办前须重新核对当前持有、未销毁量、资格及授权，需要再次签名并另付 gas。'):L('Select it again from Release collateral; a new signature and new gas are required.','可从「解除质押」重新勾选，需要再次签名并另付 gas。')):e.kind==='deposit'?L('Pledged. It counts toward the eligible pledge amount while the token is valid and has no reconciliation discrepancy.','质押成功；代币有效且无对账差异时计入有效质押额。'):L('Returned to the original holding address.','已转回原持有地址。');
    return [[L('Operation','操作'),txt(opNames[e.kind])+small(L('Batch ','提交批次 ')+E(e.batch||e.id))],[L('Result','结果'),tag(e.state==='noFee'?'failure':e.state)],...(why?[[L('Reason','原因'),txt(why)]]:[]),[L('Started','发起时间'),time(e.at)+(e.state==='processing'?small(waitText(e.at)):'')],[L('Gas','gas'),gasText(e)],[L('Next step','下一步'),next+(verifyNote(p,t,e)?small(verifyNote(p,t,e)):'')]];
  }
  const landedAt=(p,t)=>Date.parse(D.appOf(p,t)?.submitted||projectApps(p,t).at(-1)?.submitted||depositOf(p,t)?.at||0);
  function ownTokens(p){
    const inPool=D.tokens.filter(t=>t.pool===p.id&&t.pledge==='pledged'||t.releasedFrom===p.id&&t.pledge==='released');
    const onchain=D.tokens.filter(t=>!inPool.includes(t)&&['onchain','failed'].includes(tokenGoing(p,t)));
    const gone=tokenFilter.going==='returned'?D.tokens.filter(t=>!inPool.includes(t)&&!onchain.includes(t)&&tokenGoing(p,t)==='returned'):[];
    return [...inPool,...onchain,...gone].filter(t=>(!tokenFilter.keyword||t.id.toLowerCase().includes(tokenFilter.keyword.trim().toLowerCase()))&&(!tokenFilter.going||tokenGoing(p,t)===tokenFilter.going)).sort((a,b)=>landedAt(p,b)-landedAt(p,a));
  }
  /* 每行是一份质押份额：代币编号与质押数量分列；同一笔代币的不同份额分别成行。 */
  const shortAddr=a=>a?a.slice(0,6)+'…'+a.slice(-4):'—';
  const tokenNumber=(v,t)=>v===null||v===undefined?L('To be verified','待核实'):Number(v).toLocaleString('en-US',{minimumFractionDigits:t.decimals??0,maximumFractionDigits:t.decimals??20});
  const historicalQty=(p,t)=>{const ex=depositOf(p,t),success=projectApps(p,t).some(a=>a.state==='pledged');if(t.pledgedUnits!==undefined)return tokenNumber(t.pledgedUnits,t)+' '+E(t.symbol);if(success||ex?.state==='success')return tokenNumber(t.units,t)+' '+E(t.symbol);return ex&&['failure','noFee'].includes(ex.state)?tokenNumber(0,t)+' '+E(t.symbol):L('Not confirmed','尚未确认');};
  const qty=t=>tokenNumber(t.units,t)+' '+(t.symbol?E(t.symbol):L('Unit unavailable','单位未取得'));
  function shareQty(list){return list.map(t=>qty(t)).join(' / ')||'—';}
  function tokenCell(t){return '<span class="ls-token-id">'+hexMark(t.valid?'accent':'gray')+'<span class="mono">'+E(D.tokenNo(t))+'</span></span>';}
  function tokenList(p){
    const mine=D.mine(p),list=mine?ownTokens(p):D.tokens.filter(t=>t.pool===p.id&&t.pledge==='pledged'||t.releasedFrom===p.id&&t.pledge==='released').sort((a,b)=>landedAt(p,b)-landedAt(p,a));
    const options=names=>[['',L('All','全部')],...Object.entries(names).map(([k,v])=>[k,txt(v)])];
    const filters=mine?'<div class="filterbar ls-token-filters">'+CF.filterSelect('ls-tf-going',L('Current status','当前去向'),options(goingNames),tokenFilter.going||'')+CF.filterSearch('ls-tf-keyword',L('Token ID','代币编号'),tokenFilter.keyword||'',L('Token ID','代币编号'))+'<div class="fb-acts">'+btn('ls-tf-reset',L('Reset','重置'))+'</div></div>':'';
    if(!list.length)return filters+CF.empty(Object.values(tokenFilter).some(Boolean)&&mine?L('No matching tokens','筛选无结果'):L('No tokens in the contract','合约内暂无代币'),'');
    const head=[L('Network','网络'),L('Token','代币'),L('Original holding address','原持有地址'),L('Pledged quantity','质押数量'),L('Share value','份额价值'),L('Validity','有效性'),L('Counts toward eligible pledged value','计入有效质押')].concat(mine?[L('Current status','当前去向')]:[]);
    const columns=['network','id','holder','quantity','value','validity','counted',...(mine?['going']:[])];
    const tail=pager('tokens',list.length),start=(pages.tokens-1)*5;
    const rows=list.slice(start,start+5).map(t=>{
      const going=mine?tokenGoing(p,t):null,inPool=t.pool===p.id,held=inPool||t.releasedFrom===p.id&&t.pledge==='released',counted=inPool&&tokenState(p,t)==='valid';
      const e=mine?latestExecution(p,t):null,verify=mine?verifyNote(p,t,e):'';
      /* 本企业资产方逐张看到上链结果：处理中给已等待时长，失败给 gas 事实，异常只提示联系客服。 */
      const sub=!e?'':e.state==='processing'?waitText(e.at):['failure','noFee'].includes(e.state)?txt(opNames[e.kind])+L(' failed · ',' 失败 · ')+gasText(e):'';
      const cells=[netChip(D.PLEDGE_CHAIN),tokenCell(t),CF.addrCopy(D.holderOf(t),L('Copy holding address','复制持有地址')),'<span class="mono">'+qty(t)+'</span>','<span class="mono">'+usd(t.value)+'</span>',CF.tag(t.valid?'':'warn',t.valid?L('Valid','有效'):L('Expired','已失效')),held?CF.tag(counted?'ok':'',counted?L('Counted','计入'):L('Not counted','不计入')):'<span class="muted">—</span>'];
      if(mine)cells.push(E(txt(goingNames[going]))+(sub?small(sub):'')+(verify?'<span class="cell-sub ls-verify">'+E(verify)+'</span>':''));
      return '<tr class="ls-token-row" tabindex="0" data-act="ls-token-detail" data-v="'+E(t.id)+'" aria-label="'+L('Open token details ','查看代币详情 ')+E(D.tokenNo(t))+'">'+cells.map((c,i)=>'<td class="ls-token-col-'+columns[i]+(i===0?' mk-network-cell':i===4?' ls-token-value':'')+'" data-label="'+E(head[i])+'"><div class="cell-wrap">'+c+'</div></td>').join('')+'</tr>';
    }).join('');
    return filters+'<div class="tablewrap"><table class="tbl resp ls-table ls-token-table ls-token-columns" data-owner="'+mine+'"><thead><tr>'+head.map((h,i)=>'<th scope="col" class="ls-token-col-'+columns[i]+'">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+tail;
  }
  function waitText(start){const m=Math.max(0,Math.floor((D.now()-Date.parse(start))/60000));return L('Waiting ','已等待 ')+(m>=1440?Math.floor(m/1440)+L(' d ',' 天 '):'')+Math.floor(m%1440/60)+L(' h ',' 小时 ')+(m%60)+L(' min',' 分钟');}
  /* 代币详情：只读，无办理动作。代币信息对所有可见方；上链事实、去向与历史只对本企业资产方。 */
  /* 代币详情：只读。代币信息对所有可见方；当前去向只对本企业资产方；本份的链上交易只在操作记录中出现一次。 */
  const opLabel={deposit:['Pledge','质押'],withdraw:['Release','解押'],redeem:['Collect','提取']};
  function tokenOps(p,t,mine){
    const ex=D.executions.filter(e=>e.project===p.id&&e.token===t.id);
    const seeded=projectApps(p,t).filter(a=>a.state==='pledged'&&!ex.some(e=>e.kind==='deposit'&&e.state==='success'&&e.batch===a.batch)).map(a=>({kind:'deposit',state:'success',at:a.submitted,done:a.submitted,tx:a.tx||t.tx,holder:D.holderOf(t),fee:null,feeCurrency:'ETH'}));
    let rows=[...ex.filter(e=>e.tx),...seeded].sort((a,b)=>Date.parse(b.done||b.at)-Date.parse(a.done||a.at));
    /* 资金方只看到本份当前这次质押的“质押”一条。 */
    if(!mine){const cur=rows.find(r=>r.kind==='deposit'&&r.state==='success');rows=t.pool===p.id&&cur?[cur]:[];}
    if(!rows.length)return '<p class="muted">'+L('No on-chain transactions yet.','暂无链上交易。')+'</p>';
    const st=r=>r.state==='processing'?(verifyNote(p,t,r)?CF.tag('warn',L('To be verified','待核实')):CF.tag('warn',L('Processing','处理中'))):['failure','noFee'].includes(r.state)?CF.tag('danger',L('Not completed','未成功')):'';
    const gas=r=>r.fee===null||r.fee===undefined?L('To be verified','待核实'):Number(r.fee).toFixed(6)+' '+E(r.feeCurrency||'ETH');
    const heads=[L('Time','时间')+' ('+E(S.tz||'UTC')+')',L('Operation','操作'),L('Address','地址'),L('Transaction hash','交易哈希')].concat(mine?[L('Actual gas','实际 gas')]:[]);
    return dataTable(heads,rows.map(r=>[stampCell(r.done||r.at),'<span class="ls-op-name">'+txt(opLabel[r.kind]||[r.kind,r.kind])+'</span>'+(st(r)?'<span class="ls-op-state">'+st(r)+'</span>':''),CF.addrCopy(r.holder||D.holderOf(t)),hashChip(r.tx)].concat(mine?['<span class="mono">'+gas(r)+'</span>']:[])),[],'ls-token-ops'+(mine?' ls-token-ops-owner':''));
  }
  function tokenDetail(id){
    const p=project(),t=D.token(id),mine=D.mine(p);if(!p||detailScope(p)!=='full')return publicMissing();
    const candidate=!!(t&&mine&&D.selectable(t,p)&&t.pool!==p.id&&t.releasedFrom!==p.id&&!tokenGoing(p,t));
    if(!p||!t||!(t.pool===p.id||t.releasedFrom===p.id||mine&&(tokenGoing(p,t))||candidate)) return publicMissing();
    const inPool=t.pool===p.id,counted=inPool&&tokenState(p,t)==='valid';
    const dl=rows=>'<dl class="ls-dl">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
    const section=(title,body)=>'<section class="ls-detail-sec"><h3>'+title+'</h3>'+body+'</section>';
    if(candidate)return section(L('Token information','代币信息'),dl([[L('Token ID','代币编号'),'<span class="mono">'+E(D.tokenNo(t))+'</span>'],[L('Holding quantity','持有数量'),qty(t)],[L('Share value','份额价值'),usd(t.value)],[L('Holding address','持有地址'),CF.addrFull(D.holderOf(t))],[L('Receivable term','底层应收账款账期'),date(t.from)+' → '+date(t.due)],[L('Buyer','买方企业'),E(txt(t.buyer))]]));
    let html=section(L('Token information','代币信息'),dl([[L('Token ID','代币编号'),'<span class="mono">'+E(D.tokenNo(t))+'</span>'],[L('Historical successfully pledged quantity','历史成功质押量'),historicalQty(p,t)],[L('Current undestroyed share quantity','当前份额未销毁量'),tokenNumber(t.currentUnits??t.units,t)+' '+E(t.symbol)],[L('Current share value','当前份额价值'),t.currentValue===null?L('Unavailable','暂无法计价'):usd(t.currentValue??t.value)]].concat(t.tokenUnits&&t.tokenUnits!==(t.currentUnits??t.units)?[[L('Current token quantity and value','该笔代币当前数量与价值'),tokenNumber(t.tokenCurrentUnits??t.tokenUnits,t)+' '+E(t.symbol)+' · '+(t.tokenCurrentValue===null?L('Unavailable','暂无法计价'):usd(t.tokenCurrentValue??t.tokenValue))]]:[]).concat([[L('Holding address','持有地址'),CF.addrFull(D.holderOf(t))],[L('Validity','有效性'),t.valid?L('Valid','有效'):L('Expired','已失效')],[L('Counts toward eligible pledged value','计入有效质押'),inPool||t.pledge==='released'&&t.releasedFrom===p.id?(counted?L('Counted','计入'):L('Not counted','不计入')):'—'],[L('Receivable term','底层应收账款账期'),date(t.from)+' → '+date(t.due)],[L('Buyer','买方企业'),E(txt(t.buyer))]])));
    if(mine){
      const going=tokenGoing(p,t),last=latestExecution(p,t),why=last&&['failure','noFee'].includes(last.state)?lastOperation(p,t,last).find(r=>r[0]===L('Reason','原因'))?.[1]:'';
      const next={onchain:['Waiting for the on-chain result.','等待上链结果回写。'],counted:['Counted as eligible collateral. Withdrawal is limited by the withdrawable limit, from Release collateral.','已计入有效质押额；撤回受可撤回上限约束，从「解除质押」办理。'],releasing:['Release in progress. This updates when the result arrives.','解押处理中，结果回写后更新。'],failed:['The pledge failed. This attempt’s temporary hold was released. Recheck current holdings, undestroyed quantity, eligibility and approval before trying again.','质押失败，本次临时占用已解除；重新核对当前持有、未销毁量、资格和授权后再办理。'],excluded:['Pledged, but the token has expired or has a reconciliation discrepancy, so it does not count toward the eligible pledge amount. Expired tokens can be cleared from Release collateral.','已质押，但代币已失效或存在对账差异，不计入有效质押额；已失效代币可从「解除质押」清出。'],returned:['Returned to the original holding address.','已退回质押前的原持有地址。'],collect:['Released. Collect it from Collect released tokens.','已释放，可从「提取已释放代币」提取。']}[going];
      html+=section(L('Current status','当前去向'),'<p class="ls-going">'+CF.tag('',txt(goingNames[going]||['—','—']))+'<span>'+(next?txt(next):'')+'</span></p>'+(why?'<p class="ls-going-why">'+why+'</p>':'')+(verifyNote(p,t,last)?note(verifyNote(p,t,last),'warn'):''));
    }
    html+=section(L('Operation records','操作记录'),tokenOps(p,t,mine));
    return html;
  }
  function feeSnapshot(){return selection.map(id=>({id,...D.quoteFee(id)}));}
  /* 签名前逐张复核资格：任何一张变化就更新集合，由用户确认后再签名。 */
  function validateDeposit(){
    const p=project(),changes=[];
    selection.forEach(id=>{const t=D.token(id),old=feeQuote.find(f=>f.id===id);
      if(!D.selectable(t,p)){changes.push(D.tokenNo(D.token(id))+' · '+L('No longer eligible for pledge.','已不可质押。'));return;}
      const fee=D.quoteFee(id);if(!old||old.amount!==fee.amount||old.currency!==fee.currency)changes.push(D.tokenNo(D.token(id))+' · '+L('Estimated gas changed.','预估 gas 已更新。'));
    });
    if(changes.length){selection=selection.filter(id=>D.selectable(D.token(id),p));feeQuote=feeSnapshot();confirmationChanges=changes;error='';return false;}
    return selection.length>0;
  }
  const recordLoads={},recordScroll={};
  function recordCard(id,title,render,head){const state=recordLoads[id],body=state==='loading'?CF.skelTable(3):state==='error'?CF.empty(L('Unable to load records','记录加载失败'),'',btn('ls-record-retry',L('Retry','重试'),id)):render();return '<section class="card"><div class="card-head ls-card-head"><h2 class="ls-subheading">'+title+'</h2>'+(head||'')+'</div><div class="card-b" tabindex="0" '+(id==='tokens'?'id="ls-token-view-panel" role="tabpanel" aria-labelledby="ls-token-tab-'+tokenView+'"':'role="region" aria-label="'+E(title)+'"')+' data-record-scroll="'+E(project().id+':'+id+':'+(id==='tokens'?tokenView:'records'))+'">'+body+'</div></section>';}
  CF.LSRecords={setState:(id,state)=>{recordLoads[id]=state;CF.render();}};
  const detailSections=[['ls-pledged-tokens','Pledged tokens','质押代币'],['ls-applications','Financing applications','融资申请'],['ls-repayments','Repayment','还款'],['ls-activity','On-chain activity','链上记录']];
  function sectionNavigation(){return '<nav class="ls-section-nav" aria-label="'+L('Project sections','项目详情分区')+'">'+detailSections.map(([id,en,zh],i)=>'<button type="button" data-ls-anchor="'+id+'" aria-controls="'+id+'"'+(!i?' aria-current="location"':'')+'>'+L(en,zh)+'</button>').join('')+'</nav>';}
  function syncSectionNavigation(){const nav=document.querySelector('.ls-section-nav');if(!nav)return;const edge=nav.getBoundingClientRect().bottom+24;let active=detailSections[0][0];detailSections.forEach(([id])=>{const el=document.getElementById(id);if(el&&el.getBoundingClientRect().top<=edge)active=id;});if(window.scrollY>0&&window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-3)active=detailSections.at(-1)[0];nav.querySelectorAll('button').forEach(el=>{if(el.dataset.lsAnchor===active)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current');});
    // Reveal the active label on narrow screens without moving the document.
    if(nav.dataset.activeSection!==active||Number(nav.dataset.navWidth)!==nav.clientWidth){nav.dataset.activeSection=active;nav.dataset.navWidth=String(nav.clientWidth);const button=nav.querySelector('[aria-current]'),bounds=nav.getBoundingClientRect(),rect=button?.getBoundingClientRect();if(rect){if(rect.left<bounds.left)nav.scrollLeft-=bounds.left-rect.left;else if(rect.right>bounds.right)nav.scrollLeft+=rect.right-bounds.right;}}
  }
  document.addEventListener('click',e=>{const button=e.target.closest('[data-ls-anchor]');if(!button)return;e.preventDefault();const id=button.dataset.lsAnchor;if(window.innerWidth<=900&&railExpanded){railExpanded=false;CF.render();sizeWorkspace();}const target=document.getElementById(id);target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});target?.focus({preventScroll:true});});
  /* 弹层标题里的编号（FP-DEMO-001、TK-MH-2610-01 等）不在连字符处断行，窄屏时整段换到下一行。 */
  function keepIds(){document.querySelectorAll('#layers .drawer-h>b,#layers .modal-h>span,#layers .modal-h:not(.has-x)').forEach(h=>{if(h.children.length)return;const t=h.textContent;if(!/[A-Za-z0-9]-[A-Za-z0-9]/.test(t))return;h.innerHTML=E(t).replace(/[A-Za-z0-9#]+(?:-[A-Za-z0-9#]+)+/g,m=>'<span class="ls-keep">'+m+'</span>');});}
  /* 节点名称浮窗挂到 body 上、放在办理栏外侧左边，不再压住栏内的办理内容；左侧放不下（窄屏）时改到办理栏上方。 */
  const nodeTip={el:null,node:null};
  function showNodeTip(node){const src=node.querySelector('.ls-node-tip');const rail=node.closest('.ls-operations');if(!src||!rail)return;
    if(!nodeTip.el){nodeTip.el=document.createElement('div');nodeTip.el.className='ls-node-float';nodeTip.el.setAttribute('aria-hidden','true');document.body.appendChild(nodeTip.el);}
    const t=nodeTip.el;nodeTip.node=node;t.textContent=src.textContent;t.className='ls-node-float';t.style.left='0px';t.style.top='0px';
    const n=node.getBoundingClientRect(),r=rail.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight,cy=n.top+n.height/2;
    if(r.left-w-14>=8){t.classList.add('side');t.style.left=Math.round(r.left-w-12)+'px';t.style.top=Math.round(cy-h/2)+'px';}
    else{t.classList.add('above');t.style.left=Math.round(Math.max(8,Math.min(r.left+8,window.innerWidth-w-8)))+'px';t.style.top=Math.round(Math.max(8,r.top-h-10))+'px';}
    t.classList.add('on');}
  function hideNodeTip(){if(nodeTip.el)nodeTip.el.classList.remove('on');nodeTip.node=null;}
  document.addEventListener('mouseover',e=>{const node=e.target.closest?.('.ls-flow-node');if(node){if(node!==nodeTip.node)showNodeTip(node);}else if(nodeTip.node)hideNodeTip();});
  document.addEventListener('focusin',e=>{const node=e.target.closest?.('.ls-flow-node');if(node&&node.matches(':focus-visible'))showNodeTip(node);else hideNodeTip();});
  document.addEventListener('focusout',e=>{if(e.target.closest?.('.ls-flow-node'))hideNodeTip();});
  window.addEventListener('scroll',()=>{const n=nodeTip.node;if(n&&n.isConnected&&n.matches(':hover,:focus-visible'))showNodeTip(n);else hideNodeTip();},{passive:true,capture:true});
  document.addEventListener('click',e=>{document.querySelectorAll('.ls-detail :is(.mk-contract-inline,.ls-stat-more)[open]').forEach(el=>{if(!el.contains(e.target))el.open=false;});});
  document.addEventListener('keydown',e=>{if(e.key!=='Escape'||S.layer)return;const open=document.querySelector('.ls-detail :is(.mk-contract-inline,.ls-stat-more)[open]');if(open){open.open=false;open.querySelector('summary')?.focus({preventScroll:true});e.preventDefault();}});
  /* 登录未绑定角色：只看项目基本信息，其余区域统一说明仅供资金方查看并给出申请入口。 */
  /* 项目详情按身份划分：游客、登录未绑定角色、其他企业的资产方只看 6 项基本信息，其余区域以一块说明代替；资金方与本企业资产方看完整详情。 */
  function detailScope(p){return S.role==='guest'?'guest':S.role==='signed'?'signed':S.role==='asset'&&!D.mine(p)?'other':'full';}
  /* ==========================================================================
     WS-738 · Vena WAVE 项目看板：首卡、校验卡、额度块、走势图、链上合约、链上记录、签名与托管、常见问题。
     只读取既有演示数据与既有可见范围，不新增业务口径；右侧「项目办理」原样保留。
     ========================================================================== */
  const VN=CF.Vena;
  const num=v=>CF.fmtAmt(+v||0);
  /* 金额沿用 CF.market.amount 的数字 + 单位结构（公共脚本不会再给单位补币种图标）。 */
  const bigAmt=(v,unit)=>'<div class="vw-big ls-vw-big">'+CF.market.amount(+v||0,unit)+'</div>';
  const midAmt=(v,unit)=>CF.market.amount(+v||0,unit);
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const shortDay=t=>{const d=new Date(t);return S.lang==='en'?MON[d.getUTCMonth()]+' '+d.getUTCDate():(d.getUTCMonth()+1)+'/'+d.getUTCDate();};
  const txPill=h=>VN.hashPill(h,'tx',{label:L('transaction hash','交易哈希')});
  const addrPill=(a,what)=>VN.hashPill(a,'address',{label:what||L('address','地址')});
  /* 融资敞口 = 已融资余额 + 在途需求（与质押水位同一口径）。 */
  const exposureOf=p=>p.balance+D.numbers(p).fly;
  let chartTab='value',activityAll=false;
  function lockCopy(scope){return {guest:[L('Sign in to view the rest of this project','登录后可查看项目的其余信息'),L('Pledged tokens, financing applications, repayments and on-chain records are shown after you connect a wallet.','连接钱包登录后可查看质押代币、融资申请、还款与链上记录。'),btn('signin',L('Connect wallet','连接钱包'),'',true)],
    signed:[L('The following information is available to funders only','以下信息仅供资金方查看'),L('Become a funder to view pledged tokens, financing applications, repayments and on-chain records.','成为资金方后可查看质押代币、融资申请、还款与链上记录。'),btn('ls-fund-apply',L('Apply to become a funder','申请成为资金方'),'',true)],
    other:[L('This is not your project, so its details are not available','非自身项目，无法查看'),L('Only the project owner and funders can view the details of this project.','本项目详情仅对项目方与资金方开放。'),'']}[scope];}
  /* 首卡：项目名、看板副标题（项目编号可复制、发布方）、状态标签与全局操作。 */
  function vwHero(p,scope){
    const n=D.numbers(p),full=scope==='full',mine=D.mine(p);
    const settle=(p.settle||[]).map(c=>VN.chip(E(c),'blue')).join('');
    const expiry=p.expired?VN.chip(L('Expired','已到期'),'pink'):VN.chip(L('Expires ','到期 ')+day(p.expiry),'peach');
    const tags=projectTag(p)+(n.pool.length?tag(n.grade):'')+(full&&p.expired&&!D.terminal(p)?CF.tag('',L('Expired · existing business continues','已到期 · 存量处理中')):'')+settle+expiry;
    const sub=L('Financing pool transparency dashboard','融资池透明看板')+'<span class="ls-vw-dot">·</span><span class="ls-project-id">'+L('Project ID ','项目编号 ')+'<b class="mono">'+E(p.id)+'</b>'+CF.copyBtn('ls-copy',p.id,L('Copy project ID','复制项目编号'))+'</span><span class="ls-vw-dot">·</span>'+E(owner(p));
    const acts=full?(fromConsole?btn('ls-handoff',L('Return to my console','返回我的控制台'),'console'):'')+(mine&&!D.terminal(p)&&!p.expired?btn('ls-close',L('Close project','关闭项目'),'',false,!D.actions(p).close):''):'';
    return '<div class="vw-hero ls-vw-herorow"><section class="vw-tile ls-vw-hero"><div class="vw-title"><span class="vw-mark" aria-hidden="true">AR</span><div class="ls-vw-title"><h1 class="page-title">'+E(txt(p.name))+'</h1><div class="vw-sub">'+sub+'</div></div></div><div class="vw-tags">'+tags+'</div>'
      +(acts?'<div class="ls-vw-hero-acts">'+acts+'</div>':'')+'</section>'+verifyTile(p,scope)+'</div>';
  }
  /* 校验卡只写本项目质押合约的事实：地址（复制 + Etherscan）、合约内份数、网络、配置完成时间。 */
  function verifyTile(p,scope){
    const n=D.numbers(p),line=(k,v)=>'<div class="ls-vw-vline"><span>'+k+'</span><b>'+v+'</b></div>';
    if(scope!=='full')return VN.verifyCard({lines:[line(L('Network','网络'),VN.net('ETH')),line(L('Token type','代币类型'),E(kindLabel(p.kind))),'<p class="ls-vw-vnote">'+lockCopy(scope)[1]+'</p>'],status:L('ON-CHAIN DETAILS LOCKED','链上明细未开放')});
    if(!p.contract)return VN.verifyCard({lines:[line(L('Network','网络'),VN.net('ETH')),'<p class="ls-vw-vnote">'+L('The platform configures this project\'s pledge contract once the review is approved.','审核通过后由平台为本项目配置质押合约。')+'</p>'],status:L('AWAITING CONTRACT CONFIGURATION','待配置质押合约')});
    return VN.verifyCard({lines:[line(L('Pledge contract','质押合约'),addrPill(p.contract,L('pledge contract address','质押合约地址'))),line(L('In the contract','合约内代币'),L(n.pool.length+(n.pool.length===1?' share':' shares'),n.pool.length+' 份')),line(L('Network','网络'),VN.net('ETH')),line(L('Configured','配置完成'),time(p.deployedAt))],
      status:L('CONTRACT CONFIGURED ON CHAIN','合约已链上配置'),right:'<span>'+L('SOURCE · PLEDGE CONTRACT','数据来源 · 质押合约')+'</span>'});
  }
  const GRADE={surplus:[['Surplus','充足'],'mint'],balanced:[['Balanced','持平'],'peach'],short:[['Shortfall','不足'],'pink']};
  /* 额度块：统计固定五项（有效质押额、本轮融资需求、已融资余额、项目质押率、总质押额）+ 覆盖对比、质押情况、项目期限。
     游客 / 未绑定角色 / 其他企业只看广场列表已公开的数字（有效质押额、本轮需求、质押情况、期限）。 */
  function kpiTiles(p,scope){
    const n=D.numbers(p),d=D.current(p),full=scope==='full';
    const main=VN.tile(full?5:4,'<span class="ls-vw-label">'+L('Eligible borrowing limit','有效质押额')+'</span>'+bigAmt(n.limit,'USD')+'<p class="vw-desc">'+L('Valid pledged value × project pledge ratio','有效质押价值 × 项目质押率')+'</p>'
      +'<div class="ls-vw-kpis">'+VN.kpi(L('Current request','本轮融资需求'),d?midAmt(d.amount,'USDT'):'<span class="ls-vw-none">'+L('No active request','暂无需求')+'</span>',d?tag(d.state):'')
      +(full?VN.kpi(L('Outstanding financing','已融资余额'),midAmt(p.balance,'USDT'))+VN.kpi(L('Project pledge ratio','项目质押率'),(Math.round(n.rate*10000)/100)+'%')+VN.kpi(L('Total pledged value','总质押额'),midAmt(n.total,'USD')):'')+'</div>','ls-vw-main');
    const g=n.pool.length?GRADE[n.grade]:null;
    const suff=VN.tile(full?6:4,VN.head(L('Pledge sufficiency','质押情况'),'')+'<div class="vw-grade ls-vw-grade" data-tone="'+(g?g[1]:'')+'">'+(g?txt(g[0]):'—')+'</div>'
      +'<p class="vw-desc">'+(!g?L('No tokens in the pledge contract yet.','质押合约内暂无代币。'):n.grade==='short'?L('Gap ','缺口 ')+usdt(n.gap)+L(' · additional asset value required ',' · 需追加资产价值 ')+usd(n.gap/n.rate):n.grade==='balanced'?L('The limit is fully used by outstanding financing and requests in progress; nothing more is available to borrow.','有效质押额已被已融资余额与在途需求占满，暂无可融金额。'):L('The limit covers outstanding financing and requests in progress, with room for new requests.','有效质押额覆盖已融资余额与在途需求，仍有可融空间。'))+'</p>'
      +(full&&g&&!D.terminal(p)?'<p class="ls-vw-water" data-safe="'+!D.waterLocked(p)+'"><i aria-hidden="true"></i>'+(D.waterLocked(p)?L('Water level unsafe · quotes and collateral release are paused','质押水位不安全 · 暂停报价与解除质押'):L('Water level safe','质押水位安全'))+'</p>':''),'ls-vw-suff');
    const start=Date.parse(p.created),end=Date.parse(p.expires),pct=end>start?Math.max(0,Math.min(100,(D.now()-start)/(end-start)*100)):100,left=Math.ceil((end-D.now())/86400000),band=TERM_BANDS.find(b=>b[0]===termBand(p));
    const term=VN.tile(full?6:4,VN.head(L('Project term','项目期限'),'')+'<div class="vw-mid ls-vw-term">'+(band?L(band[1],band[2]):'—')+'</div><p class="vw-desc">'+termText(p)+'</p>'
      +'<div class="ls-vw-progress" role="img" aria-label="'+E(L('Term elapsed ','期限已过 ')+Math.round(pct)+'%')+'"><i style="width:'+pct.toFixed(1)+'%"></i></div>'
      +'<p class="vw-desc">'+(p.expired||left<=0?L('Valid-until date reached','已到有效期'):L(left+(left===1?' day':' days')+' remaining','剩余 '+left+' 天'))+' · '+(p.published?L('Published ','发布于 ')+day(p.published):L('Not published yet','尚未发布'))+'</p>','ls-vw-term-tile');
    if(!full)return '<div class="vw-bento">'+main+suff+term+'</div>';
    const ex=exposureOf(p),cov=ex?n.limit/ex*100:null,room=n.limit-ex;
    const compare=VN.tile(7,VN.head(L('Collateral coverage','质押覆盖'),L('Coverage = eligible borrowing limit ÷ financing exposure. Financing exposure = outstanding financing + requests in progress (awaiting quotes, quoted or funding, including freezes still processing).','覆盖率 = 有效质押额 ÷ 融资敞口；融资敞口 = 已融资余额 + 在途需求（待报价、已报价、放款中，含冻结处理中）。'))
      +'<div class="vw-delta"><span'+(room<0?' class="is-neg"':'')+'>'+(room<0?L('Short by ','缺口 '):L('Headroom ','余量 '))+E(num(Math.abs(room)))+'</span><span>'+(cov===null?L('No financing exposure','暂无融资敞口'):L('Coverage ','覆盖率 ')+cov.toFixed(2)+'%')+'</span></div>'
      +(!ex&&!n.limit?'<p class="vw-desc ls-vw-empty">'+L('No eligible collateral and no financing exposure yet.','暂无有效质押，也暂无融资敞口。')+'</p>':VN.compare({label:L('Financing exposure','融资敞口'),value:ex,display:num(ex),color:'linear-gradient(180deg,#ffb5d8,#b9759a)'},{label:L('Eligible borrowing limit','有效质押额'),value:n.limit,display:num(n.limit),color:'linear-gradient(180deg,#3fb8ff,#1d74c9)'})),'ls-vw-compare');
    return '<div class="vw-bento">'+main+compare+'</div><div class="vw-bento">'+suff+term+'</div>';
  }
  /* 走势：按本项目的质押成功 / 解押 / 整池释放、需求发布与终结、按期还本记录逐点累计；最后一点对齐当前数值。 */
  function historySeries(p){
    const n=D.numbers(p),ev=[],val=t=>+t.value||0;
    D.applications.filter(a=>a.project===p.id).forEach(a=>{const t=D.token(a.tokens[0]),at=Date.parse(a.submitted);if(!t||!at)return;const v=val(t),e=t.valid&&!t.frozen?v*n.rate:0;ev.push([at,v,e,0]);if(['withdrawn','void'].includes(a.state)&&a.finished)ev.push([Date.parse(a.finished),-v,-e,0]);});
    p.demands.forEach(d=>{const at=Date.parse(d.at);if(!at)return;ev.push([at,0,0,d.amount]);if(d.state==='ended'&&d.endedAt)ev.push([Date.parse(d.endedAt),0,0,-d.amount]);});
    (CF.L8?.available(p)||[]).forEach(x=>{const q=Q.data().quotes.find(y=>y.id===x.id);(q?.l8?.periods||[]).forEach(r=>{if(r.state==='settled'&&r.principal&&r.record)ev.push([Date.parse(r.record.confirmedAt||r.record.at),0,0,-r.principal]);});});
    const times=ev.map(e=>e[0]).filter(Boolean),t0=Math.min(Date.parse(p.created)||D.now(),...times),t1=Math.max(D.now(),t0+86400000),N=12,pts=[];
    for(let i=0;i<N;i++){const t=t0+(t1-t0)*i/(N-1),s=ev.filter(e=>e[0]<=t).reduce((a,e)=>[a[0]+e[1],a[1]+e[2],a[2]+e[3]],[0,0,0]);pts.push({t,pledged:Math.max(0,s[0]),eligible:Math.max(0,s[1]),exposure:Math.max(0,s[2])});}
    Object.assign(pts[N-1],{pledged:n.total,eligible:n.limit,exposure:exposureOf(p)});
    return {pts,empty:!ev.length&&!n.total};
  }
  function chartTile(p){
    const {pts,empty}=historySeries(p),labels=pts.map(x=>shortDay(x.t)),last=pts.at(-1);
    const tabs='<div class="vw-tabs" role="tablist" aria-label="'+L('Chart view','图表视图')+'">'+[['value','Pledged value vs exposure','质押价值与融资敞口'],['ratio','Coverage ratio','覆盖率']].map(([k,en,zh])=>'<button type="button" role="tab" data-act="ls-chart-tab" data-v="'+k+'" aria-selected="'+(chartTab===k)+'">'+L(en,zh)+'</button>').join('')+'</div>';
    let body;
    if(empty)body='<p class="vw-desc ls-vw-empty">'+L('No pledge or financing records yet. The chart starts with the first pledge.','暂无质押或融资记录，首笔质押后开始绘制。')+'</p>';
    else if(chartTab==='ratio')body=pts.some(x=>x.exposure)?'<div class="vw-kpi-row ls-vw-chart-kpis">'+VN.kpi(L('Current coverage','当前覆盖率'),last.exposure?(last.eligible/last.exposure*100).toFixed(2)+'%':'—','',VN.PALETTE[3])+'</div>'+VN.lineChart([{label:L('Coverage ratio','覆盖率'),color:'#a8f5df',values:pts.map(x=>x.exposure?Math.round(x.eligible/x.exposure*1000)/10:0)}],labels,{label:L('Coverage ratio over time','覆盖率走势'),axisFmt:v=>Math.round(v)+'%',tipFmt:v=>v?v.toFixed(1)+'%':L('No exposure','无敞口')})
      :'<p class="vw-desc ls-vw-empty">'+L('No financing exposure yet, so coverage does not apply.','暂无融资敞口，覆盖率不适用。')+'</p>';
    else body='<div class="vw-kpi-row ls-vw-chart-kpis">'+VN.kpi(L('Total pledged value','总质押额'),midAmt(last.pledged,'USD'),'','#3fb8ff')+VN.kpi(L('Eligible borrowing limit','有效质押额'),midAmt(last.eligible,'USD'),'','#a8f5df')+VN.kpi(L('Financing exposure','融资敞口'),midAmt(last.exposure,'USDT'),'','#ffb5d8')+'</div>'
      +VN.lineChart([{label:L('Total pledged value','总质押额'),color:'#3fb8ff',values:pts.map(x=>x.pledged)},{label:L('Eligible borrowing limit','有效质押额'),color:'#a8f5df',values:pts.map(x=>x.eligible)},{label:L('Financing exposure','融资敞口'),color:'#ffb5d8',values:pts.map(x=>x.exposure)}],labels,{label:L('Pledged value and financing exposure over time','质押价值与融资敞口走势')});
    return VN.tile(12,VN.head(L('Collateral & financing','质押与融资'),L('Rebuilt from this project\'s pledge, release, request and repayment records; the last point is the current figure.','按本项目的质押、解押、需求与还款记录还原；最后一点为当前数值。'))+tabs+body,'ls-vw-chart');
  }
  function infoTile(p){
    return VN.tile(6,VN.head('<span id="ls-project-info-title">'+L('Project information','项目信息')+'</span>','')+VN.rows([[L('Project publisher','项目发布方'),E(owner(p))],[L('Token type','代币类型'),E(txt(D.type(p.kind).label))],[L('Project term','项目期限'),termText(p)],[L('Reference settlement currency','参考结算币种'),(p.settle||[]).map(c=>CF.market.currency(c)).join(' ')],[L('Repayment method','还款方式'),E(txt(D.REPAY))],[p.published?L('Published','发布时间'):L('Created','创建时间'),time(p.published||p.created)]]),'mk-project-info');
  }
  /* 链上合约：只列数据里已有的合约——质押合约、所质押代币的发行合约、有报价时的放款合约、有还款计划时的还款合约。 */
  function contractsTile(p){
    const n=D.numbers(p),rows=[],note=s=>'<span class="cell-sub">'+s+'</span>';
    if(p.contract)rows.push([L('Pledge contract','质押合约'),addrPill(p.contract,L('pledge contract address','质押合约地址'))+note(L('Holds this project\'s pledged tokens.','托管本项目的质押代币。'))]);
    [...new Set([...n.pool,...D.tokens.filter(t=>t.releasedFrom===p.id)].map(D.issuerOf).filter(Boolean))].forEach(a=>rows.push([L('Token issuance contract','代币发行合约'),addrPill(a,L('issuance contract address','发行合约地址'))+note(L('Issues the pledged tokens; full approvals to the pledge contract are recorded here.','发行所质押的代币；对质押合约的全量授权记录在此。'))]));
    if(Q&&Q.data().quotes.some(q=>q.project===p.id&&(D.mine(p)||Q.related(q))))rows.push([L('Loan contract','放款合约'),addrPill(Q.loanContract,L('loan contract address','放款合约地址'))+note(L('Moves the accepted amount from the funder\'s lending address to the receiving address.','把接受的金额从资金方放款地址转到融资收款地址。'))]);
    if(CF.L8?.contractOf&&CF.L8.available(p).some(x=>Q.related(Q.data().quotes.find(q=>q.id===x.id))))rows.push([L('Repayment contract','还款合约'),addrPill(CF.L8.contractOf(p),L('repayment contract address','还款合约地址'))+note(L('Moves each instalment from the paying address to the funder\'s repayment address.','把每期还款从还款地址转到资金方的还款收款地址。'))]);
    return VN.tile(6,VN.head(L('On-chain contracts','链上合约'),netChip(D.PLEDGE_CHAIN)+'<span>'+L('Copy the full address or open it on Etherscan.','可复制完整地址或在 Etherscan 打开。')+'</span>')+(rows.length?VN.rows(rows):'<p class="vw-desc">'+L('Contracts appear here once the platform configures them.','平台配置合约后在此显示。')+'</p>'),'ls-vw-contracts');
  }
  /* 质押代币分布：每份一段，颜色同清单的有效性口径；资金方只区分是否计入有效质押。 */
  function allocHead(p){
    const n=D.numbers(p);if(!n.total)return '';
    const mine=D.mine(p),tone={valid:'#3fb8ff',expired:'#55627a',frozen:'#ffb5d8',releasing:'#ffd09a'};
    const key=t=>mine?tokenState(p,t):tokenState(p,t)==='valid'?'valid':'expired';
    const order=['valid','releasing','frozen','expired'],list=[...n.pool].sort((a,b)=>order.indexOf(key(a))-order.indexOf(key(b))||(+b.value)-(+a.value));
    const pct=Math.round(n.value/n.total*1000)/10,parts=tokenParts(p),toneOf={accent:'#3fb8ff',gray:'#55627a',danger:'#ffb5d8',warn:'#ffd09a'};
    return '<div class="ls-vw-alloc"><div class="ls-vw-alloc-top"><div><span class="ls-vw-label">'+L('Collateral distribution','质押分布')+' · '+L('total pledged value','总质押额')+'</span>'+bigAmt(n.total,'USD')+'</div><div class="ls-vw-alloc-pct"><b>'+pct+'<small>%</small></b><span>'+L('counted toward eligible pledged value','计入有效质押')+'</span></div></div>'
      +VN.alloc(list.map(t=>({label:D.tokenNo(t)+' · '+num(t.value)+' USD','value':+t.value||0,color:tone[key(t)]})))
      +'<div class="vw-legend">'+parts.map(x=>'<span><i style="background:'+toneOf[x.tone]+'"></i>'+E(x.label)+' · '+L(x.count+(x.count===1?' share':' shares'),x.count+' 份')+' · '+E(num(x.value))+' USD</span>').join('')+'</div></div>';
  }
  /* 还款计划柱状图：只取本笔双方可见的已生成计划，每期一根，按状态着色。 */
  function repayChart(p){
    if(!CF.L8||!Q)return '';
    const now=CF.L8.now||D.now(),today=new Date(now).toISOString().slice(0,10),bars=[];
    const deals=CF.L8.available(p).map(x=>({x,q:Q.data().quotes.find(q=>q.id===x.id)})).filter(({q})=>q&&q.l8&&Q.related(q));
    deals.forEach(({x,q},k)=>q.l8.periods.forEach(r=>{const late=r.state!=='settled'&&today>r.due,st=r.state==='settled'?['Settled','已结清']:late?['Overdue','逾期']:r.state==='pending'?['Pending on chain','上链确认中']:['Awaiting repayment','待还款'];
      bars.push({t:Date.parse(r.due),due:r.due,st,tone:r.state==='settled'?'mint':late?'pink':r.state==='pending'?'peach':'blue',label:(deals.length>1?String.fromCharCode(65+k)+' · ':'')+shortDay(Date.parse(r.due)),value:r.settlement,display:num(r.settlement)+' '+(x.ccy||'USDT')+' · '+txt(st),color:r.state==='settled'?'#a8f5df':late?'#ffb5d8':r.state==='pending'?'#ffd09a':'#3fb8ff'});}));
    if(!bars.length)return '';
    bars.sort((a,b)=>a.t-b.t);
    const legend=[['#a8f5df','Settled','已结清'],['#3fb8ff','Awaiting repayment','待还款'],['#ffd09a','Pending on chain','上链确认中'],['#ffb5d8','Overdue','逾期']].map(([c,en,zh])=>'<span><i style="background:'+c+'"></i>'+L(en,zh)+'</span>').join('');
    return '<div class="ls-vw-repay"><h3>'+L('Repayment schedule','还款计划')+'</h3><p class="vw-desc">'+L('Amount due per instalment from the generated repayment plans (settlement currency, UTC due dates).','按已生成的还款计划展示每期应还（结算币种，应还日按 UTC）。')+'</p>'+VN.barChart(bars,{label:L('Repayment schedule','还款计划'),height:180})+'<div class="vw-legend">'+legend+'</div>'
      +'<ul class="ls-vw-instalments">'+bars.map(b=>'<li>'+VN.chip(E(b.label.includes(' · ')?b.label.split(' · ')[0]+' · ':'')+E(date(b.due+'T12:00:00Z')),b.tone)+'<b>'+E(b.display.split(' · ')[0])+'</b><span>'+txt(b.st)+'</span></li>').join('')+'</ul></div>';
  }
  /* 链上记录：合并本项目已有的操作记录，带交易哈希、gas（已知时）与带时区的时间；各条沿用原可见范围。 */
  const ACT_EVENTS={closed:['Project closed','项目已关闭'],settled:['Project settled','项目已结清'],businessRelease:['Collateral released · awaiting collection','整池释放 · 待提取'],projectExpired:['Project term expired','项目已到期'],coverageShort:['Pledge shortfall triggered','质押不足提醒触发'],coverageRestored:['Pledge shortfall resolved','质押不足提醒解除'],demandVoided:['Request invalidated · pledge water level insufficient','需求因质押水位不足自动失效']};
  function activityItems(p){
    const mine=D.mine(p),items=[];
    const gas=(fee,cur)=>fee===null||fee===undefined||fee===''?'':'<span class="ls-vw-gas">'+(+fee===0?L('No gas incurred','未产生 gas'):'Gas '+Number(fee).toFixed(6)+' '+E(cur||'ETH'))+'</span>';
    const add=(at,title,parts,tone)=>{const t=Date.parse(at);if(t)items.push({t,title,sub:parts.filter(Boolean).map(x=>'<span class="ls-vw-part">'+x+'</span>').join(''),time:time(at),tone});};
    const stateWord=s=>s==='processing'?' · '+L('processing','处理中'):['failure','noFee','failed'].includes(s)?' · '+L('not completed','未成功'):'';
    if(p.contract&&p.deployedAt)add(p.deployedAt,L('Pledge contract configured','质押合约配置完成'),[addrPill(p.contract),netChip(D.PLEDGE_CHAIN)],'');
    /* 质押 / 解押 / 提取：同一提交批次一条（一笔交易）。资金方只看本池当前份额的质押记录。 */
    const batches={};(mine?D.executions.filter(e=>e.project===p.id&&e.tx):[]).forEach(e=>{(batches[e.batch||e.id]=batches[e.batch||e.id]||[]).push(e);});
    Object.values(batches).forEach(list=>{const e=list[0],fees=list.map(x=>x.fee),sum=fees.some(f=>f===null||f===undefined)?null:fees.reduce((a,b)=>a+ +b,0);
      add(e.done||e.at,txt(opNames[e.kind])+' · '+L(list.length+(list.length>1?' shares':' share'),list.length+' 份')+stateWord(e.state),[list.map(x=>'<span class="ls-vw-id">'+E(D.tokenNo(D.token(x.token)))+'</span>').join(', '),txPill(e.tx),gas(sum,e.feeCurrency)],['failure','noFee'].includes(e.state)?'pink':e.state==='processing'?'peach':e.kind==='deposit'?'mint':'grey');});
    const deposited=new Set(D.executions.filter(e=>e.project===p.id&&e.kind==='deposit'&&e.state==='success').map(e=>e.batch||e.id)),seeded={};
    D.applications.filter(a=>a.project===p.id&&!deposited.has(a.batch)&&(mine||a.state==='pledged'&&D.token(a.tokens[0])?.pool===p.id)).forEach(a=>{(seeded[a.batch||a.id]=seeded[a.batch||a.id]||[]).push(a);});
    Object.values(seeded).forEach(list=>{const a=list[0],t=D.token(a.tokens[0]);add(a.submitted,L('Pledged on chain','质押上链成功')+' · '+L(list.length+(list.length>1?' shares':' share'),list.length+' 份'),[list.map(x=>'<span class="ls-vw-id">'+E(D.tokenNo(D.token(x.tokens[0])))+'</span>').join(', '),txPill(a.tx||t?.tx)],'mint');});
    /* 发布 / 改额 / 撤下的冻结与解冻：由平台执行钱包上链。 */
    p.demands.forEach(d=>{const f=D.freezeOf(p,d);if(!f)return;
      add(f.done||f.at,L('Request published · pledge value frozen','需求发布 · 质押价值冻结'),[E(d.id),usdt(d.amount),L('platform execution wallet','平台执行钱包'),txPill(f.tx)],'');
      if(f.state==='released')add(f.releasedAt,L('Freeze released','冻结解除'),[E(d.id),d.reason?txt(D.END_REASONS[d.reason]):'',f.releaseTx?txPill(f.releaseTx):''],'grey');
      if(mine){(f.log||[]).forEach(l=>add(l.done||l.at,(l.kind==='edit'?L('Amount change · freeze updated','改额 · 冻结更新'):L('Withdrawal · release','撤下 · 解冻'))+stateWord(l.state),[E(d.id),l.kind==='edit'?usdt(l.from)+' → '+usdt(l.to):'',txPill(l.tx)],l.state==='failed'?'pink':''));
        if(d.edit?.state==='processing')add(d.edit.at,L('Amount change signed · freeze processing','改额已签名 · 冻结处理中'),[E(d.id),usdt(d.edit.from)+' → '+usdt(d.edit.amount),txPill(d.edit.tx)],'peach');
        if(d.withdraw?.state==='processing')add(d.withdraw.at,L('Withdrawal signed · release processing','撤下已签名 · 解冻处理中'),[E(d.id),txPill(d.withdraw.tx)],'peach');}});
    if(mine)(p.attempts||[]).forEach(x=>add(x.at,x.state==='processing'?L('Publish signed · freeze processing','发布已签名 · 冻结处理中'):L('Not published · freeze failed','发布未成功 · 冻结失败'),[usdt(x.amount),txPill(x.tx)],x.state==='processing'?'peach':'pink'));
    if(mine&&p.contract)D.approvals.filter(a=>a.contract===p.contract&&(D.HOLDERS[p.owner]||[]).includes(a.holder)).forEach(a=>add(a.done||a.at,L('Full approval to the pledge contract','对质押合约全量授权')+stateWord(a.state),[E(V_short(a.holder)),txPill(a.tx),gas(a.fee,a.feeCurrency)],a.state==='failure'?'pink':a.state==='processing'?'peach':''));
    /* 报价授权、链上放款与还款：只对本笔双方可见。 */
    if(Q)Q.data().quotes.filter(q=>q.project===p.id&&Q.related(q)).forEach(q=>{
      if(q.auth?.tx)add(q.auth.at,L('Quote · approved and offered on chain','报价 · 授权并报价上链'),[Q.institution(q.fund),E(num(q.settlement))+' '+E(q.ccy||'USDT'),txPill(q.auth.tx),q.auth.gas?'Gas '+E(q.auth.gas)+' ETH':''],'lilac');
      const loan=Q.loanRecord(q);
      if(loan)add(loan.at,L('Disbursed on chain via the loan contract','经放款合约链上放款'),[E(num(loan.amount))+' '+E(loan.ccy||'USDT'),loan.tx?txPill(loan.tx):''],'mint');
      else if(q.chain?.tx)add(q.chain.at,L('Acceptance signed · disbursement','签名接受 · 链上放款')+stateWord(q.chain.state==='failed'?'failed':'processing'),[txPill(q.chain.tx)],q.chain.state==='failed'?'pink':'peach');
      (q.l8?.periods||[]).forEach(r=>{const no=L('instalment '+r.seq,'第 '+r.seq+' 期');
        if(r.record){add(r.record.authAt,L('Repayment approval','还款授权')+' · '+no,[txPill(r.record.authHash),r.record.authGas?'Gas '+E(r.record.authGas)+' ETH':''],'');add(r.record.confirmedAt||r.record.at,L('Repaid on chain via the repayment contract','经还款合约链上还款')+' · '+no,[E(num(r.record.amount))+' '+E(r.record.ccy||q.ccy||'USDT'),txPill(r.record.hash),r.record.repayGas?'Gas '+E(r.record.repayGas)+' ETH':''],'mint');}
        else if(r.chain?.hash)add(r.chain.at,L('Repayment pending on chain','还款上链确认中')+' · '+no,[E(num(r.chain.amount))+' '+E(r.chain.ccy||'USDT'),txPill(r.chain.hash)],'peach');});});
    D.events.filter(e=>e.project===p.id&&ACT_EVENTS[e.key]).forEach(e=>add(e.at,txt(ACT_EVENTS[e.key]),[],e.key==='coverageShort'||e.key==='demandVoided'?'pink':'grey'));
    return items.sort((a,b)=>b.t-a.t);
  }
  const V_short=a=>VN.short(a);
  function activityTile(p){
    const items=activityItems(p),shown=activityAll?items:items.slice(0,8);
    return '<section class="vw-tile ls-vw-activity" aria-labelledby="ls-activity-title">'+VN.head('<span id="ls-activity-title">'+L('On-chain activity','链上记录')+'</span>',L('Pledges, releases, freezes, quotes, disbursements and repayments of this project, newest first. Times in ','本项目的质押、解押、冻结、报价、放款与还款记录，按时间倒序；时间为 ')+E(S.tz||'UTC')+L('.','。'),items.length?'<span class="ls-vw-count">'+L(items.length+' records','共 '+items.length+' 条')+'</span>':'')
      +VN.timeline(shown)+(items.length>8?'<div class="ls-vw-more">'+btn('ls-activity-all',activityAll?L('Show latest 8','只看最近 8 条'):L('Show all '+items.length+' records','查看全部 '+items.length+' 条'))+'</div>':'')+'</section>';
  }
  /* 签名与托管：如实概括原型中的各签名流程，不增加新的保证。 */
  function policyTile(){
    const rows=[[L('Publish · edit amount · withdraw request','发布 · 修改金额 · 撤下需求'),L('Confirmed with an off-chain wallet signature (no gas). After verification, the platform execution wallet sends the freeze or release transaction and pays its gas; the change takes effect once it is on chain.','用钱包做链下签名确认（不上链、无 gas）；平台核验后由平台执行钱包发起冻结或解冻交易并承担 gas，上链成功即生效。')],
      [L('Pledge','质押'),L('Each holding address grants a full approval (全量授权) to the pledge contract on the token issuance contract once, then signs the transfer that moves the shares into the pledge contract. Your company pays the gas; the pledge succeeds once it is on chain.','各持有地址先在代币发行合约上对质押合约做一次全量授权，再签名转入交易把份额转进质押合约；gas 由本企业承担，上链成功即质押成功。')],
      [L('Release · collect','解除质押 · 提取'),L('The original holding address signs the transfer out of the pledge contract, within the withdrawable limit; tokens return to that address. Your company pays the gas.','由原持有地址签名转出交易（受可撤回上限约束），代币回到原持有地址；gas 由本企业承担。')],
      [L('Quote','报价'),L('The funder signs the quote details off-chain, then signs “approve and quote” on chain, approving the loan contract for the settlement amount from the lending address. The quote is made once the approval is on chain.','资金方先对报价详情做链下签名，再在链上签名「授权并报价」，为放款合约授权放款地址的结算金额；授权上链成功即报价成功。')],
      [L('Accept','接受报价'),L('The asset holder signs with the financing receiving address; the platform then disburses through the loan contract from the funder\'s lending address to that receiving address.','资产方用融资收款地址签名接受；平台随后通过放款合约，从资金方放款地址把款项转到该收款地址。')],
      [L('Repay','还款'),L('The paying address approves the repayment contract and signs the repayment transaction; each instalment goes to the funder\'s repayment receiving address.','还款地址先授权还款合约，再签名还款交易；每期款项转到资金方的还款收款地址。')],
      [L('Custody','资金托管'),L('Vena WAVE never holds funds. Disbursements and repayments move between the parties\' addresses through the contracts.','Vena WAVE 不托管资金：放款与还款都通过合约在双方地址之间直接划转。')]];
    return VN.tile(12,VN.head(L('Signing & custody policy','签名与托管'),L('Who signs what in this project, and where funds move.','本项目中由谁签什么、资金怎样流转。'))+'<div class="ls-vw-policy">'+rows.map(([k,v],i)=>'<div class="ls-vw-pol"><span class="ls-vw-pol-n">'+String(i+1).padStart(2,'0')+'</span><div><b>'+k+'</b><p>'+v+'</p></div></div>').join('')+'</div>','ls-vw-policy-tile');
  }
  function faqTile(p){
    const rate=(Math.round(D.numbers(p).rate*10000)/100)+'%';
    return VN.tile(12,VN.head('FAQ',L('Common questions about this financing pool.','关于本融资池的常见问题。'))+VN.faq([
      [L('How is the eligible borrowing limit calculated?','有效质押额怎么计算？'),L('Valid pledged value × project pledge ratio ('+rate+' for this project). Only tokens in the pledge contract that are valid, have no reconciliation discrepancy and are not being released count; tokens still processing on chain do not.','有效质押价值 × 项目质押率（本项目 '+rate+'）。只计质押合约内有效、无对账差异且不在解押处理中的代币；上链处理中的不计入。')],
      [L('What happens when there is a pledge shortfall?','质押不足会怎样？'),L('When the eligible borrowing limit falls below outstanding financing plus requests in progress, requests awaiting quotes or confirmation are invalidated automatically, new quotes pause and pledged tokens cannot be released. Additional collateral counts as soon as it is on chain.','有效质押额低于已融资余额与在途需求之和时，待报价、待确认的需求自动失效，暂停报价，合约内代币不能解除质押；追加质押上链成功即计入。')],
      [L('Who can submit a quote?','谁可以报价？'),L('Verified funders, while the request is awaiting quotes, the project has not expired and the pledge water level is safe. Asset holders cannot quote, and a round holds one active quote at a time.','已认证的资金方，在需求待报价、项目未到期且质押水位安全时可报价；资产方不可报价，每轮同一时间只有一笔在途报价。')],
      [L('When can collateral be released?','什么时候可以解除质押？'),L('Valid tokens can be released within the withdrawable limit while the water level is safe; expired tokens can be cleared. When the project closes or settles, the whole pool is released and the original holding addresses sign to collect the tokens.','水位安全时，有效代币可在可撤回上限内解除质押，已失效代币可清出；项目关闭或结清后整池释放，由原持有地址签名提取。')],
      [L('Who pays the gas?','gas 由谁承担？'),L('Freezes and releases for requests are paid by the platform execution wallet. Approvals, pledges, releases, collections, quotes and repayments are paid by the signing address. Gas already incurred is not refunded if a transaction fails.','需求的冻结与解冻由平台执行钱包承担；授权、质押、解押、提取、报价与还款由签名地址承担。交易失败时已产生的 gas 不退回。')],
      [L('Does Vena WAVE hold the funds?','Vena WAVE 会托管资金吗？'),L('No. Disbursements go from the funder\'s lending address to the financing receiving address through the loan contract, and repayments go from the paying address to the funder\'s repayment address through the repayment contract.','不会。放款经放款合约从资金方放款地址转到融资收款地址，还款经还款合约从还款地址转到资金方的还款收款地址。')]
    ]),'ls-vw-faq');
  }
  function basicDetail(p,scope){
    const lock=lockCopy(scope);
    const rows=VN.rows([[L('Project ID','项目编号'),'<span class="mono">'+E(p.id)+'</span>'],[L('Project publisher','项目发布方'),E(owner(p))],[L('Token type','代币类型'),E(kindLabel(p.kind))],[L('Project term','项目期限'),termText(p)]]);
    return '<div class="ls-stack ls-detail ls-detail-basic ls-vw-detail" data-scope="'+scope+'">'+vwHero(p,scope)+kpiTiles(p,scope)
      +'<div class="vw-bento">'+VN.tile(5,VN.head('<span id="ls-basic-title">'+L('Project information','项目信息')+'</span>','')+rows,'ls-basic-card')
      +'<section class="vw-tile vw-span-7 ls-funder-only ls-vw-lock" aria-labelledby="ls-funder-only-title"><span class="ls-funder-only-ico" aria-hidden="true">'+CF.market.icon('shield')+'</span><h2 id="ls-funder-only-title">'+lock[0]+'</h2><p class="vw-desc">'+lock[1]+'</p>'+lock[2]+'</section></div></div>';
  }
  function detailPage(){const p=project();if(!p||!p.published&&!D.mine(p))return publicMissing();const scope=detailScope(p);if(scope!=='full'){const s0=CF.surface({emptyTitle:L('No project data','暂无项目数据'),emptyDesc:'',backTo:'/marketplace'});return s0!==null?s0:basicDetail(p,scope);}const n=D.numbers(p);let surface=CF.surface({emptyTitle:L('No project data','暂无项目数据'),emptyDesc:'',backTo:'/marketplace'});if(surface!==null)return surface;
    let warning='';if(n.gap)warning=note(L('Pledge gap: ','质押缺口：')+usdt(n.gap)+L(' · Additional asset value required: ',' · 需追加资产价值：')+usd(n.gap/n.rate)+L('. Additional collateral counts as soon as it is pledged on chain; tokens still processing on chain do not count.','。追加质押上链成功即计入有效质押额，上链处理中不计入。')+'<br>'+L('Triggered: ','触发时间：')+time(p.coverageAt),'warn');
    if(p.state==='review'&&D.mine(p))warning+=note(L('Under review. You can pledge and publish once it is approved.','项目审核中，审核通过后可质押与发布。'));
    if(p.state==='returned'&&D.mine(p))warning+=note(L('Returned: ','审核退回：')+E(txt(p.reviewReason||['',''])) +' '+btn('ls-amend',L('Amend and resubmit','修改并重新提交'),p.id),'warn');
    if(p.state==='available'&&!n.value&&D.mine(p))warning+=note(L('This project has no valid collateral. Complete a token pledge before publishing a financing request.','本项目暂无有效质押，请先完成代币质押后再发布。'),'warn');
    const records='<div id="ls-pledged-tokens" class="mk-fixed-panel" tabindex="-1">'+recordCard('tokens',L('Pledged tokens','质押代币清单'),()=>allocHead(p)+(tokenView==='chart'?poolChart(p):tokenList(p)),tokenViewTabs())+'</div>'
      +'<div id="ls-applications" class="mk-fixed-panel" tabindex="-1">'+recordCard('applications',L('Financing applications','融资申请信息'),()=>demandTable(p))+'</div>'
      +'<div id="ls-repayments" class="mk-fixed-panel" tabindex="-1">'+recordCard('repayments',L('Repayment information','还款信息'),()=>repayChart(p)+(CF.L8?.recordTable?CF.L8.recordTable(p):CF.empty(L('No repayment business yet','暂无还款业务'),'')))+'</div>'
      +'<div id="ls-activity" class="mk-fixed-panel" tabindex="-1">'+activityTile(p)+'</div>';
    const top=vwHero(p,'full')+(warning?'<div class="ls-vw-notes">'+warning+'</div>':'');const information=kpiTiles(p,'full')+'<div class="vw-bento">'+chartTile(p)+'</div><div class="vw-bento">'+infoTile(p)+contractsTile(p)+'</div>'+sectionNavigation()+records+'<div class="vw-bento ls-vw-tail">'+policyTile()+faqTile(p)+'</div>';
    return '<div class="ls-stack ls-detail ls-vw-detail'+(!n.pool.length&&!p.demands.length&&!p.balance?' ls-detail-new':'')+'">'+top+'<div class="portal-cols ls-workspace"><div class="ls-stack ls-detail-main" role="region" aria-label="'+L('Project details','项目详情信息')+'">'+information+'</div><aside class="portal-rail ls-action-rail" aria-label="'+L('Project actions','项目操作')+'">'+actions(p)+'</aside></div></div>';
  }
  function eventNote(){return '';}
  function eventHistory(p){const ev=D.events.filter(e=>e.project===p.id);if(!ev.length)return '';const names={created:['Project created','项目已创建'],onChain:['Pledged on chain','质押上链成功'],executionStarted:['Execution started','已发起执行'],executionSuccess:['Transfer completed','转移完成'],executionFailed:['Transfer failed','转移失败'],reconciliation:['Reconciliation discrepancy','对账差异'],coverageShort:['Pledge shortfall triggered','质押不足提醒触发'],coverageRestored:['Pledge shortfall resolved','质押不足提醒解除'],demandVoided:['Request invalidated · pledge water level insufficient','融资需求因质押水位不足自动失效'],demandExpired:['Request ended at project expiry','融资需求因项目到期终结'],published:['Financing request published','融资需求已发布'],publishSigned:['Publish signed · freeze processing','发布已签名 · 冻结处理中'],editSigned:['Amount change signed · freeze processing','改额已签名 · 冻结处理中'],withdrawSigned:['Withdrawal signed · release processing','撤下已签名 · 解冻处理中'],freezeFailed:['Financing request freeze failed','融资需求冻结失败'],amountEdited:['Request amount changed','需求金额已修改'],demandWithdrawn:['Financing request withdrawn','融资需求已撤下'],businessRelease:['Collateral released · awaiting collection','已业务释放 · 待提取'],closed:['Project closed','项目已关闭'],projectExpired:['Project term expired','项目已到期']};return '<details class="ls-history card"><summary>'+L('Activity history','操作记录')+'</summary><div class="card-b">'+dataTable([L('Time','时间'),L('Event','事件'),L('Reference','关联记录')],ev.map(e=>[time(e.at),txt(names[e.key]||[e.key,e.key])+(e.application?eventNote(e):''),e.application?btn('ls-event-record',E(e.token)+' · '+E(e.application),e.application):E(e.ref)||'—']))+'</div></details>';}
  const kindLabel=id=>txt(D.type(id).label);
  /* 项目期限 = 创建日 ～ 所选到期日：起点只读，终点用日期选择，范围外的日期不可选。 */
  function termField(kindId,back){
    const range=kindId?D.termRange(kindId,back):null,off=!range||range.none||range.empty;
    const help=!range?L('Selectable after you choose a token type','选择代币类型后可选'):range.none?txt(errors.termCap):range.empty?L('No expiry date can be selected from the original creation date any more. This project cannot be resubmitted; create a new project instead.','按原创建日已没有可选的到期日，本项目不能重新提交，可另建项目。')
      :L('Selectable expiry: ','可选到期日：')+day(range.min)+L(' to ',' 至 ')+day(range.max)+' (UTC)';
    return '<div class="field ls-term-field"><div class="ls-term ls-term-compact"><div class="ls-term-item"><label class="ls-term-label" for="ls-expiry">'+CF.fieldLabel(L('Expiry date','项目到期日'),true)+'</label>'
      +'<input class="inp" id="ls-expiry" type="date" value="'+E(expiry)+'"'+(range&&!off?' min="'+range.min+'" max="'+range.max+'"':'')+(off?' disabled':'')+' required aria-describedby="ls-expiry-help" aria-label="'+L('Project expiry date','项目到期日')+'"></div></div>'
      +'<p class="hint'+(range&&(range.none||range.empty)?' ls-hint-warn':'')+'" id="ls-expiry-help">'+L('Effective from ','项目生效日：')+day(range?range.start:D.today())+' (UTC) · '+help+'</p></div>';
  }
  /* 创建候选只取已开放网络的已配置组合，与企业持币和准入历史无关。 */
  function typeOptions(scene=typeScene){
    const kinds=scene==='unconfigured'?[]:D.kinds(D.PLEDGE_CHAIN),open=kinds.filter(k=>D.combo(k));
    return {kinds,open};
  }
  function newPage(scene=typeScene){
    if(S.role!=='asset')return publicMissing();
    const surface=S.st==='empty'?null:CF.surface({backTo:'/marketplace'});
    if(surface!==null)return surface;
    const {kinds,open}=typeOptions(scene),paramFail=scene==='paramFail',none=!kinds.length,closed=!none&&!open.length,back=editing?D.project(editing):null;
    if(kind&&!open.includes(kind))kind='';
    const cfg=!paramFail&&kind?D.combo(kind):null;
    const options=none?[['','No token type available','暂无可选代币类型']]:[['','Choose a type','请选择代币类型'],...kinds.map(k=>{const shut=!open.includes(k);return [k,txt(D.type(k).label)+(shut?' (not open for financing)':''),txt(D.type(k).label)+(shut?'（暂未开放融资）':''),shut];})];
    const networkField='<p class="ls-form-context">'+L('Blockchain network','区块链网络')+' '+netChip(D.PLEDGE_CHAIN)+'</p>';
    const nameField=field('ls-name','Project name *','项目名称 *',name,'text','maxlength="60" required aria-describedby="ls-name-help"')+'<p class="hint" id="ls-name-help">'+L('1–60 characters','1～60 字符')+'</p>';
    const typeHint=paramFail?'<div class="ls-inline-fail" role="alert"><span>'+L('Financing parameters could not be loaded, so the project cannot be submitted right now.','融资参数暂时读取失败，暂不可办理。')+'</span>'+btn('ls-param-retry',L('Retry','重试'))+'</div>'
      :none?'<p class="hint ls-hint-warn">'+L('No token types are configured for creating projects on Ethereum yet.','Ethereum 暂无已配置融资参数的可创建项目类型。')+'</p>'
      :closed?'<p class="hint ls-hint-warn">'+L('This token type is not open for financing yet.','该代币类型暂未开放融资。')+'</p>':'';
    const typeField=select('ls-kind','Token type *','代币类型 *',options,kind,'required'+(none||closed||paramFail?' disabled':''))+typeHint;
    const ratioField=field('ls-rate','Pledge ratio (%) *','项目质押率（%）*',rate,'text','inputmode="decimal" required aria-describedby="ls-rate-help"')+'<p class="hint" id="ls-rate-help">'+(cfg?L('Up to '+(cfg.maxRate*100)+'%, at most 2 decimal places','最高 '+(cfg.maxRate*100)+'%，最多两位小数'):L('The limit appears after you choose a token type','选择代币类型后显示上限'))+'</p>';
    const currencies='<div class="field"><p class="field-label" id="ls-currency-label">'+CF.fieldLabel(L('Reference settlement currency','参考结算币种'),true)+'</p><div class="ls-row ls-chips" role="group" aria-labelledby="ls-currency-label">'+D.SETTLE.map(c=>'<button type="button" class="ls-chip" data-act="ls-settle" data-v="'+c[0]+'" aria-pressed="'+settle.includes(c[0])+'">'+CF.market.currency(c[0])+'</button>').join('')+'</div><p class="hint">'+L('For reference only','仅供参考')+'</p></div>';
    const blocked=busy||none||closed||paramFail||!!(back&&D.termRange(back.kind,back).empty);
    return '<div class="ls-form ls-stack"><div class="ls-form-head"><h1 class="page-title">'+(back?L('Resubmit project','修改并重新提交'):L('Create financing project','创建融资项目'))+'</h1></div>'+(back&&back.reviewReason?note(L('Returned: ','审核退回：')+E(txt(back.reviewReason)),'warn'):'')+'<section class="card ls-form-card"><div class="card-b">'+networkField+'<div class="mk-form-col">'+nameField+'</div><div class="mk-form-pair"><div class="mk-form-col">'+typeField+'</div><div class="mk-form-col">'+ratioField+'</div></div>'+termField(cfg||back?kind||back?.kind:null,back)+'<div class="mk-form-col">'+currencies+'</div></div></section>'+err()+'<div class="ls-form-foot"><p class="hint">'+L('Submit for review · No wallet signature or fee','提交审核，无需钱包签名或费用')+'</p><div class="ls-form-actions">'+btn('ls-list',L('Cancel','取消'))+btn('ls-create',L('Submit for review','提交审核'),'',true,blocked)+'</div></div></div>';
  }
  let flowFrames=[],flowOrigin=null,discardLayer=null,publishInitial='',flowRestore=null,payeeId='',payeeStamp='',publishDraft=false;
  const publishSnapshot=()=>JSON.stringify([amount,payeeId]);
  const controlRef=el=>el?.dataset.act?{act:el.dataset.act,v:el.dataset.v}:el?.id?{id:el.id}:null;
  function restoreControl(ref){if(!ref)return;const el=ref.id?document.getElementById(ref.id):document.querySelector('[data-act="'+CSS.escape(ref.act)+'"]'+(ref.v!==undefined?'[data-v="'+CSS.escape(ref.v)+'"]':''));el?.focus({preventScroll:true});}
  function ownLayer(){return !!(S.layer&&l5LayerKeys.includes(S.layer.key));}
  function open(key,type='modal'){
    if(!S.layer){flowOrigin={y:window.scrollY,focus:controlRef(document.activeElement)};flowFrames=[];}
    else if(S.layer.key!==key)flowFrames.push({layer:{...S.layer},top:document.querySelector('#layers .drawer-b, #layers .modal-b')?.scrollTop||0,focus:controlRef(document.activeElement)});
    error='';CF.openLayer(type,key);
  }
  function backStep(){const prev=flowFrames.pop();if(!prev){closeFlow();return;}S.layer=prev.layer;flowRestore=prev;error='';}
  function closeFlow(){const origin=flowOrigin;flowOrigin=null;flowFrames=[];discardLayer=null;reviewReturn=false;clearSelection();CF.closeLayer();setTimeout(()=>{if(origin){window.scrollTo(0,origin.y);restoreControl(origin.focus);}},0);}
  function hasEdits(){return S.layer?.key==='publish'&&publishSnapshot()!==publishInitial||['pledge','release'].includes(S.layer?.key)&&selection.length>0;}
  function requestClose(){if(hasEdits()){discardLayer={layer:{...S.layer},top:document.querySelector('#layers .drawer-b, #layers .modal-b')?.scrollTop||0,focus:controlRef(document.activeElement)};CF.openLayer('modal','discard');}else closeFlow();}
  function locateRecord(id){setTimeout(()=>{const el=document.getElementById(id);el?.scrollIntoView({block:'start'});el?.focus({preventScroll:true});},0);}

  function clearSelection(){if(selection.length)CF.toast(L('Selection cleared.','已清空勾选。'));selection=[];}
  function guarded(p){if(!p||!D.mine(p)){CF.toast(txt(errors.permission));return false;}return true;}
  function openPublish(){const p=project();if(!guarded(p))return;const a=D.actions(p);if(!a.edit&&!a.publish){CF.toast(txt(errors.publishChanged));return;}
    /* 从企业账户登记完回到本次发布：已填金额保留，收款地址重新选。 */
    if(!publishDraft){amount=D.current(p)?String(D.current(p).amount):'';payeeId='';}publishDraft=false;payeeStamp='';publishInitial=publishSnapshot();open('publish');}
  /* 融资收款地址：只列本企业在企业账户登记的 Ethereum 网络数币账户；不设默认，不能手输，信息不完整的列出但不能选。 */
  const EA=()=>CF.EA;
  function payeeAccounts(){return payeeScene==='empty'||!EA()?[]:EA().accounts(D.me(),'crypto').filter(a=>a.chain==='ETH');}
  const payeeSnap=a=>a?{id:a.id,kind:'crypto',chain:a.chain,label:a.label,address:a.address}:null;
  function overBy(p){const d=D.current(p),max=D.numbers(p).free+(d?d.amount:0),n=Number(amount);return /^\d+(\.\d{1,2})?$/.test(String(amount).trim())&&n>max?n-max:0;}
  function overText(p){const d=D.current(p),max=D.numbers(p).free+(d?d.amount:0),o=overBy(p);return o?L('Over the available amount. Available ','超出可融金额：当前可融 ')+usdt(max)+L(', over by ','，超出 ')+usdt(o)+L('.','。'):'';}
  const payeeOption=a=>({icons:a.chain,label:Array.isArray(a.label)?txt(a.label):String(a.label||''),detail:String(a.address||'')});
  function payeeField(p,d){
    const label='<p class="field-label" id="ls-payee-label">'+CF.fieldLabel(L('Financing receiving address','融资收款地址'),!d,!!d)+'</p>';
    if(d){const o=payeeOption(d.payee||{});return '<div class="field">'+label+'<p class="field-static ls-payee-static">'+CF.market.network(o.icons||'ETH').replace(/<span>[^<]*<\/span><\/span>$/,'</span>')+'<span class="ls-payee-text"><b>'+E(o.label)+'</b><span class="mono ls-break">'+E(o.detail)+'</span></span></p></div>';}
    if(payeeScene==='error')return '<div class="field" id="ls-payee-wrap" tabindex="-1">'+label+'<div class="ls-inline-fail" role="alert"><span>'+L('Company accounts are temporarily unavailable.','企业账户暂时无法读取。')+'</span>'+btn('ls-payee-retry',L('Retry','重试'))+'</div></div>';
    const list=payeeAccounts();
    if(!list.length)return '<div class="field" id="ls-payee-wrap" tabindex="-1">'+label+'<div class="ls-inline-fail"><span>'+L('Your company has not added an Ethereum crypto account yet. Add one, then come back; what you entered here is kept.','本企业尚未登记 Ethereum 网络的数币账户。登记后回到本次发布，已填内容保留。')+'</span>'+btn('ls-payee-register',L('Go to company accounts','前往企业账户'))+'</div></div>';
    const miss=a=>EA().missing(a),picked=list.find(a=>a.id===payeeId&&!miss(a).length);
    /* 下拉选项：网络图标、账户备注名与完整钱包地址；选中后不在下方另行展开。 */
    const option=a=>{const m=miss(a),o=payeeOption(a);return '<option value="'+E(a.id)+'" data-icons="'+E(o.icons)+'" data-label="'+E(o.label)+'" data-detail="'+E(o.detail||'—')+'"'+(m.length?' data-reason="'+L('Missing wallet address','缺少数币地址')+'" disabled':'')+(picked?.id===a.id?' selected':'')+'>'+E(o.label)+' · '+E(o.detail)+'</option>';};
    return '<div class="field" id="ls-payee-wrap" tabindex="-1"><label for="ls-payee">'+CF.fieldLabel(L('Financing receiving address','融资收款地址'),true)+'</label><select class="inp" id="ls-payee" aria-required="true" data-icon-select><option value="">'+L('Choose a receiving address','请选择融资收款地址')+'</option>'+list.map(option).join('')+'</select></div>';
  }
  /* 签名：登录钱包确认（不上链、无 gas）→ 平台核验 → 平台执行钱包冻结上链；点击即唤起钱包，不另设确认弹窗。 */
  async function signPublish(){
    if(!contractOk()){CF.render();return;}
    const p=project();if(busy||!guarded(p))return;error='';
    const d=D.current(p),edit=!!d,max=D.numbers(p).free+(d?d.amount:0),n=Number(amount);
    if(!/^\d+(\.\d{1,2})?$/.test(String(amount).trim())||n<=0||n>max){error=txt(errors.amount)+' '+L('Available: ','可融金额：')+usdt(max)+(n>max?L(' · Excess: ',' · 超出差额：')+usdt(n-max):'');refocus='ls-amount';CF.render();return;}
    let payee=null;
    if(!edit){
      if(payeeScene==='error'){error=L('Company accounts are temporarily unavailable. Retry first.','企业账户暂时无法读取，请先重试。');CF.render();return;}
      const a=payeeAccounts().find(x=>x.id===payeeId&&!EA().missing(x).length);
      if(!a){error=txt(errors.payee);refocus='ls-payee';CF.render();return;}
      if(payeeScene==='changed'){payeeId='';payeeScene='ready';error=L('The selected account has changed. Choose the receiving address again.','所选账户已变更，请重新选择融资收款地址。');refocus='ls-payee';CF.render();return;}
      payee=payeeSnap(a);
    }
    busy=true;CF.render();await new Promise(r=>setTimeout(r,600));
    try{
      if(submitFail)throw Error('signSkipped');
      D.publishStart(p,n,edit,payee,CF.portalAccount?.().walletAddress||'');
      closeFlow();pages.demands=1;locateRecord('ls-applications');
      CF.toast(L('Signed. The platform is freezing the pledge value; the request is published once the freeze is on chain.','已签名，平台正在执行冻结；冻结上链成功即'+(edit?'改额生效。':'发布成功。')));
      setTimeout(()=>{if(freezeOutcome!=='wait'&&D.freezeResult(p,freezeOutcome))CF.render();},2500);
    }catch(ex){error=ex.message==='signSkipped'?(edit?L('Signature was not completed. The amount and freeze are unchanged.','签名未完成，本轮金额与冻结保持不变。'):L('Signature was not completed. Nothing was published and nothing was sent on chain.','签名未完成，本次未发布，未发生链上操作。')):txt(errors[ex.message]||['The action could not be completed. Please retry.','操作未完成，请重试。']);}
    finally{busy=false;CF.render();}
  }
  /* 撤下：钱包签名（质押时使用的地址）→ 平台核验 → 平台执行钱包解冻；处理中暂停报价，失败恢复待报价。 */
  async function signWithdraw(){
    if(!contractOk()){CF.render();return;}
    const p=project();if(busy||!guarded(p))return;error='';
    busy=true;CF.render();await new Promise(r=>setTimeout(r,600));
    try{
      if(submitFail)throw Error('signSkipped');
      const signer=withdrawWallet==='other'?(CF.portalAccount?.().walletAddress||D.LOGIN_WALLET):D.pledgeSigners(p)[0];
      D.withdrawStart(p,signer);closeFlow();locateRecord('ls-applications');
      CF.toast(L('Signed. The platform is releasing the freeze; the request is withdrawn once it is on chain.','已签名，平台正在链上解除冻结；解冻成功即撤下成功。'));
      setTimeout(()=>{if(freezeOutcome!=='wait'&&D.withdrawResult(p,freezeOutcome))CF.render();},2500);
    }catch(ex){error=ex.message==='signSkipped'?L('Signature was not completed. The request was not withdrawn.','签名未完成，本轮未撤下。'):txt(errors[ex.message]||['The action could not be completed. Please retry.','操作未完成，请重试。']);}
    finally{busy=false;CF.render();}
  }
  async function createProject(){if(busy)return;error='';
    const cfg=D.combo(kind);
    if(!name.trim()||[...name.trim()].length>60){error=txt(errors.name);refocus='ls-name';CF.render();return;}
    if(!kind||!cfg){error=txt(errors.kind);refocus='ls-kind';CF.render();return;}
    const r=Number(rate);
    if(!/^\d+(\.\d{1,2})?$/.test(rate.trim())||!(r>0&&r<=cfg.maxRate*100)){error=L('Enter a pledge rate above 0 and no more than '+(cfg.maxRate*100)+'%, with at most 2 decimal places.','请输入大于 0、不超过 '+(cfg.maxRate*100)+'% 且最多两位小数的质押率。');refocus='ls-rate';CF.render();return;}
    const range=D.termRange(kind,editing?D.project(editing):null);
    if(range.none){error=txt(errors.termCap);refocus='ls-expiry';CF.render();return;}
    if(range.empty){error=L('No expiry date can be selected any more. Create a new project instead.','已没有可选的到期日，请另建项目。');CF.render();return;}
    if(!expiry||expiry<range.min||expiry>range.max){error=L('Choose an expiry date from '+day(range.min)+' to '+day(range.max)+' (UTC).','请选择 '+day(range.min)+' 至 '+day(range.max)+'（UTC）之间的到期日。');refocus='ls-expiry';CF.render();return;}
    if(!settle.length){error=L('Choose at least one reference settlement currency.','请至少选择一种参考结算币种。');CF.render();return;}
    busy=true;CF.render();await new Promise(x=>setTimeout(x,350));
    try{
      const p=D.createProject({name,kind,rate,expiry,settle},editing?D.project(editing):null);
      name='';kind='';rate='';expiry='';settle=[];editing=null;goto(p.id);
      CF.toast(L('Submitted for review.','已提交审核。'));
    }catch(ex){showError(ex);}finally{busy=false;CF.render();}}
  function openPledge(){const p=project();if(!guarded(p))return;if(!D.actions(p).pledge){CF.toast(txt(reasons.closed));return;}selection=[];feeQuote=[];confirmationChanges=[];error='';step=1;skipApprove=false;open('pledge');}
  function openRelease(){const p=project();if(!guarded(p))return;if(!D.actions(p).withdraw){CF.toast(L('Current withdrawable limit: ','当前可撤回上限：')+usd(D.numbers(p).withdraw));return;}selection=[];feeQuote=feeSnapshot();confirmationChanges=[];operation='release';pages.select=1;step=1;open('release');}
  /* 质押办理：勾选与签名同一步。顶部告知随勾选即时更新，签名前一直可见。 */
  /* 可质押份额按持有地址分组；一次签名只能包含同一持有地址的份额。 */
  function pledgeCandidates(p){return D.tokens.filter(t=>D.selectable(t,p)).sort((a,b)=>D.holderOf(a).localeCompare(D.holderOf(b))||b.value-a.value||a.id.localeCompare(b.id));}
  const signAddress=()=>selection.length?D.holderOf(D.token(selection[0])):'';
  /* 签名条与主动作同处底部、随勾选即时更新：已选份数与份额价值合计、一个预估 gas 合计（含尚需完成的授权）、一句后果说明。 */
  function approvalTodo(p){return D.approvalNeeds(p,selection).filter(x=>!x.reusable&&!x.blocked&&x.record?.state!=='processing');}
  /* 分步办理：每一步只放本步需要的信息。选择步给已选份数与份额价值合计；签名步给本步预估 gas 与一句后果说明。 */
  const STEPS={pledge:[['Select tokens','选择代币'],['Approve','授权签名'],['Sign transaction','交易签名']],release:[['Select tokens','选择代币'],['Sign','钱包签名']]};
  function stepper(key){return '<ol class="ls-steps" aria-label="'+L('Steps','办理步骤')+'">'+STEPS[key].map((x,i)=>'<li'+(i+1===step?' aria-current="step"':'')+(i+1<step?' class="done"':'')+'><span class="ls-step-n">'+(i+1)+'</span>'+txt(x)+'</li>').join('')+'</ol>';}
  function chosenSum(){const chosen=selection.map(D.token).filter(Boolean),total=chosen.reduce((v,t)=>v+t.value,0);return '<span>'+L('Selected','已选')+' <b class="mono">'+chosen.length+'</b>'+L(chosen.length===1?' share':' shares',' 份')+'</span><span>'+L('Share value','份额价值合计')+' <b class="mono">'+usd(total)+'</b></span>';}
  /* USD 价值只供核对；授权范围不使用所选数量或价值作为上限。 */
  function pledgeSignFacts(p,approval=false){
    const total=selection.map(D.token).filter(Boolean).reduce((v,t)=>v+t.value,0);
    return '<dl class="ls-signing-facts">'+(approval?'<div class="ls-signing-value"><dt>'+L('Total value of selected shares','所选份额价值合计')+'<span class="ls-signing-caption">'+L('For review only','仅供核对')+'</span></dt><dd class="mono">'+usd(total)+'</dd></div>':'')+'<div class="ls-signing-contract"><dt>'+L('Holding address · signer','持有地址 · 签名地址')+'</dt><dd>'+CF.addrFull(signAddress(),L('Copy holding address','复制持有地址'))+'</dd></div>'+signContract(p)+'</dl>';
  }
  function stepBar(sum,gas,note,extra){return '<div class="ls-sign-bar" role="status" aria-live="polite"><p class="ls-sign-sum">'+(sum||'')+(gas?'<span>'+L('Estimated gas','预估 gas')+' <b class="mono">'+gas+'</b></span>':'')+'</p>'+(note?'<p class="ls-sign-note">'+note+'</p>':'')+(extra||'')+'</div>';}
  function txGas(){const gas={};selection.map(D.token).filter(Boolean).forEach(t=>{const f=D.quoteFee(t.id);gas[f.currency]=(gas[f.currency]||0)+f.amount;});return Object.entries(gas).map(([c,n])=>Number(n).toFixed(6)+' '+E(c)).join(' / ')||'—';}
  const approveGas=p=>(approvalTodo(p).length*D.APPROVE_FEE).toFixed(6)+' ETH';
  /* 授权画面展示每个发行合约的全量范围；已授权时沿用，不新增授权 gas。 */
  function approvalBlock(p){
    const needs=D.approvalNeeds(p,selection),next=needs.find(x=>!x.reusable&&!x.blocked&&x.record?.state!=='processing');
    const state=x=>x.blocked?CF.tag('warn',x.blocked==='revoking'?L('Revoking','撤销处理中'):L('Pledge processing','质押处理中')):x.reusable?CF.tag('ok',L('Approved · reuse','已授权 · 沿用')):!x.record?CF.tag('',L('Approval required','待授权')):x.record.state==='processing'?CF.tag('warn',L('Processing','授权处理中'))+small(waitText(x.record.at)):CF.tag('danger',L('Failed','授权失败'))+small(gasText(x.record));
    const reason=x=>x.blocked?L('Wait for the current on-chain result before continuing.','请等待当前链上结果后继续。'):x.prior?.revoked||x.prior?.revoke?.state==='success'?L('Revoked. A new full approval is required.','原授权已撤销，须重新全量授权。'):x.reusable?L('No new approval transaction or approval gas.','无需再次授权，不新增授权 gas。'):'';
    return '<p class="ls-sign-purpose">'+L('This signature gives the pledge contract above full approval for all tokens in every slot of the issuing contract below, held at this address, including tokens added or received later. It remains valid until revoked in My console > Approvals. Approval does not transfer tokens. This is an on-chain transaction: your company pays gas, gas incurred on failure is not refunded, and it is unrelated to sign-in.','本次签名：用本持有地址全量授权上述质押合约调取下列发行合约下各资产槽位的全部代币，包含之后新增或收到的代币，持续有效至在我的控制台「链上授权」中撤销。授权本身不转移代币。这是一笔链上交易，gas 由本企业承担，失败已产生的不退；与登录无关。')+'</p><ul class="ls-approval-list">'+needs.map(x=>'<li'+(x===next?' class="is-next"':'')+'><div class="ls-approval-who"><span class="muted">'+(x===next?L('Approving now · issuing contract','本次授权 · 代币发行合约'):L('Issuing contract','代币发行合约'))+'</span>'+CF.addrFull(x.issuer,L('Copy issuing contract','复制代币发行合约'))+'<span class="ls-approval-scope"><span>'+L('Approval scope','授权范围')+'</span><b>'+L('Full approval','全量授权')+'</b></span>'+(reason(x)?'<span class="ls-approval-reason">'+reason(x)+'</span>':'')+'</div><span class="ls-approval-state">'+state(x)+(x.record?.tx?hashChip(x.record.tx):'')+'</span></li>').join('')+'</ul>';
  }
  function pledgePicker(p){
    const list=pledgeCandidates(p);
    if(!list.length)return CF.empty(L('No tokens available to pledge','暂无可质押的代币'),'');
    const addr=signAddress()||D.holderOf(list[0]),group=list.filter(t=>D.holderOf(t)===addr),full=selection.length>=D.BATCH_MAX,all=group.length>0&&group.slice(0,D.BATCH_MAX).every(t=>selection.includes(t.id));
    return '<div class="tablewrap"><table class="tbl ls-pick"><thead><tr><th scope="col" class="ls-pick-check"><label class="ls-check"><input type="checkbox" data-token-all="1"'+(all?' checked':'')+(busy?' disabled':'')+' aria-label="'+L('Select all shares at this address','全选本地址的份额')+'"></label></th><th scope="col">'+L('Token','代币')+'</th><th scope="col">'+L('Holding address','持有地址')+'</th><th scope="col" class="num">'+L('Holding quantity','持有数量')+'</th><th scope="col" class="num">'+L('Share value','份额价值')+'</th></tr></thead><tbody>'
      +list.map(t=>{const on=selection.includes(t.id),other=!!signAddress()&&D.holderOf(t)!==signAddress(),cap=!on&&!other&&full,off=other||cap||busy;return '<tr class="ls-pick-row'+(on?' on':'')+(other||cap?' held':'')+'"><td class="ls-pick-check"><label class="ls-check"><input type="checkbox" data-token="'+E(t.id)+'"'+(on?' checked':'')+(off?' disabled':'')+' aria-label="'+L('Select ','选择 ')+E(D.tokenNo(t))+' · '+E(D.holderOf(t))+'"></label></td><td><button type="button" class="ls-pick-detail" data-act="ls-token-detail" data-v="'+E(t.id)+'" aria-label="'+L('Token details: ','代币详情：')+E(D.tokenNo(t))+'"><span class="mono">'+E(D.tokenNo(t))+'</span></button></td><td>'+CF.addrCopy(D.holderOf(t),L('Copy holding address','复制持有地址'))+''+(other?'<span class="cell-sub">'+L('Another address · sign separately','其他地址 · 需另行签名')+'</span>':cap?'<span class="cell-sub">'+L(D.BATCH_MAX+' per transaction · sign the rest separately','单次最多 '+D.BATCH_MAX+' 份 · 其余另行发起')+'</span>':'')+'</td><td class="num">'+qty(t)+'</td><td class="num">'+usd(t.value)+'</td></tr>';}).join('')
      +'</tbody></table></div>';
  }
  function walletBlocked(){
    if(executionGate!=='unavailable'&&executionGate!=='nogas')return false;
    error=executionGate==='unavailable'?L('The wallet is unavailable. Nothing was sent on chain and no gas was incurred; your tokens remain available.','钱包当前不可用，本次未发生链上操作、未产生 gas，代币仍可质押。'):L('Insufficient balance for gas. Nothing was sent on chain and no gas was incurred.','gas 余额不足，本次未发生链上操作、未产生 gas。');
    CF.render();return true;
  }
  /* 授权：每次点击唤起一次钱包，对一个尚未授权的代币发行合约签名；钱包内的确认即最终确认。授权结果不发站内信。 */
  async function signApproval(){
    if(!contractOk()){CF.render();return;}
    const p=project();if(busy||!selection.length||!guarded(p))return;error='';
    if(walletBlocked())return;
    if(executionGate==='recheck'){D.token(selection.at(-1)).valid=false;executionGate='normal';}
    if(executionGate==='feeChange'){D.token(selection.at(-1)).feeEstimate=0.0006;executionGate='normal';}
    if(!validateDeposit()){CF.render();return;}
    const next=approvalTodo(p)[0];if(!next){CF.render();return;}
    busy=true;CF.render();await new Promise(r=>setTimeout(r,600));
    try{
      if(submitFail)throw Error('approvalSkipped');
      const rec=D.approve(p,next.holder,next.issuer);
      setTimeout(()=>{if(approvalOutcome!=='wait'){D.approvalResult(rec,approvalOutcome);CF.render();}},1500);
    }catch(ex){error=ex.message==='approvalSkipped'?L('Approval was not signed. Nothing was sent on chain and no gas was incurred.','未完成授权签名，本次未授权，未发生链上操作、未产生 gas。'):txt(errors[ex.message]||['The action could not be completed. Please retry.','操作未完成，请重试。']);}
    finally{busy=false;CF.render();}
  }
  async function signPledge(){
    if(!contractOk()){CF.render();return;}
    const p=project();if(busy||!selection.length||!guarded(p))return;error='';
    if(walletBlocked())return;
    if(executionGate==='recheck'){D.token(selection.at(-1)).valid=false;executionGate='normal';}
    if(executionGate==='feeChange'){D.token(selection.at(-1)).feeEstimate=0.0006;executionGate='normal';}
    if(!validateDeposit()){if(!selection.length)step=1;CF.render();return;}
    if(!D.approvalsReady(p,selection)){step=2;error=txt(errors.approvalRequired);CF.render();return;}
    busy=true;CF.render();await new Promise(r=>setTimeout(r,600));
    try{if(submitFail)throw Error('submitFailed');D.execute(p,'deposit',selection);selection=[];feeQuote=[];confirmationChanges=[];flowFrames=[];CF.closeLayer();pages.tokens=1;
      setTimeout(()=>{const list=document.getElementById('ls-pledged-tokens');list?.scrollIntoView({block:'start',behavior:'smooth'});list?.focus({preventScroll:true});},0);
      CF.toast(L('Signed and sent. The pledge succeeds and counts toward the eligible pledge amount once it is on chain.','已签名发起质押，上链成功即质押成功并计入有效质押额。'));}
    catch(ex){error=ex.message==='submitFailed'?L('Signature was not completed. Nothing was sent on chain and no gas was incurred.','签名未完成，本次未发生链上操作、未产生 gas。'):txt(errors[ex.message]||['The action could not be completed. Please retry.','操作未完成，请重试。']);}
    finally{busy=false;CF.render();}
  }
  /* Release uses one selection/signing surface, matching the pledge contract. */
  /* 质押水位：有效质押额低于项目融资余额 + 项目在途金额时，合约内的代币（有效抵押物与已失效）一律不能转出；已释放待提取照常可提取。 */
  const waterHeld=(p,t)=>D.waterLocked(p)&&t.pledge==='pledged';
  function releaseCandidates(p){return D.tokens.filter(t=>t.owner===p.owner&&!t.frozen&&!t.pending&&(t.pool===p.id&&t.pledge==='pledged'||t.releasedFrom===p.id&&t.pledge==='released')).sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id));}
  function releaseValue(p){return selection.map(D.token).filter(t=>t&&t.pledge==='pledged'&&t.valid).reduce((v,t)=>v+t.value,0);}
  /* 弹窗顶部只放与勾选无关、且适用时才出现的说明：频繁操作、质押水位（说明一次）。 */
  function releaseNotes(p){
    const held=D.waterLocked(p)&&releaseCandidates(p).some(t=>waterHeld(p,t));
    return frequentNotice(p)+(held?'<p class="ls-pick-note" role="note">'+L('The pledge water level is unsafe, so tokens in the pledge contract cannot be transferred out for now and are greyed out below.','质押水位不安全，合约内的代币暂不能转出，下方已置灰。')+'</p>':'');
  }
  /* 拟撤回有效抵押物价值与可撤回上限实时对照；超出时同时给出差额与两条出路。 */
  function releaseLimit(p){
    const chosen=releaseValue(p),limit=D.numbers(p).withdraw,over=Math.max(0,chosen-limit);
    return '<p class="ls-release-limit">'+L('Selected eligible collateral: ','拟撤回有效抵押物价值：')+'<b class="mono">'+usd(chosen)+'</b> · '+L('Withdrawable limit: ','可撤回上限：')+'<b class="mono">'+usd(limit)+'</b>'+(over?' · '+L('Over by: ','超出差额：')+'<b class="mono">'+usd(over)+'</b>':'')+'</p>'
      +(over?'<p class="ls-release-over" role="alert">'+E(txt(errors.withdrawLimit))+'</p>':'');
  }
  /* 24 小时内本企业发起超过 5 次链上提交：只提示 gas 较多，不阻断。 */
  function frequentNotice(p){const recent=new Set(D.executions.filter(e=>D.project(e.project)?.owner===p.owner&&D.now()-Date.parse(e.at)<86400000).map(e=>e.batch||e.id)).size;return recent>5?'<p class="ls-pick-note">'+L('Your company has made '+recent+' on-chain submissions in the last 24 hours. Frequent operations cost more gas; consider selecting tokens together.','本企业 24 小时内已发起 '+recent+' 次链上提交，频繁操作会产生较多 gas，建议合并勾选后一次办理。')+'</p>':'';}
  function releasePicker(p){
    const list=releaseCandidates(p);if(!list.length)return CF.empty(L('No tokens available to release or collect','暂无可解除或提取的代币'),'');
    const open=list.filter(t=>!waterHeld(p,t)),addr=signAddress()||(open[0]?D.holderOf(open[0]):''),group=open.filter(t=>D.holderOf(t)===addr),full=selection.length>=D.BATCH_MAX,all=group.length>0&&group.slice(0,D.BATCH_MAX).every(t=>selection.includes(t.id));
    const rows=[...list].sort((a,b)=>D.holderOf(a).localeCompare(D.holderOf(b))||waterHeld(p,a)-waterHeld(p,b));
    return '<div class="tablewrap"><table class="tbl ls-pick ls-release-pick"><thead><tr><th scope="col" class="ls-pick-check"><label class="ls-check"><input type="checkbox" data-release-all="1"'+(all?' checked':'')+(busy?' disabled':'')+' aria-label="'+L('Select all shares at this address','全选本地址的份额')+'"></label></th><th scope="col">'+L('Token','代币')+'</th><th scope="col">'+L('Original holding address','原持有地址')+'</th><th scope="col" class="num">'+L('Pledged quantity','质押数量')+'</th><th scope="col" class="num">'+L('Share value','份额价值')+'</th><th scope="col">'+L('Current status','当前状态')+'</th></tr></thead><tbody>'
      +rows.map(t=>{const on=selection.includes(t.id),state=tokenState(p,t),held=waterHeld(p,t),other=!held&&!!signAddress()&&D.holderOf(t)!==signAddress(),cap=!on&&!held&&!other&&full;return '<tr class="ls-pick-row'+(on?' on':'')+(held||other||cap?' held':'')+'"><td class="ls-pick-check"><label class="ls-check"><input type="checkbox" data-token="'+E(t.id)+'"'+(on?' checked':'')+(busy||held||other||cap?' disabled':'')+' aria-label="'+L('Select ','选择 ')+E(D.tokenNo(t))+' · '+E(D.holderOf(t))+'"></label></td><td><span class="ls-token-id">'+hexMark(tokenTones[state]||'accent')+'<span class="mono">'+E(D.tokenNo(t))+'</span></span></td><td>'+CF.addrCopy(D.holderOf(t),L('Copy holding address','复制持有地址'))+''+(other?'<span class="cell-sub">'+L('Another address · sign separately','其他地址 · 需另行签名')+'</span>':cap?'<span class="cell-sub">'+L(D.BATCH_MAX+' per transaction · sign the rest separately','单次最多 '+D.BATCH_MAX+' 份 · 其余另行发起')+'</span>':'')+'</td><td class="num">'+qty(t)+'</td><td class="num">'+usd(t.value)+'</td><td>'+E(txt(tokenNames[state]))+'</td></tr>';}).join('')+'</tbody></table></div>';
  }
  function validateRelease(p){
    const candidates=new Set(releaseCandidates(p).filter(t=>!waterHeld(p,t)).map(t=>t.id)),changes=[];
    selection.forEach(id=>{const old=feeQuote.find(f=>f.id===id);if(!candidates.has(id)){changes.push(D.tokenNo(D.token(id))+' · '+L('No longer available for this operation.','已不可办理本次操作。'));return;}const fee=D.quoteFee(id);if(!old||old.amount!==fee.amount||old.currency!==fee.currency)changes.push(D.tokenNo(D.token(id))+' · '+L('Estimated gas changed.','预估 gas 已更新。'));});
    if(changes.length){selection=selection.filter(id=>candidates.has(id));feeQuote=feeSnapshot();confirmationChanges=changes;error='';return false;}
    if(releaseValue(p)>D.numbers(p).withdraw){error=txt(errors.withdrawLimit);return false;}
    return selection.length>0&&new Set(selection).size===selection.length;
  }
  async function signRelease(){
    if(!contractOk()){CF.render();return;}
    const p=project();if(busy||!selection.length||!guarded(p))return;error='';
    if(executionGate==='unavailable'||executionGate==='nogas'){error=executionGate==='unavailable'?L('The wallet is unavailable. Nothing was sent and no gas was incurred.','钱包当前不可用，本次未发起、未产生 gas。'):L('Insufficient balance for gas. Nothing was sent and no gas was incurred.','gas 余额不足，本次未发起、未产生 gas。');CF.render();return;}
    if(executionGate==='recheck'){D.token(selection.at(-1)).frozen=true;executionGate='normal';}
    if(executionGate==='feeChange'){D.token(selection.at(-1)).feeEstimate=0.0006;executionGate='normal';}
    if(!validateRelease(p)){CF.render();return;}
    busy=true;CF.render();await new Promise(resolve=>setTimeout(resolve,600));
    try{
      if(submitFail)throw Error('signatureFailed');
      if(!guarded(p)||!validateRelease(p))return;
      D.execute(p,'release',selection);selection=[];feeQuote=[];confirmationChanges=[];flowFrames=[];closeFlow();pages.tokens=1;tokenView='list';locateRecord('ls-pledged-tokens');
      CF.toast(L('Signed and sent. Await the per-share on-chain results.','已签名发起，请等待逐份链上结果。'));
    }catch(ex){error=ex.message==='signatureFailed'?L('Wallet signature was not completed. Nothing was sent and no gas was incurred; your selection is retained.','钱包签名未完成，本次未发起、未产生 gas；已保留勾选。'):txt(errors[ex.message]||['The operation could not be started. Please retry.','本次未能发起，请重试。']);}
    finally{busy=false;CF.render();}
  }
  const layers={
    discard:()=>({title:L('Discard unsaved changes?','放弃尚未提交的内容？'),html:note(L('Your changes have not been submitted.','当前填写内容尚未提交。'),'warn'),foot:btn('ls-continue-edit',L('Continue editing','继续编辑'))+btn('ls-discard',L('Discard and close','放弃并关闭'),'',true)}),
    tokenHistory:()=>({title:L('Token details','代币详情')+' · '+(D.tokenNo(D.token(historyToken))||historyToken),html:'<div class="ls-medium ls-stack ls-token-detail">'+tokenDetail(historyToken)+err()+'</div>',foot:flowFrames.length?btn('ls-back',L('Back to selection','返回选择')):btn('closelayer',L('Close','关闭'))}),
    pledgeNotifications:()=>({title:L('Pledge notification preview','质押通知预览'),html:'<div class="ls-wide ls-stack">'+(D.mine(project())?eventHistory(project()).replace('<details ','<details open '):publicMissing())+'</div>',foot:btn('closelayer',L('Close','关闭'))}),
    copy:data=>({title:L('Copy manually','手动复制'),html:'<p>'+L('Automatic copy is unavailable. Select and copy the value below.','自动复制不可用，请选中下方内容手动复制。')+'</p>'+CF.readOnlyBadge()+'<textarea class="inp ls-raw" readonly aria-label="Hash">'+E(data)+'</textarea>',foot:btn('closelayer',L('Close','关闭'))}),
    pledge:()=>{const p=project(),changes=confirmationChanges.length?note(L('Nothing was sent. These tokens changed and were removed from your selection:','本次未发起。以下代币资格已变化，已移出选择：')+'<ul>'+confirmationChanges.map(c=>'<li>'+E(c)+'</li>').join('')+'</ul>','warn'):'',back=btn('ls-step-back',L('Back','上一步'),'',false,busy),cancel=btn('closelayer',L('Cancel','取消'),'',false,busy);
      const head=stepper('pledge');
      if(step===1)return {title:pledgeLabel(p),html:'<div class="ls-wide ls-stack ls-pledge">'+head+changes+pledgePicker(p)+err()+'</div>',foot:stepBar(chosenSum())+cancel+btn('ls-step-next',L('Next','下一步'),'',true,!selection.length)};
      if(step===2){const todo=approvalTodo(p),waiting=D.approvalNeeds(p,selection).some(x=>x.blocked||x.record?.state==='processing');
        const main=todo.length?btn('ls-approve',busy?L('Waiting for wallet signature…','等待钱包签名…'):L('Sign approval','签名授权')+(todo.length>1?L(' · '+todo.length+' left',' · 还需 '+todo.length+' 次'):''),'',true,busy||waiting||!contractOk()):btn('ls-step-next',L('Next','下一步'),'',true,waiting);
        return {title:pledgeLabel(p),html:'<div class="ls-medium ls-stack ls-pledge">'+head+pledgeSignFacts(p,true)+approvalBlock(p)+err()+'</div>',foot:stepBar('',todo.length?approveGas(p):'')+back+main};}
      return {title:pledgeLabel(p),html:'<div class="ls-medium ls-stack ls-pledge">'+head+'<div class="ls-signing-review"><p class="ls-step-summary">'+chosenSum()+'</p>'+pledgeSignFacts(p)+'</div>'+note(L('Reusing full approval for the selected issuing contracts. It covers all slots and tokens added or received later, remains valid until revoked, and incurs no new approval gas.','沿用所选发行合约的全量授权，覆盖各资产槽位及之后新增或收到的代币，持续有效至撤销，不新增授权 gas。'))+'<p class="ls-sign-purpose">'+L('Signing sends one transaction that moves only the selected shares from this holding address into the pledge contract above. Full approval does not pledge all your tokens. The pledge counts toward the eligible amount only after on-chain success; the approval remains active. This signature is unrelated to sign-in.','本次签名发起一笔交易，仅将所选份额从本持有地址转入上述质押合约；全量授权不会自动质押全部代币。上链成功才计入有效质押额，授权仍为已授权。与登录无关。')+'</p>'+changes+err()+'</div>',
        foot:stepBar('',txGas(),L('Gas is paid by your company and is not refunded on failure.','gas 由本企业承担，失败已产生的不退。'))+back+btn('ls-sign-pledge',busy?L('Waiting for wallet signature…','等待钱包签名…'):L('Sign and pledge','签名并发起质押'),'',true,busy||!selection.length||!contractOk()||!D.approvalsReady(p,selection))};},
    /* 发布 / 改额只放需求金额与融资收款地址；金额超出可融金额时才提示可融金额与差额。 */
    publish:()=>{const p=project(),d=D.current(p);
      return {title:d?L('Edit financing amount','修改融资需求金额'):L('Publish financing request','发布融资需求'),html:'<div class="ls-medium ls-stack ls-publish">'+field('ls-amount','Financing request (USDT) *','融资需求金额（USDT）*',amount,'text','inputmode="decimal" aria-describedby="ls-amount-over ls-amount-error" aria-invalid="'+!!(error||overBy(p))+'"')+'<p class="ls-amount-over" id="ls-amount-over" role="status">'+overText(p)+'</p>'+payeeField(p,d)+'<div id="ls-amount-error">'+err()+'</div>'+signCheck(p,d?L('Sign with your signed-in address to confirm the new amount. The platform wallet then adjusts this round\'s freeze in the pledge contract above; the change takes effect once the freeze is on chain. The signature itself is not on chain and costs nothing.','用登录地址签名确认新金额；平台执行钱包随即在上述质押合约中调整本轮冻结，冻结上链成功即改额生效。签名本身不上链、不产生费用。'):L('Sign with your signed-in address to confirm the amount and receiving address. The platform wallet then freezes this round\'s pledge value in the pledge contract above; the request is published once the freeze is on chain. The signature itself is not on chain and costs nothing.','用登录地址签名确认本轮金额与融资收款地址；平台执行钱包随即在上述质押合约中冻结本轮质押价值，冻结上链成功即发布成功。签名本身不上链、不产生费用。'))+'</div>',
        foot:btn('closelayer',L('Cancel','取消'),'',false,busy)+btn('ls-publish-confirm',busy?L('Waiting for wallet signature…','等待钱包签名…'):d?L('Sign and update','签名并修改'):L('Sign and publish','签名并发布'),'',true,busy||overBy(p)>0||!contractOk())};},
    release:()=>{const p=project(),title=D.terminal(p)?L('Collect released tokens','提取已释放代币'):L('Release collateral','解除质押'),changes=confirmationChanges.length?note(L('Nothing was sent. Review the changes, then sign again:','本次未发起。请核对以下变化，再次签名：')+'<ul>'+confirmationChanges.map(c=>'<li>'+E(c)+'</li>').join('')+'</ul>','warn'):'',over=releaseValue(p)>D.numbers(p).withdraw;
      if(step===1)return {title,html:'<div class="ls-wide ls-stack ls-release">'+stepper('release')+releaseNotes(p)+changes+releasePicker(p)+(!D.terminal(p)&&releaseValue(p)>0?releaseLimit(p):'')+err()+'</div>',foot:stepBar(chosenSum())+btn('closelayer',L('Cancel','取消'),'',false,busy)+btn('ls-step-next',L('Next','下一步'),'',true,!selection.length||over)};
      return {title,html:'<div class="ls-medium ls-stack ls-release">'+stepper('release')+'<p class="ls-step-summary">'+chosenSum()+'</p>'+signCheck(p,L('Sign with the original holding address to send a transaction that moves the selected tokens from the pledge contract above back to that address. Gas is paid by your company and is not refunded on failure. It is unrelated to your sign-in.','用原持有地址签名发起交易，从上述质押合约把所选代币转回质押前的原持有地址；gas 由本企业承担、失败不退，与登录无关。'))+changes+err()+'</div>',
        foot:stepBar('',txGas())+btn('ls-step-back',L('Back','上一步'),'',false,busy)+btn('ls-sign-release',busy?L('Waiting for wallet signature…','等待钱包签名…'):D.terminal(p)?L('Sign and collect','签名并提取'):L('Sign and release','签名并解除质押'),'',true,busy||!selection.length||over||!contractOk())};},
    close:()=>{const p=project(),a=D.actions(p);return {title:L('Close project','关闭项目'),html:'<div class="ls-medium">'+(p.deploying?note(txt(errors.deploying),'warn'):a.canClose?note(CF.L8?.available(p).length?L('Closing the project triggers collateral release. Check the confirmed result before collecting tokens.','关闭项目后触发质押释放，请以确认结果为准办理提取。'):L('The project will close and its collateral will be released without fees. Tokens remain in the contract until you collect them; collection incurs blockchain fees.','关闭后即时解除质押占用，不产生费用。代币仍在合约内，需自行提取；提取将产生链上费用。'),'warn'):note(txt(errors.cannotClose)+'<ul class="ls-unfinished">'+D.unfinished(p).map(k=>'<li>'+txt(unfinishedNames[k])+'</li>').join('')+'</ul>','danger'))+err()+'</div>',foot:btn('closelayer',L('Cancel','取消'))+btn('ls-close-confirm',L('Confirm close','确认关闭'),'',true,!a.canClose)};},
    /* 撤下要执行链上解冻：用质押时签名的地址签名，平台执行钱包解冻；不收取费用。 */
    endDemand:()=>{const p=project();return {title:L('Withdraw financing request','撤下融资需求'),html:'<div class="ls-medium ls-stack ls-withdraw">'+signCheck(p,L('Sign with an address you used for pledging to confirm withdrawing this round. The platform wallet then releases this round\'s freeze in the pledge contract above; the request is withdrawn once that is on chain and it stops accepting quotes. The signature is not on chain, costs nothing and is unrelated to your sign-in.','用质押时签名的地址确认撤下本轮；平台执行钱包随即在上述质押合约中解除本轮冻结，解冻上链成功即撤下成功、不再接受报价。签名本身不上链、不产生费用，与登录无关。'))+err()+'</div>',foot:btn('closelayer',L('Cancel','取消'),'',false,busy)+btn('ls-end-confirm',busy?L('Waiting for wallet signature…','等待钱包签名…'):L('Sign and withdraw','签名并撤下'),'',true,busy||!contractOk())};},
    handoff:data=>({title:L('Continue to the next step','继续办理'),html:'<p>'+L('This action continues in the '+({quote:'quotation',funding:'funding',repay:'repayment',console:'my console'}[data]||'related')+' module.','此操作由'+({quote:'融资报价',funding:'融资放款',repay:'还款',console:'我的控制台'}[data]||'相关')+'模块承接。')+'</p>',foot:btn('closelayer',L('Return','返回'))})
  };
  const l5LayerKeys=Object.keys(layers);
  l5LayerKeys.forEach(key=>{const render=layers[key];layers[key]=data=>{const body=render(data);return {...body,title:body.title+(project()?' · '+project().id:''),html:'<div class="ls-flow">'+body.html+'</div>',foot:(flowFrames.length&&key!=='discard'&&!['application','tokenHistory'].includes(key)?btn('ls-back',L('Back','返回')):'')+(body.foot||'')};};});
  function footer(){document.getElementById('foot').innerHTML='<div class="ft-in vw-foot"><p class="ft-mark">'+(CF.Vena?CF.Vena.wordmark()+' · '+CF.Vena.slogan():'Vena WAVE')+'</p><p class="ft-tag">'+L('Cross-border receivables financing on tokenised assets.','基于代币化资产的跨境应收账款融资。')+'</p><nav class="ft-links vw-foot-links">'+['Terms','Privacy','Risk disclosure','Contact'].map((t,i)=>'<a href="#" data-act="ls-handoff">'+L(t,['服务协议','隐私声明','风险揭示','联系我们'][i])+'</a>').join('')+'</nav><div class="ft-meta"><span>'+L('Demonstration data — no real companies, amounts or transactions','演示数据 —— 非真实企业、金额或链上交易')+'</span><span>'+E(S.tz||'UTC')+'</span></div></div>';}
  function tools(){if(!S.demo||revKey())return;const el=document.getElementById('demoPanel');if(el.querySelector('.ls-review,.cq-guide'))return;const end=el.querySelector('.grp');if(end)end.remove();let box=document.createElement('div');box.className='ls-review';box.innerHTML=select('ls-demo-record','Project record list','项目清单',[['tokens','Pledged tokens','质押代币'],['applications','Applications','融资申请'],['repayments','Repayments','还款信息']],'tokens')+select('ls-demo-record-state','List loading state','清单读取状态',[['default','Default','正常'],['loading','Loading','加载中'],['error','Failed','读取失败']],'default')+'<h5>'+L('External events · review only','外部事件 · 仅供评审')+'</h5>'+select('ls-demo-project','Open project','打开项目',D.projects.filter(p=>p.state!=='draft'||D.mine(p)).map(p=>[p.id,p.name[0],p.name[1]]),project()?.id||D.projects[0].id)+btn('ls-demo-project',L('Open','打开'))+'<div class="ls-block ls-row">'+btn('ls-demo-event',L('+2 days','推进 2 天'),'twoDays')+btn('ls-demo-event',L('+8 days','推进 8 天'),'eightDays')+'</div>'+select('ls-outcome','Execution result','执行结果',[['success','Success','成功'],['failure','Failed · charged','失败 · 已产生费用'],['noFee','Failed · no fee','失败 · 零费用'],['contract','Contract did not allow the release','合约判断不允许转出'],['wait','Await results','等待回写']],outcome)+btn('ls-demo-event',L('Return results','回写结果'),'results')+select('ls-gate','Next execution attempt','下次发起执行',[['normal','Available','正常'],['feeChange','One fee changes at confirmation','确认时一份费用变化'],['unavailable','Wallet unavailable','钱包不可用'],['nogas','Insufficient fee balance','费用余额不足'],['recheck','Recheck failed','复核不通过']],executionGate)
      +select('ls-approval-outcome','Approval result','授权结果',[['success','Success','成功'],['failure','Failed · charged','失败 · 已产生费用'],['wait','Await result','等待回写']],approvalOutcome)+select('ls-freeze-outcome','Freeze result','冻结结果',[['success','Success','成功'],['failure','Failed','失败'],['wait','Await result','等待回写']],freezeOutcome)+'<div class="ls-row">'+btn('ls-demo-event',L('Return approval results','回写授权结果'),'approvals')+btn('ls-demo-event',L('Return freeze results','回写冻结结果'),'freezes')+'</div>'
      +select('ls-contract-scene','Pledge contract when signing','签名时的质押合约',[['ready','Available','正常'],['fail','Read failed','读取失败']],contractScene)+select('ls-withdraw-wallet','Wallet when withdrawing','撤下时的钱包地址',[['pledge','An address used for pledging','质押时使用的地址'],['other','Another address','其他地址']],withdrawWallet)+select('ls-payee-scene','Receiving accounts','收款账户读取',[['ready','Normal','正常'],['empty','None registered','未登记'],['error','Read failed','读取失败'],['changed','Changed before signing','签名前被修改']],payeeScene)+select('ls-type-scene','Token type options on create','创建页代币类型',[['configured','Open for financing','已开放融资'],['unconfigured','Combination not configured','组合未配置'],['paramFail','Parameters failed to load','参数读取失败']],typeScene)
      +'<div class="ls-row">'+btn('ls-demo-event',L('Late success','迟到成功回写'),'late')+btn('ls-demo-event',L('Token expires','代币失效'),'expire')+btn('ls-demo-event',L('Amount changes','额度变化'),'amountChange')+btn('ls-demo-event',L('Permission rejection','越权写入反馈'),'deniedWrite')+btn('ls-demo-event',L('From my console','从控制台进入'),'fromConsole')+'</div>'+'<h5>'+L('Project review · operations side','项目审核 · 运营侧')+'</h5><div class="ls-row">'+btn('ls-demo-project',L('Submit approval · configuring','提交通过 · 配置中'),'submit')+btn('ls-demo-project',L('Approve & configure','通过并配置合约'),'approve')+btn('ls-demo-project',L('Configuration failed','配置失败'),'deployFailed')+btn('ls-demo-project',L('Return','退回'),'return')+btn('ls-demo-project',L('Reach valid-until date','到达有效期至'),'expire')+'</div>'+btn('ls-pledge-notifications',L('Pledge notification preview','质押通知预览'))+'<label class="ls-check"><input id="ls-submit-fail" type="checkbox" '+(submitFail?'checked':'')+'>'+L('Submission failure','提交失败')+'</label><label class="ls-check"><input id="ls-close-race" type="checkbox" '+(closeRace?'checked':'')+'>'+L('Operations approval takes effect before the close','关闭提交时运营的提交通过已先生效')+'</label><p class="why">'+L('Simulated events and fees. No real wallet, signature or chain connection. +2 days advances the demo clock.','演示事件与费用，未连接真实钱包、签名或链。推进 2 天只改变演示时钟。')+'</p>'+btn('ls-demo-event',L('Reset demonstration','重置演示数据'),'reset');el.appendChild(box);}
  async function copyHash(value){try{if(navigator.clipboard)await navigator.clipboard.writeText(value);else{const input=document.createElement('textarea');input.value=value;input.style.position='fixed';input.style.opacity='0';document.body.appendChild(input);input.select();const ok=document.execCommand('copy');input.remove();if(!ok)throw Error('copy');}CF.toast(!/^0x/.test(value)?L('Copied.','已复制。'):value.length===42?L('Address copied.','地址已复制。'):L('Hash copied.','哈希已复制。'));}catch(_){CF.openLayer('drawer','copy',value);}}
  function saveDetail(){document.querySelectorAll('[data-record-scroll]').forEach(el=>{recordScroll[el.dataset.recordScroll]=el.scrollTop;});if(S.layer&&['pledge','release','review','fees','execute','pledgeNotifications'].includes(S.layer.key)&&!D.mine(project())){S.layer=null;selection=[];}const panel=document.querySelector('.ls-flow-open');if(panel)detailCache[panel.dataset.project+':'+panel.dataset.tab]=panel.scrollTop;if(S.layer?.key==='review'){document.querySelectorAll('[data-record]').forEach(el=>{if(el.open)expandedRecords.add(el.dataset.record);else expandedRecords.delete(el.dataset.record);});reviewScroll=document.querySelector('#layers .drawer-b, #layers .modal-b')?.scrollTop||0;}}
  function restoreDetail(){document.querySelectorAll('[data-record-scroll]').forEach(el=>{el.scrollTop=recordScroll[el.dataset.recordScroll]||0;});const panel=document.querySelector('.ls-flow-open'),p=project();if(panel&&p){const k=openFlow(p);panel.dataset.project=p.id;panel.dataset.tab=k;panel.scrollTop=detailCache[p.id+':'+k]||0;}sizeWorkspace();if(flowRestore){const previous=flowRestore;flowRestore=null;setTimeout(()=>{const body=document.querySelector('#layers .drawer-b, #layers .modal-b');if(body)body.scrollTop=previous.top;restoreControl(previous.focus);},0);}}
  function sizeWorkspace(){const box=document.querySelector('.ls-workspace');if(!box)return;const headerHeight=document.querySelector('.portal-head')?.getBoundingClientRect().height||68;const top=headerHeight+12;box.style.setProperty('--ls-rail-top',top+'px');const rail=box.querySelector('.ls-action-rail');const pinnedRail=rail&&['sticky','fixed'].includes(getComputedStyle(rail).position);const anchorTop=headerHeight+(window.innerWidth<=900&&pinnedRail?rail.getBoundingClientRect().height+8:0);box.style.setProperty('--ls-section-top',anchorTop+'px');const nav=box.querySelector('.ls-section-nav');if(nav)box.style.setProperty('--ls-section-height',nav.getBoundingClientRect().height+'px');syncSectionNavigation();const contract=rail?.querySelector('.ls-contract-card')?.getBoundingClientRect().height||0;if(rail)box.style.setProperty('--ls-rail-room',Math.max(190,window.innerHeight-top-16-(contract?contract+12:0))+'px');}
  window.addEventListener('resize',sizeWorkspace);
  let scrollFrame=false;window.addEventListener('scroll',()=>{if(!scrollFrame){scrollFrame=true;requestAnimationFrame(()=>{sizeWorkspace();scrollFrame=false;});}},{passive:true});
  function enhance(){const modal=document.querySelector('#layers .modal:has(.ls-flow,.cq-flow,.rp-drawer,.rp-confirm)');if(modal&&!modal.querySelector('.ls-modal-close')){const close=document.createElement('button');close.className='btn icon bare ls-modal-close';close.dataset.act='closelayer';close.type='button';close.setAttribute('aria-label',L('Close','关闭'));close.innerHTML=CF.ICON.close;modal.querySelector('.modal-h')?.append(close);}if(CF.AM && ![LIST,DETAIL,NEW].includes(S.page))return;
    /* 关闭 / 撤下无需额外合约摘要；其他模块继承原展示，质押签名正文保留目标合约。 */
    const lp=S.page===DETAIL?project():null,layerBody=document.querySelector('#layers .drawer-b, #layers .modal-b');
    keepIds();
    if(lp&&lp.contract&&layerBody&&S.layer&&!['discard','copy','handoff','pledge','release','publish','fees','execute','tokenHistory','cq-flow','close','endDemand','pledgeNotifications'].includes(S.layer.key)&&!S.layer.key.startsWith('rp-')&&!layerBody.querySelector('.ls-layer-contract'))layerBody.insertAdjacentHTML('afterbegin','<div class="ls-layer-contract"><span class="muted">'+L('Pledge contract','质押合约')+' · '+netName(D.PLEDGE_CHAIN)+'</span><span class="mono">'+E(lp.contract)+'</span>'+copyIcon(lp.contract,L('Copy pledge contract address','复制质押合约地址'))+'</div>');footer();tools();if(Q){Q.enhance();Q.organizeTools();}document.getElementById('portal').inert=!!S.layer;sizeWorkspace();if(focusReview&&S.layer?.key==='review'){const heading=document.querySelector('#layers .drawer-h, #layers .modal-h');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});document.querySelector('#layers .drawer-b, #layers .modal-b').scrollTop=0;}focusReview=false;}else if(S.layer?.key==='review'){const body=document.querySelector('#layers .drawer-b, #layers .modal-b');if(body)body.scrollTop=reviewScroll;}document.querySelectorAll('.nav-item').forEach(a=>{if(a.getAttribute('href')==='#/marketplace'&&[LIST,DETAIL,NEW].includes(S.page))a.setAttribute('aria-current','page');});if(!document.querySelector('.ls-demo-mark')){const el=document.createElement('p');el.className='ls-demo-mark';el.textContent=L('Demonstration data','演示数据');document.getElementById('content').prepend(el);}if(refocus){document.getElementById(refocus)?.focus({preventScroll:true});refocus=null;}sizeWorkspace();}
  function externalEvent(value){const p=project()||D.projects[0];if(value==='reset'){reviewLoad='default';reviewFilter={};executionGate='normal';D.seed();S.layer=null;selection=[];location.hash='#/marketplace';return;}
    if(value==='twoDays'||value==='eightDays')D.offset+=(value==='twoDays'?2:8)*86400000;
    /* 一笔交易内的全部份额同成同败：同一提交批次取同一结果。 */
    if(value==='results'){D.executions.filter(e=>e.project===p.id&&e.state==='processing').forEach(e=>{if(outcome!=='wait')D.result(e,outcome);});}
    if(value==='approvals')D.approvals.filter(a=>a.state==='processing'&&a.contract===p.contract).forEach(a=>D.approvalResult(a,approvalOutcome==='wait'?'success':approvalOutcome));
    if(value==='freezes'){D.freezeResult(p,freezeOutcome==='wait'?'success':freezeOutcome);D.withdrawResult(p,freezeOutcome==='wait'?'success':freezeOutcome);}
    if(value==='late'){const e=[...D.executions].reverse().find(e=>e.project===p.id&&['failure','noFee'].includes(e.state));if(e)D.result(e,'late');else CF.toast(L('First demonstrate an execution failure.','请先演示执行失败。'));}
    if(value==='expire'||value==='amountChange'){const t=D.numbers(p).valid.at(-1);if(t){t.valid=false;D.recompute(p);}if(value==='amountChange')CF.toast(L('Available amounts have been refreshed.','额度已变化，请核对最新数值。'));}
    if(value==='fromConsole'){fromConsole=true;try{sessionStorage.setItem('hc-ls-origin','console');}catch(_){}goto(p.id);}
    if(value==='deniedWrite')CF.toast(txt(errors.permission));D.sweep();D.save();
  }

  /* 演示条的视角标签：同一项目对不同企业意味着什么——项目方、当前报价方、出资方、曾报价、其他资金方。 */
  const OWNERS={'asset-a':'entity-demo-a','asset-b':'entity-demo-b'},FUNDS={'fund-a':'fund-a','fund-b':'fund-b'};
  function perspectiveTag(key){
    const p=project();if(!p)return null;
    if(OWNERS[key])return p.owner===OWNERS[key]?{label:['Project owner','项目方'],tone:'key'}:{label:['Not the owner','非项目方']};
    if(!FUNDS[key]||!Q)return null;
    const mine=Q.data().quotes.filter(q=>q.project===p.id&&q.fund===FUNDS[key]);
    if(mine.some(q=>q.state==='waiting'))return {label:['Current quote','当前报价方'],tone:'key'};
    if(mine.some(q=>q.l7||['funding','funded'].includes(q.state)))return {label:['Financing funder','出资方'],tone:'key'};
    if(mine.length)return {label:['Earlier quote','曾报价'],tone:'warn'};
    // 已有机构在报价或出资时，其余机构是“其他资金方”；尚无机构参与时为“未报价”。
    const engaged=Q.data().quotes.some(q=>q.project===p.id&&(q.state==='waiting'||q.l7||['funding','funded'].includes(q.state)));
    return engaged?{label:['Other funder','其他资金方']}:{label:['Not quoted','未报价']};
  }
  /* 已放款、还款中的演示项目只取 Ethereum 链上放款的样例。 */
  const onChain=(p,test)=>!!Q&&Q.data().quotes.some(q=>q.project===p.id&&q.ccy!=='USD'&&(q.l7?.account?.chain||'ETH')==='ETH'&&test(q));
  /* WS-718: pure screen specifications. No wallet calls, rule engine or data persistence. */
  const revisionInventory = [
    ['create-nohold','Create / no holdings','创建 / 无持币','create'],
    ['create-history','Create / historical tokens only','创建 / 仅退回或销毁历史','create'],
    ['create-balance-error','Create / balance unavailable','创建 / 余额读取失败','create'],
    ['create-no-config','Create / no configured type','创建 / 无已配置类型','create'],
    ['create-param-error','Create / parameters unavailable','创建 / 参数读取失败','create'],
    ['create-field-error','Create / field error','创建 / 字段错误位置','create'],
    ['identity-error','Create / identity unavailable','创建 / 企业身份读取失败','create'],
    ['submitted','Project / under review','项目 / 已提交待审核','project'],
    ['created-empty','Project / approved empty pool','项目 / 审核通过空池','project'],
    ['project-q','Project Q / separate empty pool','项目 Q / 独立空池','project'],
    ['publish','Financing / sign request','融资需求 / 签名发布','financing'],
    ['publish-pending','Financing / freeze processing','融资需求 / 冻结处理中','financing'],
    ['publish-failure','Financing / freeze failed','融资需求 / 冻结明确失败','financing'],
    ['published','Financing / request published','融资需求 / 发布成功','financing'],
    ['projects-shared','Projects / shared pledge contract','项目 / 多项目共用合约','project'],
    ['pool','Project / effective collateral','项目 / 有效质押','project'],
    ['pool-error','Project / current value unavailable','项目 / 当前价值读取失败','project'],
    ['select','Pledge / select address shares','质押 / 选择地址份额','pledge'],
    ['select-picked','Pledge / selected entire share','质押 / 已选当前地址整份','pledge'],
    ['select-empty','Pledge / no eligible shares','质押 / 无可用份额','pledge'],
    ['select-error','Pledge / holdings unavailable','质押 / 持有读取失败','pledge'],
    ['candidate','Pledge / candidate details','质押 / 候选份额详情','pledge'],
    ['approve','Pledge / full approval signature','质押 / 全量授权签名','pledge'],
    ['approve-wait','Pledge / approval pending','质押 / 授权处理中','pledge'],
    ['approve-error','Pledge / approval unavailable','质押 / 授权状态无法确认','pledge'],
    ['sign','Pledge / transaction signature','质押 / 交易签名','pledge'],
    ['pledge-pending','Pledge / processing','质押 / 交易处理中','result'],
    ['pledge-unknown','Pledge / result unknown','质押 / 结果待核实','result'],
    ['pledge-failure','Pledge / contract rejected','质押 / 合约拒绝明确失败','result'],
    ['pledge-success','Pledge / confirmed','质押 / 上链成功','result'],
    ['token-current','Token / current share details','代币 / 当前份额详情','history'],
    ['token-burned','Token / confirmed destroyed history','代币 / 已销毁历史','history'],
    ['burn-unknown','Project / destruction scope unknown','项目 / 销毁归属待核实','history'],
    ['burn-short','Project / destruction and debt','项目 / 销毁后质押不足','history'],
    ['history','Project / historical relations','项目 / 历史质押关系','history'],
    ['history-empty','Project / no historical relations','项目 / 暂无历史质押','history'],
    ['history-error','Project / history unavailable','项目 / 历史读取失败','history'],
    ['fund','Funder / eligible collateral','资金方 / 有效计入结果','role','fund'],
    ['fund-token','Funder / share details','资金方 / 份额只读详情','role','fund'],
    ['issuer-denied','Original issuer / private project','原发行人 / 他人私有项目保护','role'],
    ['release','Release / select shares','解押 / 选择份额','release'],
    ['release-sign','Release / wallet signature','解押 / 钱包签名','release'],
    ['release-pending','Release / processing','解押 / 转出处理中','release'],
    ['release-failure','Release / failed','解押 / 明确失败','release'],
    ['released','Collection / business released','提取 / 业务释放待提取','collect'],
    ['released-frozen','Collection / freeze release pending','提取 / 冻结解除未完成','collect'],
    ['collect-select','Collection / select shares','提取 / 选择待提取份额','collect'],
    ['collect-sign','Collection / wallet signature','提取 / 钱包签名','collect'],
    ['collect-pending','Collection / processing','提取 / 转回处理中','collect'],
    ['collect-unknown','Collection / result unknown','提取 / 结果待核实','collect'],
    ['collect-failure','Collection / failed','提取 / 明确失败仍待提取','collect'],
    ['returned','Collection / returned to original address','提取 / 已实际转回','collect']
  ];
  const revKey=()=>new URLSearchParams(location.hash.split('?')[1]||'').get('screen');
  const revAddress='0x2a71c0d4e9b38f15a6c27d90e4b1f83c5d6a9e21';
  const revOtherAddress='0x2b84f1a3c6d90e27b5a48c13f9e06d72a1c5b384';
  const revContract=D.COMBOS[0].pledge;
  const revShareIdentity=Object.freeze({source:'demo-issuance',businessToken:'TK-DEMO-001',network:'Ethereum',chainId:'1',issuer:D.ISSUERS[0],slot:'2610',tokenIdBefore:'3525001',tokenIdAfter:'3525001',project:'FP-DEMO-001',pledgeApplication:'PA-DEMO-001',pledgeRecord:'PL-DEMO-001'});
  const revProject={id:'FP-DEMO-001',contract:revContract,deployedAt:'2026-12-03T02:00:00Z'};
  const revRoute=id=>'/project/'+(id.startsWith('create-')||id==='identity-error'?'new':id==='project-q'?'FP-DEMO-002':revProject.id)+'?screen='+encodeURIComponent(id);
  const revShareB=()=>new URLSearchParams(location.hash.split('?')[1]||'').get('share')==='b';
  const revShareSteps=['select','select-picked','candidate','approve','approve-wait','approve-error','sign','pledge-pending','pledge-unknown','pledge-failure','pledge-success'];
  const revLink=(id,en,zh,primary=false)=>'<a class="btn'+(primary?' primary':'')+'" href="#'+revRoute(id)+(revShareB()&&revShareSteps.includes(id)?'&share=b':'')+'">'+L(en,zh)+'</a>';
  const revOff=(en,zh)=>'<button type="button" class="btn" disabled>'+L(en,zh)+'</button>';
  const revFacts=rows=>'<dl class="ls-dl ls-revision-facts">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
  const revBadge=(en,zh,tone='')=>CF.tag(tone,L(en,zh));
  const revAt='2026-12-03T03:00:00Z';
  const revTime=()=>time(revAt);
  const revToken=(id='TK-DEMO-001',screen='token-current')=>'<a class="ls-pick-detail mono" href="#'+revRoute(screen)+'">'+E(id)+'</a>';
  const revTx='0x'+'a7'.repeat(32);
  function revPerspective(){const item=revisionInventory.find(x=>x[0]===revKey());if(item){S.role=item[4]||'asset';S.st='default';S.layer=null;}}
  // Direct links select a labelled review perspective, just like the existing screen directory.
  revPerspective();
  window.addEventListener('hashchange',revPerspective,true);
  function revSteps(kind,index){return '<ol class="ls-steps" aria-label="'+L('Steps','办理步骤')+'">'+(kind==='pledge'?STEPS.pledge:STEPS.release).map((x,i)=>'<li'+(i===index?' aria-current="step"':'')+'><span class="ls-step-n">'+(i+1)+'</span>'+txt(x)+'</li>').join('')+'</ol>';}
  function revTable(head,rows){return dataTable(head,rows,[],'ls-revision-table');}
  function revTop(en,zh,status,actions=''){return '<div class="ls-revision-heading"><div><h1 class="page-title">'+L(en,zh)+'</h1>'+status+'</div><div class="ls-row">'+actions+'</div></div>';}
  function revProjectInfo(review=false,projectId='FP-DEMO-001'){return card(L('Project information','项目信息'),revFacts([
    [L('Project','项目'),projectId],[L('Financing company','融资企业'),L('Demo financing company B','演示融资企业乙')],
    [L('Network / token type','网络 / 代币类型'),netChip('ETH')+' · '+txt(D.type('erc20-ar').label)],
    [L('Pledge ratio','项目质押率'),'70%'],[L('Project term','项目期限'),'2026-12-03 → 2027-09-03 (UTC)'],[L('Reference settlement currencies','参考结算币种'),CF.market.currency('USDT')+' / '+CF.market.currency('USDC')]
  ])+(review?contractBlock({}):contractBlock(revProject)));}
  function revStats(mode){const empty=['created-empty','project-q'].includes(mode),unknown=['pool-error','burn-unknown'].includes(mode),short=mode==='burn-short';
    return card(L('Financing amount','融资额度'),revFacts([
      [L('Total pledged value','总质押价值'),unknown?L('Unavailable','暂无法确认'):empty?'0.00 USD':short?'600.00 USD':'900.00 USD'],
      [L('Eligible pledged value','有效质押价值'),unknown?L('Unavailable','暂无法确认'):empty?'0.00 USD':short?'600.00 USD':'900.00 USD'],
      [L('Pledge-backed limit','有效质押额'),unknown?L('Unavailable','暂无法确认'):empty?'0.00 USDT':short?'420.00 USDT':'630.00 USDT'],
      [L('Outstanding principal','项目融资余额'),empty?'0.00 USDT':short?'500.00 USDT':'200.00 USDT'],
      [L('In-flight financing','项目在途金额'),empty||short?'0.00 USDT':'100.00 USDT'],
      [L('Available financing','可融金额'),unknown?L('Unavailable','暂无法确认'):empty||short?'0.00 USDT':'330.00 USDT']
    ]));}
  function revPool(mode){const empty=['created-empty','project-q'].includes(mode),isFund=mode==='fund',short=mode==='burn-short',unknown=['pool-error','burn-unknown'].includes(mode);
    let warning=empty?note(L('No eligible collateral yet. Pledge tokens before publishing a financing request.','暂无有效质押，请先完成代币质押后再发布融资需求。'),'warn'):mode==='burn-unknown'?note(L('A destruction of 100.0000 ARU is confirmed, but the affected project share is not yet verified. Current value is unavailable. Contact support with this project ID.','已确认销毁 100.0000 ARU，涉及本项目的份额尚待核实，当前价值暂无法确认。请携项目编号联系客服。'),'warn'):unknown?note(L('Current quantity or unit value could not be loaded. Existing principal and history remain available.','当前数量或单位价值读取失败，既有融资余额与历史记录仍可查看。'),'warn'):short?note(L('Eligible pledge-backed limit is 420.00 USDT; outstanding principal is 500.00 USDT. Pledge shortfall: 80.00 USDT. Existing debt remains payable.','有效质押额 420.00 USDT，未偿本金 500.00 USDT，质押缺口 80.00 USDT。既有债务继续履约。'),'warn'):'';
    const actions=isFund?'':revLink('select',empty?'Pledge collateral':'Add collateral',empty?'质押代币':'追加质押',true)+(empty||unknown||short?revOff('Publish request','发布融资需求'):revLink('publish','Publish request','发布融资需求',true))+(empty?revOff('Release collateral','解除质押'):revLink('release','Release collateral','解除质押'))+revLink('history','Pledge history','质押历史');
    const rows=empty?CF.empty(L('No pledged tokens','暂无质押代币'),''):revTable([L('Token','代币'),L('Original holding address','原持有地址'),L('Pledged quantity','质押数量'),L('Current undestroyed quantity','当前未销毁量'),L('Current value','当前价值'),L('Validity','有效性'),L('Eligible','计入有效质押'),...(isFund?[]:[L('Current status','当前去向')])],[
      [revToken('TK-DEMO-001',isFund?'fund-token':'token-current'),CF.addrCopy(revAddress),'300.0000 ARU',unknown?L('To be verified','待核实'):short?'200.0000 ARU':'300.0000 ARU',unknown?L('Unavailable','暂无法计价'):short?'600.00 USD':'900.00 USD',revBadge('Valid','有效'),unknown?L('To be verified','待核实'):revBadge('Counted','计入','ok'),...(isFund?[]:[L('Pledged','已质押')])]
    ]);
    return revTop('Receivables financing pool','应收账款融资池',revBadge(short?'Pledge shortfall':'Available',short?'质押不足':'可用',short?'warn':'ok'),actions)+warning+revStats(mode)+(short?card(L('Financing requests','融资需求'),revTable([L('Application','申请'),L('Amount','金额'),L('Status','状态')],[['FA-DEMO-001','100.00 USDT',L('Automatically invalidated · pledge water level insufficient','自动失效 · 质押水位不足')]])):'' )+revProjectInfo(false,mode==='project-q'?'FP-DEMO-002':'FP-DEMO-001')+card(L('Pledged tokens','质押代币清单'),rows)+(empty?'<p class="hint">'+L('No collateral is available to release.','暂无可解除质押的代币。')+'</p>':'');}
  function revPicker(mode){const selected=mode==='select-picked',release=['release','collect-select'].includes(mode),collect=mode==='collect-select';
    const steps=revSteps(release?'release':'pledge',0);
    if(mode==='select-empty')return steps+card(L('Select tokens','选择代币'),CF.empty(L('No eligible shares','暂无可质押份额'),L('No admitted, valid and unoccupied holdings are currently available.','当前暂无已准入、有效且未被占用的真实持有份额。')))+revLink('created-empty','Return to project','返回项目')+revOff('Next','下一步');
    if(mode==='select-error')return steps+card(L('Select tokens','选择代币'),CF.empty(L('Holdings could not be loaded','持有资料读取失败'),L('This pledge has not been submitted.','本次质押尚未发起。'),revLink('select','Retry','重试')))+revLink('created-empty','Return to project','返回项目')+revOff('Next','下一步');
    const check=(other=false)=>'<input type="checkbox" aria-label="'+L('Select entire share','选择整份')+'"'+(selected&&other===revShareB()?' checked':'')+(selected&&other!==revShareB()?' disabled':'')+' data-act="ls-spec-select" data-share="'+(other?'b':'a')+'" data-v="'+(selected?'select':'select-picked')+'">';
    const table=revTable([L('Select','选择'),L('Token','代币'),L('Holding address','持有地址'),L('Holding quantity','持有数量'),L('Share value','份额价值')],[[release?'<input type="checkbox" checked disabled aria-label="'+L('Selected entire share','已选择整份')+'">':check(),revToken('TK-DEMO-001',release?'token-current':'candidate'),CF.addrCopy(revAddress)+(selected&&revShareB()?small(L('Different address · sign separately','其他地址 · 需另行签名')):''),'300.0000 ARU','900.00 USD'],...(release?[]:[[check(true),revToken('TK-DEMO-001','candidate').replace('screen=candidate','screen=candidate&share=b'),CF.addrCopy(revOtherAddress)+(selected&&!revShareB()?small(L('Different address · sign separately','其他地址 · 需另行签名')):''),'200.0000 ARU','600.00 USD']])]);
    return steps+card(collect?L('Select released tokens','选择待提取代币'):release?L('Select collateral to release','选择解除质押的份额'):L('Select tokens','选择代币'),'<p class="hint">'+L('Select each address’s entire share; different addresses sign separately.','按当前地址整份勾选，不同地址分别签名。')+'</p>'+table)+(release?card(L('Release details','转出信息'),revFacts([[L('Source project','来源项目'),'FP-DEMO-001'],[L('Return address','转回地址'),CF.addrFull(revAddress)],[L('Current address','当前地址'),CF.addrFull(revContract)],[L('Withdrawable value limit','可撤回价值上限'),collect?'—':'900.00 USD']])):'')+'<div class="ls-revision-foot"><p class="mono">'+L('Selected ','已选 ')+(selected||release?'1':'0')+L(' share',' 份')+' · '+(selected||release?(revShareB()&&!release?'600.00':'900.00'):'0.00')+' USD</p><div class="ls-row">'+revLink(release?'pool':'created-empty','Cancel','取消')+(selected||release?revLink(collect?'collect-sign':release?'release-sign':'approve','Next','下一步',true):revOff('Next','下一步'))+'</div></div>';}
  function revSign(mode){const collect=mode==='collect-sign',release=mode==='release-sign'||collect,approval=mode==='approve',wait=mode==='approve-wait',unknown=mode==='approve-error';
    const title=release?(collect?L('Collect released tokens','提取已释放代币'):L('Release collateral','解除质押')):L('Pledge collateral','质押代币');
    let notice=approval?L('Full approval covers every slot and token in the issuing contract at this address, including future receipts, until revoked in My console. Approval itself does not transfer tokens.','全量授权覆盖本地址在该发行合约的全部 slot 和代币，包含之后新增或收到的代币，持续有效至在我的控制台撤销。授权本身不转移代币。'):release?L('Sign with the original holding address to return only the selected shares to that address.','用原持有地址签名，将所选份额转回该地址。'):L('Reuse the currently valid full approval. This transaction transfers only the selected shares; full approval does not pledge all your tokens. Collateral counts only after on-chain success.','沿用当前仍有效的全量授权。本笔交易只转入所选份额，全量授权不会自动质押全部代币，上链成功才计入有效质押。');
    if(wait||unknown)notice=unknown?L('Approval status could not be verified. No pledge was submitted. Retry before signing.','授权状态无法确认，本次质押尚未发起，请重试后再签名。'):L('Approval is processing. No pledge has been submitted yet. Wait for the approval result.','授权处理中，尚未发起质押，请等待授权结果。');
    return revTop(title,title,wait?revBadge('Processing','处理中','warn'):unknown?revBadge('To be verified','待核实','warn'):'')+revSteps(release?'release':'pledge',release?1:approval||wait||unknown?1:2)+card(L('Signature details','签名信息'),revFacts([[L('Selected shares','所选份额'),'1 · 300.0000 ARU · 900.00 USD'],[L('Holding address / signer','持有地址 / 签名地址'),CF.addrFull(revAddress)],...(approval||wait||unknown?[[L('Issuing contract','代币发行合约'),CF.addrFull(D.ISSUERS[0])],[L('Approval scope','授权范围'),L('Full approval','全量授权')]]:[])])+signContract(revProject)+note(notice,unknown||wait?'warn':'accent')+(wait?hashChip('0x'+'b8'.repeat(32)):'')+'<p class="hint">'+L('Your company pays gas. Gas incurred on failure is not refunded. This signature is unrelated to sign-in.','gas 由本企业承担，失败已产生的 gas 不退。本次签名与登录无关。')+'</p>')+'<div class="ls-revision-foot"><p>'+L('Estimated gas','预估 gas')+' <b class="mono">'+(approval?'0.000200':'0.000400')+' ETH</b></p><div class="ls-row">'+revLink(release?(collect?'collect-select':'release'):'select-picked','Back','上一步')+(wait?revOff('Wait for result','等待结果'):unknown?revLink('approve','Retry','重试',true):revLink(approval?'sign':collect?'collect-pending':release?'release-pending':'pledge-pending',approval?'Sign approval':collect?'Sign and collect':release?'Sign and release':'Sign and pledge',approval?'签名授权':collect?'签名并提取':release?'签名并解除质押':'签名并发起质押',true))+'</div></div>';}
  function revResult(mode){const pledge=mode.startsWith('pledge'),collect=mode.startsWith('collect'),failed=mode.endsWith('failure'),unknown=mode.endsWith('unknown'),success=mode.endsWith('success'),returned=mode==='returned';
    const title=returned?L('Returned to original address','已实际转回原地址'):failed?L('Transaction failed','交易失败'):unknown?L('Result to be verified','结果待核实'):success?L('Pledge confirmed','质押成功'):L('Transaction processing','交易处理中');
    const message=pledge?(failed?L('The issuing contract rejected the transfer because splitting was not allowed. No collateral entered the pool. Only this attempt’s temporary hold was released. Recheck current holdings, undestroyed quantity, eligibility and approval before trying again.','发行合约因禁止拆分拒绝本笔转入，未形成成功质押。本次临时占用已解除，重办须重新核对当前持有、未销毁量、资格与授权。'):success?L('300.0000 ARU was pledged successfully. The valid 900.00 USD share now contributes 630.00 USDT to this project’s pledge-backed limit.','成功质押 300.0000 ARU；有效份额价值 900.00 USD，计入本项目有效质押额 630.00 USDT。'):L('No successful pledge quantity or financing capacity has been confirmed. These shares remain protected against duplicate submission; unrelated shares remain available.','尚未确认成功质押量或融资额度，所涉份额保持临时保护，不可重复发起；其他份额不受本次占用影响。')):returned?L('300.0000 ARU was returned to the original holding address. Any new pledge depends on its current eligibility.','300.0000 ARU 已实际转回原持有地址，再次质押须符合当前资格。'):failed?(collect?L('Collection failed. The project’s business release remains in effect. The confirmed 300.0000 ARU remains in the contract awaiting collection; project occupation is not restored.','提取失败，业务释放保持。已确认的 300.0000 ARU 仍在合约内待提取，不恢复项目占用。'):L('Release failed. The tokens remain in the contract. Only this attempt’s value deduction was removed; current value uses the latest confirmed quantity and unit value.','解押失败，代币仍在合约内。仅撤销本次价值预扣，当前价值按最新已确认数量与单位价值计算。')):L('No return has been confirmed. Do not submit this transfer again.','尚未确认实际转回，请勿重复发起本笔转出。');
    const rows=[[L('Project','项目'),'FP-DEMO-001'],[L('Token','代币'),revToken()],[L('Requested quantity','本次申请量'),'300.0000 ARU'],...(pledge?[[L('Successfully pledged quantity','本次成功质押量'),failed?'0.0000 ARU':success?'300.0000 ARU':L('Not confirmed','尚未确认')]]:[]),[L('Current address','当前地址'),unknown?L('To be verified','待核实'):CF.addrFull(returned||pledge&&failed?revAddress:revContract)],[L('Original holding address','原持有地址'),CF.addrFull(revAddress)],...(pledge?[]:[[L('Business release time','业务释放时间'),collect||returned?revTime():'—'],[L('Actual returned quantity','实际转回量'),returned?'300.0000 ARU':failed?'0.0000 ARU':L('Not confirmed','尚未确认')],[L('Actual return time','实际转回时间'),returned?revTime():'—']]),[L('Temporary hold','本次临时占用'),failed||success||returned?L('Released','已解除'):L('Protected','保持保护')]];
    const next=failed?revLink(pledge?'select':collect?'collect-select':'release','Check current shares','重新核对份额',true):success?revLink('pool','Return to project','返回项目',true):returned?revLink('history','View history','查看历史',true):revOff('Wait for result','等待结果');
    return revTop(title,title,revBadge(failed?'Failed':unknown?'To be verified':success||returned?'Succeeded':'Processing',failed?'失败':unknown?'待核实':success||returned?'成功':'处理中',failed?'danger':success||returned?'ok':'warn'))+note(message,failed?'danger':success||returned?'accent':'warn')+card(L('Result details','办理结果'),revFacts(rows))+card(L('Operation records','操作记录'),revTable([L('Operation','操作'),L('Result','结果'),L('Time','时间'),L('Transaction hash','交易哈希'),L('Actual gas','实际 gas')],[[L(pledge?'Pledge':collect||returned?'Collect':'Release',pledge?'质押':collect||returned?'提取':'解押'),title,revTime(),hashChip(revTx),failed||success||returned?'0.000380 ETH':L('To be verified','待核实')]]))+'<div class="ls-row">'+revLink('pool','Return to project','返回项目')+next+'</div>';}
  function revTokenDetail(mode){const fund=mode==='fund-token',burn=mode==='token-burned',candidate=mode==='candidate';
    if(candidate)return revTop('Token share','代币份额','')+card(L('Token information','代币信息'),revFacts([[L('Token','代币'),'TK-DEMO-001'],[L('Holding quantity','持有数量'),'300.0000 ARU'],[L('Share value','份额价值'),'900.00 USD'],[L('Holding address','持有地址'),CF.addrFull(revAddress)],[L('Receivable term','底层应收账款账期'),'2026-11-01 → 2027-09-01 (UTC)'],[L('Buyer','买方企业'),L('Demo buyer C','演示买方丙')]]))+'<a class="btn" href="'+E(revCandidateReturn)+'">'+L('Return','返回')+'</a>';
    const rows=[[L('Token','代币'),'TK-DEMO-001'],[L('Original issuing company','原发行企业'),L('Demo issuer A','演示发行企业甲')],[L(candidate?'Holding quantity':'Historical successfully pledged quantity',candidate?'持有数量':'历史成功质押量'),'300.0000 ARU'],[L('Current undestroyed share quantity','当前份额未销毁量'),burn?'0.0000 ARU':'300.0000 ARU'],[L('Current share value','当前份额价值'),burn?'0.00 USD':'900.00 USD'],[L('Current token quantity and value','该笔代币当前数量与价值'),burn?'700.0000 ARU · 2,100.00 USD':'1,000.0000 ARU · 3,000.00 USD'],[L(candidate?'Holding address':'Original holding address',candidate?'持有地址':'原持有地址'),CF.addrFull(revAddress)],[L('Validity','有效性'),L('Valid','有效')],[L('Counts toward eligible collateral','计入有效质押'),candidate?'—':burn?L('Not counted','不计入'):L('Counted','计入')],[L('Receivable term','底层应收账款账期'),'2026-11-01 → 2027-09-01 (UTC)'],[L('Buyer','买方企业'),L('Demo buyer C','演示买方丙')]];
    return revTop('Token share','代币份额','')+card(L('Token information','代币信息'),revFacts(rows))+(!fund&&!candidate?card(L('Current status','当前去向'),revFacts([[L('Status','状态'),burn?L('Pledged · not counted','已质押 · 不计入有效质押'):L('Pledged','已质押')],[L('Successful destruction','成功销毁'),burn?'300.0000 ARU':'0.0000 ARU']])+ (burn?note(L('The destroyed quantity is not awaiting collection. Historical successful pledge and established debt remain.','已销毁量不属于待提取余额，历史成功质押与已成立债务保留。'),'warn'):'')):'')+(!candidate?card(L('Operation records','操作记录'),revTable([L('Time','时间'),L('Operation','操作'),L('Address','地址'),L('Transaction hash','交易哈希'),...(fund?[]:[L('Actual gas','实际 gas')])],[[revTime(),L('Pledge','质押'),CF.addrCopy(revAddress),hashChip(revTx),...(fund?[]:['0.000380 ETH'])]])):'')+revLink(candidate?revCandidateReturn:fund?'fund':burn?'history':'pool','Return','返回');}
  function revReleased(mode){const frozen=mode==='released-frozen';return revTop('Receivables financing pool','应收账款融资池',revBadge('Settled','已结清','ok'),frozen?revOff('Collect released tokens','提取已释放代币'):revLink('collect-select','Collect released tokens','提取已释放代币',true))+note(frozen?L('Business collateral has been released. Wait for the on-chain freeze release before collecting.','业务已释放，链上冻结解除尚未完成，请等待后再提取。'):L('300.0000 ARU is released and awaiting collection in the pledge contract. No tokens have returned to the wallet yet.','300.0000 ARU 已释放待提取，仍在质押合约内，尚未转回钱包。'),'warn')+card(L('Released collateral','已释放质押'),revFacts([[L('Source project','来源项目'),'FP-DEMO-001'],[L('Financing company','融资企业'),L('Demo financing company B','演示融资企业乙')],[L('Business release time','业务释放时间'),revTime()],[L('Quantity awaiting collection','待提取数量'),'300.0000 ARU'],[L('Current address','当前地址'),CF.addrFull(revContract)],[L('Original holding address','原持有地址'),CF.addrFull(revAddress)],[L('Actual return time','实际转回时间'),'—'],[L('Project occupation','项目占用'),L('Released','已释放')],[L('Reconciliation','对账'),L('No discrepancy','无差异')]]))+revLink('history','Pledge history','质押历史');}
  function revPublish(mode){const pending=mode==='publish-pending',failed=mode==='publish-failure',done=mode==='published';
    if(mode==='publish')return revTop('Publish financing request','发布融资需求','')+card(L('Financing request','融资需求'),field('ls-spec-amount','Financing request (USDT) *','融资需求金额（USDT）*','100.00','text','inputmode="decimal" required')+'<p class="hint">'+L('Available financing: 330.00 USDT · Up to 2 decimal places','当前可融金额：330.00 USDT · 最多两位小数')+'</p><div class="field"><label for="ls-spec-payee">'+L('Receiving address *','融资收款地址 *')+'</label><select class="sel" id="ls-spec-payee"><option>'+revAddress+'</option></select></div>'+signContract(revProject)+note(L('Sign with the signed-in wallet to confirm this round’s amount and receiving address. The platform wallet then freezes this round’s pledge value in the contract above. Publication takes effect only after the freeze succeeds on chain. This signature is not on chain and costs nothing; the platform wallet pays freezing gas.','用登录钱包签名确认本轮金额与融资收款地址；平台执行钱包在上述质押合约冻结本轮质押价值，冻结上链成功才发布成功。签名本身不上链、不产生费用，冻结 gas 由平台执行钱包承担。')))+'<div class="ls-row">'+revLink('pool','Cancel','取消')+revLink('publish-pending','Sign and publish','签名并发布',true)+'</div>';
    return revTop(done?'Financing request published':failed?'Freeze failed':'Freeze processing',done?'融资需求已发布':failed?'冻结失败':'冻结处理中',revBadge(done?'Awaiting quotes':failed?'Failed':'Processing',done?'待报价':failed?'失败':'处理中',done?'ok':failed?'danger':'warn'))+note(pending?L('The signature is complete. This round is temporarily reserved; the request is not published until the freeze succeeds. Do not submit it again.','已完成签名，本轮金额临时预占；冻结成功前尚未发布，请勿重复发起。'):failed?L('The freeze failed. No successful financing request was created and this attempt’s temporary reservation was released. Existing financing is unchanged.','冻结明确失败，未生成成功融资需求，本次预占已释放，原有融资业务保留。'):L('This financing request is open for quotes. This is not a successful loan.','本轮融资需求已发布，等待报价；尚未形成成功放款。'),failed?'danger':pending?'warn':'accent')+card(L('Request details','需求信息'),revFacts([[L('Project','项目'),'FP-DEMO-001'],[L('Financing company','融资企业'),L('Demo financing company B','演示融资企业乙')],[L('Financing request','融资需求金额'),'100.00 USDT'],[L('Financing application','融资申请'),done?'FA-DEMO-002':'—'],[L('Processing reference','办理记录'),'FR-DEMO-002'],[L('Receiving address','融资收款地址'),CF.addrFull(revAddress)]]))+'<div class="ls-row">'+revLink('pool','Return to project','返回项目')+(failed?revLink('publish','Review and retry','重新核对后办理',true):pending?revOff('Wait for result','等待结果'):'')+'</div>';
  }
  function revHistory(mode){if(mode==='history-error'||mode==='history-empty')return revTop('Pledge history','质押历史','')+card(L('Pledge records','质押记录'),CF.empty(mode==='history-empty'?L('No historical pledges','暂无历史质押'):L('History could not be loaded','历史读取失败'),'',mode==='history-error'?revLink('history','Retry','重试'):''))+revLink('pool','Return to project','返回项目');
    return revTop('Pledge history','质押历史','')+card(L('Pledge records','质押记录'),revTable([L('Token','代币'),L('Project','项目'),L('Historical pledged quantity','历史成功质押量'),L('Current undestroyed quantity','当前在池未销毁量'),L('Current value','当前价值'),L('Current status','当前去向')],[
      [revToken('TK-DEMO-001','token-burned'),'FP-DEMO-001','300.0000 ARU','0.0000 ARU','0.00 USD',L('Pledged · destroyed','已质押 · 已销毁')],
      [revToken('TK-DEMO-001','returned'),'FP-DEMO-001','300.0000 ARU','0.0000 ARU','0.00 USD',L('Returned','已解押退回')]
    ]))+'<p class="hint">'+L('Records 1–2 of 2 · 5 per page','共 2 条 · 每页 5 条')+'</p>'+revLink('pool','Return to project','返回项目');}
  let revCandidateReturn='#'+revRoute('select');
  document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.hash.split('&share=')[0]===('#'+revRoute('candidate'))&&['select','select-picked'].includes(revKey()))revCandidateReturn=location.hash;});
  function revisionScreen(key){const active=revisionInventory.some(x=>x[0]===key);document.body.classList.toggle('ls-spec-active',active);if(!active)return null;
    let html='',title='';
    if(key.startsWith('create-')){html=newPage(key==='create-no-config'?'unconfigured':key==='create-param-error'?'paramFail':'configured');html=html.replace('data-act="ls-create"','data-act="ls-spec-submit"');if(key==='create-field-error')html=html.replace('id="ls-name-help"','role="alert" id="ls-name-help"').replace(L('1–60 characters','1～60 字符'),L('Enter a project name of 1–60 characters.','请输入 1～60 字符的项目名称。'));}
    else if(key==='identity-error')html=revTop('Create financing project','创建融资项目','')+card(L('Financing company','融资企业'),CF.empty(L('Company identity could not be loaded','企业身份读取失败'),L('Nothing was submitted. Retry to continue.','本次尚未发起，请重试后继续。'),revLink('create-nohold','Retry','重试')))+revOff('Submit for review','提交审核');
    else if(['publish','publish-pending','publish-failure','published'].includes(key))html=revPublish(key);
    else if(key==='submitted')html=revTop('Receivables financing pool','应收账款融资池',revBadge('Under review','待审核','warn'))+revProjectInfo(true)+card(L('Pledged tokens','质押代币清单'),CF.empty(L('No pledged tokens','暂无质押代币'),''));
    else if(key==='projects-shared')html=revTop('My financing projects','我的融资项目','',revLink('create-nohold','Create project','创建项目',true))+card(L('Projects','项目'),revTable([L('Project','项目'),L('Financing company','融资企业'),L('Pledge contract','质押合约'),L('Eligible pledge-backed limit','有效质押额')],[[revLink('pool','Receivables pool P','应收账款池 P'),L('Demo financing company B','演示融资企业乙'),CF.addrCopy(revContract),'630.00 USDT'],[revLink('project-q','Receivables pool Q','应收账款池 Q'),L('Demo financing company B','演示融资企业乙'),CF.addrCopy(revContract),'0.00 USDT']]));
    else if(['created-empty','project-q','pool','pool-error','burn-unknown','burn-short','fund'].includes(key))html=revPool(key);
    else if(['select','select-picked','select-empty','select-error','release','collect-select'].includes(key))html=revTop(key==='release'?'Release collateral':key==='collect-select'?'Collect released tokens':'Pledge collateral',key==='release'?'解除质押':key==='collect-select'?'提取已释放代币':'质押代币','')+revPicker(key);
    else if(['approve','approve-wait','approve-error','sign','release-sign','collect-sign'].includes(key))html=revSign(key);
    else if(['token-current','token-burned','candidate','fund-token'].includes(key))html=revTokenDetail(key);
    else if(key==='issuer-denied')html=CF.empty(L('Content unavailable','内容暂不可访问'),L('The project does not exist or you do not have access.','项目不存在或你无权访问。'),'<a class="btn" href="#/marketplace">'+L('Return to marketplace','返回借贷广场')+'</a>');
    else if(['released','released-frozen'].includes(key))html=revReleased(key);
    else if(key.startsWith('history'))html=revHistory(key);
    else html=revResult(key);
    if(revShareB()&&revShareSteps.includes(key)&&!['select','select-picked'].includes(key))html=html.replaceAll(CF.addrFull(revAddress),CF.addrFull(revOtherAddress)).replaceAll(revAddress,revOtherAddress).replaceAll(shortAddr(revAddress),shortAddr(revOtherAddress)).replaceAll('300.0000 ARU','200.0000 ARU').replaceAll('900.00','600.00').replaceAll('630.00','420.00');
    return '<div class="ls-revision ls-stack" data-screen="'+E(key)+'"'+(['token-current','token-burned','fund-token'].includes(key)?' data-demo-relation="'+E(JSON.stringify(revShareIdentity))+'"':'')+'>'+html+'</div>';
  }
  const revisionScenarios=()=>revisionInventory.map(([id,en,zh,group,role])=>({id:'ws718-'+id,label:[en,zh],available:true,route:revRoute(id),current:revKey()===id,description:['WS-718 · static screen · '+group,'WS-718 · 静态画面 · '+group],enter(){S.role=role||'asset';S.st='default';S.layer=null;S.demo=false;}}));

  [LIST,DETAIL,NEW].forEach(id=>CF.review.register(id, {
    group:['Lending Plaza','借贷广场'],
    parties:true,
    subject:()=>{if(revKey())return ['Static demonstration · '+revKey(),'静态演示画面 · '+revKey()];const p=id===DETAIL&&project();return p?[txt(p.name)+' · '+p.id+' · '+owner(p),txt(p.name)+' · '+p.id+' · '+owner(p)]:null;},
    perspective:key=>id===DETAIL?perspectiveTag(key):null,
    scenarios:()=>revKey()||id!==DETAIL?revisionScenarios():revisionScenarios().concat([
      ['collateral',['Collateral overview','质押概览'],'global',p=>!D.terminal(p)],
      ['publish',['Ready to publish a request','待发布融资需求'],'financing',p=>!D.current(p)&&D.actions(p).publish],
      ['quotes',['Awaiting quotes','待机构报价'],'financing',p=>D.current(p)?.state==='open'],
      ['respond',['Awaiting quote confirmation','待确认报价'],'financing',p=>D.current(p)?.state==='quoted'],
      ['disbursed',['Disbursed','已放款'],'financing',p=>onChain(p,q=>q.l7?.state==='confirmed')],
      ['repaying',['Repayment in progress','还款中'],'repay',p=>onChain(p,q=>q.l8&&!q.l8.settledAt)],
      ['settled',['Financing settled','已结清'],'global',p=>p.state==='settled'],
      ['closed',['Project closed','项目已关闭'],'global',p=>p.state==='closed']
    ].map(([key,label,tab,match],i,all)=>{
      /* 当前项目已处在该阶段时就地展示；否则打开处在该阶段的示例项目，视角保持不变。
         “质押概览”是通用入口，不算阶段；当前阶段取项目命中的最靠后的一个。 */
      const here=project(),p=here&&match(here)?here:D.projects.find(match);
      const stageHere=here?all.map(x=>x[0]).filter((k,j)=>k!=='collateral'&&all[j][3](here)).pop():null;
      return {id:key,label,available:!!p,route:p?'/project/'+p.id:null,current:!!p&&p===here&&key===stageHere,sample:p&&p!==here?p.id:'',
        description:p?['Demonstration project · '+p.id,'演示项目 · '+p.id]:['No demonstration project is in this stage','暂无处于该阶段的演示项目'],
        enter(){if(p){actionTabs[p.id]=tab;railExpanded=true;delete actionNodes[p.id+':'+tab];}}};
    }).concat(S.role==='asset'?[['pledge-select',['Pledge · select shares','质押 · 选择份额'],1,[]],['pledge-approve',['Pledge · full approval','质押 · 全量授权'],2,['TK-MH-2610-02#1']],['pledge-wait',['Pledge · approval processing','质押 · 授权处理中'],2,['TK-MH-2610-02#2']],['pledge-reuse',['Pledge · reuse and sign','质押 · 沿用授权并签名'],3,['TK-FREE-01','TK-FREE-02']]].map(([key,label,screen,ids])=>({
      id:key,label,route:'/project/FP-DEMO-001',available:!!D.project('FP-DEMO-001')&&ids.every(id=>D.selectable(D.token(id),D.project('FP-DEMO-001'))),
      description:['Pledge screen · demonstration data','质押画面 · 演示数据'],
      enter(){openPledge();selection=[...ids];feeQuote=feeSnapshot();step=screen;skipApprove=screen===3;}
    })):[]).concat([{
      id:'repay-action',current:false,label:['Try repayment · reset example','演示还款操作 · 重置示例'],
      available:!!CF.L8,route:'/project/'+(project()?.id||D.projects[0].id),
      description:['Resets the example, switches to the asset holder and opens approve & repay','重置示例，切为资产方并打开授权还款页'],
      enter(){setTimeout(()=>CF.L8.startDemo(),0);}
    }])),
    states:()=>revKey()?[]:id===LIST?['default','loading','empty','noresult','error','denied']:['default','loading','empty','error','denied'],
    route:()=>id===LIST?'/marketplace':id===NEW?'/project/new':'/project/'+D.projects.find(p=>!['review','returned','available'].includes(p.state)).id,
    beforeChange(proceed){if(busy||S.layer){CF.toast(L('Finish or cancel the current operation first.','请先完成或取消当前操作。'));return;}proceed();},
    reset(){S.st='default';reviewLoad='default';submitFail=false;closeRace=false;}
  }));

  CF.define(CF.LSView={id:'lending-marketplace',pages:[LIST,DETAIL,NEW],breadcrumbRoute:id=>id===LIST?CF.ENTRY[LIST]:null,dict:{en:{navHome:'Home',navAssets:'Assets Plaza',navPlaza:'Lending Plaza',navConsole:'My console',navDocs:'Docs',lsDetail:'Financing project',lsNew:'Create project'},zh:{navHome:'首页',navAssets:'资产广场',navPlaza:'借贷广场',navConsole:'我的控制台',navDocs:'文档',lsDetail:'融资项目详情',lsNew:'创建融资项目'}},layers:Object.assign(layers,Q?Q.layers:{}),beforeRender:saveDetail,afterRender:restoreDetail,onBeforeAct(act,v,e){if(Q&&Q.beforeAct(act,e))return true;if(act==='closelayer'&&ownLayer()){if(busy)return true;if(S.layer.key==='discard'){S.layer=discardLayer.layer;flowRestore=discardLayer;discardLayer=null;return true;}if(S.layer.key==='tokenHistory'&&flowFrames.length){backStep();return true;}requestClose();return true;}return false;},content(id){const revision=revisionScreen(revKey());if(revision!==null){setTimeout(footer,0);return '<p class="ls-demo-mark">'+L('Demonstration data','演示数据')+'</p>'+revision;}D.sweep();if(Q)Q.sweep();setTimeout(enhance,0);const mark='<p class="ls-demo-mark">'+L('Demonstration data','演示数据')+'</p>';return mark+(id===NEW?newPage():id===DETAIL?detailPage():listPage());},onAct(act,v,event){
    if(act==='ls-spec-select'){location.hash='#'+revRoute(v)+(event?.target?.dataset.share==='b'?'&share=b':'');return true;}
    if(revKey()&&act==='ls-spec-submit'){location.hash='#'+revRoute('submitted');return true;}
    if(revKey()&&act==='ls-param-retry'){location.hash='#'+revRoute('create-nohold');return true;}
    if(Q&&Q.onAct(act,v))return true;
    const p=project();
    try{
      if(act==='ls-record-retry'){recordLoads[v]='loading';setTimeout(()=>{delete recordLoads[v];CF.render();},350);return true;}
      if(act==='ls-back'){backStep();return true;}
      if(act==='ls-continue-edit'){if(discardLayer){S.layer=discardLayer.layer;flowRestore=discardLayer;discardLayer=null;}return true;}
      if(act==='ls-discard'){closeFlow();return true;}
      if(act==='ls-rail-toggle'){railExpanded=!railExpanded;return true;}
      if(act==='ls-chart-tab'||act==='ls-activity-all'){const y=window.scrollY;if(act==='ls-chart-tab')chartTab=v==='ratio'?'ratio':'value';else activityAll=!activityAll;requestAnimationFrame(()=>{window.scrollTo({top:y,behavior:'instant'});document.querySelector('[data-act="'+act+'"]'+(act==='ls-chart-tab'?'[data-v="'+chartTab+'"]':''))?.focus({preventScroll:true});});return true;}
      if(act==='ls-tab'){if(!p||!visibleFlows(p).includes(v))return true;actionTabs[p.id]=actionTabs[p.id]===v?'':v;railExpanded=true;refocus='ls-tab-'+v;return true;}
      if(act==='ls-node'){const[key,i]=v.split(':');if(!p||!visibleFlows(p).includes(key))return true;actionNodes[p.id+':'+key]={i:Number(i),at:flowSteps(p,key).stage};return true;}
      if(act==='ls-locate'){locateRecord(v);return true;}
      if(act==='ls-list'){S.layer=null;location.hash='#'+CF.ENTRY[LIST];return true;}
      if(act==='ls-new'){if(S.role!=='asset')throw Error('permission');selection=[];name='';kind='';rate='';expiry='';settle=[];editing=null;error='';pages.select=1;location.hash='#/project/new';return true;}
      if(act==='ls-fund-apply'){S.layer=null;if(CF.funder?.onboard)CF.funder.onboard();else CF.openLayer('modal','handoff','fund');return true;}
      if(act==='ls-view'){marketView=v==='table'?'table':'cards';setTimeout(()=>document.querySelector('.mk-views [data-v="'+marketView+'"]')?.focus({preventScroll:true}),0);return true;}
      if(act==='ls-chart-status'){filter.status=filter.status===v?'':v;writeFilters();return true;}
      if(act==='ls-token-view'){const y=window.scrollY;tokenView=v;requestAnimationFrame(()=>{document.querySelector('[data-act="ls-token-view"][data-v="'+v+'"]')?.focus({preventScroll:true});window.scrollTo({top:y,behavior:'instant'});});return true;}
      if(act==='ls-amend'){const t=D.project(v);if(!t||!D.mine(t))throw Error('permission');
        editing=t.id;name=txt(t.name);kind=t.kind;rate=String(Math.round(t.rate*10000)/100);expiry=t.expiry||'';settle=[...t.settle];error='';
        location.hash='#/project/new';return true;}
      if(act==='ls-create'){createProject();return true;}
      if(act==='ls-detail'){pages.tokens=pages.demands=1;goto(v);return true;}
      if(act==='ls-sort-column'){filter.sort=v==='newest'&&(!filter.sort||filter.sort==='newest')?'oldest':v;writeFilters();return true;}
      if(act==='ls-filter'){const next={};['keyword','vmin','vmax','amin','amax'].forEach(k=>{const el=document.getElementById('ls-'+k);next[k]=el?el.value:filter[k];});
        const over=[['v','vmin','vmax'],['a','amin','amax']].find(([,a,b])=>next[a]!==''&&next[a]!=null&&next[b]!==''&&next[b]!=null&&+next[a]>+next[b]);
        if(over){rangeError=over[0];rangeDraft=next;advancedOpen=true;refocus='ls-'+over[1];return true;}
        rangeError='';rangeDraft=null;Object.assign(filter,next);writeFilters();return true;}
      if(act==='ls-clear'){filter={};rangeError='';rangeDraft=null;S.st='default';writeFilters();return true;}
      if(act==='ls-page'){const [k,n]=v.split(':');pages[k]=Math.max(1,+n);return true;}
      if(act==='ls-pledge'){openPledge();return true;}
      if(act==='ls-sign-pledge'){signPledge();return true;}
      if(act==='ls-approve'){signApproval();return true;}
      if(act==='ls-step-next'){if(!selection.length)return true;error='';confirmationChanges=[];
        if(S.layer?.key==='pledge'){if(step===1){skipApprove=D.approvalsReady(p,selection);step=skipApprove?3:2;}else if(step===2&&D.approvalsReady(p,selection))step=3;}
        else if(S.layer?.key==='release'&&step===1&&releaseValue(p)<=D.numbers(p).withdraw)step=2;return true;}
      if(act==='ls-step-back'){error='';confirmationChanges=[];step=S.layer?.key==='pledge'&&step===3&&skipApprove?1:Math.max(1,step-1);return true;}
      if(act==='ls-settle'){settle=settle.includes(v)?settle.filter(x=>x!==v):[...settle,v];setTimeout(()=>document.querySelector('[data-act="ls-settle"][data-v="'+v+'"]')?.focus({preventScroll:true}),0);return true;}
      if(act==='ls-publish'){openPublish();return true;}
      if(act==='ls-publish-confirm'){signPublish();return true;}
      if(act==='ls-payee-retry'){payeeScene='ready';refocus='ls-payee';return true;}
      if(act==='ls-payee-register'){if(!guarded(p))return true;publishDraft=true;const back='/project/'+p.id+'?action=publish';S.layer=null;location.hash='#'+(CF.ENTRY['P-F-EA-01']||'/company-accounts')+'?'+new URLSearchParams({return:back,from:'publish'});return true;}
      if(act==='ls-contract-retry'){contractScene='ready';return true;}
      if(act==='ls-param-retry'){typeScene='configured';refocus='ls-kind';return true;}
      if(act==='ls-release'){openRelease();return true;}
      if(act==='ls-sign-release'||act==='ls-release-fees'){signRelease();return true;}
      if(act==='ls-token-history'||act==='ls-token-detail'){historyToken=v;open('tokenHistory','drawer');return true;}
      if(act==='ls-more'){advancedOpen=!advancedOpen;setTimeout(()=>document.querySelector('[data-act="ls-more"]')?.focus({preventScroll:true}),0);return true;}
      if(act==='ls-tf-reset'){tokenFilter={};pages.tokens=1;return true;}
      if(act==='ls-event-record'){const a=D.applications.find(a=>a.id===v&&a.project===p.id);if(!a||!guarded(p))return true;clearSelection();historyToken=a.tokens[0];open('tokenHistory');setTimeout(()=>document.getElementById('record-'+a.id)?.scrollIntoView({block:'start'}),0);return true;}
      if(act==='ls-demo-project'&&v==='expire'){
        /* 演示到达有效期至：待审核 / 已退回随即关闭；配置进行中暂不处理，等回写。 */
        if(D.terminal(p)||p.expired){CF.toast(L('This project has already ended or expired.','该项目已终结或已到期。'));return true;}
        p.expiry=D.today();p.expires=new Date(D.now()-1000).toISOString();D.sweep();D.save();
        CF.toast(p.state==='closed'?L('Valid-until date reached. The project closed automatically.','已到达有效期至，项目自动关闭。')
          :p.deploying?L('Valid-until date reached while the contracts are being configured. The project is handled once the result is written back.','已到达有效期至，合约配置进行中，等结果回写后按结果处理。')
          :L('Valid-until date reached.','已到达有效期至。'));
        return true;}
      if(act==='ls-demo-project'){
        try{D.decideProject(p,v,v==='return'?['The pledge rate needs to match the agreed terms.','项目质押率需与约定条款一致，请修改后重新提交。']:null);
          if(p.state==='closed'&&p.closeReason==='expiry'){CF.toast(v==='approve'?L('Approved and the approval message was sent. The project had reached its valid-until date, so it closed right away.','已审核通过并发送审核通过消息；项目已到达有效期至，随即自动关闭。'):L('The project had reached its valid-until date and closed.','项目已到达有效期至，随即自动关闭。'));}
          else CF.toast(v==='submit'?L('Approval submitted. The contracts are being configured.','运营已提交通过，合约配置中。')
            :v==='approve'?L('Approved. The shared contracts are configured for this project.','已通过，已为本项目配置共用合约。')
            :v==='deployFailed'?L('Configuration failed. Operations will start it again.','配置失败，由运营再次发起。')
            :L('Returned to the asset holder.','已退回资产方。'));}
        catch(ex){showError(ex);}return true;}
      if(act==='ls-pledge-notifications'){if(guarded(p))open('pledgeNotifications');return true;}
      if(act==='ls-close'){if(guarded(p))open('close');return true;}
      if(act==='ls-close-confirm'){
        /* 演示并发：运营的提交通过先生效时，本次关闭被拒，项目不变化。 */
        if(closeRace&&p.state==='review'&&!p.deploying)D.decideProject(p,'submit');
        try{D.close(p);}catch(ex){showError(ex);CF.render();return true;}
        closeFlow();return true;}
      if(act==='ls-end-demand'){if(guarded(p))open('endDemand');return true;}
      if(act==='ls-end-confirm'){signWithdraw();return true;}
      if(act==='ls-copy'){copyHash(v);return true;}
      if(act==='ls-quote'){const q=D.project(v);if(!D.actions(q).quote){CF.toast(quoteReason(q));return true;}CF.openLayer('modal','handoff','quote');return true;}
      if(act==='ls-handoff'){CF.openLayer('modal','handoff',v);return true;}
      if(act==='ls-demo-project'){const id=document.getElementById('ls-demo-project').value;S.demo=false;S.st='default';goto(id);return true;}
      if(act==='ls-demo-event'){externalEvent(v);return true;}
    }catch(ex){showError(ex);if(!S.layer)CF.toast(error);return true;}
    return false;
  }});
  CF.LSView.footer=footer;
  document.addEventListener('toggle',e=>{if(e.target.dataset.record){if(e.target.open)expandedRecords.add(e.target.dataset.record);else expandedRecords.delete(e.target.dataset.record);}},true);
  document.addEventListener('input',e=>{if(e.target.id==='ls-name')name=e.target.value;if(e.target.id==='ls-rate')rate=e.target.value;if(e.target.id==='ls-expiry')expiry=e.target.value;if(e.target.id==='ls-amount'){amount=e.target.value;const p=project();if(p){const box=document.getElementById('ls-amount-over'),o=overBy(p);if(box)box.textContent=overText(p);e.target.setAttribute('aria-invalid',String(!!o));const b=document.querySelector('[data-act="ls-publish-confirm"]');if(b&&!busy)b.disabled=o>0;}}});
  document.addEventListener('change',e=>{
    if(e.target.dataset.filter&&e.target.dataset.filter.startsWith('ls-')){
      const id=e.target.dataset.filter,key=id.replace('ls-','');
      filter[key]=Array.from(document.querySelectorAll('[data-filter="'+id+'"]')).filter(b=>b.checked).map(b=>b.value).join(',');
      refocus=e.target.id;writeFilters();return;
    }
    const el=e.target;if(el.id==='ls-payee'){payeeId=el.value;error='';refocus=el.id;CF.render();}
    if(el.id==='ls-kind'){kind=el.value;selection=[];pages.select=1;refocus=el.id;CF.render();}
    if(el.id==='ls-demo-record-state'){const id=document.getElementById('ls-demo-record').value;recordLoads[id]=el.value;CF.render();}
    if(el.dataset.tokenAll){const list=pledgeCandidates(project()),addr=signAddress()||D.holderOf(list[0]);selection=el.checked?list.filter(t=>D.holderOf(t)===addr).slice(0,D.BATCH_MAX).map(t=>t.id):[];if(S.layer?.key==='pledge'){feeQuote=feeSnapshot();confirmationChanges=[];}CF.render();setTimeout(()=>document.querySelector('[data-token-all]')?.focus(),0);}
    if(el.dataset.releaseAll){const open=releaseCandidates(project()).filter(t=>!waterHeld(project(),t)),addr=signAddress()||(open[0]?D.holderOf(open[0]):'');selection=el.checked?open.filter(t=>D.holderOf(t)===addr).slice(0,D.BATCH_MAX).map(t=>t.id):[];feeQuote=feeSnapshot();confirmationChanges=[];error='';CF.render();setTimeout(()=>document.querySelector('[data-release-all]')?.focus(),0);}
    if(el.dataset.token){const id=el.dataset.token;selection=el.checked?[...new Set([...selection,id])].slice(0,D.BATCH_MAX):selection.filter(x=>x!==id);if(['pledge','release'].includes(S.layer?.key)){feeQuote=feeSnapshot();confirmationChanges=[];error='';}CF.render();setTimeout(()=>document.querySelector('[data-token="'+id+'"]')?.focus(),0);}
    if(['ls-tf-state','ls-tf-going','ls-tf-keyword'].includes(el.id)){tokenFilter[el.id.slice(6)]=el.value;pages.tokens=1;refocus=el.id;CF.render();}
    if(el.id==='ls-approval-outcome')approvalOutcome=el.value;if(el.id==='ls-withdraw-wallet')withdrawWallet=el.value;if(el.id==='ls-contract-scene'){contractScene=el.value;CF.render();}if(el.id==='ls-freeze-outcome')freezeOutcome=el.value;if(el.id==='ls-payee-scene'){payeeScene=el.value;CF.render();}if(el.id==='ls-type-scene'){typeScene=el.value;CF.render();}
    if(el.id==='ls-outcome')outcome=el.value;if(el.id==='ls-gate')executionGate=el.value;if(el.id==='ls-submit-fail')submitFail=el.checked;if(el.id==='ls-close-race')closeRace=el.checked;
    if(el.id==='ls-sort'){filter.sort=el.value;writeFilters();refocus=el.id;CF.render();}
  });
  document.addEventListener('click',e=>{
    if(CF.AM && ![LIST,DETAIL,NEW].includes(S.page))return;
    savePosition();const a=e.target.closest('a');if(a&&!(CF.AM&&a.getAttribute('href')==='#/assets')&&['#/','#/assets','#/console'].includes(a.getAttribute('href'))){e.preventDefault();if(a.getAttribute('href')==='#/assets'&&document.querySelector('script[src]')){location.href='../03-资产广场/资产广场.html#/assets';return;}CF.openLayer('modal','handoff',a.getAttribute('href')==='#/console'?'console':'other');}
    const el=e.target.closest('[data-act]');if(el&&el.dataset.act==='clearfilter')filter={};
    if(el&&el.dataset.act==='role'){reviewReturn=false;S.layer=null;error='';selection=[];}
    if(el&&el.dataset.act==='closelayer'&&busy){e.stopImmediatePropagation();return;}
  });
  /* 勾选行：点整行即勾选，弹层会拦截冒泡，所以在捕获阶段处理。 */
  document.addEventListener('click',e=>{const pick=e.target.closest('.ls-pick-row');if(pick&&!e.target.closest('input,label,button,a'))pick.querySelector('input[data-token]')?.click();},true);
  document.addEventListener('keydown',e=>{
    if(e.target.matches('.ls-project-row,.ls-financing-row,.ls-token-row')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click();return;}
    if(e.target.matches('.ls-flow-axis [role=tab]')&&['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();const axis=e.target.closest('.ls-flow-axis'),tabs=[...axis.querySelectorAll('[role=tab]')],i=tabs.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowDown'?1:tabs.length-1))%tabs.length;tabs[next].click();return;}
    if(e.key==='Enter'&&/^ls-(keyword|vmin|vmax|amin|amax)$/.test(e.target.id)){e.preventDefault();document.querySelector('[data-act=\"ls-filter\"]').click();return;}
    const dialog=document.querySelector('#layers [role="dialog"]');if(!dialog)return;
    if(e.key==='Escape'&&busy){e.stopImmediatePropagation();return;}
  });
  window.addEventListener('hashchange',()=>{if(CF.AM && !/^\/(project|marketplace)(?:[/?]|$)/.test(path()))return;savePosition();clearSelection();S.layer=null;reviewReturn=false;railExpanded=false;reviewScroll=0;expandedRecords.clear();syncRoute();error='';pages.tokens=pages.demands=1;const isList=/^\/marketplace(?:\?|$)/.test(path());if(isList){listRoute=path();filter=readFilters(listRoute);}pendingAction=new URLSearchParams(path().split('?')[1]||'').get('action');if(pendingAction!=='publish')publishDraft=false;setTimeout(()=>{if(isList)restorePosition();else{deepAction();window.scrollTo(0,0);}},0);});
  function deepAction(){if(!pendingAction)return;const action=pendingAction;pendingAction=null;const p=project();if(Q&&['quote','quote_confirm'].includes(action)){if(p&&detailScope(p)==='full')Q.deepAction(action);return;}if(!p||!D.mine(p))return;if(action==='pledge')openPledge();else if(action==='publish')openPublish();else if(action==='withdraw'||action==='redeem')openRelease();else if(action==='enter_pool'){clearSelection();const ref=new URLSearchParams(path().split('?')[1]||'').get('application'),a=D.applications.find(a=>a.project===p.id&&a.id===ref);if(a){historyToken=a.tokens[0];open('tokenHistory','drawer');}}else if(action==='token'){const id=new URLSearchParams(path().split('?')[1]||'').get('token');if(id){historyToken=id;open('tokenHistory','drawer');}}}
  // The timer only updates simulated deadline outcomes. It never performs network work.
  setInterval(()=>{if(D.sweep())CF.render();},1000);
  if(!path()||path()==='/')location.hash='#/marketplace';syncRoute();if(/^\/marketplace(?:\?|$)/.test(path())){listRoute=path();filter=readFilters(listRoute);}pendingAction=new URLSearchParams(path().split('?')[1]||'').get('action');if(!CF.deferBoot)CF.boot();setTimeout(()=>{if(CF.AM && !/^\/(project|marketplace)(?:[/?]|$)/.test(path()))return;if(/^\/marketplace(?:\?|$)/.test(path()))restorePosition();else{deepAction();window.scrollTo(0,0);}},0);
})(window.CF);
