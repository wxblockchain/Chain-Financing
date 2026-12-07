/* WS-715 · delta prototype, console surface.
   静态画面与主流程跳转；演示数据，不连接钱包、身份、后端或链。
   源层复用公共 token / shell / overlay；原有偏好演示保持，不新增规则模拟。 */
(function (CF) {
  'use strict';
  const S=CF.S, L=CF.L, esc=CF.esc;
  const pages={
    'P-L01':['focus','/login','Connect wallet','连接钱包'],
    'P-L10':['focus','/auth/return','Matching your account','正在匹配账户'],
    'P-L13':['focus','/auth/retry','Account setup interrupted','账户建立未完成'],
    'P-L04':['focus','/login/unavailable','Unable to continue','暂时无法继续'],
    'P-L12':['portal','/account','User information','用户信息'],
    'P-L14':['portal','/account/company','Company information','企业信息'],
    'DEMO-L-GATE':['portal','/demo/login/actions','Business actions · demo','业务动作 · 演示页']
  };
  const dict={en:{navAssets:'Assets Plaza',navPlaza:'Lending Plaza',navConsole:'My console',navDocs:'Docs'},
    zh:{navAssets:'资产广场',navPlaza:'借贷广场',navConsole:'我的控制台',navDocs:'文档'}};
  Object.entries(pages).forEach(([id,p])=>{
    CF.PAGES[id]={end:'asset',layout:p[0],navKey:id,auth:['P-L12','P-L14'].includes(id)};
    CF.ENTRY[id]=p[1];dict.en[id]=p[2];dict.zh[id]=p[3];
  });
  CF.PAGES['P-L14'].parent='P-F-AM-01';
  const registered='0x1111111111111111111111111111111111111111';
  const unregistered='0x2222222222222222222222222222222222222222';
  const PERSONAL_AT='2026-12-03T06:00:00Z', COMPANY_AT='2026-12-03T05:55:00Z';
  const defaults={stage:'',loginError:'',address:registered,level:'L3',companyCase:'verified',
    personalState:'default',companyState:'default',profileOptionalMissing:false,relationship:'representative',
    relationMissing:false,emailUpdated:false,personalAt:PERSONAL_AT,companyAt:COMPANY_AT,
    facts:'confirmed',gateState:'idle',preferredLang:'en',savedLang:'en',preferredTz:'UTC',savedTz:'UTC',
    preferenceState:{language:'idle',timezone:'idle'},preferenceEpoch:0,submitResult:'success',
    origin:'/assets',originAction:'',focusBack:null,companyOrigin:'/assets',noAssets:false};
  const D={...defaults};
  const $=id=>document.getElementById(id);
  const boundAccount=()=>({userId:'DEMO-USER-001'}); // 内部仅用于继承的偏好样例，不显示底层编号。
  CF.portalAccount=()=>({walletAddress:S.role==='fund'?CF.funder?.review.account.address||'':
    ['asset','signed'].includes(S.role)?D.address:''});
  CF.portalEligible=()=>{
    if(S.role==='fund'){
      const a=CF.funder?.review.account||{};
      return {verified:!!a.exists&&!a.disabled&&a.status==='verified',
        act:a.status==='draft'||!a.exists?'f-register':'f-status',value:'',
        label:a.status==='draft'||!a.exists?['Go to institution registration','去完成机构注册']:['View review progress','查看审核进度']};
    }
    if(S.role==='asset')return {verified:D.level==='L3'&&D.facts==='confirmed'&&D.companyCase!=='none',
      act:D.level==='L0'?'login-leave':'login-facts',value:D.level==='L0'?'onboard':'company',
      label:D.level==='L0'?['Complete onboarding ↗','前往完成入驻 ↗']:['Retry identity check','重新确认身份']};
    return {verified:false};
  };
  function btn(en,zh,act,value='',kind='',disabled=false){return `<button type="button" class="btn ${kind}" data-act="${act}" data-v="${esc(value)}" ${disabled?'disabled':''}>${L(en,zh)}</button>`;}
  function link(en,zh,act,value=''){return `<button type="button" class="btn-link" data-act="${act}" data-v="${esc(value)}">${L(en,zh)}</button>`;}
  function go(route){S.menu=null;S.layer=null;if(window.LoginReviewOnly&&!Object.values(pages).some(p=>p[1]===route.split('?')[0])){if(S.role==='guest')route='/login';else{CF.toast(L('Open the complete repository prototype to continue to this page.','请从完整仓库原型打开此页面。'));CF.render();return;}}if(location.hash==='#'+route)CF.render();else location.hash='#'+route;}
  /* WS-738 · 三段式步骤条：页面与两个弹窗共用，当前步 aria-current，已完成步标 data-done。 */
  function loginSteps(current){
    const items=[['Connect MetaMask','连接 MetaMask'],['Choose address','选择登录地址'],['Sign message','完成消息签名']];
    return `<ol class="login-steps" aria-label="${L('Sign-in steps','登录步骤')}">${items.map((x,i)=>`<li ${i+1===current?'aria-current="step"':i+1<current?'data-done':''}><span class="login-step-num">${i+1}</span>${L(x[0],x[1])}</li>`).join('')}</ol>`;
  }
  function demoStamp(){return `<p class="login-demo-stamp">${L('Demonstration data','演示数据')}</p>`;}
  function cancelPending(){cancelPreferences();}
  /* ---------------------------------------------------------------- 偏好 */
  /* 语言与时区两项各自改选即保存、各自给反馈；时区只换时间展示，不改业务时间与先后。 */
  const prefFields={language:{id:'login-language',state:'preferredLang',saved:'savedLang'},
    timezone:{id:'login-timezone',state:'preferredTz',saved:'savedTz'}};
  function validTz(zone){
    if(typeof zone!=='string'||!zone)return false;
    try{new Intl.DateTimeFormat('en',{timeZone:zone});return true;}catch(e){return false;}
  }
  function browserTz(){
    try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch(e){return 'UTC';}
  }
  function zoneOptions(){
    return Array.from(new Set([D.preferredTz||S.tz||'UTC','UTC','Asia/Shanghai','Asia/Hong_Kong','Asia/Singapore','Europe/London','America/New_York']));
  }
  function cancelPreferences(){
    D.preferenceEpoch++;D.preferredLang=D.savedLang;D.preferredTz=D.savedTz;
    D.preferenceState={language:'idle',timezone:'idle'};
  }
  function loadPreferences(){
    cancelPreferences();let prefs={};try{prefs=JSON.parse(localStorage.getItem('lp_asset_preferences_'+boundAccount().userId)||'{}')||{};}catch(e){}
    D.savedLang=['en','zh'].includes(prefs.language)?prefs.language:S.lang;D.preferredLang=D.savedLang;S.lang=D.savedLang;
    // 首次建立本平台账户时取浏览器时区（推断失败用 UTC）；此后只用已保存值，不自动覆盖。
    D.savedTz=validTz(prefs.timezone)?prefs.timezone:browserTz();D.preferredTz=D.savedTz;S.tz=D.savedTz;
  }
  function savePreference(key,value){
    const field=prefFields[key];
    if(!field||S.role!=='asset'||S.page!=='P-L12'||D.preferenceState[key]==='pending')return;
    const valid=key==='language'?['en','zh'].includes(value):validTz(value);
    if(!valid||value===D[field.saved])return;
    D[field.state]=value;D.preferenceState[key]='pending';
    const epoch=D.preferenceEpoch,user=boundAccount().userId,route=location.hash;
    setTimeout(()=>{
      if(epoch!==D.preferenceEpoch||S.role!=='asset'||boundAccount().userId!==user||location.hash!==route)return;
      try{
        if(D.submitResult==='failed')throw Error('simulated');
        const next={language:D.savedLang,timezone:D.savedTz};next[key==='language'?'language':'timezone']=value;
        localStorage.setItem('lp_asset_preferences_'+user,JSON.stringify(next));
        D[field.saved]=value;
        if(key==='language')S.lang=value;else S.tz=value;
        D.preferenceState[key]='saved';
      }catch(e){D[field.state]=D[field.saved];D.preferenceState[key]='failed';}
      CF.render();queueMicrotask(()=>$(field.id)?.focus({preventScroll:true}));
    },650);
  }
  function preferenceFeedback(key){
    const state=D.preferenceState[key];
    return `<p class="login-caption" role="${state==='failed'?'alert':'status'}">${state==='pending'?L('Saving…','正在保存…'):
      state==='saved'?L('Preferences saved','偏好设置已保存'):state==='failed'?L('Could not save. Select your preference again','保存失败，请重新选择'):''}</p>`;
  }


  /* 静态资料组：成功、空、首次失败、保留旧资料、本次缺关键事实各有独立画面。 */
  function stamp(at){return `<p class="login-caption login-retrieved">${L('Last successfully retrieved','最近成功获取')} ${CF.fmtTime(at)}</p>`;}
  function profileBody(kind,body){
    const state=D[kind+'State'],at=D[kind+'At'];
    if(state==='loading')return `<div role="status">${L('Loading information…','正在读取资料…')}${CF.skelTable(2)}</div>`;
    if(state==='error')return CF.empty(L(kind==='company'?'Could not load company information':'Could not load personal information',kind==='company'?'企业信息加载失败':'个人信息加载失败'),'',btn('Retry','重试','login-profile-retry',kind));
    if(state==='empty')return CF.empty(L(kind==='company'?'No company verification information available':'No personal verification information available',kind==='company'?'暂无企业认证信息':'暂无个人认证信息'),'','')+stamp(at);
    const failure=state==='stale'?CF.note('warn',L('Could not update this information. The last confirmed details are shown below.','本次未能更新，以下为上次已确认资料。'))+btn('Retry','重试','login-profile-retry',kind):'';
    return failure+body+stamp(at);
  }
  function resetSession(){cancelPending();S.role='guest';S.layer=null;S.menu=null;Object.assign(D,{...defaults,preferenceEpoch:D.preferenceEpoch,address:'',level:'L0',preferenceState:{language:'idle',timezone:'idle'}});CF.resetCompletion();}
  function endSession(){resetSession();go('/assets');CF.toast(L('Signed out here. Signing out here does not sign you out of the Asset Trust Platform.','已退出本平台。退出本平台不会退出资产可信平台。'));}
  function startLogin(){D.origin=location.hash.slice(1)||'/assets';D.loginError='';go('/login');}
  function loginPage(){
    const errors={
      wallet:['MetaMask is unavailable. Install or enable the browser extension and retry.','未检测到 MetaMask，请安装或启用浏览器插件后重试。'],
      cancel:['Wallet connection cancelled. You can try again or keep browsing.','已取消钱包连接，可重试或继续浏览。'],
      'sign-rejected':['Signature declined. You are not signed in.','已拒绝签名，未建立登录。'],
      'sign-failed':['The signature could not be verified. Please try again.','签名验证失败，请重试。'],
      'pull-failed':['We could not confirm your identity right now. Please retry.','暂时无法确认身份，请重试。'],
      'match-anomaly':['We could not confirm your identity right now. Please retry.','暂时无法确认身份，请重试。']
    };
    if(D.loginError==='funder-disabled')return `<div class="login-flow"><h1 class="page-title">${L('Account disabled','账户已停用')}</h1><p>${L('This account has been disabled. Contact support to restore it.','该账号已被停用，请联系客服恢复。')}</p>${CF.funder?.support.html()||''}${link('Keep browsing','继续浏览','login-home')}${demoStamp()}</div>`;
    return `<div class="login-flow login-flow--entry"><h1 class="page-title">${L('Connect wallet','连接钱包')}</h1><p class="login-intro">${L('Connect your wallet, then sign a message to sign in.','连接钱包后，通过一次消息签名完成登录。')}</p>
      ${loginSteps(1)}
      <div class="login-requirements"><span>${L('Before you start','开始前')}</span><p>${L('Use the MetaMask desktop browser extension on Ethereum.','请使用桌面浏览器的 MetaMask 插件，登录链为 Ethereum。')}</p></div>
      ${D.loginError?CF.note('red',L(...(errors[D.loginError]||errors['pull-failed']))):''}
      <div class="login-actions">${D.loginError==='pull-failed'?btn('Retry','重试','login-scene','L715-L04','primary'):btn('Connect MetaMask','连接 MetaMask','login-scene','L715-L02','primary')}${link('Keep browsing','继续浏览','login-home')}</div>${demoStamp()}</div>`;
  }
  function identityFields(fields,variant=''){return `<dl class="login-fields login-identity-fields ${variant}">${fields.filter(f=>f[2]!==''&&f[2]!=null).map(f=>`<div><dt>${L(f[0],f[1])}</dt><dd>${f[3]?f[2]:esc(f[2])}</dd></div>`).join('')}</dl>`;}
  function unavailable(){return CF.empty(L('This page is not available for your current role','该页面不适用于当前身份'),L('You can continue exploring public information.','你可以继续浏览公开信息。'),btn('Back to assets','返回资产广场','login-home'));}
  function personalFields(){return identityFields([
    ['Name','姓名','演示用户甲'],['English name','英文姓名',D.profileOptionalMissing?'':'Demo Person A'],
    ['Relationship to the company','与企业的关系',D.relationship==='other'?L('Other','其他'):L('Authorised representative','授权代表')],
    ['Relationship description','关系说明',D.relationship==='other'?(D.relationMissing?L('Not provided by the Asset Trust Platform','源端未提供关系说明'):'项目联络人（演示）'):'']
  ]);}
  function pageHead(en,zh,desc='',eyebrow=''){return `<div class="page-head"><div>${eyebrow?`<p class="vw-eyebrow login-eyebrow">${eyebrow}</p>`:''}<h1 class="page-title">${L(en,zh)}</h1>${desc?`<p class="page-desc">${desc}</p>`:''}</div>${link('Back','返回','login-back')}</div>`;}
  /* WS-738 · 用户中心分段切换：与账户菜单同一组入口（用户信息 / 企业信息 / 企业账户）。 */
  function accountTabs(current){
    const tabs=[['P-L12','login-account','User information','用户信息'],['P-L14','login-company','Company information','企业信息'],['P-F-EA-01','login-enterprise-account','Company accounts','企业账户']];
    return `<nav class="login-tabs" aria-label="${L('Account sections','账户分区')}">${tabs.map(t=>`<button type="button" ${t[0]===current?'aria-current="page"':`data-act="${t[1]}"`}>${L(t[2],t[3])}</button>`).join('')}</nav>`;
  }
  const assetEyebrow=()=>L('Account · Asset holder','账户 · 资产方');
  function factsWarning(){return D.facts==='confirmed'?'':CF.note('warn',L('Current eligibility could not be confirmed. Your last confirmed identity is retained. Please retry before starting a financing request.','暂时无法确认当前资格，已保留上次确认的身份。发起融资申请前请重试。'))+btn('Retry','重试','login-facts');}
  function accountPage(){
    if(S.role!=='asset')return unavailable();
    return `<div class="login-account">${pageHead('User information','用户信息',L('View your information and manage your preferences.','查看账户资料，管理偏好设置。'),assetEyebrow())}${accountTabs('P-L12')}${factsWarning()}
      <div class="card login-profile"><p class="login-profile-source">${L('This information is maintained by the Asset Trust Platform','这些信息由资产可信平台维护')}</p>
      <section class="login-profile-section" aria-labelledby="login-account-heading"><h2 id="login-account-heading">${L('Account information','账户信息')}</h2><div class="login-profile-body">${identityFields([
      ['Wallet address in use','本次登录钱包地址',D.address?CF.addrFull(D.address):L('Unavailable','暂不可用'),true]],'login-account-fields')}</div></section>
      <section class="login-profile-section" aria-labelledby="login-personal-heading"><h2 id="login-personal-heading">${L('Personal information','个人信息')}</h2><div class="login-profile-body">${profileBody('personal',personalFields())}</div></section>
      <section class="login-profile-section" aria-labelledby="login-preferences-heading"><h2 id="login-preferences-heading">${L('Preferences','偏好设置')}</h2><div class="login-profile-body"><div class="login-preferences">
      <div class="field login-preference-field"><div class="login-preference-copy"><label for="login-language">${L('Language','语言')}</label><p class="login-caption" id="login-language-hint">${L('Choose the language used in the interface.','选择界面显示语言。')}</p></div><div class="login-preference-control"><select class="inp" id="login-language" aria-describedby="login-language-hint login-language-feedback" ${D.preferenceState.language==='pending'?'disabled aria-busy="true"':''}><option value="en" ${D.preferredLang==='en'?'selected':''}>English</option><option value="zh" ${D.preferredLang==='zh'?'selected':''}>简体中文</option></select><div id="login-language-feedback">${preferenceFeedback('language')}</div></div></div>
      <div class="field login-preference-field"><div class="login-preference-copy"><label for="login-timezone">${L('Time zone','时区')}</label><p class="login-caption" id="login-timezone-hint">${L('Times are shown in this time zone. The underlying business times do not change.','时间按该时区展示，业务时间本身不变。')}</p></div><div class="login-preference-control"><select class="inp" id="login-timezone" title="${esc(D.preferredTz)}" aria-describedby="login-timezone-hint login-timezone-feedback" ${D.preferenceState.timezone==='pending'?'disabled aria-busy="true"':''}>${zoneOptions().map(zone=>`<option value="${esc(zone)}" ${D.preferredTz===zone?'selected':''}>${esc(zone)}</option>`).join('')}</select><div id="login-timezone-feedback">${preferenceFeedback('timezone')}</div></div></div>
      </div><div class="login-preferences-feedback"><p>${L('Changes are saved automatically.','更改后自动保存。')}</p></div>
      </div></section></div>${demoStamp()}</div>`;
  }
  function certification(){return CF.tag(D.level==='L3'?'ok':D.level==='L0'?'warn':'gray',D.level==='L3'?L('Verified','已认证'):D.level==='L0'?L('Not verified','未认证'):L('Not confirmed','暂无法确认'));}
  function companyPage(){
    if(S.role!=='asset')return unavailable();
    const identity=D.companyCase==='none'?CF.empty(L('No confirmed company affiliation yet','尚未取得有效企业归属'),L('Actions that require a company are currently unavailable.','依赖企业的操作暂不可办理。'),''):identityFields([
      ['Company ID','企业编号','DEMO-ORG-001'],['Verification','认证',certification(),true]
    ]);
    const info=identityFields([
      ['Company name','企业名称','演示企业甲'],
      ['English company name','企业英文名称',D.profileOptionalMissing?'':'Demo Trading Limited'],
      ['Country or region of incorporation','注册国家／地区','中国香港'],
      ['State / province','州／省',D.profileOptionalMissing?'':'演示州／省'],
      ['Registered address','注册地址','演示地址 · 中国香港示例大厦 A 室'],
      ['Company registration number','企业登记号码','DEMO-CR-10001'],
      ['Company email','企业邮箱',D.profileOptionalMissing?'':D.emailUpdated?'updated.login@example.test':'source.login@example.test']
    ]);
    return `<div class="login-account">${pageHead('Company information','企业信息','',assetEyebrow())}${accountTabs('P-L14')}${factsWarning()}
      <div class="card login-profile"><p class="login-profile-source">${L('This information is maintained by the Asset Trust Platform','这些信息由资产可信平台维护')}</p>
      <section class="login-profile-section" aria-labelledby="login-company-identity"><h2 id="login-company-identity">${L('Company affiliation','企业归属')}</h2><div class="login-profile-body">${identity}
      ${D.companyCase!=='none'&&D.level==='L0'?`<p class="login-caption">${L('Onboarding is not complete. Complete it on the Asset Trust Platform to use financing.','尚未完成入驻，在资产可信平台完成后可办理融资。')}</p>${link('Complete onboarding ↗','前往完成入驻 ↗','login-leave','onboard')}`:''}</div></section>
      ${D.companyCase==='none'?'':`<section class="login-profile-section" aria-labelledby="login-company-heading"><h2 id="login-company-heading">${L('Company details','企业基本信息')}</h2><div class="login-profile-body">${profileBody('company',info)}</div></section>`}
      </div>${demoStamp()}</div>`;
  }
  function notices(){
    if(S.role==='fund'&&CF.funder){CF.funder.notices();return;}
    CF.setCompletion(S.role==='asset'&&D.level==='L0'&&D.facts==='confirmed'?[{priority:1,
      text:L('Complete onboarding on the Asset Trust Platform to use financing.','在资产可信平台完成入驻后可办理融资。'),
      label:L('Complete onboarding','前往完成入驻'),act:'login-leave',value:'onboard'}]:[]);
  }
  function gatePage(){
    const enabled=S.role==='asset'&&D.level==='L3'&&D.companyCase!=='none'&&D.facts==='confirmed';
    const reason=S.role==='guest'?L('Sign in to continue.','登录后继续。'):S.role==='signed'?L('Complete onboarding on the Asset Trust Platform to use financing.','请先在资产可信平台完成入驻，再办理融资。'):D.companyCase==='none'?L('A confirmed company affiliation is required.','尚未取得有效企业归属，暂不可办理。'):D.level==='L0'?L('Complete onboarding to use financing.','完成入驻后可办理融资。'):L('Current eligibility could not be confirmed. Please retry.','暂时无法确认当前资格，请重试。');
    return `<div class="login-public">${pageHead('Financing eligibility','融资资格',L('Demonstration page · sample data','演示页 · 演示数据'))}
      <section class="card"><div class="card-b"><div class="login-public-row"><div><h2>${L('Financing request','融资申请')}</h2><p>${enabled?L('Confirm your eligibility before continuing.','继续前请确认当前资格。'):reason}</p></div>
      ${D.gateState==='pending'?btn('Checking eligibility…','正在确认资格…','login-facts','','primary',true):btn('Start a financing request','发起融资申请','login-action','financing','primary',!enabled)}</div>
      ${S.role==='guest'?btn('Connect wallet','连接钱包','login-start','','primary'):S.role==='signed'||D.level==='L0'?btn('Complete onboarding','前往完成入驻','login-leave','onboard','primary'):''}
      ${['failed','conflict'].includes(D.gateState)?CF.note('red',L('Could not confirm eligibility. No request was started. Please retry.','暂时无法确认资格，尚未发起申请，请重试。'))+btn('Retry','重试','login-facts'):''}
      ${D.gateState==='ready'?CF.note('accent',L('Eligibility confirmed. Continue to the financing request.','资格已确认，可继续填写融资申请。'))+btn('Continue','继续','login-financing','','primary'):''}
      ${S.role==='asset'?certification():''}
      </div></section>${demoStamp()}</div>`;
  }
  function triggerAction(kind){
    if(kind==='funding'){if(S.role==='signed'&&CF.funder?.onboard)CF.funder.onboard(D.address);else open('role-mismatch');return;}
    if(S.role==='guest'){startLogin();return;}
    if(S.role==='signed'||S.role==='asset'&&D.level==='L0'){open('guide');return;}
    if(S.role!=='asset'){open('role-mismatch');return;}
    pickScene(D.facts==='confirmed'&&D.companyCase!=='none'?'L715-G06':'L715-G03');
  }
  function content(id){
    if(id==='P-L14'&&S.role==='fund'&&window.LoginReviewOnly)return unavailable();
    if(id==='P-L14'&&S.role==='fund'){queueMicrotask(()=>{go('/assets');CF.toast(L('This page is not available for your current role','该页面不适用于当前身份'));});return '';}
    if(id==='P-L12'&&S.role==='fund'&&CF.funder){queueMicrotask(()=>go('/funder/account'));return '';}
    if(CF.funder){const own=CF.funder.content(id);if(own!==undefined){queueMicrotask(postRender);return own;}}
    notices();queueMicrotask(postRender);
    switch(id){
      case 'P-L01':return loginPage();
      case 'P-L10':return `<div class="login-flow login-flow--status"><div class="login-status-icon" aria-hidden="true"><span class="login-progress-ring"></span></div><h1 class="page-title">${L('Matching your account','正在匹配账户')}</h1><p role="status">${L('Signature verified. Confirming your identity.','签名已验证，正在确认身份。')}</p><div class="login-match-progress" aria-hidden="true"><span></span></div><div class="login-actions">${btn('Continue','继续','login-complete','','primary')}${link('Keep browsing','继续浏览','login-home')}</div>${demoStamp()}</div>`;
      case 'P-L13':return `<div class="login-flow login-flow--status"><h1 class="page-title">${L('Account setup was interrupted','账户建立未完成')}</h1><p>${L('Your address was matched, but account setup could not finish. Please retry.','地址已匹配，但账户暂未建立完成，请重试。')}</p><p class="login-reference">HC-241</p><div class="login-actions">${btn('Retry','重试','login-scene','L715-L04','primary')}${link('Keep browsing','继续浏览','login-home')}</div>${demoStamp()}</div>`;
      case 'P-L04':return unavailable();
      case 'P-L12':return accountPage();
      case 'P-L14':return companyPage();
      case 'DEMO-L-GATE':return gatePage();
      default:return unavailable();
    }
  }
  function open(key,data){
    const a=document.activeElement;D.focusBack={id:a?.id,act:a?.dataset?.act,value:a?.dataset?.v};
    const under=key==='leave'&&['guide','upstream'].includes(S.layer?.key)?S.layer:null;
    CF.openLayer('modal',key,data,under);
  }
  function returnToGuide(){if(S.layer?.key!=='leave'||!S.layer.under)return false;S.layer=S.layer.under;CF.render();return true;}
  const layers={
    connect:()=>({title:L('Choose sign-in address','选择登录地址'),html:`<div class="login-wallet-panel">${loginSteps(2)}<p>${L('Choose the wallet address used for this sign-in.','请选择本次登录使用的钱包地址。')}</p><div class="login-address-list"><button type="button" class="login-address" data-act="login-scene" data-v="L715-L03"><span class="login-address-label">${L('Demo address A','演示地址 A')}<span class="login-address-net">${CF.Vena?CF.Vena.net('ETH'):'Ethereum'}</span></span><span class="mono">${registered}</span></button></div>${demoStamp()}</div>`,foot:btn('Cancel','取消','closelayer','','ghost')}),
    signature:()=>({title:L('Sign message','完成消息签名'),html:`<div class="login-signature">${loginSteps(3)}<p>${L('Confirm the login signature in your wallet.','请在钱包中确认本次登录签名。')}</p><dl class="login-signature-account"><div><dt>${L('Sign-in address','登录地址')}</dt><dd>${registered}</dd></div><div class="login-signature-message"><dt>${L('Message','签名消息')}</dt><dd>${L('Signing proves you own this wallet. It does not send a transaction, cost gas, or transfer or approve assets.','签署消息只用于证明你拥有该钱包，不发起交易、不消耗 gas，也不会转移或授权任何资产。')}</dd></div></dl>${demoStamp()}</div>`,foot:btn('Cancel','取消','closelayer','','ghost')+btn('Confirm signature','确认签名','login-scene','L715-L04','primary')}),
    guide:()=>({title:L('Complete onboarding','完成入驻'),html:`<p>${L('Complete onboarding on the Asset Trust Platform to submit a financing request.','在资产可信平台完成入驻后，即可发起融资申请。')}</p>`,foot:btn('Back','返回','closelayer','','ghost')+btn('Go to Asset Trust Platform','前往资产可信平台','login-leave','onboard','primary')}),
    upstream:()=>layers.guide(),
    leave:()=>({title:L('You are leaving the lending platform','即将离开借贷平台'),html:`<p>${L('Continue on the Asset Trust Platform.','即将前往「资产可信平台」继续操作。')}</p>`,foot:btn('Back','返回','closelayer','','ghost')+btn('Continue','继续前往','login-depart','','primary')}),
    'role-mismatch':()=>({title:L('Not available for this account','该动作不适用于当前账户'),html:`<p>${L('Use the wallet of the appropriate role for this action.','请使用对应角色的钱包登录后办理。')}</p>`,foot:btn('Close','关闭','closelayer','','primary')}),
    notification:()=>({title:L('Messages','消息中心'),html:`<p>${L('No new account notifications.','暂无新账户通知。')}</p>`,foot:btn('Close','关闭','closelayer')})
  };

  /* 画面目录：以下均为明确标识的演示快照，不执行认证、查询或规则运算。 */
  const scenes={};
  function scene(id,page,en,zh,patch={},role='asset',layer=''){scenes[id]={id,page,label:[en,zh],patch,role,layer};}
  scene('L715-L01','P-L01','Connect wallet','连接钱包',{},'guest');
  scene('L715-L02','P-L01','Choose address','选择登录地址',{},'guest','connect');
  scene('L715-L03','P-L01','Sign message','消息签名',{},'guest','signature');
  scene('L715-L04','P-L10','Matching identity','正在确认身份',{},'guest');
  scene('L715-L10','P-L01','Wallet unavailable','钱包不可用',{loginError:'wallet'},'guest');
  scene('L715-L11','P-L01','Connection cancelled','连接取消',{loginError:'cancel'},'guest');
  scene('L715-L12','P-L01','Signature declined','拒绝签名',{loginError:'sign-rejected'},'guest');
  scene('L715-L13','P-L01','Signature verification failed','签名验证失败',{loginError:'sign-failed'},'guest');
  scene('L715-L05','P-L01','Identity retrieval failed','登录身份读取失败',{loginError:'pull-failed'},'guest');
  scene('L715-L06','P-L01','Required identity missing / conflicting','身份必要事实缺失／冲突',{loginError:'match-anomaly'},'guest');
  scene('L715-L07','P-L13','Account setup failed','建号失败',{},'guest');
  scene('L715-L08','DEMO-L-GATE','No match · signed in without role','明确无匹配 · 登录未绑定角色',{address:unregistered,level:'L0'},'signed');
  scene('L715-L09','DEMO-L-GATE','No match during recheck · guest','复查明确无匹配 · 已退出', {address:'',level:'L0'},'guest');
  scene('L715-U01','P-L12','Personal details','本人资料');
  scene('L715-U02','P-L12','Other relationship · actual description','关系其他 · 实际说明',{relationship:'other'});
  scene('L715-U03','P-L12','Other relationship · description absent','关系其他 · 缺说明',{relationship:'other',relationMissing:true});
  scene('L715-U04','P-L12','Optional personal field absent','个人可选字段缺失',{profileOptionalMissing:true});
  scene('L715-U05','P-L12','Personal details empty','个人资料整组为空',{personalState:'empty'});
  scene('L715-U06','P-L12','First personal read failed','首次个人读取失败',{personalState:'error'});
  scene('L715-U07','P-L12','Personal update failed · prior data retained','个人本次未更新 · 保留旧资料',{personalState:'stale'});
  scene('L715-U08','P-L12','Personal details loading','个人资料读取中',{personalState:'loading'});
  scene('L715-U09','P-L12','Personal updated · company update failed','个人已更新 · 企业本次未更新',{personalAt:'2026-12-03T06:10:00Z',companyState:'stale'});
  scene('L715-C01','P-L14','Verified company','本人企业 · 已认证');
  scene('L715-C02','P-L14','No company affiliation yet','首次尚无企业归属',{companyCase:'none',level:'unknown'});
  scene('L715-C03','P-L14','Company details empty · affiliation retained','企业资料为空 · 归属保留',{companyState:'empty'});
  scene('L715-C04','P-L14','Optional company fields absent','企业可选项缺失 · 不补值',{profileOptionalMissing:true});
  scene('L715-C05','P-L14','First company read failed','首次企业资料读取失败',{companyState:'error'});
  scene('L715-C06','P-L14','Company update failed · prior data retained','企业本次未更新 · 保留旧资料',{companyState:'stale',personalAt:'2026-12-03T06:10:00Z'});
  scene('L715-C07','P-L14','Known company ID missing / identity conflict','已有归属缺关键值／身份矛盾',{facts:'conflict'});
  scene('L715-C08','P-L14','Onboarding incomplete','尚未完成入驻',{level:'L0'});
  scene('L715-C09','P-L14','Initial certification unavailable','首次认证暂无法确认',{level:'unknown',facts:'unknown'});
  scene('L715-C10','P-L14','Certification contradiction · verified retained','认证返回矛盾 · 保留已认证',{facts:'conflict'});
  scene('L715-C11','P-L14','Source login email updated','源端登录邮箱已更新',{emailUpdated:true});
  scene('L715-C12','P-L14','Company details loading','企业资料读取中',{companyState:'loading'});
  scene('L715-C13','P-L14','Company updated · personal update failed','企业已更新 · 个人本次未更新',{companyAt:'2026-12-03T06:15:00Z',personalState:'stale'});
  scene('L715-G01','DEMO-L-GATE','Eligible identity without assets or tokens','无资产／代币 · 身份有效',{noAssets:true});
  scene('L715-G02','DEMO-L-GATE','Confirming eligibility','关键动作 · 确认中',{gateState:'pending'});
  scene('L715-G03','DEMO-L-GATE','Eligibility failed · no application started','关键动作 · 读取失败未发起',{gateState:'failed',facts:'failed'});
  scene('L715-G04','DEMO-L-GATE','Identity conflict · action protected','关键动作 · 身份矛盾受保护',{gateState:'conflict',facts:'conflict'});
  scene('L715-G05','DEMO-L-GATE','Missing company · action protected','关键动作 · 无企业不可办',{companyCase:'none',level:'unknown'});
  scene('L715-G06','DEMO-L-GATE','Eligibility confirmed','关键动作 · 资格已确认',{gateState:'ready'});
  scene('L715-G07','DEMO-L-GATE','Onboarding guide','完成入驻引导',{level:'L0'},'asset','guide');
  scene('L715-G08','DEMO-L-GATE','Confirm external destination','离站确认',{level:'L0'},'asset','leave');
  scene('L715-R01','P-L14','Funder cannot access asset company details','资金方误入企业资料',{},'fund');
  scene('L715-R02','P-L04','Visitor cannot read private details','游客不可读取本人资料',{address:'',level:'L0'},'guest');
  let activeScene='',sceneHash='';
  function applyScene(id){
    const item=scenes[id];if(!item)return;
    cancelPending();S.role=item.role;S.menu=null;S.layer=null;
    Object.assign(D,{...defaults,preferenceEpoch:D.preferenceEpoch,preferredLang:S.lang,savedLang:S.lang,preferredTz:S.tz||'UTC',savedTz:S.tz||'UTC',preferenceState:{language:'idle',timezone:'idle'}},item.patch);
    if(item.role==='guest')D.address='';
    activeScene=id;
    if(item.layer)S.layer={type:'modal',key:item.layer,data:null,under:item.layer==='leave'?{type:'modal',key:'guide',data:null}:null};
  }
  function pickScene(id){const item=scenes[id];if(!item)return;const origin=D.origin;applyScene(id);D.origin=origin;const route=pages[item.page][1]+'?scene='+id;sceneHash='#'+route;if(location.hash===sceneHash)CF.render();else location.hash=sceneHash;}
  function readSceneHash(){
    const id=new URLSearchParams(location.hash.split('?')[1]||'').get('scene');
    if(id&&scenes[id]&&location.hash!==sceneHash){sceneHash=location.hash;applyScene(id);}
  }
  function action(act,v){
    if(CF.funder&&CF.funder.action(act,v))return true;
    if(!act.startsWith('login-'))return false;
    switch(act){
      case 'login-start':startLogin();break;
      case 'login-complete':{S.role='asset';D.level='L3';loadPreferences();if(window.LoginReviewOnly){go('/account');break;}const target=D.origin&&!/^\/(auth|login)/.test(D.origin)?D.origin:'/assets';go(target);break;}
      case 'login-scene':pickScene(v);break;
      case 'login-home':go('/assets');break;
      case 'login-notifications':if(CF.portalConnected)go('/notifications');else open('notification');break;
      case 'login-back':go(D.companyOrigin||'/assets');break;
      case 'login-action':triggerAction(v);break;
      case 'login-account':go(S.role==='fund'?'/funder/account':'/account');break;
      case 'login-company':D.companyOrigin=location.hash.slice(1)||'/assets';go('/account/company');break;
      case 'login-enterprise-account':go(CF.ENTRY['P-F-EA-01']||'/company-accounts');break;
      case 'login-signout':endSession();break;
      case 'login-leave':open('leave',v);break;
      case 'login-depart':S.layer=null;CF.toast(L('External destination is not configured in this prototype.','原型尚未配置离站目标。'));break;
      case 'login-profile-retry':pickScene(v==='company'?'L715-C01':'L715-U01');break;
      case 'login-facts':if(v==='company'){D.companyOrigin=location.hash.slice(1);pickScene('L715-C01');}else pickScene(S.page==='P-L14'?'L715-C01':S.page==='P-L12'?'L715-U01':'L715-G06');break;
      case 'login-financing':go('/project/new');break;
      default:return false;
    }
    return true;
  }
  let priorLayer=false;
  function postRender(){
    document.querySelectorAll('[data-act="signin"]').forEach(x=>x.dataset.act='login-start');
    document.querySelectorAll('[data-act="toast"]').forEach(x=>{
      if(x.dataset.v==='notify')x.dataset.act='login-notifications';
      if(x.dataset.v==='acct')x.dataset.act='login-account';
      if(x.dataset.v==='entacct')x.dataset.act='login-enterprise-account';
      if(x.dataset.v==='inst'&&S.role==='asset')x.dataset.act='login-company';
    });
    if(!CF.portalConnected)document.querySelector('#tools .badge')?.remove();
    const dialog=document.querySelector('#layers [role="dialog"]');
    ['portal','focus','demoPanel','demoBtn'].forEach(id=>{if($(id))$(id).inert=!!dialog;});
    if(!dialog&&priorLayer&&D.focusBack){const f=D.focusBack;const el=f.id?$(f.id):Array.from(document.querySelectorAll('[data-act]')).find(x=>x.dataset.act===f.act&&(x.dataset.v||'')===(f.value||'')&&x.getClientRects().length);el?.focus({preventScroll:true});}
    priorLayer=!!dialog;
    if(S.demo&&pages[S.page])CF.review.setTools(`<p class="login-caption">${L('Static screen catalogue. Demonstration data; no live identity, wallet or chain integration.','静态画面目录。演示数据，未接入真实身份、钱包或链上服务。')}</p>`);
    CF.funder?.afterRender();
  }
  CF.review.prepareIdentity=role=>{
    cancelPending();sceneHash=location.hash;activeScene='';CF.resetCompletion();
    Object.assign(D,{...defaults,preferenceEpoch:D.preferenceEpoch,address:role==='asset'?registered:role==='signed'?unregistered:'',preferredLang:S.lang,savedLang:S.lang,preferredTz:S.tz||'UTC',savedTz:S.tz||'UTC',preferenceState:{language:'idle',timezone:'idle'}});
    CF.funder?.review.prepareIdentity(role);if(role==='asset')loadPreferences();
  };
  if(['asset','fund'].includes(S.role))CF.review.prepareIdentity(S.role);
  Object.keys(pages).forEach(id=>CF.review.register(id,{
    group:['Sign-in and asset profile','登录与资产方资料'],route:pages[id][1],
    enter(){if(['P-L12','P-L14'].includes(id)&&S.role!=='asset'){S.role='asset';CF.review.prepareIdentity('asset');}},
    states:[{id:'default',label:['Default','默认'],group:'feedback'}],
    scenarios:Object.values(scenes).filter(x=>x.page===id).map(x=>({id:x.id,label:[x.id+' · '+x.label[0],x.id+' · '+x.label[1]],route:pages[id][1]+'?scene='+x.id,enter(){applyScene(x.id);sceneHash=location.hash;}})),
    get:()=>activeScene||'default',set(){},reset(){cancelPending();sceneHash=location.hash;activeScene='';S.layer=null;Object.assign(D,{...defaults,preferenceEpoch:D.preferenceEpoch,address:S.role==='guest'?'':S.role==='signed'?unregistered:registered,preferredLang:S.lang,savedLang:S.lang,preferredTz:S.tz||'UTC',savedTz:S.tz||'UTC',preferenceState:{language:'idle',timezone:'idle'}});}
  }));
  if(CF.funder){Object.assign(dict.en,CF.funder.dict.en);Object.assign(dict.zh,CF.funder.dict.zh);Object.assign(layers,CF.funder.layers);}
  CF.LoginScenes=scenes;
  CF.define(CF.AccountView={id:'login-account',dict,content,layers,onAct:action,
    breadcrumbRoute(id){return S.page==='P-L14'&&id===CF.PAGES['P-L14'].parent?D.companyOrigin:null;},
    ...(CF.AM?{pages:[...Object.keys(pages),'P-L21','P-L22','P-L23','DEMO-F-GATE']}:{}),
    beforeRender(){readSceneHash();notices();queueMicrotask(postRender);CF.LSView?.beforeRender?.();},
    afterRender(){CF.LSView?.afterRender?.();},onBeforeAct(act,v,e){return CF.LSView?.onBeforeAct?.(act,v,e);}
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]');if(!el)return;
    const a=el.dataset.act;
    if(a==='signin'||a==='login-start'){e.preventDefault();e.stopImmediatePropagation();D.origin=location.hash.slice(1)||'/assets';startLogin();}
    if(a==='signout'){e.preventDefault();e.stopImmediatePropagation();if(S.role==='fund'&&CF.funder)CF.funder.logout();else endSession();}
    if(a==='closelayer'&&el.classList.contains('modal-mask')&&e.target.closest('.modal')){e.stopImmediatePropagation();return;}
    if(a==='closelayer'&&returnToGuide()){e.preventDefault();e.stopImmediatePropagation();return;}
  },true);
  document.addEventListener('change',e=>{const id=e.target.id;if(id==='login-language')savePreference('language',e.target.value);else if(id==='login-timezone')savePreference('timezone',e.target.value);else return;CF.render();queueMicrotask(()=>$(id)?.focus({preventScroll:true}));});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&returnToGuide()){e.preventDefault();e.stopImmediatePropagation();return;}
    const dialog=document.querySelector('#layers [role="dialog"]');
    if(dialog&&e.key==='Tab'){
      const nodes=Array.from(dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select')).filter(x=>x.getClientRects().length);
      const first=nodes[0],last=nodes[nodes.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
    }
  },true);
  window.addEventListener('hashchange',()=>{sceneHash='';if(location.hash!=='#/account')cancelPreferences();});
  readSceneHash();
  if(!location.hash&&!CF.deferBoot)location.hash='#/login';
  if(!CF.deferBoot)CF.boot();
})(window.CF);
