/* WS-372: funds-side extension of the shared login module.
 * Sign-in belongs to the shared trunk; this module owns onboarding, review status and account settings.
 * All provider, email, institution-template and review responses are local simulations.
 * No signature, account, message, upload or server security operation is performed. */
(function(CF){
  'use strict';
  const S=CF.S,L=CF.L,esc=CF.esc,$=id=>document.getElementById(id);
  // 本期固定客服邮箱。需求方尚未提供真实地址；示例值与标识集中维护，不读用户或运营配置。
  const SUPPORT=Object.freeze({email:'support@example.test',example:true});
  function supportEmail(inline=false){return `<span class="funder-support">${inline?'':`<span class="login-caption">${L('Support email','客服邮箱')}</span>`}<span class="funder-support-address">${esc(SUPPORT.email)}</span>${SUPPORT.example?`<span class="login-caption">${L('(example)','（示例）')}</span>`:''}${CF.copyBtn('f-copy-support',SUPPORT.email,L('Copy support email','复制客服邮箱'))}<span class="funder-support-fallback login-caption" role="status" hidden>${L('Automatic copy is unavailable. Select the full email above to copy it.','自动复制不可用，请选中上方完整邮箱手动复制。')}</span></span>`;}
  async function copySupport(element){
    try{await navigator.clipboard.writeText(SUPPORT.email);CF.toast(L('Support email copied','客服邮箱已复制'));}
    catch(e){if(!element?.isConnected)return;element.querySelector('.funder-support-fallback').hidden=false;const range=document.createRange();range.selectNodeContents(element.querySelector('.funder-support-address'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);}
  }
  const supportBody=text=>esc(text).replace(esc(SUPPORT.email),supportEmail(true));
  const address='0x1111111111111111111111111111111111111111',other='0x2222222222222222222222222222222222222222';
  const pages={
    'P-L21':['portal','/funder/register','Institution registration','机构注册'],
    'P-L22':['portal','/funder/status','Application status and review records','申请状态与审核记录'],
    'P-L23':['portal','/funder/account','User information','用户信息'],
    'DEMO-F-GATE':['portal','/demo/funder/action','Funding access · demo','出资权限 · 演示页']
  };
  const dict={en:{},zh:{}};
  Object.entries(pages).forEach(([id,p])=>{CF.PAGES[id]={end:'asset',layout:p[0],navKey:id,auth:['P-L21','P-L22','P-L23'].includes(id)};CF.ENTRY[id]=p[1];dict.en[id]=p[2];dict.zh[id]=p[3];});
  const blank=()=>({exists:false,address,created:null,email:'',status:'draft',disabled:false,form:{name:'',country:'',identifierType:'',identifier:'',institutionType:'',registeredAddress:'',regulator:'',license:'',contactName:'',contact:'',dialRegion:'',phone:'',files:[]},submitted:null,reviewed:null,records:[],version:0});
  const F={account:blank(),accounts:{},connected:'',change:false,inFlow:false,
    busy:'',error:null,fieldErrors:{},otp:null,emailInput:'',codeInput:'',reauthUntil:0,
    emailEntryError:null,emailMode:'initial',emailGeneration:0,emailFocus:'',emailCompleted:false,emailRetry:false,autoCodeAttempt:'',puzzleReturn:'page',emailStage:'auth',connectionOrigin:'auth',signPurpose:'email',signatureResult:'success',connectionResult:'success',
    saveResult:'success',emailResult:'success',template:'ready',load:'ready',upload:'idle',providerMode:'single',duplicateResult:false,
    sessionUntil:0,returnTo:'',replayed:0,gate:'idle',contract:null,signatureStarted:0,challenge:0,
    uploadVersion:0,uploadFault:false,uploadRejected:[],dialOpen:false,dialQuery:'',dialActive:'',submitError:null,noticeFault:false,replaceTarget:'',reviewCheck:'',preferenceState:'',savedPreferences:null,storageFailed:false,downgrade:false,latestCode:'123456',sends:{},pendingSubmission:false,emailFlow:false,notes:[],generation:0,layerOpen:false,focusBack:null};
  /* 机构证明材料是一个多份文件集合：逐件保留名称、大小与上传结果；旧演示数据的单文件字段读取时并入集合。 */
  let fileSeq=0;
  const fileId=()=>'doc-'+(++fileSeq);
  function normalizeForm(form){
    if(!form)return form;
    if(!Array.isArray(form.files))form.files=form.file?[{id:fileId(),name:form.file,size:form.fileSize||0,status:form.fileStatus==='loading'?'failed':(form.fileStatus||'done'),demo:!!form.fileDemo}]:[];
    form.files=form.files.filter(f=>f&&f.name).map(f=>({id:f.id||fileId(),name:f.name,size:f.size||0,status:['done','failed','uploading'].includes(f.status)?f.status:'done',demo:!!f.demo,at:f.at||''}));
    delete form.file;delete form.fileSize;delete form.fileStatus;delete form.fileDemo;
    return form;
  }
  const docs=form=>(form&&form.files)||[];
  const docsReady=form=>docs(form).filter(f=>f.status==='done');
  const docsUploading=form=>docs(form).some(f=>f.status==='uploading');
  const docsFailed=form=>docs(form).some(f=>f.status==='failed');
  function normalizeAccount(a){normalizeForm(a.form);normalizeForm(a.submittedForm);if(a.pending)normalizeForm(a.pending.form);return a;}
  // Records contain action metadata only. Submission sequence is an internal stale-write guard.
  function identity(form){const clean=v=>String(v||'').normalize('NFKC').replace(/\s+/g,'').toUpperCase();return (form.identifierType||'REG_NO')+':'+((form.identifierType||'REG_NO')==='REG_NO'?clean(form.country)+':':'')+clean(form.identifier);}
  function recordOf(a,source=a){return {sequence:source.sequence||source.version,submitter:source.submitter||a.accountId||a.address,submitted:source.submitted,reviewed:source.reviewed||null,status:source.status,reviewer:source.reviewed?(source.reviewer||''):'',additional:source.additional||'',issues:JSON.parse(JSON.stringify(source.issues||[]))};}
  function normalizeRecords(a){
    if(!a.boundIdentity){const prior=(a.history||[]).slice().reverse().find(h=>h.status==='verified');if(a.status==='verified'&&a.submittedForm)a.boundIdentity=identity(a.submittedForm);else if(prior?.form)a.boundIdentity=identity(prior.form);}
    a.records=(a.records||a.history||[]).map(h=>recordOf(a,h));delete a.history;
    if(a.version&&a.status!=='draft'&&!a.records.some(r=>r.sequence===a.version))a.records.push(recordOf(a));
  }
  function recordDecision(a){normalizeRecords(a);const index=a.records.findIndex(r=>r.sequence===a.version);if(index>=0)a.records[index]=recordOf(a);if(a.status==='verified')a.boundIdentity=identity(a.submittedForm||a.form);}
  function reviewEvents(records){
    const ordered=records.slice().sort((a,b)=>a.sequence-b.sequence);
    return ordered.flatMap((record,index)=>{
      const previous=ordered[index-1];
      const label=previous?.status==='rejected'?['Resubmitted after changes','修改后提交']:previous?.status==='verified'?['Updated details submitted','变更资料提交']:record.sequence===1?['Application submitted','提交申请']:['Application resubmitted','再次提交'];
      const events=[{kind:'submission',label,actor:record.submitter,at:record.submitted,record}];
      if(record.reviewed&&['verified','rejected'].includes(record.status))events.push({kind:record.status,label:record.status==='verified'?['Application approved','审核通过']:['Application rejected','审核驳回'],actor:record.reviewer,at:record.reviewed,record});
      return events;
    });
  }
  function reviewTimeline(records,operations=false){
    const events=reviewEvents(records);
    if(!events.length)return `<p class="login-caption">${L('No submission or review activity yet.','暂无提交与审核记录。')}</p>`;
    return `<ol class="certification-timeline" aria-label="${L('Submission and review activity, earliest first','提交与审核过程，按时间正序')}">${events.map(event=>`<li class="certification-event" data-event="${event.kind}"><div class="certification-event-head"><strong>${L(...event.label)}</strong>${event.kind==='submission'&&event.record.status==='submitted'?CF.tag('warn',L('Awaiting review','待审核')):''}</div><div class="certification-event-meta"><span>${event.kind==='submission'?`${L('Funder','资金方')} · ${/^0x[0-9a-f]{40}$/i.test(event.actor||'')?CF.addrCopy(event.actor):esc(event.actor||'—')}`:operations?`${L('Operations','运营人员')} · ${esc(event.actor||'—')}`:L('Operations review','运营审核')}</span><time datetime="${esc(event.at||'')}">${time(event.at)}</time></div>${event.kind==='rejected'?`<div class="certification-event-reason"><b>${L('Rejection reason','驳回原因')}</b>${issuesHTML(event.record)}</div>`:''}</li>`).join('')}</ol>`;
  }
  function read(){try{F.accounts=JSON.parse(localStorage.getItem('hc_funder_demo')||'{}');Object.values(F.accounts).forEach(normalizeRecords);S.lang=localStorage.getItem('hc_funder_language')||S.lang;}catch(e){F.accounts={};}}
  /* 未提交的填写内容不入库：只保存账户级事实与已成功提交的版本，本次填写仅存在于当前会话。 */
  function persist(){normalizeRecords(F.account);F.account.notes=F.notes;const {form,...stored}=F.account;try{F.accounts[F.account.address]=stored;localStorage.setItem('hc_funder_demo',JSON.stringify(F.accounts));F.storageFailed=false;return true;}catch(e){F.storageFailed=true;return false;}}
  function hydrate(a){F.account=F.accounts[a]?JSON.parse(JSON.stringify(F.accounts[a])):blank();F.account.form={...blank().form,...JSON.parse(JSON.stringify(F.account.submittedForm||{}))};F.account.address=a;normalizeRecords(F.account);F.notes=F.account.notes||[];F.pendingSubmission=!!F.account.pending;F.downgrade=!!F.account.reviewPending;F.change=false;F.emailFlow=false;F.otp=null;F.fieldErrors={};F.emailInput=F.account.email;F.reviewCheck='';normalizeAccount(F.account);if(F.account.submittedForm)F.account.submittedFields=fieldsFrom(F.account.submittedForm,F.account.template);}
  function response(){F.contract={session_state:S.role==='fund'&&!F.account.disabled?'authenticated':'guest',identity_type:'funder',completeness_level:S.role!=='fund'||F.account.disabled?'L0':({draft:'L0',submitted:'L1',rejected:'L2',verified:'L3'}[F.account.status]),account_id:F.account.exists?'DEMO-FUNDER':''};}
  function btn(en,zh,act,v='',kind='',disabled=false){return `<button type="button" class="btn ${kind}" data-act="f-${act}" data-v="${esc(v)}" ${disabled?'disabled':''}>${L(en,zh)}</button>`;}
  function link(en,zh,act,v=''){return `<button type="button" class="btn-link" data-act="f-${act}" data-v="${esc(v)}">${L(en,zh)}</button>`;}
  function go(path){if(path==='/')path='/assets';if(F.emailFlow){F.generation++;F.emailFlow=false;F.otp=null;F.busy='';}S.menu=null;S.layer=null;F.error=null;F.load='ready';if(location.hash==='#'+path){if(CF.ENTRY[S.page]===path)CF.render();}else location.hash='#'+path;}
  function open(key,data){if(!S.layer&&!F.layerOpen){const el=document.activeElement;F.focusBack=el?{id:el.id,act:el.dataset.act,value:el.dataset.v}:null;}CF.openLayer('modal','f-'+key,data);queueMicrotask(afterRender);}
  function error(){return F.error?`<p class="note red" role="alert">${L(...F.error)}</p>`:'';}
  function stamp(){return `<p class="funder-stamp">${L('Demonstration data','演示数据')}</p>`;}
  function time(t){return t?CF.fmtTime(t):'—';}
  function status(s=F.account.status){return L(...({draft:['Registration not submitted','未提交'],submitted:['Under review','审核中'],rejected:['Rejected','已驳回'],verified:['Verified','已认证']}[s]));}
  function tag(s=F.account.status){return CF.tag(s==='verified'?'ok':s==='rejected'?'danger':'warn',status(s));}
  const walletCare=()=>L("This wallet is your only way to sign in, and it can't be changed after linking. Make sure you'll keep long-term access to it.",'该钱包是你唯一的登录方式，绑定后不可更换，请确保长期可访问。');
  const emailCare=()=>L('Use a long-lived company mailbox and verify it with an email code. Review results and account notices are available in the platform message center.','请使用长期有效的企业邮箱并完成验证码验证。审核结果与账号通知请在平台消息中心查看。');
  /* 钱包地址按详情口径：完整地址标签 + 复制（公共 cf-addr-copy）。 */
  function wallet(a=F.account.address,explorer=false){return `<div class="funder-line">${CF.addrFull(a)}${explorer?explorerBtn(a):''}</div>`;}
  /* 区块浏览器是快捷入口：只留跳转图标，文案进 title / aria-label；点按仍打开同一确认弹窗。 */
  function explorerBtn(a){const t=L('Block explorer','区块浏览器');return `<button type="button" class="vw-explorer funder-explorer" data-act="f-explorer" data-v="${esc(a)}" title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></button>`;}
  function head(en,zh,desc='',meta=''){return `<div class="page-head"><div><p class="vw-eyebrow login-eyebrow">${L('Account · Funder','账户 · 资金方')}</p><h1 class="page-title">${L(en,zh)}</h1>${desc?`<p class="page-desc">${desc}</p>`:''}${meta}</div></div>`;}
  /* WS-738 · 资金方账户分段切换：用户信息 / 申请状态与审核记录，与账户菜单同一组入口。 */
  function funderTabs(current){
    const tabs=[['account','User information','用户信息'],['status','Application status','申请状态']];
    return `<nav class="login-tabs" aria-label="${L('Account sections','账户分区')}">${tabs.map(t=>`<button type="button" ${t[0]===current?'aria-current="page"':`data-act="f-${t[0]}"`}>${L(t[1],t[2])}</button>`).join('')}</nav>`;
  }
  /* 当前登录钱包的链上地址：复制 + Etherscan（真实字段 F.account.address）。 */
  function walletPill(a=F.account.address){return CF.Vena?CF.Vena.hashPill(a,'address',{label:L('wallet address','钱包地址')}):CF.addrCopy(a);}
  /* 与资产方用户中心同一骨架：单张资料卡、左列分区标题、右侧内容；事实行为标签 / 值对齐。 */
  function profile(sections){return `<div class="card login-profile funder-profile">${sections.filter(Boolean).join('')}</div>`;}
  function section(id,en,zh,body,required=false){return `<section class="login-profile-section" ${id?`id="${id}"`:''} aria-labelledby="${id||'f-sec-'+en.replace(/\W+/g,'-').toLowerCase()}-title"><h2 id="${id||'f-sec-'+en.replace(/\W+/g,'-').toLowerCase()}-title">${required?CF.fieldLabel(L(en,zh),true):L(en,zh)}</h2><div class="login-profile-body">${body}</div></section>`;}
  function facts(rows){return `<dl class="login-fields login-identity-fields login-account-fields">${rows.map(r=>`<div><dt>${L(r[0],r[1])}</dt><dd>${r[2]}</dd></div>`).join('')}</dl>`;}
  function profileFields(items){return `<dl class="login-fields login-identity-fields">${items.map(r=>`<div ${r[3]==='registeredAddress'?'class="funder-field-wide"':''}><dt>${L(r[0],r[1])}</dt><dd>${esc(r[3]?fieldValue(r):String(r[2]||'—'))}</dd></div>`).join('')}</dl>`;}
  function later(fn,delay=650){const generation=F.generation;setTimeout(()=>{if(generation===F.generation){fn();CF.render();queueMicrotask(afterRender);}},delay);}
  /* 连接钱包只服务于修改联系邮箱的本人再认证；登录连接由主干承担。 */
  function connect(origin='auth'){
    F.connectionOrigin=origin;F.error=null;F.busy='';
    if(['missing','sdk'].includes(F.connectionResult)){
      F.error=F.connectionResult==='missing'?['No wallet detected. Install or enable a compatible wallet, or use a mobile wallet.','未检测到钱包。请安装或启用兼容钱包，或使用移动端钱包。']:['Wallet connection is temporarily unavailable. Please retry.','钱包连接暂时不可用，请重试。'];
      open('email');return;
    }
    open('connect');
  }
  function connectionDone(cancel=false){
    S.layer=null;
    if(cancel||['cancel','locked'].includes(F.connectionResult)){
      F.connected='';F.busy='';F.error=F.connectionResult==='locked'?['Your wallet is locked. Unlock it, then connect again.','你的钱包处于锁定状态，请解锁后重新连接。']:['You cancelled the connection request. Connect again to continue.','你取消了连接请求，重新连接即可继续。'];
      open('email');return;
    }
    F.connected=F.connected===other?other:address;open('email');
  }
  function requestSign(){
    if(F.busy)return;
    F.error=null;F.signPurpose='email';
    if(F.connected!==F.account.address){F.error=F.connected?['The connected wallet differs from your signed-in account. Switch back before signing.','当前钱包与登录账号不一致，请切回登录钱包后签名。']:['Connect your wallet before signing.','请先连接钱包后签名。'];open('email');return;}
    F.signatureStarted=Date.now();F.challenge++;F.busy='sign';open('signature');
  }
  function signatureDone(cancel=false){
    if(F.busy!=='sign')return;
    const r=cancel?'cancel':F.signatureResult;
    S.layer=null;
    if(r==='slow'&&!cancel){CF.render();return;}
    F.busy='';
    if(r==='expired'||Date.now()-F.signatureStarted>300000){F.challenge++;F.error=['The signature request expired. A new request is ready; sign again.','签名请求已过期，已重新获取，请再次签名。'];}
    else if(r==='cancel')F.error=['Signing was cancelled. You can try again.','已取消签名，你可以重新尝试。'];
    else if(r==='failed')F.error=['The signature could not be verified. Please try again.','签名验证失败，请重试。'];
    else if(r==='changed'){F.connected=other;F.error=['Your wallet address changed. This signature was stopped.','钱包地址已变化，本次签名已中止。'];}
    else {F.reauthUntil=Date.now()+600000;F.emailStage='edit';F.emailFocus='email';F.error=null;}
    open('email');
  }
  /* 业务名称取自字段命名与术语对照表；标识类型存代码、显示业务全称，切换语言不改变取值。 */
  const identifierTypes={USCC:['Unified social credit code (USCC)','统一社会信用代码（USCC）'],LEI:['Legal entity identifier (LEI)','法人机构识别编码（LEI）'],REG_NO:['Business registration number (REG_NO)','商业登记号（REG_NO）']};
  const identifierTypeName=v=>identifierTypes[v]?L(...identifierTypes[v]):'';
  /* 业务联系人信息：姓名、邮箱、电话（区号 + 号码）均为机构资料，随提交、审核和回显；模版调整不移除这三项。 */
  function fieldsFrom(form,template){
    const f=form||{};
    return [['Legal entity name','机构名称',f.name,'name'],['Country of incorporation','注册国家或地区',f.country,'country'],['Entity identifier type','标识类型',f.identifierType||'','identifierType'],['Entity identifier','机构唯一标识',f.identifier,'identifier'],['Institution type','机构类型',f.institutionType||'—','institutionType'],['Registered office address','注册地址',f.registeredAddress||'—','registeredAddress'],['Regulatory authority','监管机构',f.regulator||'—','regulator'],['Financial licence number','金融牌照编号',f.license||'—','license'],['Business contact name','业务联系人姓名',f.contactName||'—','contactName'],['Business contact email','业务联系人邮箱',f.contact||'—','contact'],['Business contact phone','业务联系人电话',{region:f.dialRegion||'',phone:f.phone||''},'contactPhone'],['Institution supporting documents','机构证明材料',docs(form).length,'files']];
  }
  function fields(){return fieldsFrom(F.account.form,F.activeTemplate);}
  function fieldValue(row){return row[3]==='contactPhone'?phoneText(row[2]):row[3]==='identifierType'?(identifierTypeName(row[2])||'—'):row[3]==='files'?L(row[2]+' files',row[2]+' 份'):String(row[2]||'—');}

  /* 电话区号：已分配国际电话区号的国家和地区，名称按当前语言取浏览器区域名；共用区号的国家或地区分别列出，保存所选地区代码。 */
  const DIAL=Object.fromEntries('AF93 AX358 AL355 DZ213 AS1 AD376 AO244 AI1 AG1 AR54 AM374 AW297 AU61 AT43 AZ994 BS1 BH973 BD880 BB1 BY375 BE32 BZ501 BJ229 BM1 BT975 BO591 BQ599 BA387 BW267 BR55 IO246 VG1 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 KY1 CF236 TD235 CL56 CN86 CX61 CC61 CO57 KM269 CG242 CD243 CK682 CR506 CI225 HR385 CU53 CW599 CY357 CZ420 DK45 DJ253 DM1 DO1 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FK500 FO298 FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 GL299 GD1 GP590 GU1 GT502 GG44 GN224 GW245 GY592 HT509 VA39 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IM44 IL972 IT39 JM1 JP81 JE44 JO962 KZ7 KE254 KI686 KP850 KR82 XK383 KW965 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 YT262 MX52 FM691 MD373 MC377 MN976 ME382 MS1 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 NU683 NF672 MK389 MP1 NO47 OM968 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1 QA974 RE262 RO40 RU7 RW250 BL590 SH290 KN1 LC1 MF590 PM508 VC1 WS685 SM378 ST239 SA966 SN221 RS381 SC248 SL232 SG65 SX1 SK421 SI386 SB677 SO252 ZA27 SS211 ES34 LK94 SD249 SR597 SJ47 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TK690 TO676 TT1 TN216 TR90 TM993 TC1 TV688 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 VE58 VN84 VI1 WF681 EH212 YE967 ZM260 ZW263'
    .split(' ').map(x=>[x.slice(0,2),x.slice(2)]));
  const regionNames={};
  function regionName(code){const lang=S.lang==='zh'?'zh-CN':'en';try{regionNames[lang]=regionNames[lang]||new Intl.DisplayNames([lang],{type:'region'});return regionNames[lang].of(code)||code;}catch(e){return code;}}
  const dialLabel=code=>DIAL[code]?regionName(code)+' +'+DIAL[code]:'';
  function dialOptions(query=''){
    const q=String(query).trim().toLocaleLowerCase().replace(/^\+/,'');
    return Object.keys(DIAL).map(code=>({code,name:regionName(code),dial:DIAL[code]}))
      .filter(o=>!q||o.name.toLocaleLowerCase().includes(q)||o.dial.startsWith(q)||o.code.toLowerCase()===q)
      .sort((a,b)=>a.name.localeCompare(b.name,S.lang==='zh'?'zh-CN':'en'));
  }
  /* 号码去掉空格、连字符和括号后判定；本原型为部分国家或地区演示号码规则，其余按“仅数字且区号与号码合计不超过 15 位”判定。 */
  const phoneDigits=v=>String(v||'').replace(/[\s\-()（）]/g,'');
  const PHONE_RULES={CN:/^(?:1[3-9]\d{9}|0?(?:10|2\d|[3-9]\d{2})\d{7,8})$/,HK:/^[2-9]\d{7}$/,MO:/^[268]\d{7}$/,TW:/^0?[2-9]\d{7,8}$/,SG:/^[3689]\d{7}$/,GB:/^0?[1-9]\d{8,9}$/,JP:/^0?[1-9]\d{8,9}$/,AU:/^0?[2-478]\d{8}$/};
  function phoneError(f){
    const raw=String(f.phone||'').trim(),n=phoneDigits(raw);
    if(!n)return ['Enter the phone number.','请填写电话号码。'];
    if(!f.dialRegion)return ['Select the country or region code first.','请先选择区号。'];
    if(/^(\+|00)/.test(n))return ['Enter the number without + or 00. The code is selected on the left.','号码不含国际拨号前缀，请去掉开头的 + 或 00。'];
    if(!/^\d+$/.test(n))return ['Use digits only. Spaces, hyphens and brackets are allowed.','号码只能包含数字，可使用空格、连字符或括号分隔。'];
    const rule=DIAL[f.dialRegion]==='1'?/^[2-9]\d{2}[2-9]\d{6}$/:PHONE_RULES[f.dialRegion];
    if(rule&&!rule.test(n))return [`This number doesn't match the format for ${regionName(f.dialRegion)}.`,`号码与${regionName(f.dialRegion)}的号码格式不符，请检查位数。`];
    if(!rule&&DIAL[f.dialRegion].length+n.length>15)return ['The code and number together cannot exceed 15 digits.','区号与号码合计不能超过 15 位。'];
    return null;
  }
  function phoneText(v){
    const n=phoneDigits(v&&v.phone);
    if(!n||!DIAL[v.region])return '—';
    return '+'+DIAL[v.region]+' '+n+L(' ('+regionName(v.region)+')','（'+regionName(v.region)+'）');
  }
  function contactErrors(f,only){
    const errors={},name=String(f.contactName||'').trim(),mail=String(f.contact||'').trim();
    if(!name)errors.contactName=['Enter the contact name.','请填写业务联系人姓名。'];
    else if([...name].length>100)errors.contactName=['Use up to 100 characters.','姓名最多 100 个字符。'];
    if(!mail)errors.contact=['Enter the contact email.','请填写业务联系人邮箱。'];
    else if(!emailValid(mail))errors.contact=['Enter a valid email address (up to 254 characters).','请输入有效邮箱，最多 254 个字符。'];
    if(!f.dialRegion)errors.dialRegion=['Select the country or region code.','请选择区号。'];
    const phone=phoneError(f);
    // 未选区号时号码处提示先选区号；整体校验时由区号项承担，避免同一原因出现两次。
    if(phone&&(only==='phone'||f.dialRegion||!phoneDigits(f.phone)))errors.phone=phone;
    return only?(errors[only]?{[only]:errors[only]}:{}):errors;
  }
  const notDocuments=row=>!['files','Institution document','Institution supporting documents'].includes(row[3]||row[0]);
  function fileSize(size){return size>=1048576?(size/1048576).toFixed(1)+' MB':Math.max(1,Math.ceil(size/1024))+' KB';}
  function docStatus(file){return file.status==='done'?L('Uploaded','已上传'):file.status==='uploading'?L('Uploading…','正在上传…'):L('Upload failed','上传失败');}
  function materialPreviewable(file){return file?.status==='done'&&/\.(pdf|png|jpe?g|webp)$/i.test(file.name||'');}
  function docRow(file,source,editable){
    return CF.fileRow({key:'institution-'+source+'-'+file.id,name:file.name,
      meta:L('Institution supporting documents','机构证明材料')+' · '+(file.size?fileSize(file.size):L('Size unavailable','大小未记录'))+(file.status==='done'&&file.at?' · '+L('uploaded','上传于')+' '+time(file.at):''),
      state:file.status==='done'?'ready':file.status==='uploading'?'uploading':'failed',status:docStatus(file),
      previewable:materialPreviewable(file),preview:{act:'f-material-preview',value:source+'::'+file.id},download:{act:'f-material-download',value:source+'::'+file.id},
      disabled:!!F.busy||F.pendingSubmission,error:file.status==='failed'?L('Retry, replace or remove this file.','请重试、替换或移除该文件。'):'',
      retry:editable?{act:'f-upload',value:file.id}:null,replace:editable?{act:'f-pick-file',value:file.id,disabled:file.status==='uploading'}:null,remove:editable?{act:'f-remove-file',value:file.id}:null});
  }
  function materialList(form,source='current',editable=false){
    const files=docs(form);
    if(!files.length)return `<p class="login-caption">${L('No files uploaded','尚未上传文件')}</p>`;
    return files.map(f=>docRow(f,source,editable)).join('');
  }
  function materialPreview(file,data){
    if(!file||file.status!=='done')return CF.note('warn',L('File unavailable.','文件不可用。'));
    if(!file.demo)return CF.note('warn',L('The original file is unavailable in this prototype. Please retry later.','当前原型无法读取此材料原件，请稍后重试。'));
    return `<div class="funder-material-preview"><h3>${L('Demonstration document','演示材料')}</h3><p>${esc(file.name)}</p>${details((data||[]).filter(notDocuments).slice(0,5),true)}</div>`;
  }
  function downloadMaterial(file){
    if(!file?.demo||file.status!=='done'){CF.toast(L('Download unavailable: the original file could not be retrieved. Please retry later.','下载失败：当前无法获取材料原件，请稍后重试。'));return false;}
    const stream='BT /F1 18 Tf 40 160 Td (DEMONSTRATION INSTITUTION DOCUMENT) Tj 0 -30 Td (Prototype sample only. Not a certification document.) Tj ET';
    const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 620 240] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
    let pdf='%PDF-1.4\n';const offsets=[0];objects.forEach((object,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${object}\nendobj\n`;});const x=pdf.length;pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
    const url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'})),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
  }
  function uploadArea(){
    const editable=!(F.account.status==='submitted'||F.pendingSubmission),files=docs(F.account.form);
    const limits=L('PDF, JPG or PNG · up to 10 MB each · up to 10 files','PDF、JPG、PNG · 单个不超过 10MB · 最多 10 个');
    const rejected=F.uploadRejected.length?`<ul class="funder-upload-rejected" role="alert">${F.uploadRejected.map(r=>`<li><b>${esc(r.name)}</b> · ${L(...r.reason)}</li>`).join('')}</ul>`:'';
    return `<div class="field"><div class="funder-upload" id="f-material" tabindex="-1" data-drop="files" ${F.fieldErrors.files?'aria-describedby="f-err-files"':''}><input id="f-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" aria-required="true" multiple hidden aria-label="${L('Select institution supporting documents','选择机构证明材料')}">${files.length?materialList(F.account.form,'draft',editable)+`<div class="funder-upload-add">${btn('Add file','添加文件','pick-file','','',files.length>=10)}<span class="login-caption">${limits}</span></div>`:`<div class="funder-upload-empty"><span class="funder-file-icon" aria-hidden="true">↑</span><div><strong>${L('Drop files here or choose from your computer','拖入文件，或从电脑选择')}</strong><p class="login-caption">${limits}</p></div>${btn('Choose files','选择文件','pick-file')}</div>`}${rejected}${F.fieldErrors.files?`<p id="f-err-files" class="err-msg" role="alert">${L(...F.fieldErrors.files)}</p>`:''}</div></div>`;
  }
  /* PDF / JPG / PNG、单个 ≤10MB、每次提交最多 10 个；超出限制的文件就地说明，不计入本次材料。 */
  function acceptFiles(picked,slots){
    F.uploadRejected=[];const ok=[];
    picked.forEach(file=>{
      const reason=!/\.(pdf|jpe?g|png)$/i.test(file.name||'')?['Only PDF, JPG or PNG files are accepted.','仅支持 PDF、JPG、PNG 文件。']:file.size>10*1048576?['The file is larger than 10 MB.','文件超过 10MB。']:ok.length>=slots?['Up to 10 files per submission.','每次提交最多 10 个文件。']:null;
      if(reason)F.uploadRejected.push({name:file.name,reason});else ok.push(file);
    });
    return ok;
  }
  /* 逐件上传：新增不覆盖其他文件，替换只作用于指定文件，移除后迟到的结果不再回写。 */
  function runUpload(file){
    const token=++F.uploadVersion;file.token=token;file.status='uploading';
    later(()=>{if(file.token!==token||!docs(F.account.form).includes(file))return;
      if(F.uploadFault||F.saveResult==='failed'){F.uploadFault=false;file.status='failed';file.at='';}else {file.status='done';file.at=new Date().toISOString();}});
  }
  function startUpload(list,replaceId){
    if(F.account.status==='submitted'||F.pendingSubmission)return;
    delete F.fieldErrors.files;
    const all=list?Array.from(list):[];
    if(replaceId){const target=docs(F.account.form).find(f=>f.id===replaceId);if(!target)return;
      const picked=all.length?acceptFiles(all.slice(0,1),1):[];
      if(all.length&&!picked.length)return;
      if(picked[0]){target.name=picked[0].name;target.size=picked[0].size;target.demo=false;}
      runUpload(target);return;}
    if(!all.length)return;
    const picked=acceptFiles(all,Math.max(0,10-docs(F.account.form).length));
    picked.forEach(entry=>{const file={id:fileId(),name:entry.name,size:entry.size,status:'uploading',demo:false};F.account.form.files.push(file);runUpload(file);});
  }
  function preferenceFeedback(){return F.preferenceState?`<p class="${F.preferenceState==='failed'?'funder-error':'login-caption'}" role="${F.preferenceState==='failed'?'alert':'status'}">${F.preferenceState==='failed'?L('Could not save. Your previous preference is restored. Please select again to retry.','保存失败，已恢复原偏好，请重新选择后重试。'):L('Preferences saved','偏好已保存')}</p>`:'';}
  function savePreference(key,value){
    const next={lang:S.lang,tz:S.tz,[key]:value};
    try{if(F.saveResult==='failed')throw new Error('simulated');localStorage.setItem('hc_funder_preferences',JSON.stringify(next));F.savedPreferences=next;S.lang=next.lang;S.tz=next.tz;F.preferenceState='saved';$('toasts').innerHTML='';CF.toast(L('Preferences saved','偏好已保存'));}
    catch(e){F.preferenceState='failed';CF.toast(L('Preferences could not be saved. Please retry.','偏好保存失败，请重试。'));}
  }
  function details(items,grid=false){return `<dl class="login-fields ${grid?'funder-detail-grid':''}">${items.map(r=>`<div ${grid&&r[3]==='registeredAddress'?'class="funder-field-wide"':''}><dt>${L(r[0],r[1])}</dt><dd>${esc(r[3]?fieldValue(r):String(r[2]||'—'))}</dd></div>`).join('')}</dl>`;}
  function input(key,en,zh,value,options='',describedBy=''){const errorId=F.fieldErrors[key]?'f-err-'+key:'',description=[describedBy,errorId].filter(Boolean).join(' ');return `<div class="field" id="f-field-${key}"><label for="f-${key}">${CF.fieldLabel(L(en,zh),en.endsWith('*')||['email','code'].includes(key))}</label><input class="inp" id="f-${key}" value="${esc(value||'')}" ${en.endsWith('*')||['email','code'].includes(key)?'aria-required="true"':''} ${options} ${errorId?'aria-invalid="true"':''} ${description?`aria-describedby="${description}"`:''}>${errorId?`<span class="err-msg" id="${errorId}" role="alert">${L(...F.fieldErrors[key])}</span>`:''}</div>`;}
  function emailInputForm(){return `<div class="funder-email-entry">${input('email','Account contact email','账户联系邮箱',F.emailInput,'type="email" maxlength="254" autocomplete="email" '+(F.busy?'disabled':''))}${btn('Send code','发送验证码','start-email','','',!!F.busy)}</div>`;}
  function codeForm(){return `<div class="funder-form funder-email-code">
    <p class="funder-email-destination">${L('Enter the code sent to','请输入发送至以下邮箱的验证码')}<strong>${esc(F.codeTarget||F.emailInput)}</strong></p>
    ${input('code','6-digit verification code','6 位验证码',F.codeInput,'inputmode="numeric" maxlength="6" autocomplete="one-time-code" '+(F.busy||F.otp?.email!==F.codeTarget?'disabled':''),'f-code-help')}
    <p class="login-caption" id="f-code-help">${L('We check the code automatically when all 6 digits are entered. The code is valid for 10 minutes.','输入完整 6 位后自动核验，验证码 10 分钟内有效。')}</p>
    <div role="status" aria-live="polite">${F.busy==='send'?L('Sending your code…','正在发送验证码…'):F.busy==='verify'?L('Verifying your email…','正在核验邮箱…'):''}</div>
    ${error()}${F.emailRetry?btn('Retry verification','重新核验','verify','','primary',!!F.busy):''}
    <div class="funder-line"><button type="button" class="btn-link" data-act="f-send" ${F.busy||remaining()>0?'disabled':''} id="f-send">${sendLabel()}</button>${btn('Use a different email','更换邮箱','edit-email','','ghost',!!F.busy)}</div>
  </div>`;}
  function remaining(){const value=F.emailInput.trim().toLowerCase(),sent=(F.sends[value]||[]).at(-1);return sent?Math.max(0,Math.ceil((sent+60000-Date.now())/1000)):0;}
  function sendLabel(){return remaining()>0?L(`Resend in ${remaining()}s`,`${remaining()} 秒后重发`):F.busy==='send'?L('Sending…','正在发送…'):L(F.otp?'Resend code':'Send code',F.otp?'重新发送':'发送验证码');}
  /* 首次验证在页面内完成：发码前仍过滑块，验证码直接在本区填写并自动核验，不再另开弹窗。 */
  const inlineCode=()=>F.emailFlow&&F.emailMode==='initial'&&F.emailStage==='code'&&!F.account.email;
  function emailSection(){
    const a=F.account;
    if(a.email)return `<div class="funder-email-verified"><strong>${esc(a.email)}</strong>${CF.tag('ok',L('Verified','已验证'))}<span class="login-caption">${L('Verified at','验证于')} ${time(a.emailVerified)}</span>${link('Change','修改','change-email')}</div>`;
    return `<p class="login-caption funder-section-hint">${emailCare()}</p>${inlineCode()?codeForm():emailInputForm()+(F.emailEntryError?`<p class="err-msg" role="alert">${L(...F.emailEntryError)}</p>`:'')}`;
  }
  function institution(){
    if(F.template==='error')return `<p class="funder-error" role="alert">${L('Institution details are unavailable','机构资料暂不可填写')}</p><p class="login-caption">${L('Please retry. Your saved details are retained.','请重试，已保存内容会保留。')}</p><div class="funder-review-actions">${btn('Retry','重试','template-retry','','primary')}</div>${supportEmail()}`;
    if(F.template==='loading')return CF.skelTable(4);
    const f=F.account.form;
    return `${F.account.status==='rejected'?CF.note('warn',issuesHTML(F.account)):''}<div class="funder-form"><div class="funder-field-grid">${input('name','Legal entity name *','机构名称 *',f.name)}${input('country','Country of incorporation *','注册国家或地区 *',f.country)}<div class="field"><label for="f-identifierType">${CF.fieldLabel(L('Entity identifier type *','标识类型 *'))}</label><select class="inp" id="f-identifierType" aria-required="true" aria-invalid="${!!F.fieldErrors.identifierType}" ${F.fieldErrors.identifierType?'aria-describedby="f-err-identifierType"':''}><option value="">${L('Select an identifier type','请选择标识类型')}</option>${[['USCC','Unified social credit code (USCC) · Mainland China','统一社会信用代码（USCC）· 中国境内'],['LEI','Legal entity identifier (LEI) · preferred outside Mainland China','法人机构识别编码（LEI）· 境外优先'],['REG_NO','Business registration number (REG_NO) · with country of incorporation','商业登记号（REG_NO）· 注册国家或地区 + 编号']].map(o=>`<option value="${o[0]}" ${f.identifierType===o[0]?'selected':''}>${L(o[1],o[2])}</option>`).join('')}</select>${F.fieldErrors.identifierType?`<span class="err-msg" id="f-err-identifierType" role="alert">${L(...F.fieldErrors.identifierType)}</span>`:''}</div>${input('identifier','Entity identifier *','机构唯一标识 *',f.identifier)}${input('institutionType','Institution type *','机构类型 *',f.institutionType)}${input('registeredAddress','Registered office address *','注册地址 *',f.registeredAddress)}${input('regulator',F.activeTemplate==='DEMO-2'?'Regulatory authority *':'Regulatory authority (optional)',F.activeTemplate==='DEMO-2'?'监管机构 *':'监管机构（选填）',f.regulator)}${input('license','Financial licence number (optional)','金融牌照编号（选填）',f.license)}</div></div>`;
  }
  /* 业务联系人：姓名、邮箱同行，电话为“区号 + 号码”组合控件；区号无默认值，选定后焦点进入号码。 */
  function contactSection(){
    if(F.template!=='ready')return '';
    const f=F.account.form,legacy=F.account.status!=='draft'&&F.account.submittedForm&&!(F.account.submittedForm.contactName&&F.account.submittedForm.phone);
    const dialErr=F.fieldErrors.dialRegion,phoneErr=F.fieldErrors.phone,described=[dialErr?'f-err-dialRegion':'',phoneErr?'f-err-phone':''].filter(Boolean).join(' ');
    return `${legacy?`<p class="login-caption funder-section-hint">${L('Add the contact name and phone before submitting again.','再次提交前请补全联系人姓名和电话。')}</p>`:''}<div class="funder-field-grid">${input('contactName','Contact name *','姓名 *',f.contactName,'autocomplete="name"')}${input('contact','Contact email *','邮箱 *',f.contact,'type="email" autocomplete="email"')}
      <div class="field funder-field-wide funder-phone" id="f-field-phone" role="group" aria-labelledby="f-phone-label"><span class="field-label" id="f-phone-label">${CF.fieldLabel(L('Phone','电话'),true)}</span>
        <div class="funder-phone-row">${dialControl()}<input class="inp" id="f-phone" value="${esc(f.phone||'')}" inputmode="tel" autocomplete="tel-national" aria-required="true" aria-label="${esc(L('Phone number','电话号码'))}" ${phoneErr?'aria-invalid="true"':''} ${described?`aria-describedby="${described}"`:''} placeholder="${esc(L('Number without code','不含区号的号码'))}"></div>
        ${dialErr?`<span class="err-msg" id="f-err-dialRegion" role="alert">${L(...dialErr)}</span>`:''}${phoneErr?`<span class="err-msg" id="f-err-phone" role="alert">${L(...phoneErr)}</span>`:''}
      </div></div>`;
  }
  function dialControl(){
    const code=F.account.form.dialRegion,err=F.fieldErrors.dialRegion;
    return `<div class="funder-dial"><button type="button" class="inp funder-dial-btn" id="f-dial" data-act="f-dial-toggle" aria-haspopup="listbox" aria-expanded="${!!F.dialOpen}" aria-label="${esc(L('Country or region code','电话区号')+(code?'：'+dialLabel(code):''))}" title="${esc(dialLabel(code))}" ${err?'aria-invalid="true" aria-describedby="f-err-dialRegion"':''}><span class="${code?'funder-dial-value':'funder-dial-placeholder'}">${code?esc(dialLabel(code)):L('Code','请选择')}</span><span class="funder-dial-caret" aria-hidden="true"></span></button>
      ${F.dialOpen?`<div class="funder-dial-pop"><input class="inp" id="f-dial-search" type="search" role="combobox" aria-expanded="true" aria-controls="f-dial-list" aria-autocomplete="list" autocomplete="off" value="${esc(F.dialQuery)}" aria-label="${esc(L('Search country, region or code','搜索国家或地区、区号'))}" placeholder="${esc(L('Search country, region or code','搜索国家或地区、区号'))}"><ul class="funder-dial-list" id="f-dial-list" role="listbox" aria-label="${esc(L('Country or region code','电话区号'))}">${dialList()}</ul></div>`:''}</div>`;
  }
  function dialList(){
    const items=dialOptions(F.dialQuery),code=F.account.form.dialRegion;
    if(!items.length)return `<li class="funder-dial-empty" role="presentation">${L('No matching country or region','没有匹配的国家或地区')}</li>`;
    if(!items.some(o=>o.code===F.dialActive))F.dialActive=items[0].code;
    return items.map(o=>`<li role="option" id="f-dial-opt-${o.code}" data-act="f-dial-pick" data-v="${o.code}" aria-selected="${o.code===code}" ${o.code===F.dialActive?'data-active="true"':''}><span>${esc(o.name)}</span><span class="funder-dial-code">+${o.dial}</span></li>`).join('');
  }
  function syncDialList(){
    const list=$('f-dial-list'),search=$('f-dial-search');if(!list||!search)return;
    list.innerHTML=dialList();const active=list.querySelector('[data-active]');
    if(active){search.setAttribute('aria-activedescendant',active.id);active.scrollIntoView({block:'nearest'});}else search.removeAttribute('aria-activedescendant');
  }
  function openDial(open){
    F.dialOpen=open;F.dialQuery='';F.dialActive=F.account.form.dialRegion||'';CF.render();
    queueMicrotask(()=>{if(open){syncDialList();$('f-dial-search')?.focus({preventScroll:true});}else $('f-dial')?.focus({preventScroll:true});afterRender();});
  }
  function pickDial(code){
    if(!DIAL[code]||F.account.status==='submitted'||F.pendingSubmission)return;
    const f=F.account.form;f.dialRegion=code;F.dialOpen=false;delete F.fieldErrors.dialRegion;
    if(phoneDigits(f.phone))Object.assign(F.fieldErrors,contactErrors(f,'phone'));
    if(!contactErrors(f,'phone').phone)delete F.fieldErrors.phone;
    CF.render();queueMicrotask(()=>{$('f-phone')?.focus({preventScroll:true});afterRender();});
  }

  const fieldNames={email:['Account contact email','账户联系邮箱'],name:['Legal entity name','机构名称'],country:['Country of incorporation','注册国家或地区'],identifierType:['Entity identifier type','标识类型'],identifier:['Entity identifier','机构唯一标识'],institutionType:['Institution type','机构类型'],registeredAddress:['Registered office address','注册地址'],regulator:['Regulatory authority','监管机构'],contactName:['Business contact name','业务联系人姓名'],contact:['Business contact email','业务联系人邮箱'],dialRegion:['Phone country or region code','电话区号'],phone:['Phone number','电话号码'],files:['Institution supporting documents','机构证明材料'],template:['Institution form','机构资料表']};
  const requiredKeys=()=>['name','country','identifierType','identifier','institutionType','registeredAddress',...(F.activeTemplate==='DEMO-2'?['regulator']:[]),'contactName','contact','dialRegion','phone'];
  function institutionErrors(){
    const f=F.account.form,errors={};
    requiredKeys().slice(0,-4).forEach(k=>{if(!String(f[k]||'').trim())errors[k]=['Complete this field.','请填写此项。'];});
    Object.assign(errors,contactErrors(f));
    if(!docs(f).length)errors.files=['Upload at least one institution supporting document.','请至少上传一份机构证明材料。'];
    else if(docsUploading(f))errors.files=['Wait for every upload to finish.','请等待全部材料上传完成。'];
    else if(docsFailed(f))errors.files=['Some files failed to upload. Retry, replace or remove them before submitting.','部分材料上传失败，请重试、替换或移除后再提交。'];
    if(F.template!=='ready')errors.template=['Load the institution form before submitting.','请先重新加载机构资料表。'];
    return errors;
  }
  function validationSummary(){const keys=Object.keys(F.fieldErrors).filter(k=>fieldNames[k]);return keys.length?`<section class="note red funder-validation" role="alert" tabindex="-1" id="f-validation"><b>${L('Check the following before submitting','提交前请检查以下项目')}</b><ul>${keys.map(k=>`<li>${link(...fieldNames[k],'issue-field',k)}<span>${L(...F.fieldErrors[k])}</span></li>`).join('')}</ul></section>`:'';}
  function pendingPage(){
    const p=F.account.pending;
    return `<div class="login-account funder-wrap">${head('Confirming submission','确认提交结果',L('Your registration status stays unchanged until the result is confirmed.','提交结果确认前，当前注册状态保持不变。'))}${profile([
      section('f-pending-result','Submission result','提交结果',`${CF.note('warn',L('The submission result is not confirmed. Check its status before editing or submitting again.','提交结果尚未确认，请先查询结果，再继续编辑或提交。'))}${error()}<div class="funder-review-actions">${btn(F.busy==='query'?'Checking…':'Check current status',F.busy==='query'?'正在查询…':'查询当前状态','resolve-submit','','primary',!!F.busy)}${link('Continue browsing','继续浏览','browse')}</div>${F.storageFailed?CF.note('warn',L('This device could not save the pending submission. Keep this page open while checking the result.','当前设备无法保存待确认提交，请保留此页并查询结果。')):''}`),
      p?section('f-pending-details','Submitted details','本次提交资料',`${profileFields([['Account contact email at submission','提交时账户联系邮箱',p.email],...p.fields.filter(notDocuments)])}<p class="funder-subhead">${L('Institution supporting documents','机构证明材料')}</p>${materialList(p.form,'pending')}`):''
    ])}${stamp()}</div>`;
  }

  function submitTimes(){return (F.account.successTimes||[]).filter(t=>Date.now()-t<86400000).sort((x,y)=>x-y);}
  /* 24 小时滑动窗口内最多 5 次成功提交；到达上限时给出具体可再次提交的时间。 */
  function submitBlockedUntil(){const w=submitTimes();return w.length>=5?w[w.length-5]+86400000:0;}
  function submitLimitCopy(){const until=submitBlockedUntil();if(!until)return null;const when=CF.fmtTime(new Date(until).toISOString());
    return ['You have submitted 5 times in the past 24 hours. You can submit again after '+when+'. What you entered stays on this page.',
      '24 小时内已成功提交 5 次，可在 '+when+' 之后再次提交。本次填写的内容仍保留在本页。'];}

  /* 完成度按当前必填项与真实上传状态计算，压成提交栏内的一行状态。 */
  function readiness(){
    const a=F.account,required=requiredKeys();
    const filled=required.filter(k=>String(a.form[k]||'').trim()).length;
    const total=docs(a.form).length,ready=docsReady(a.form).length;
    const file=!total?['Not uploaded','未上传','warn']:docsUploading(a.form)?['Uploading…','正在上传…','warn']:docsFailed(a.form)?[(total-ready)+' failed',(total-ready)+' 份上传失败','danger']:[ready+' uploaded','已上传 '+ready+' 份','ok'];
    return `<ul class="funder-readiness" aria-label="${esc(L('Completion','填写进度'))}">
      <li><span>${L('Account contact email','账户联系邮箱')}</span>${a.email?CF.tag('ok',L('Verified','已验证')):CF.tag('warn',L('Not verified','未验证'))}</li>
      <li><span>${L('Required fields','必填项')}</span>${CF.tag(filled===required.length?'ok':'warn',filled+' / '+required.length)}</li>
      <li><span>${L('Documents','证明材料')}</span>${CF.tag(file[2],L(file[0],file[1]))}</li></ul>`;
  }
  /* WS-738 · 填写进度条：邮箱已验证 + 必填项 + 已上传材料，与下方三项状态同源。 */
  function readinessBar(){
    const a=F.account,required=requiredKeys(),filled=required.filter(k=>String(a.form[k]||'').trim()).length;
    const total=required.length+2,done=filled+(a.email?1:0)+(docsReady(a.form).length&&!docsUploading(a.form)&&!docsFailed(a.form)?1:0),pct=Math.round(done/total*100);
    return `<div class="funder-progress"><div class="funder-progress-head"><span>${L('Completion','填写进度')}</span><b>${pct}%</b></div><div class="funder-progress-track" role="progressbar" aria-label="${esc(L('Completion','填写进度'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div></div>`;
  }
  function submitSection(){
    const limit=submitLimitCopy();
    return `<div class="funder-submit" id="registration-submit">${readinessBar()}
      ${limit?CF.note('warn',L(...limit)):''}${validationSummary()}${F.submitError?`<div class="note red funder-submit-error" role="alert"><p>${L(...F.submitError)}</p>${F.submitError[0].startsWith('This institution is already registered.')?supportEmail():''}</div>`:''}
      <div class="funder-submit-bar">${readiness()}<div class="funder-actions">${link('Cancel and keep browsing','取消并继续浏览','browse')}${btn(F.busy==='submit'?'Submitting…':'Submit registration',F.busy==='submit'?'正在提交…':'提交注册','submit','','primary',!!F.busy||!!limit)}</div></div>
      <p class="login-caption">${L("You'll review everything once before it's sent. Nothing is saved until you submit; cancelling or leaving discards what you entered.",'提交前会请你核对一次。提交后才会保存，取消或离开将放弃本次填写的内容。')}</p></div>`;
  }

  function registration(){
    const a=F.account;
    if(F.pendingSubmission)return pendingPage();
    if(a.status==='submitted'){queueMicrotask(()=>go('/funder/status'));return '';}
    if(a.status==='verified'&&!F.change){queueMicrotask(()=>go('/funder/status'));return '';}
    F.inFlow=true;
    /* 只需填写的内容占分区；当前登录钱包只读，收为页头下的一行。 */
    const walletMeta=`<div class="funder-head-meta"><span class="funder-head-label">${L('Signed-in wallet','当前登录钱包')}</span>${wallet()}<span class="login-caption">${walletCare()}</span></div>`;
    return `<div class="login-account funder-wrap funder-registration">${head(F.change?'Update institution details':'Institution registration',F.change?'变更机构资料':'机构注册',L('Complete the sections below and submit them together for review.','请填写以下信息，完成后统一提交审核。'),walletMeta)}
      ${F.change?CF.note('warn',L('Your current verification stays valid while you edit. After you submit, your institution is reviewed again and funding actions are unavailable until approval.','编辑期间保留当前认证。提交后将重新审核，审核通过前暂停出资等认证业务。')):''}
      ${profile([
        section('registration-email','Account contact email','账户联系邮箱',emailSection(),true),
        section('registration-institution','Institution details','机构资料',institution()),
        F.template==='ready'?section('registration-contact','Business contact','业务联系人',contactSection()):'',
        section('registration-materials','Supporting documents','机构证明材料',uploadArea(),true),
        submitSection()
      ])}${stamp()}</div>`;
  }

  const demoReason=()=>L('The submitted number does not match the document.\nCheck and correct the full number.','提交编号与证明材料不一致。\n请核对并填写完整编号。');
  function issuesHTML(view){
    const issues=view.issues||[];
    if(!issues.length&&!view.additional)return L('Review details are unavailable. Please contact support.','审核原因暂不可用，请联系客服。');
    // Legacy field reasons remain readable text; only form validation links to controls.
    return issues.map(i=>`<p class="funder-reason-text">${Array.isArray(i.label)?`<b>${esc(L(...i.label))}</b> · `:''}${esc(L(i.en,i.zh)||i.en||i.zh||'')}</p>`).join('')+(view.additional?`<p class="funder-reason-text">${esc(view.additional)}</p>`:'');
  }
  /* EV-L60 / EV-L61：由机构认证审核发送的审核结果站内信，本模块只演示资金方侧的承接与查看，不触发该消息。
     只存事实，文案与时间在读取时按当前语言和时区生成。 */
  function decisionNotice(a){
    if(F.noticeFault){F.noticeFault=false;F.notes.push({undelivered:true});return;}
    F.notes.push({event:a.status==='verified'?'approved':'rejected',application:'DEMO-REG-001',submitted:a.submitted,reviewed:a.reviewed});
  }
  function noticeCopy(n){
    if(n.event==='email-changed')return {title:L('Contact email changed','联系邮箱已修改'),body:L('Your account contact email was changed. View the current email in account settings. If you did not make this change, email our support team at '+SUPPORT.email+'.','你的账户联系邮箱已修改。请在用户信息查看当前邮箱。如非本人操作，请发送邮件至平台客服邮箱 '+SUPPORT.email+' 反馈。'),action:L('View user information','查看用户信息')};
    if(n.event==='account-disabled')return {title:L('Account disabled','账户已停用'),body:L('This account status change disabled your login access. Check the current account status. If you have questions, email our support team at '+SUPPORT.email+'.','本次账户状态变更已停用你的登录访问。请以当前账户状态为准；如有疑问，可发送邮件至平台客服邮箱 '+SUPPORT.email+'。'),action:L('View user information','查看用户信息')};
    const id=n.application,sent=time(n.submitted),decided=time(n.reviewed);
    return n.event==='approved'
      ? {title:L('Institution verification approved','机构认证审核通过'),
         body:L('The institution details submitted for application '+id+' at '+sent+' were approved at '+decided+'. View the record of this review. Your current verification status and available actions are shown on the verification results page.',
                '申请 '+id+' 于 '+sent+' 提交的机构认证资料，已于 '+decided+' 审核通过。请查看本次审核记录；当前认证状态及可办理业务以认证结果页为准。'),
         action:L('View review result','查看审核结果')}
      : {title:L('Institution verification rejected','机构认证审核未通过'),
         body:L('The institution details submitted for application '+id+' at '+sent+' were rejected at '+decided+'. View the reason for this review and your current application status. If the application is still rejected, you can update the details and submit again.',
                '申请 '+id+' 于 '+sent+' 提交的机构认证资料，已于 '+decided+' 审核驳回。请查看本次驳回原因及当前申请状态；如当前仍为已驳回，可修改资料后重新提交。'),
         action:L('View rejection reason','查看驳回原因')};
  }
  function noticeRow(n){
    if(Array.isArray(n)&&n[0]==='Your contact email has been updated.')n={event:'email-changed'};
    if(n&&n.undelivered)return `<div class="funder-notice"><div><b>${L('A review result notice could not be delivered','有一条审核结果通知未送达')}</b><p>${L('The review decision has taken effect. Open your application status to see the current result.','审核结论已生效，可在申请状态与审核记录查看当前结果。')}</p></div>${link('View application status','查看申请状态','status')}</div>`;
    if(n&&n.event){const c=noticeCopy(n);return `<div class="funder-notice"><div><b>${esc(c.title)}</b><p class="funder-reason-text">${supportBody(c.body)}</p></div>${link(c.action,c.action,['email-changed','account-disabled'].includes(n.event)?'account':'status')}</div>`;}
    return `<div class="funder-notice"><div>${esc(L(...n))}</div>${link('View application status','查看申请状态','status')}</div>`;
  }
  function reviewBody(a){
    const view={...a,fields:a.submittedFields};
    const state=`<dl class="funder-status-label"><dt>${L('Registration status','注册状态')}</dt><dd>${tag(a.status)}</dd></dl>`;
    const heading=(copy,actions)=>`<div class="funder-review-heading"><div class="funder-review-overview">${state}${copy}</div><div class="funder-status-actions">${actions}</div></div>`;
    if(a.status==='rejected')return `${heading(`<p class="funder-review-title">${L('Your registration needs changes','注册资料需要修改')}</p>`,btn('Edit and resubmit','修改并重新提交','register','','primary'))}<div class="funder-review funder-review-reason" role="note" aria-labelledby="f-rejection-title"><h3 id="f-rejection-title">${L('Rejection reason','驳回原因')}</h3>${issuesHTML(view)}</div>${supportEmail()}`;
    if(a.status==='submitted')return `${heading('',btn(F.reviewCheck==='loading'?'Checking…':'Check the review result',F.reviewCheck==='loading'?'正在查询…':'查询审核结果','check-review','','',F.reviewCheck==='loading'))}<div class="funder-review"><p class="login-caption">${L('Institution details are locked until a review decision is available.','机构资料在审核结论出具前不可修改。')}</p>${F.reviewCheck==='loading'?`<p class="login-caption" role="status">${L('Checking the current review result…','正在查询当前审核结果…')}</p>`:F.reviewCheck==='failed'?`<p class="funder-error" role="alert">${L('The review result could not be retrieved. Your application is unchanged; please retry.','暂时无法获取审核结果，申请状态未改变，请重试。')}</p>`:F.reviewCheck==='done'?`<p class="login-caption" role="status">${L('No decision yet. This application is still under review.','尚未出具结论，本次申请仍在审核中。')}</p>`:''}</div>${supportEmail()}`;
    return heading('',btn('Update institution details','变更机构资料','change','','primary'));
  }
  function statusPage(){
    const a=F.account;
    if(new URLSearchParams(location.hash.split('?')[1]||'').has('version'))return CF.empty(L('Historical materials unavailable','不再提供历史资料'),L('Open your current submission to view its details and review records.','请进入当前提交查看资料及审核记录。'),btn('View current submission','查看当前提交','status','','primary'));
    const title=['Application status and review records','申请状态与审核记录'],desc=L('View your institution details and verification status.','查看机构资料及认证状态。');
    if(a.status==='draft')return `<div class="login-account funder-wrap funder-status">${head(...title,desc)}${funderTabs('status')}<div class="card login-profile funder-profile">${CF.empty(L('No registration submitted','尚未提交注册'),L('Complete your email and institution details to send your registration for review.','完成邮箱验证并填写机构资料后，即可提交审核。'),btn('Go to registration','去完成注册','register','','primary'))}</div></div>`;
    const view={...a,fields:a.submittedFields};
    const contactKeys=['contactName','contact','contactPhone'];
    const institutionFields=(view.fields||[]).filter(notDocuments);
    const contacts=institutionFields.filter(row=>contactKeys.includes(row[3]));
    return `<div class="login-account funder-wrap funder-status">${head(...title,desc)}${funderTabs('status')}
      ${F.downgrade?CF.note('warn',L('Your details are being reviewed again. Funding actions are unavailable until approval.','机构资料正在重新审核，审核通过前暂不可发起出资等操作。')):''}
      ${profile([
        section('f-review-result','Application status','申请状态',reviewBody(a)),
        section('f-submission-summary','Submission information','提交信息',`${facts([['Application','申请编号',esc('DEMO-REG-001')],['Submitted','提交时间',time(a.submitted)],['Review decision','审核结论时间',time(a.reviewed)],['Applicant wallet','申请钱包地址',walletPill()]])}<details class="funder-history"><summary>${L('Submission and review activity','提交与审核记录')} · ${reviewEvents(a.records).length}</summary>${reviewTimeline(a.records)}</details>`),
        section('f-institution-summary','Institution details','机构资料',profileFields(institutionFields.filter(row=>!contactKeys.includes(row[3])))),
        contacts.length?section('f-contact-summary','Business contact','业务联系人',profileFields(contacts)):'',
        section('f-materials-summary','Supporting documents','机构证明材料',materialList(a.submittedForm,'current'))
      ])}${stamp()}</div>`;
  }

  function accountPage(){
    const zones=Array.from(new Set([S.tz||'UTC','UTC','Asia/Shanghai','Asia/Hong_Kong','Asia/Singapore','Europe/London','America/New_York']));
    return `<div class="login-account funder-wrap funder-account">${head('User information','用户信息',L('Manage your contact details and preferences.','管理联系方式与偏好设置。'))}${funderTabs('account')}${profile([
      section('account-information','Account information','账户信息',facts([
        ['Wallet address','钱包地址',`${wallet(F.account.address,true)}<p class="login-caption">${walletCare()}</p>`],
        ['Account contact email','账户联系邮箱',`<div class="funder-line"><b>${esc(F.account.email)||L('Not set','未填写')}</b>${link('Change','修改','change-email')}</div><p class="login-caption">${emailCare()}</p>`],
        ['Account status','账号状态',CF.tag('ok',L('Active','正常'))],
        ['Registration status','注册状态',tag()]
      ])),
      section('account-preferences','Preferences','偏好设置',`<div class="login-preferences">
        <div class="field login-preference-field"><div class="login-preference-copy"><label for="f-language">${L('Language','语言')}</label><p class="login-caption" id="f-language-hint">${L('Choose the language used in the interface.','选择界面显示语言。')}</p></div><div class="login-preference-control"><select class="inp" id="f-language" aria-describedby="f-language-hint f-preferences-feedback"><option value="en" ${S.lang==='en'?'selected':''}>English</option><option value="zh" ${S.lang==='zh'?'selected':''}>简体中文</option></select></div></div>
        <div class="field login-preference-field"><div class="login-preference-copy"><label for="f-timezone">${L('Time zone','时区')}</label><p class="login-caption" id="f-timezone-hint">${L('Times are shown in this time zone. The underlying business times do not change.','时间按该时区展示，业务时间本身不变。')}</p></div><div class="login-preference-control"><select class="inp" id="f-timezone" title="${esc(S.tz||'UTC')}" aria-describedby="f-timezone-hint f-preferences-feedback">${zones.map(z=>`<option ${z===S.tz?'selected':''}>${esc(z)}</option>`).join('')}</select></div></div>
      </div><div class="login-preferences-feedback" id="f-preferences-feedback">${preferenceFeedback()||`<p>${L('Changes are saved automatically.','更改后自动保存。')}</p>`}</div><div class="login-notification-policy" role="note"><span class="login-policy-icon" aria-hidden="true">${CF.ICON.bell}</span><p class="login-caption">${L('Security and verification notices are always delivered.','安全、认证等关键通知始终接收。')}</p></div>`)
    ])}${stamp()}</div>`;
  }
  function gate(){if(S.role==='signed'){onboard(CF.portalAccount?.().walletAddress);return;}response();F.replayed++;if(F.contract.session_state!=='authenticated'){F.returnTo='valid';go('/login');return;}if(F.contract.completeness_level!=='L3'){F.gate='blocked';open('gate');return;}F.gate='pending';CF.render();later(()=>{response();if(F.contract.session_state!=='authenticated'||F.contract.completeness_level!=='L3'){F.gate='blocked';open('gate');return;}F.gate=F.saveResult==='failed'?'failed':'ready';});}
  function gatePage(){return `<div class="funder-wrap">${head('Funding access','出资权限',L('Demonstration data','演示数据'))}<section class="card"><div class="card-b"><h2>${L('Continue to funding','继续出资')}</h2><p>${L('Your registration must be approved before you can take funding actions.','机构注册审核通过后，即可发起出资等操作。')}</p>${btn(F.gate==='pending'?'Checking…':'Continue to funding',F.gate==='pending'?'正在确认…':'继续出资','gate','','primary',F.gate==='pending')}${F.gate==='ready'?CF.note('accent',L('Registration eligibility confirmed. Continue in the funding workflow.','机构认证资格已确认，可继续进入出资流程。')):''}${F.gate==='failed'?CF.note('red',L('Eligibility could not be confirmed. Please retry.','资格确认失败，请重试。')):''}</div></section></div>`;}
  function content(id){
    // 公共 boot 会推断时区；在首次内容渲染时恢复已保存的用户选择。
    if(F.savedPreferences&&!F.preferencesRestored){S.lang=F.savedPreferences.lang;S.tz=F.savedPreferences.tz;F.preferencesRestored=true;}
    if(!pages[id])return undefined;
    // 登录未绑定角色直接打开仅资金方可用的页面：就地说明并提供进入入驻流程。
    if(['P-L22','P-L23'].includes(id)&&S.role==='signed')return `<div class="funder-wrap">${CF.empty(L('Apply to become a funder to use this feature.','申请成为资金方后即可使用该功能。'),'',btn('Become a funder','成为资金方','become','','primary')+btn('Back to assets','返回资产广场','browse'))}</div>`;
    if(['P-L21','P-L22','P-L23'].includes(id)&&S.role!=='fund'&&!(id==='P-L21'&&S.role==='signed'))return `<div class="funder-wrap">${CF.empty(L('Sign in to view your account','登录后查看账户'),L('You can still browse public information.','你仍可浏览公开信息。'),btn('Connect wallet','连接钱包','login','','primary')+btn('Back to assets','返回资产广场','browse'))}</div>`;
    notices();
    if(F.load==='loading')return `<div class="funder-wrap" role="status">${CF.skelTable(5)}</div>`;
    if(F.load==='error')return `<div class="funder-wrap">${CF.empty(L('Unable to load account information','账户信息加载失败'),L('Your saved information is retained.','已保存信息会保留。'),btn('Retry','重试','load-retry','','primary'))}${supportEmail()}</div>`;
    return ({'P-L21':registration,'P-L22':statusPage,'P-L23':accountPage,'DEMO-F-GATE':gatePage}[id])();
  }
  function notices(){
    if(S.role!=='fund'){CF.setCompletion([]);return;}
    const s=F.account.status;
    const text={draft:['Complete your institution registration to unlock funding actions.','完成机构注册并通过审核后即可出资。'],submitted:['Your registration is under review.','你的机构注册正在审核中。'],rejected:['Your registration needs changes. Review the reason and submit again.','你的注册需要修改，请查看原因并重新提交。']};
    const items=F.pendingSubmission?[{priority:2,text:L('Your submission result needs confirmation.','你的提交结果待确认。'),label:L('Check status','查询结果'),act:'f-register'}]:s==='verified'?[]:[{priority:2,text:L(...text[s]),label:s==='draft'?L('Go to registration','去完成注册'):L('View progress','查看进度'),act:s==='draft'?'f-register':'f-status'}];
    if(F.connected!==F.account.address)items.unshift({priority:1,text:F.connected?L('The connected wallet differs from your signed-in account.','当前钱包地址与登录账号不一致。'):L('Wallet disconnected. You remain signed in.','钱包已断开，你仍处于登录状态。'),label:F.connected?L('Sign in with this address','用该地址重新登录'):L('Connect wallet','连接钱包'),act:F.connected?'f-new-address':'f-connect-auth'});
    CF.setCompletion(items);
  }
  function logout(expired=false){F.generation++;F.busy='';F.otp=null;CF.puzzle.stop();discardDraft();F.reauthUntil=0;F.sessionUntil=0;F.emailFlow=false;F.emailInput=F.account.email;F.codeInput='';F.returnTo='';F.gate='idle';persist();S.role='guest';CF.resetCompletion();response();go('/');CF.toast(expired?L('Your sign-in expired. Anything you had entered was not saved.','登录已过期，未提交的填写内容不会保留。'):L('Signed out.','已退出登录。'));}
  const signedIn=()=>['fund','signed'].includes(S.role);
  /* 取消、离开或会话结束即丢弃本次填写；已驳回与已认证回到当前已提交版本。 */
  function discardDraft(){
    const a=F.account;F.uploadVersion++;
    a.form=normalizeForm({...blank().form,...JSON.parse(JSON.stringify(a.submittedForm||{}))});
    F.fieldErrors={};F.error=null;F.submitError=null;F.uploadRejected=[];F.dialOpen=false;F.change=false;F.inFlow=false;
  }
  function emailValid(v){return v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);}
  function emailTaken(value){return Object.values(F.accounts).some(a=>a.address!==F.account.address&&a.email?.trim().toLowerCase()===value);}
  function emailAuthorized(){if(!F.emailFlow||F.emailMode==='initial'||Date.now()<F.reauthUntil)return true;F.emailStage='auth';F.error=['Your confirmation expired. Sign again to continue.','身份确认已过期，请重新签名后继续。'];open('email');return false;}
  function send(){
    if(F.account.email&&(!F.emailFlow||F.emailMode!=='change')){changeEmail();return;}
    if(!signedIn()||F.busy||!emailAuthorized())return;
    const value=F.emailInput.trim().toLowerCase();F.emailInput=value;F.error=null;delete F.fieldErrors.email;delete F.fieldErrors.code;
    if(!emailValid(value)){F.fieldErrors.email=['Enter a valid email address (up to 254 characters).','请输入有效邮箱，最多 254 个字符。'];return;}
    if(value===F.account.email){F.error=['This is already your contact email.','这已经是你当前的联系邮箱。'];return;}
    if(F.emailResult==='conflict'||value==='taken@example.test'||emailTaken(value)){F.error=["This email address isn't available. Please use another one.",'该邮箱不可用，请更换。'];return;}
    if(remaining()>0){F.error=['Wait before requesting another code.','请在倒计时结束后重新获取。'];return;}
    if(F.otp&&F.otp.resends>=5){F.error=["You've requested too many codes. Close this flow and try again later.",'获取验证码次数过多，请关闭后稍后再试。'];return;}
    const sends=(F.sends[value]||[]).filter(t=>Date.now()-t<86400000);
    if(sends.length>=10){F.error=['Too many codes requested for this email. Try again later.','该邮箱验证码发送次数已达上限，请稍后再试。'];return;}
    /* 每次获取或重发验证码前都要单独通过一次滑块验证，上一次通过不能代替本次。 */
    F.puzzleReturn=S.layer?.key==='f-email'?F.emailStage:inlineCode()?'inline':'page';
    if(!F.emailFlow){F.emailMode='initial';F.emailFlow=true;}
    F.codeTarget=value;F.emailRetry=false;CF.puzzle.start(dispatchCode);open('puzzle');
  }
  function emailLater(fn){
    const generation=F.emailGeneration,flowGeneration=F.generation,account=F.account;
    setTimeout(()=>{
      if(generation!==F.emailGeneration||flowGeneration!==F.generation||!F.emailFlow||F.account!==account||!signedIn()||account.disabled||Date.now()>F.sessionUntil)return;
      fn();CF.render();queueMicrotask(afterRender);
    },650);
  }
  function beginEmail(){
    if(F.account.email&&(!F.emailFlow||F.emailMode!=='change')){changeEmail();return;}
    if(F.busy||!emailAuthorized())return;F.emailEntryError=null;
    const value=F.emailInput.trim().toLowerCase();
    if(F.otp?.valid&&F.otp.email===value&&Date.now()<F.otp.expires){
      if(!F.emailFlow)F.emailMode='initial';F.emailFlow=true;F.emailStage='code';F.codeTarget=value;F.codeInput='';F.autoCodeAttempt='';F.error=null;F.emailRetry=false;F.emailFocus='code';showEmail();return;
    }
    send();if(!S.layer){F.emailEntryError=F.error;F.error=null;}
  }
  /* 首次验证的验证码在页面内填写；修改邮箱仍在原弹窗中完成本人再认证。 */
  function showEmail(){if(F.emailMode==='initial'){if(S.layer)CF.closeLayer();else CF.render();queueMicrotask(afterRender);}else open('email');}
  function closeEmail(){
    F.emailFlow=false;F.emailGeneration++;F.busy='';F.emailRetry=false;F.error=null;F.codeInput='';F.autoCodeAttempt='';F.emailFocus='';CF.puzzle.stop();CF.closeLayer();
  }
  function editEmail(){
    F.emailGeneration++;F.busy='';F.codeInput='';F.autoCodeAttempt='';F.error=null;F.emailRetry=false;
    if(F.emailMode==='initial'){F.focusBack={id:'f-email'};closeEmail();}
    else {F.emailStage='edit';F.emailFocus='email';open('email');}
  }
  function dispatchCode(){
    const value=F.codeTarget;if(!value||!F.emailFlow||!emailAuthorized())return;
    F.busy='send';F.emailStage='code';F.codeInput='';F.autoCodeAttempt='';F.emailRetry=false;showEmail();
    emailLater(()=>{
      F.busy='';if(F.emailResult==='failed'){F.error=['The code could not be sent. Please retry.','验证码发送失败，请重试。'];F.emailFocus='send';return;}
      const resends=F.otp?.email===value?F.otp.resends+1:0;
      F.latestCode=String(123456+resends);
      F.otp={email:value,code:F.latestCode,sent:Date.now(),expires:Date.now()+600000,errors:0,resends,valid:true};
      F.sends[value]=[...(F.sends[value]||[]).filter(t=>Date.now()-t<86400000),Date.now()];F.emailFocus='code';
    });
  }
  function verify(){
    if(!signedIn()||F.busy||!F.emailFlow||F.emailStage!=='code'||!emailAuthorized())return;F.error=null;delete F.fieldErrors.code;F.emailRetry=false;
    const code=F.otp;
    if(!/^\d{6}$/.test(F.codeInput)){F.fieldErrors.code=['Enter the 6-digit code.','请输入 6 位数字验证码。'];return;}
    if(!code||!code.valid||Date.now()>code.expires){F.error=['This code is no longer valid. Please request a new one.','该验证码已失效，请重新获取。'];return;}
    if(F.emailInput.trim().toLowerCase()!==code.email){F.error=['Email changed. Send a new code to this address.','邮箱已变更，请向该地址重新发送验证码。'];return;}
    if(F.codeInput!==code.code){code.errors++;if(code.errors>=5)code.valid=false;F.error=code.valid?["That code isn't correct.",'验证码不正确。']:['This code is no longer valid. Please request a new one.','该验证码已失效，请重新获取。'];return;}
    F.busy='verify';emailLater(()=>{
      F.busy='';if(!emailAuthorized())return;if(F.otp!==code||!code.valid||Date.now()>code.expires||F.emailInput.trim().toLowerCase()!==code.email){F.error=['The code or email changed. Please request a new code.','验证码或邮箱已变化，请重新获取验证码。'];return;}if(F.emailResult==='race'||emailTaken(code.email)){F.error=["This email address isn't available. Please use another one.",'该邮箱不可用，请更换。'];return;}
      if(F.emailResult==='failed'){F.error=['Email could not be saved. Please retry.','邮箱保存失败，请重试。'];F.emailRetry=true;return;}
      const oldEmail=F.account.email,oldVerified=F.account.emailVerified;F.account.email=code.email;F.account.emailVerified=new Date().toISOString();if(!persist()){F.account.email=oldEmail;F.account.emailVerified=oldVerified;F.error=['Email could not be saved. Your previous email is unchanged. Please retry.','邮箱保存失败，原邮箱未变，请重试。'];F.emailRetry=true;return;}F.notes.push(oldEmail?{event:'email-changed'}:['Your contact email has been verified.','联系邮箱已验证。']);F.emailFlow=false;F.emailCompleted=true;F.emailGeneration++;code.valid=false;F.otp=null;F.codeInput='';persist();S.layer=null;CF.toast(oldEmail?L('Your contact email has been updated.','联系邮箱已更新。'):L('Email verified. Continue with your institution details.','邮箱已验证，请继续填写机构资料。'));
    });
  }
  function canSubmit(){
    F.fieldErrors={};F.submitError=null;const limit=submitLimitCopy();if(limit){F.submitError=limit;return false;}
    if(F.duplicateResult){F.submitError=['This institution is already registered. Contact support if you believe this is an error.','该机构已在平台注册，如有疑问请联系客服。'];return false;}
    if(CF.funder.review.beforeSubmit){const message=CF.funder.review.beforeSubmit(F.account);if(message){F.submitError=message;return false;}}
    F.fieldErrors={...(F.account.email?{}:{email:['Verify this email before submitting.','提交前请先完成邮箱验证。']}),...institutionErrors()};
    if(Object.keys(F.fieldErrors).length){queueMicrotask(()=>$('f-validation')?.focus());return false;}
    return true;
  }
  function submit(){if(F.pendingSubmission){open('unknown');return;}if(F.account.status==='submitted'||F.busy||!canSubmit())return;open('submit');}
  function commitSubmit(){
    if(F.busy||F.account.status==='submitted'||!canSubmit())return;F.busy='submit';F.error=null;F.submitError=null;F.account.pending={email:F.account.email,form:JSON.parse(JSON.stringify(F.account.form)),fields:fields(),template:F.activeTemplate||'DEMO-1',submitted:new Date().toISOString()};F.pendingSubmission=true;persist();
    later(()=>{F.busy='';S.layer=null;if(F.saveResult==='failed'){F.pendingSubmission=false;delete F.account.pending;persist();F.submitError=['Registration could not be submitted. Your entries remain on this page. Please retry.','注册提交失败，本次填写仍保留在当前页面，请重试。'];return;}
      if(F.saveResult==='unknown'){F.pendingSubmission=true;F.error=['Submission result is not yet confirmed. Check your application status.','提交结果暂未确认，请查询当前申请状态。'];open('unknown');return;}
      completeSubmit();
    });
  }
  function completeSubmit(){
    const a=F.account;if(a.status==='submitted')return;const pending=a.pending;
    // 提交申请时才建立资金方账户并绑定角色。
    if(S.role!=='fund'){S.role='fund';F.sessionUntil=Date.now()+4*3600000;a.exists=true;a.created=a.created||new Date().toISOString();}F.notes.push(['Your registration has been submitted.','注册资料已提交。']);
    normalizeRecords(a);
    F.downgrade=a.status==='verified';a.reviewPending=F.downgrade;if(F.downgrade)F.notes.push(['Your institution details need review again. Funding actions are unavailable until approval.','机构资料需要重新审核，通过前暂不可发起出资操作。']);a.version++;a.status='submitted';a.submitted=pending?.submitted||new Date().toISOString();a.reviewed=null;a.snapshotEmail=pending?.email||a.email;a.submittedFields=pending?.fields||fields();a.submittedForm=pending?.form||JSON.parse(JSON.stringify(a.form));a.form=JSON.parse(JSON.stringify(a.submittedForm));delete a.pending;a.issues=[];a.additional='';a.reviewer='';a.template=pending?.template||F.activeTemplate||'DEMO-1';a.successTimes=[...(a.successTimes||[]),Date.now()];F.change=false;F.pendingSubmission=false;persist();response();go('/funder/status');CF.toast(L('Registration submitted.','注册已提交。'));
  }
  function resolveSubmission(){if(!F.pendingSubmission||F.busy)return;F.busy='query';F.error=null;later(()=>{F.busy='';if(F.queryResult==='failed'){F.error=['Unable to confirm the result. Please retry.','暂时无法确认结果，请重试。'];return;}if(F.queryResult==='absent'){F.pendingSubmission=false;delete F.account.pending;persist();go('/funder/register');F.submitError=['No submission was received. Your details are retained; you can submit again.','尚未收到本次提交，资料已保留，可重新提交。'];return;}completeSubmit();});}
  function changeEmail(){F.emailMode='change';F.emailFlow=true;F.emailGeneration++;F.error=null;delete F.fieldErrors.email;delete F.fieldErrors.code;F.emailInput='';F.codeInput='';F.emailRetry=false;F.autoCodeAttempt='';F.emailStage=Date.now()<F.reauthUntil?'edit':'auth';F.emailFocus=F.emailStage==='edit'?'email':'';open('email');}
  function fixture(s,options={}){
    F.generation++;F.busy='';F.error=null;F.otp=null;F.connected=address;F.duplicateResult=false;F.submitError=null;F.template='ready';
    if(options.preset){F.account=blank();F.notes=[];}else hydrate(address);
    const a=F.account;a.exists=true;a.created=a.created||new Date().toISOString();a.disabled=false;delete a.pending;F.pendingSubmission=false;a.reviewPending=false;F.downgrade=false;F.reauthUntil=0;
    if(s!=='draft'){a.email=a.email||'finance@example.test';a.emailVerified=a.emailVerified||new Date().toISOString();a.form={name:'Demo Institution',country:'Demo jurisdiction',identifierType:'REG_NO',identifier:'DEMO-REG-100',institutionType:'Demo financial institution',registeredAddress:'Demo registered address',regulator:'',license:'',contactName:options.legacy?'':'Demo Contact',contact:'contact@example.test',dialRegion:options.legacy?'':'HK',phone:options.legacy?'':'2000 0000',files:[{id:fileId(),name:'institution-registration-demo.pdf',size:204800,status:'done',demo:true,at:'2026-09-18T02:24:00Z'},{id:fileId(),name:'institution-licence-demo.pdf',size:96256,status:'done',demo:true,at:'2026-09-18T02:26:00Z'}]};a.submitted=a.submitted||new Date().toISOString();a.version=Math.max(1,a.version);a.snapshotEmail=a.email;a.submittedFields=fields();a.submittedForm=JSON.parse(JSON.stringify(a.form));a.template=F.activeTemplate||'DEMO-1';}
    a.records=[];delete a.boundIdentity;a.status=s;a.issues=[];a.additional=s==='rejected'?demoReason():'';a.reviewed=['verified','rejected'].includes(s)?new Date().toISOString():null;a.reviewer=a.reviewed?'DEMO-OP-01':'';recordDecision(a);S.role='fund';F.sessionUntil=Date.now()+4*3600000;F.load='ready';
    if(!options.preset)persist();response();
    if(!options.preset){S.demo=false;F.change=!!options.change;go(options.route||(s==='draft'?'/funder/register':'/funder/status'));}
  }
  /* 演示：未提交用户进入入驻流程；filled 预填一份可直接提交的演示资料（邮箱已验证、材料已上传）。 */
  function onboardingFixture(filled){
    F.generation++;F.emailGeneration++;F.busy='';F.error=null;F.submitError=null;F.otp=null;F.emailFlow=false;F.fieldErrors={};F.uploadRejected=[];F.pendingSubmission=false;F.change=false;
    F.account=blank();F.notes=[];F.connected=address;S.role='signed';F.sessionUntil=Date.now()+4*3600000;F.load='ready';F.template='ready';F.emailInput='';F.duplicateResult=false;
    if(filled){const a=F.account;a.email='finance@example.test';a.emailVerified=new Date().toISOString();a.form={name:'Demo Institution',country:'Demo jurisdiction',identifierType:'REG_NO',identifier:'DEMO-REG-100',institutionType:'Demo financial institution',registeredAddress:'Demo registered address',regulator:'',license:'',contactName:'Demo Contact',contact:'contact@example.test',dialRegion:'HK',phone:'2000 0000',files:[{id:fileId(),name:'institution-registration-demo.pdf',size:204800,status:'done',demo:true,at:new Date().toISOString()}]};}
    response();S.demo=false;go('/funder/register');
  }

  Object.keys(pages).filter(id=>!id.startsWith('DEMO-')).forEach(id=>CF.review.register(id,{
    group:['Funder account','资金方账户'],
    states:()=>[...(S.role!=='fund'?['default']:['default','loading','error']),...(id==='P-L22'&&S.role==='fund'?[
      {id:'submitted',label:['Under review','审核中'],group:'business'},
      {id:'rejected',label:['Rejected','已驳回'],group:'business'},
      {id:'verified',label:['Verified','已认证'],group:'business'},
      {id:'legacy',label:['Verified · submitted before contact fields','已认证 · 新增联系人前提交'],group:'business'}]:[]),...(id==='P-L21'?[
      {id:'new',label:['First registration · blank','首次入驻 · 空白'],group:'business'},
      {id:'filled',label:['First registration · ready to submit','首次入驻 · 已填写可提交'],group:'business'},
      {id:'rejected-edit',label:['Rejected · edit and resubmit','已驳回 · 修改重提'],group:'business'},
      {id:'change',label:['Verified · update details','已认证 · 变更资料'],group:'business'},
      {id:'legacy-edit',label:['Rejected · add missing contact','已驳回 · 补齐联系人'],group:'business'},
      {id:'duplicate',label:['Institution already registered','该机构已在平台注册'],group:'business'},
      {id:'template-error',label:['Institution form unavailable','机构资料模版加载失败'],group:'business'}]:[]),...(id==='P-L23'?[
      {id:'email-notice',label:['Contact email changed · notice preview','联系邮箱修改 · 通知文案预览'],group:'business'},
      {id:'disabled-notice',label:['Account disabled · notice preview only','账户停用 · 仅预览通知文案'],group:'business'}]:[])],
    get:()=>F.load==='ready'?(F.reviewBusiness||'default'):F.load,
    set(value){
      if(['submitted','rejected','verified'].includes(value))fixture(value);
      else if(value==='legacy')fixture('verified',{legacy:true});
      else if(value==='new'||value==='filled')onboardingFixture(value==='filled');
      else if(value==='rejected-edit'||value==='legacy-edit'){fixture('rejected',{legacy:value==='legacy-edit',route:'/funder/register'});}
      else if(value==='change')fixture('verified',{route:'/funder/register',change:true});
      else if(value==='duplicate'){onboardingFixture(true);F.duplicateResult=true;canSubmit();}
      else if(value==='template-error'){onboardingFixture(true);F.template='error';}
      else if(value==='email-notice'||value==='disabled-notice'){fixture('verified',{route:'/funder/account'});setTimeout(()=>{if(S.page==='P-L23'&&F.reviewBusiness===value){open('notice-preview',value==='email-notice'?'email-changed':'account-disabled');CF.render();}},60);}
      else {F.load=value==='default'?'ready':value;F.template='ready';F.duplicateResult=false;F.submitError=null;F.reviewBusiness='';return;}
      F.reviewBusiness=value;},
    reset(){F.load='ready';F.template='ready';F.duplicateResult=false;F.submitError=null;F.reviewBusiness='';}

  }));

  function demo(){return `<section class="funder-demo"><h5>${L('Funder review tools','资金方评审工具')}</h5><p class="login-caption">${L('Local simulation only. No wallet, email or backend is contacted. Phone formats are checked for a few sample regions; other regions use the 15-digit fallback.','仅本地模拟，不调用钱包、邮件或后端。电话号码仅对部分国家或地区演示格式规则，其余按 15 位上限判定。')}</p>${select('connection',L('Next reconnection result','下次重新连接结果'),[['success','Connected','成功'],['cancel','Cancelled','取消'],['missing','Wallet missing','无钱包'],['sdk','SDK unavailable','SDK 不可用'],['locked','Wallet locked','钱包锁定']],F.connectionResult)}${select('provider',L('Wallet environment','钱包环境'),[['single','Single wallet','单钱包'],['multiple','Multiple wallets','多钱包选择'],['mobile','Mobile wallet','移动钱包']],F.providerMode)}${select('signature',L('Next signature result','下次签名结果'),[['success','Success','成功'],['cancel','Rejected','拒签'],['failed','Verification failed','验签失败'],['expired','Expired challenge','挑战过期'],['changed','Address changed','签名中切换地址'],['slow','Wait for hardware wallet','硬件钱包等待']],F.signatureResult)}${F.busy==='sign'?btn('Complete pending signature','完成待定签名','demo','complete-sign'):''}${select('email-result',L('Email response','邮箱响应'),[['success','Success','成功'],['conflict','Already used','已占用'],['race','Conflict at verification','验证时并发占用'],['failed','Temporary failure','暂时失败']],F.emailResult)}<p class="login-caption">${L('Latest demo code','最新演示验证码')}: <b class="mono" id="f-demo-code">${F.latestCode}</b></p><div class="seg">${btn('Pass 60 seconds','推进 60 秒','demo','cooldown')}${btn('Expire code','验证码过期','demo','expire-code')}${btn('5 resend limit','重发达 5 次','demo','resend-limit')}${btn('10 daily limit','日发送达 10 次','demo','daily-limit')}${btn('Puzzle fails to load','拼图加载失败','demo','puzzle-error')}</div>${select('query-result',L('Submission status response','提交查询响应'),[['success','Received','已收到'],['failed','Query failed','查询失败'],['absent','Not received','未收到']],F.queryResult||'success')}${select('save-result',L('Submit / save response','提交 / 保存响应'),[['success','Success','成功'],['failed','Failed','失败'],['unknown','Submission unknown','提交结果未知']],F.saveResult)}<div class="grp"><h5>${L('Account fixtures','账户样例')}</h5><div class="seg">${['draft','submitted','rejected','verified'].map(s=>btn(...({draft:['Not submitted','未提交'],submitted:['Under review','审核中'],rejected:['Rejected','已驳回'],verified:['Verified','已认证']}[s]),'fixture',s)).join('')}${btn('Verified · no contact name or phone','已认证 · 缺联系人姓名电话','fixture','legacy')}</div></div><div class="seg">${btn('Review: approve','审核返回：通过','demo','approve')}${btn('Review: reject','审核返回：驳回','demo','reject')}${btn('Session expired','会话到期','demo','expire')}${btn('Disable account','账号停用','demo','disable')}${btn('Restore account','恢复账号','demo','restore')}${btn('Disconnect provider','断开钱包','demo','disconnect')}${btn('Switch provider address','钱包切换地址','demo','switch-address')}</div><div class="seg">${btn('User information','用户信息','account')}${btn('Access and return demo','权限与回跳演示','demo','gate')}${btn('Invalid return','无效回跳','demo','invalid-return')}${btn('Loading','加载中','demo','loading')}${btn('Load failure','加载失败','demo','error')}${btn('Load ready','加载完成','demo','ready')}${btn('Template unavailable','模版不可用','demo','template-error')}${btn('Template loading','模版加载中','demo','template-loading')}${btn('Template ready','模版就绪','demo','template-ready')}${btn('Next upload fails','下次上传失败','demo','upload-error')}${btn('5 submissions in 24h','24 小时提交达 5 次','demo','submit-limit')}${btn('Reset demo account','重置演示账户','demo','reset')}</div><p class="login-caption">${L('Replay attempts','原动作重执行次数')}: ${F.replayed}</p></section>`;}
  function select(key,title,values,value){return `<label for="f-demo-${key}">${title}</label><select id="f-demo-${key}" class="inp">${values.map(x=>`<option value="${x[0]}" ${x[0]===value?'selected':''}>${L(x[1],x[2])}</option>`).join('')}</select>`;}
  const layers={
    'f-connect':()=>({title:L('Wallet connection · simulation','钱包连接 · 演示'),html:`<p>${L('Simulate the response from your wallet.','模拟钱包返回的连接结果。')}</p>${F.providerMode==='multiple'?`<div class="funder-form">${btn('Demo wallet A','演示钱包 A','connect-done')}${btn('Demo wallet B','演示钱包 B','connect-other')}</div>`:F.providerMode==='mobile'?`<p>${L('Mobile wallet handoff (WalletConnect / deep link).','移动钱包连接交接（WalletConnect / 深链）。')}</p>`:''}`,foot:btn('Cancel','取消','cancel-connect')+(F.providerMode!=='multiple'?btn('Simulate connection','模拟连接成功','connect-done','','primary'):'')}),
    'f-signature':()=>({title:L('Wallet signature · simulation','钱包签名 · 演示'),html:`<p>${L('Confirm the contact email change with the signed-in wallet.','请使用当前登录钱包确认修改联系邮箱。')}</p>${wallet(F.connected)}<p class="login-caption">${L('This message does not send a transaction or authorize assets.','本次签名不会发起交易或授权资产。')}</p>`,foot:btn('Cancel signature','取消签名','cancel-sign')+btn('Simulate signature response','模拟签名返回','signature-done','','primary')}),
    'f-email':()=>({title:F.emailStage==='code'?L('Verify your email','验证联系邮箱'):L('Change contact email','修改联系邮箱'),html:F.emailStage==='auth'?`<p>${L('Sign with your wallet to confirm it’s you.','请用钱包签名确认是你本人操作。')}</p>${wallet()}${error()}${F.connected!==F.account.address?btn('Reconnect wallet','重新连接钱包','connect-auth'):''}`:F.emailStage==='code'?codeForm():`<p class="login-caption">${L("We'll send a verification code to the new address. Your current email stays in use until the new one is verified.",'验证码将发送到新邮箱。在新邮箱验证通过之前，当前邮箱仍然有效。')}</p>${emailInputForm()}${error()}`,foot:btn('Cancel','取消','close-email')+(F.emailStage==='auth'?btn('Sign to confirm','签名确认','reauth','','primary',!!F.busy):'')}),
    'f-submit':()=>({title:L('Submit institution registration?','确认提交机构注册？'),html:`<p>${L('Check the details below. They cannot be edited until a review decision is issued.','请核对以下内容。提交后，机构资料在审核结论出具前不可修改。')}</p>${details([['Account contact email','账户联系邮箱',F.account.email||L('Not verified','未验证')],...fields().filter(notDocuments)],true)}${materialList(F.account.form,'draft')}${F.change?CF.note('warn',L('After submission, funding actions will be unavailable until the new review is approved.','提交后将重新进入审核，期间恢复为未认证权限。')):''}`,foot:btn('Keep editing','继续编辑','close')+btn(F.busy==='submit'?'Submitting…':'Confirm submission',F.busy==='submit'?'正在提交…':'确认提交','confirm-submit','','primary',!!F.busy)}),
    'f-puzzle':()=>({title:L('Security verification','安全验证'),html:CF.puzzle.body(),foot:btn('Cancel','取消','cancel-puzzle')}),
    'f-unknown':()=>({title:L('Confirming submission','确认提交结果'),html:CF.note('warn',L('Check the result before editing or submitting again.','请先查询结果，再继续编辑或提交。'))+error(),foot:btn('Check current status','查询当前状态','resolve-submit','','primary')}),
    'f-gate':()=>({title:L(...({draft:['Complete your institution registration first','请先完成机构注册'],submitted:['Your registration is under review','你的注册正在审核中'],rejected:['Your registration needs changes','你的注册需要修改']}[F.account.status]||['Check your registration','查看注册状态'])),html:`<p>${L(...({draft:['Funding actions are available once your institution is verified. It takes one form and a review.','完成机构认证后即可发起出资等操作，只需填一次表并等待审核。'],submitted:['Review results will appear in the platform message center. Funding actions unlock after approval.','审核结果将在平台消息中心通知。审核通过后即可发起出资等操作。'],rejected:['Check the reason, update your information, and submit again.','查看驳回原因，修改后重新提交即可。']}[F.account.status]||['','']))}</p>`,foot:btn('Back','返回','close')+btn(F.account.status==='draft'?'Go to registration':'View progress',F.account.status==='draft'?'去完成注册':'查看进度','gate-next','','primary')}),
    'f-support':()=>({title:L('Support email','客服邮箱'),html:supportEmail(),foot:btn('Close','关闭','close')}),
    'f-explorer':a=>({title:L('Open block explorer','打开区块浏览器'),html:`<p class="funder-explorer-net">${CF.Vena?CF.Vena.net('ETH'):'Ethereum'}<span>${L('· demonstration address','· 演示地址')}</span></p><p class="mono" style="overflow-wrap:anywhere">${esc(a)}</p>`,foot:btn('Cancel','取消','close')+(CF.Vena&&CF.Vena.explorerBtn?CF.Vena.explorerBtn('https://etherscan.io/address/'+a,L('Open explorer','打开浏览器')):`<a class="btn primary" href="https://etherscan.io/address/${esc(a)}" target="_blank" rel="noopener noreferrer">${L('Open explorer ↗','打开浏览器 ↗')}</a>`)})
  };
  function action(act,v){
    if(!act.startsWith('f-'))return false;
    const key=act.slice(2);
    if(['send','start-email','verify','change-email','reauth','submit','confirm-submit','resolve-submit','upload','remove-file','save-prefs','change','change-start','pick-file','material-preview','material-download'].includes(key)&&(!signedIn()||F.account.disabled||Date.now()>F.sessionUntil)){if(S.role==='fund')logout(true);else go('/login');return true;}
    if(F.pendingSubmission&&['issue-field','change','change-start','upload','remove-file','pick-file','confirm-submit'].includes(key)){go('/funder/register');return true;}
    if(F.account.status==='submitted'&&['pick-file','upload','remove-file'].includes(key)){CF.toast(L('Institution details are locked during review.','审核中机构资料不可修改。'));return true;}
    switch(key){
      case 'browse':discardDraft();if(!CF.resumePortalTarget?.())go('/');break;
      case 'login':go('/login');break;
      case 'become':onboard(CF.portalAccount?.().walletAddress);break;
      case 'connect-auth':connect('auth');break;
      case 'connect-done':connectionDone();break;
      case 'connect-other':F.connected=other;connectionDone();break;
      case 'cancel-connect':connectionDone(true);break;
      case 'signature-done':signatureDone();break;
      case 'cancel-sign':signatureDone(true);break;
      case 'cancel-puzzle':CF.puzzle.stop();if(F.puzzleReturn==='inline')CF.closeLayer();else if(F.puzzleReturn==='page')closeEmail();else {F.emailStage=F.puzzleReturn;F.emailFocus=F.emailStage==='code'?'code':'email';open('email');}break;
      case 'new-address':F.generation++;F.busy='';S.role='guest';go('/login');break;
      case 'account':go('/funder/account');break;
      case 'status':go('/funder/status');break;
      case 'register':F.change=false;F.error=null;go('/funder/register');break;
      case 'start-email':beginEmail();break;
      case 'edit-email':editEmail();break;
      case 'send':send();break;
      case 'verify':verify();break;
      case 'submit':submit();break;
      case 'confirm-submit':commitSubmit();break;
      case 'resolve-submit':S.layer=null;resolveSubmission();break;
      case 'check-review':if(F.reviewCheck==='loading')break;F.reviewCheck='loading';later(()=>{F.reviewCheck=F.queryResult==='failed'?'failed':'done';response();});break;
      case 'load-retry':F.load='loading';later(()=>{F.load='ready';});break;
      case 'template-retry':F.template='loading';later(()=>{F.template='ready';});break;
      case 'change-email':changeEmail();break;
      case 'reauth':requestSign();break;
      case 'close-email':closeEmail();break;
      case 'close':if(F.busy==='submit')break;CF.closeLayer();break;
      case 'logout':logout();break;
      case 'support':open('support');break;
      case 'explorer':open('explorer',v);break;
      case 'change':case 'change-start':F.change=true;F.error=null;F.submitError=null;go('/funder/register');break;
      case 'history':CF.toast(L('Historical materials are no longer available. View the current submission and review records.','不再提供历史资料，请查看当前提交和审核记录。'));break;
      case 'issue-field':go('/funder/register');setTimeout(()=>{const target=v==='files'?$('f-material'):v==='template'?$('f-name'):v==='dialRegion'?$('f-dial'):v==='email'&&!$('f-email')?($('f-code')||$('f-change-email')):$('f-'+v);target?.scrollIntoView({block:'center'});target?.focus();},50);break;
      case 'gate':gate();break;
      case 'gate-next':F.returnTo='valid';go(F.account.status==='draft'?'/funder/register':'/funder/status');break;
      case 'material-preview':if(materialPreviewable(materialFile(v)))open('material',v);break;
      case 'material-download':downloadMaterial(materialFile(v));break;
      case 'pick-file':F.replaceTarget=v||'';$('f-file')?.click();break;
      case 'upload':startUpload(null,v);break;
      case 'remove-file':{if(F.account.status==='submitted'){CF.toast(L('Institution details are locked during review.','审核中机构资料不可修改。'));break;}
        const list=docs(F.account.form),index=list.findIndex(f=>f.id===v);if(index<0)break;list[index].token=-1;list.splice(index,1);CF.toast(L('File removed','文件已移除'));break;}
      case 'anchor':queueMicrotask(()=>$(v)?.scrollIntoView({block:'start'}));break;
      case 'dial-toggle':if(F.account.status==='submitted'||F.pendingSubmission)break;openDial(!F.dialOpen);return true;
      case 'dial-pick':pickDial(v);return true;
      case 'fixture':if(v==='legacy')fixture('verified',{legacy:true});else fixture(v);break;
      case 'demo':demoAction(v);break;
      default:return false;
    }
    return true;
  }
  function demoAction(v){
    switch(v){
      case 'cooldown':if(F.otp){F.otp.sent-=60000;const sent=F.sends[F.otp.email];if(sent?.length)sent[sent.length-1]-=60000;}break;
      case 'expire-code':if(F.otp)F.otp.expires=0;break;
      case 'resend-limit':if(F.otp){F.otp.resends=5;F.otp.sent=0;const sent=F.sends[F.otp.email];if(sent?.length)sent[sent.length-1]=Date.now()-60001;}break;
      case 'daily-limit':F.sends[F.emailInput.trim().toLowerCase()]=Array(10).fill(Date.now()-60001);if(F.otp)F.otp.sent=0;break;
      case 'complete-sign':F.signatureResult='success';signatureDone();break;
      case 'submit-limit':F.account.successTimes=Array(5).fill(Date.now());persist();break;
      case 'puzzle-error':CF.puzzle.failNextLoad();break;
      case 'approve':case 'reject':
        if(F.account.status!=='submitted'){CF.toast(L('Only a submitted application can receive a review result.','仅已提交申请可接收审核结果。'));break;}
        F.account.status=v==='approve'?'verified':'rejected';F.account.issues=[];F.account.additional=v==='reject'?demoReason():'';F.account.reviewed=new Date().toISOString();F.account.reviewer='DEMO-OP-01';recordDecision(F.account);F.account.reviewPending=false;F.downgrade=false;decisionNotice(F.account);persist();response();S.demo=false;
        if(v==='approve'&&F.returnTo==='valid'){go('/demo/funder/action');later(gate,30);}else go('/funder/status');break;
      case 'expire':S.demo=false;logout(true);break;
      case 'disable':F.account.disabled=true;persist();logout();CF.toast(L('Your account has been disabled.','你的账号已停用。'));break;
      case 'restore':F.account.disabled=false;F.signatureResult='success';persist();break;
      case 'disconnect':F.connected='';break;
      case 'switch-address':F.connected=other;break;
      case 'gate':S.demo=false;go('/demo/funder/action');break;
      case 'invalid-return':F.returnTo='invalid';break;
      case 'loading':F.load='loading';S.demo=false;break;
      case 'error':F.load='error';S.demo=false;break;
      case 'ready':F.load='ready';break;
      case 'template-error':F.template='error';go('/funder/register');S.demo=false;break;
      case 'template-loading':F.template='loading';go('/funder/register');S.demo=false;break;
      case 'template-ready':F.template='ready';break;
      case 'upload-error':F.uploadFault=true;break;
      case 'reset':F.generation++;F.accounts={};F.account=blank();F.connected='';F.busy='';F.error=null;F.otp=null;F.sends={};F.returnTo='';F.replayed=0;F.template='ready';F.load='ready';F.signatureResult='success';F.connectionResult='success';F.emailResult='success';F.saveResult='success';F.queryResult='success';F.notes=[];F.pendingSubmission=false;F.downgrade=false;F.reauthUntil=0;F.change=false;F.emailFlow=false;F.fieldErrors={};try{localStorage.removeItem('hc_funder_demo');}catch(e){}S.role='guest';S.demo=false;go('/login');break;
    }
  }
  function afterRender(){
    const panel=$('demoPanel');if(S.demo&&(!CF.portalConnected||/^P-L|^DEMO-F-/.test(S.page))&&!panel.querySelector('.funder-demo'))panel.insertAdjacentHTML('afterbegin',demo());
    if(S.role==='fund'){
      document.querySelectorAll('[data-v="inst"]').forEach(e=>{e.hidden=false;e.dataset.act=F.account.status==='draft'?'f-register':'f-status';e.textContent=L('Institution information','机构信息');});
      document.querySelectorAll('[data-act="login-notifications"]').forEach(e=>e.dataset.act='f-notifications');
    }
    if(F.emailFocus&&(S.layer?.key==='f-email'||(!S.layer&&inlineCode()))){const id=F.emailFocus;F.emailFocus='';queueMicrotask(()=>$('f-'+id)?.focus({preventScroll:true}));}
    if(F.emailCompleted&&!S.layer){F.emailCompleted=false;queueMicrotask(()=>{const target=F.emailMode==='initial'?Array.from(document.querySelectorAll('#registration-institution input')).find(el=>!el.value):null;(target||document.querySelector('[data-act="f-change-email"]'))?.focus({preventScroll:true});});}
    const dialog=document.querySelector('#layers [role="dialog"]');if(dialog){
      if(S.layer?.key==='f-submit'&&!F.layerOpen){dialog.tabIndex=-1;dialog.focus({preventScroll:true});dialog.querySelector('.modal-b').scrollTop=0;}
      if(S.layer?.key.startsWith('f-'))F.layerOpen=true;['portal','focus','demoPanel','demoBtn'].forEach(id=>$(id).inert=true);
    }
    else {['portal','focus','demoPanel','demoBtn'].forEach(id=>$(id).inert=false);if(F.layerOpen){const back=F.focusBack;F.layerOpen=false;F.focusBack=null;queueMicrotask(()=>{const target=back&&(back.id?$(back.id):Array.from(document.querySelectorAll('[data-act]')).find(el=>el.dataset.act===back.act&&(el.dataset.v||'')===(back.value||'')&&el.getClientRects().length));target?.focus({preventScroll:true});});}}
  }
  const FORM_INPUTS=['f-name','f-country','f-identifier','f-institutionType','f-registeredAddress','f-regulator','f-license','f-contactName','f-contact','f-phone'];
  document.addEventListener('input',e=>{
    if(e.target.id==='f-dial-search'){F.dialQuery=e.target.value;F.dialActive='';syncDialList();return;}
    const id=e.target.id;
    if(FORM_INPUTS.includes(id)&&(F.account.status==='submitted'||F.pendingSubmission)){CF.toast(L('Institution details are locked during review.','审核中机构资料不可修改。'));return;}
    if(id==='f-email'){F.emailInput=e.target.value;F.emailEntryError=null;delete F.fieldErrors.email;}
    else if(id==='f-code'){
      F.codeInput=e.target.value.replace(/\D/g,'').slice(0,6);e.target.value=F.codeInput;delete F.fieldErrors.code;
      if(F.codeInput.length<6)F.autoCodeAttempt='';
      const attempt=String(F.otp?.sent)+':'+F.codeInput;
      if(F.emailFlow&&F.emailStage==='code'&&F.codeInput.length===6&&!F.busy&&F.autoCodeAttempt!==attempt){F.autoCodeAttempt=attempt;verify();CF.render();queueMicrotask(()=>{if(!F.busy){$('f-code')?.focus();$('f-code')?.select();}});}
    }
    else if(FORM_INPUTS.includes(id)){F.account.form[id.slice(2)]=e.target.value;delete F.fieldErrors[id.slice(2)];}
  });
  /* 联系人三项离开输入框即就地校验（空值留到提交时统一提示），号码规则随所选区号判定。 */
  document.addEventListener('focusout',e=>{
    const key={'f-contactName':'contactName','f-contact':'contact','f-phone':'phone'}[e.target.id];
    if(!key||!F.inFlow||F.account.status==='submitted'||F.pendingSubmission||!String(e.target.value||'').trim())return;
    const next=contactErrors(F.account.form,key)[key];
    if(next)F.fieldErrors[key]=next;else delete F.fieldErrors[key];
    patchFieldError(key);
  });
  /* 只更新该项的错误文字与 aria 状态，不整页重绘，避免吞掉随后点击的按钮。 */
  function patchFieldError(key){
    const control=$('f-'+key),host=$('f-field-'+key);if(!control||!host)return;
    const id='f-err-'+key,error=F.fieldErrors[key];let node=$(id);
    if(error){if(!node){node=document.createElement('span');node.className='err-msg';node.id=id;node.setAttribute('role','alert');host.appendChild(node);}node.textContent=L(...error);control.setAttribute('aria-invalid','true');}
    else {node?.remove();control.removeAttribute('aria-invalid');}
    const described=(control.getAttribute('aria-describedby')||'').split(' ').filter(x=>x&&x!==id);if(error)described.push(id);
    if(described.length)control.setAttribute('aria-describedby',described.join(' '));else control.removeAttribute('aria-describedby');
  }
  ['dragenter','dragover'].forEach(type=>document.addEventListener(type,e=>{const zone=e.target.closest?.('[data-drop="files"]');if(!zone||!e.dataTransfer?.types?.includes('Files'))return;e.preventDefault();zone.classList.add('is-drop');}));
  document.addEventListener('dragleave',e=>{const zone=e.target.closest?.('[data-drop="files"]');if(zone&&!zone.contains(e.relatedTarget))zone.classList.remove('is-drop');});
  document.addEventListener('drop',e=>{const zone=e.target.closest?.('[data-drop="files"]');if(!zone)return;e.preventDefault();zone.classList.remove('is-drop');
    if(!signedIn()||F.account.disabled||F.account.status==='submitted'||F.pendingSubmission||F.busy)return;const list=e.dataTransfer?.files;if(list&&list.length){startUpload(list);CF.render();queueMicrotask(afterRender);}});
  document.addEventListener('keydown',e=>{
    if(e.target.id==='f-dial'&&['ArrowDown','ArrowUp'].includes(e.key)&&!F.dialOpen){e.preventDefault();e.stopImmediatePropagation();openDial(true);return;}
    if(e.target.id!=='f-dial-search')return;
    const items=[...document.querySelectorAll('#f-dial-list [role="option"]')],at=items.findIndex(li=>li.dataset.v===F.dialActive);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopImmediatePropagation();const next=items[Math.max(0,Math.min(items.length-1,at+(e.key==='ArrowDown'?1:-1)))];if(next){F.dialActive=next.dataset.v;syncDialList();}}
    else if(e.key==='Home'||e.key==='End'){if(!items.length)return;e.preventDefault();F.dialActive=items[e.key==='Home'?0:items.length-1].dataset.v;syncDialList();}
    else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();if(F.dialActive)pickDial(F.dialActive);}
    else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();openDial(false);}
    else if(e.key==='Tab'){F.dialOpen=false;CF.render();queueMicrotask(()=>{$(e.shiftKey?'f-dial':'f-phone')?.focus({preventScroll:true});afterRender();});e.preventDefault();}
  },true);
  document.addEventListener('pointerdown',e=>{if(!F.dialOpen||e.target.closest('.funder-dial'))return;F.dialOpen=false;document.querySelector('.funder-dial-pop')?.remove();$('f-dial')?.setAttribute('aria-expanded','false');},true);
  document.addEventListener('paste',e=>{
    if(e.target.id!=='f-code')return;
    const code=(e.clipboardData?.getData('text')||'').replace(/[\s-]/g,'');
    if(!/^\d{6}$/.test(code))return;e.preventDefault();e.target.value=code;e.target.dispatchEvent(new Event('input',{bubbles:true}));
  });
  document.addEventListener('change',e=>{
    const id=e.target.id,v=e.target.value;
    if(id==='f-identifierType'){if(F.account.status==='submitted'||F.pendingSubmission)return;F.account.form.identifierType=v;}
    else if(id==='f-language')savePreference('lang',v);
    else if(id==='f-timezone')savePreference('tz',v);
    else if(id==='f-file'){if(F.account.status==='submitted'||F.pendingSubmission)return;const list=e.target.files,target=F.replaceTarget;F.replaceTarget='';if(list&&list.length)startUpload(list,target);else return;}
    else if(id.startsWith('f-demo-')){const key={'connection':'connectionResult','provider':'providerMode','signature':'signatureResult','email-result':'emailResult','save-result':'saveResult','query-result':'queryResult'}[id.slice(7)];if(key)F[key]=v;}
    else return;
    CF.render();queueMicrotask(()=>{$(id)?.focus({preventScroll:true});afterRender();});
  });
  // Closing any transient response by Escape/backdrop has the same cancellation semantics.
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-act]');if(!a)return;
    // 文件选择器返回前保留原 input，避免公共点击重绘丢失 change 事件。
    if(a.dataset.act==='f-pick-file'){e.preventDefault();e.stopImmediatePropagation();if(signedIn()&&!F.account.disabled&&F.account.status!=='submitted'&&!F.pendingSubmission&&!F.busy){F.replaceTarget=a.dataset.v||'';$('f-file')?.click();}return;}
    if(a.dataset.act==='f-copy-support'){e.preventDefault();e.stopImmediatePropagation();copySupport(a.closest('.funder-support'));return;}
    const key=S.layer?.key;
    if(a.dataset.act==='closelayer'&&key?.startsWith('f-')&&!(a.classList.contains('modal-mask')&&e.target.closest('.modal'))){e.preventDefault();e.stopImmediatePropagation();cancelLayer(key);return;}
    if(a.dataset.act==='lang'){$('toasts').innerHTML='';try{localStorage.setItem('hc_funder_language',a.dataset.v);}catch(e){}}
    if(a.dataset.act==='f-notifications'&&CF.portalConnected){e.preventDefault();e.stopImmediatePropagation();go('/notifications');return;}
    if(a.dataset.act==='f-notifications'){e.preventDefault();e.stopImmediatePropagation();CF.openLayer('modal','f-notices');queueMicrotask(afterRender);}
  },true);
  function cancelLayer(key){if(key==='f-puzzle')action('f-cancel-puzzle');else if(key==='f-connect')connectionDone(true);else if(key==='f-signature')signatureDone(true);else if(key==='f-email'){action('f-close-email');}else if(key==='f-submit'&&F.busy==='submit'){CF.toast(L('Submission is in progress. Please wait.','正在提交，请稍候。'));}else CF.closeLayer();}
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.id==='f-email'){e.preventDefault();e.stopImmediatePropagation();action('f-start-email');CF.render();return;}const address=e.target.closest('.funder-wallet')?.querySelector('details[open]');if(e.key==='Escape'&&address){e.preventDefault();e.stopImmediatePropagation();address.open=false;address.querySelector('summary').focus();return;}if(e.key==='Escape'&&S.layer?.key.startsWith('f-')){e.preventDefault();e.stopImmediatePropagation();cancelLayer(S.layer.key);}},true);
  function materialSource(source){return source==='draft'?F.account.form:source==='pending'?F.account.pending?.form:F.account.submittedForm;}
  function materialFile(value){const [source,id]=String(value||'').split('::');return docs(materialSource(source)).find(f=>f.id===id);}
  function materialFields(value){const source=String(value||'').split('::')[0];return source==='draft'?fields():source==='pending'?F.account.pending?.fields:F.account.submittedFields;}
  layers['f-material']=value=>({title:L('Preview','预览'),html:signedIn()&&!F.account.disabled?materialPreview(materialFile(value),materialFields(value)):CF.note('warn',L('Sign in to view this file.','请登录后查看文件。')),foot:btn('Close','关闭','close')+btn('Download','下载','material-download',value)});
  layers['f-notices']=()=>({title:L('Account notifications','账户通知'),html:F.notes.length?F.notes.map(noticeRow).join(''):CF.empty(L('No new notifications','暂无新通知'),'',''),foot:btn('Close','关闭','close')});
  layers['f-notice-preview']=event=>({title:L('Notification copy preview · simulation','通知文案预览 · 演示'),html:(event==='account-disabled'?`<p class="login-caption">${L('Preview only. Account disable and restore notifications are not sent in this release.','仅预览文案。本期账户停用与恢复不触发通知。')}</p>`:'')+`<div class="funder-notice"><div><b>${esc(noticeCopy({event}).title)}</b><p class="funder-reason-text">${supportBody(noticeCopy({event}).body)}</p></div></div>`,foot:btn('Close','关闭','close')});
  window.addEventListener('hashchange',()=>{
    if(F.emailFlow){F.generation++;F.emailFlow=false;F.busy='';F.otp=null;}
    if(CF.puzzle.active())CF.puzzle.stop();
    if(F.inFlow&&!location.hash.startsWith('#/funder/register')){F.generation++;F.busy='';discardDraft();}
  });
  setInterval(()=>{
    const sendButton=$('f-send');if(sendButton){sendButton.textContent=sendLabel();sendButton.disabled=remaining()>0||!!F.busy;}
    if(S.role==='fund'&&F.sessionUntil&&Date.now()>F.sessionUntil)logout(true);
    if(F.busy==='sign'&&Date.now()-F.signatureStarted>300000){F.signatureResult='expired';signatureDone();}
  },1000);
  read();
  try{const prefs=JSON.parse(localStorage.getItem('hc_funder_preferences')||'null');if(prefs&&['en','zh'].includes(prefs.lang)&&typeof prefs.tz==='string'){new Intl.DateTimeFormat('en',{timeZone:prefs.tz});F.savedPreferences=prefs;S.lang=prefs.lang;}}catch(e){}
  /* 主干分流入口：登录未绑定角色触发资金方动作时直接进入入驻流程，角色留待提交时绑定。 */
  function onboard(address){
    F.generation++;F.busy='';F.error=null;F.otp=null;F.emailFlow=false;F.fieldErrors={};
    F.connected=address||F.connected||F.account.address;hydrate(F.connected);
    F.change=false;F.load='ready';F.sessionUntil=Date.now()+4*3600000;
    response();go('/funder/register');
  }
  CF.funder={dict,layers,content,action,connect,notices,afterRender,logout,onboard};
  CF.funder.support={...SUPPORT,html:supportEmail,body:supportBody};
  CF.funder.disabledAddress=a=>!!(F.account.address===a&&F.account.disabled||F.accounts[a]?.disabled);
  CF.funder.review={
    get account(){return F.account;}, get state(){return F;}, persist,
    seed:fixture, fields, fieldsFrom, fieldValue, notDocuments, docs, docRow, materialList, response, identity, recordOf, normalizeRecords, recordDecision, reviewTimeline, materialPreviewable, materialPreview, downloadMaterial, normalizeForm, identifierTypeName,
    prepareIdentity(role){
      // 视角预设只在内存中建立，不覆盖已保存的注册申请；同时废弃旧异步响应。
      F.generation++;F.emailGeneration++;F.busy='';F.error=null;F.otp=null;
      F.emailFlow=false;F.inFlow=false;F.change=false;F.fieldErrors={};F.reviewBusiness='';
      F.load='ready';F.template='ready';F.reviewCheck='';F.pendingSubmission=false;
      F.downgrade=false;F.reauthUntil=0;F.returnTo='';F.gate='idle';F.emailCompleted=false;
      F.emailInput='';F.codeInput='';F.emailEntryError=null;F.emailFocus='';F.emailRetry=false;
      F.sessionUntil=0;F.connected='';F.notes=[];F.account=blank();
      if(role==='fund')fixture('verified',{preset:true});else response();
    },
    activate(){S.role='fund';F.connected=F.account.address;F.sessionUntil=Date.now()+4*3600000;response();},
    decide(version,status,issues,additional){
      const a=F.account;if(a.version!==version||a.status!=='submitted')return false;
      a.status=status;a.reviewed=new Date().toISOString();a.issues=issues||[];a.additional=additional||'';a.reviewer='DEMO-OP-01';recordDecision(a);
      decisionNotice(a);
      F.downgrade=false;a.reviewPending=false;persist();response();return true;
    }
  };
})(window.CF);
