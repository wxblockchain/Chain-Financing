/* WS-432 → WS-738: Vena WAVE homepage (scroll-driven 3D film + overview sections) and the Docs page.
   The film lives in 首页-film.js (three.js bundle built from WS-736); this module loads it lazily on #/home
   and unmounts it on every other route, so no frame, wheel or touch listener survives the homepage. */
(function(CF){
  'use strict';
  const L=CF.L,E=CF.esc,S=CF.S,D=CF.HomeData,PAGE='P-HOME-01',DOCS='P-DOCS-01';
  const V=CF.Vena;
  const SELF=document.currentScript?.src||Array.from(document.scripts).map(s=>s.src).find(src=>/%E9%A6%96%E9%A1%B5\.js|首页\.js/.test(src))||location.href;
  const FILM_SRC=new URL('首页-film.js',SELF).href;
  const nf=(n,dp=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp});
  const pct=n=>nf(n*100)+'%';
  const ICONS={
    check:'<path d="m5 12 5 5 9-10"/>',
    right:'<path d="M5 12h14M12 5l7 7-7 7"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield:'<path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',
    cube:'<path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2z"/><path d="M4 7.2l8 4.2 8-4.2M12 11.4V21M8 5.1l8 4.2v3"/>',
    layers:'<path d="M12 4l8 4.2-8 4.2-8-4.2z"/><path d="M4 12.2l8 4.2 8-4.2M4 16l8 4.2 8-4.2"/>',
    case:'<rect x="4" y="8" width="16" height="11" rx="1.5"/><path d="M9 8V5.5h6V8M8 13.5h3M13 13.5h3"/>',
    pause:'<path d="M9 6v12M15 6v12"/>',
    play:'<path d="M8 5.5v13l10-6.5z"/>'
  };
  const ic=(n,s=16,cls='')=>`<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||''}</svg>`;
  const wordmark=()=>V?V.wordmark():'Vena WAVE';
  /* 跳转类文字链接尾部的箭头：统一用图标，不用字符。 */
  const go=()=>ic('right',14,'hm-go');
  /* 币种 / 网络：带图标展示（图标取 _shared/asset-icons.js）。coins() 只替换短事实条目里的币种代码，不动整段正文。 */
  const coin=c=>V?V.coin(c):E(c);
  const net=c=>V?V.net(c):E(c);
  const coins=t=>String(t).replace(/(\d[\d,.]*%?\s)?\b(USDT|USDC|USD)\b/g,(m,n,c)=>n?'<span class="hm-nw">'+n+coin(c)+'</span>':coin(c));
  /* 标题按句读分段：换行只落在标点之后，不把一个短语或词拆到两行。 */
  /* 正文末行不留孤词 / 孤字：把结尾两个英文词或最后 5 个汉字绑在同一行。 */
  const tail=t=>{t=String(t);const m=/[\u3400-\u9fff]/.test(t)?t.match(/^([\s\S]*)([\s\S]{5})$/):t.match(/^([\s\S]*\s)(\S+\s+\S+)$/);return m?m[1]+'<span class="hm-nw">'+m[2]+'</span>':t;};
  const phr=t=>String(t).replace(/([^,.，。]+[,.，。]?)(\s*)/g,'<span class="hm-ph">$1</span>$2');

  /* ------------------------------------------------------------ 共用文案（首页与 Docs 同源） */
  const T=D.totals,H=D.hero,ELIGIBLE=H.pledgeValue*H.ratio;
  function steps(){
    return [
      {n:'01',icon:'shield',title:L('Verify','验真'),tag:L('Asset facts become trusted records.','资产事实成为可信记录。'),
        body:L('Asset facts and on-chain attestations come from the Asset Trust Platform. A token appears in the Assets Plaza only after it passes token admission. Admission does not mean the platform confirms the token’s value, authenticity or the validity of the trade.','资产的业务事实与链上存证由资产可信平台提供；代币经运营端代币准入审核通过后才出现在资产广场；准入通过不代表平台确认代币价值、真伪或交易有效性。'),
        ticks:[L('Asset facts · Asset Trust Platform','资产事实 · 资产可信平台'),L('On-chain attestation · Asset Trust Platform','链上存证 · 资产可信平台'),L('Token admission · approved','代币准入审核 · 通过')]},
      {n:'02',icon:'cube',title:L('Tokenize','代币化'),tag:L('Trusted records become on-chain tokens.','可信记录成为链上代币。'),
        body:L('The asset is registered as a token on Ethereum with token type ERC-3525-Receivables. Token amount is counted in tokens. Token value = token amount × unit token value; the unit value follows the latest value in effect on the issuance platform’s chain, and financing limits use the current token value.','资产以代币形式登记在 Ethereum 上，代币类型为 ERC-3525-应收账款；代币数量以“枚”计；代币价值 = 代币数量 × 代币单位价值，单位价值以代币发行平台链上最近一次生效的值为准，融资额度看当前代币价值。'),
        ticks:[L('Token type: ERC-3525-Receivables','代币类型：ERC-3525-应收账款'),L('Token amount × unit token value = token value','代币数量 × 代币单位价值 = 代币价值'),L('Example: 326,050.00 tokens × 0.95 USD (1 COU) = 309,747.50 USD','示例：326,050.00 枚 × 0.95 USD（1 COU）= 309,747.50 USD')]},
      {n:'03',icon:'layers',title:L('Pledge','质押'),tag:L('Tokens unlock borrowing capacity.','代币释放融资额度。'),
        body:L('The asset owner pledges whole pledge shares into the pledge contract configured for the project; projects under the same combination share one pledge contract. A pledge counts toward the eligible borrowing limit once it succeeds on-chain. Eligible borrowing limit = eligible pledged value × project pledge ratio; the ratio is set by the asset owner and cannot exceed the maximum pledge ratio.','资产方把质押份额整份质押到项目所配置的质押合约，同一组合下的项目共用一份质押合约；质押上链成功即计入有效质押额；有效质押额 = 有效质押价值 × 项目质押率，项目质押率由资产方自填、不超过最高质押率。'),
        ticks:[L('Eligible pledged value × project pledge ratio','有效质押价值 × 项目质押率'),L(`Example: ${nf(H.pledgeValue)} USD × ${pct(H.ratio)} = ${nf(ELIGIBLE)} USD`,`示例：${nf(H.pledgeValue)} USD × ${pct(H.ratio)} = ${nf(ELIGIBLE)} USD`),L('Counts once the pledge succeeds on-chain','质押上链成功即计入')]},
      {n:'04',icon:'case',title:L('Finance','融资'),tag:L('An accepted quote becomes a direct loan.','接受报价即成为直接放款。'),
        body:L('Verified lenders quote on financing requests. Only one institution can quote a round at a time, and a successful quote locks that round. Once the asset owner accepts, the loan is disbursed on-chain from the lender’s disbursement address straight to the asset owner’s receiving address — the platform never handles funds. Disbursement currency is USDT or USDC.','已认证资金方对融资需求报价，同一轮需求同一时刻只由一家机构报价，报价成功即锁定该轮需求；资产方接受后链上放款，款项从资金方放款地址直接转入资产方收款地址，平台不经手资金；放款币种为 USDT 或 USDC。'),
        ticks:[L('Quote submitted · round locked','报价成功 · 该轮需求锁定'),L('Quote accepted by the asset owner','资产方接受报价'),L('Disbursed on-chain · USDT or USDC','链上放款 · USDT 或 USDC')]}
    ];
  }
  function features(){
    return [
      {tone:'sky',title:L('Source-level verification','源头验真'),body:L('Asset facts and on-chain attestations come from the Asset Trust Platform.','资产事实与链上存证来自资产可信平台。'),proof:L(`${nf(T.att,0)} on-chain attestations`,`链上存证 ${nf(T.att,0)} 笔`),chip:'blue'},
      {tone:'mint',title:L('Compliance built in','合规内建'),body:L('Tokens are shown publicly only after token admission. Only verified lenders can grant credit and quote. Asset owners register and verify on the Asset Trust Platform.','代币经运营准入审核后才公开展示；只有已认证资金方可以授信与报价；资产方须在资产可信平台完成注册与认证。'),proof:L(`${nf(T.inst,0)} verified partner institutions`,`合作机构 ${nf(T.inst,0)} 家，均已认证`),chip:'mint'},
      {tone:'lilac',title:L('Direct, bilateral lending','双边直贷'),body:L('The platform neither pools nor advances funds. Lenders set the annual interest rate and decide on credit themselves.','平台不归集资金、不垫付；年化利率由资金方填写；授信由资金方自行决定。'),proof:L('Funds go from lender to asset owner directly','款项由资金方直接转入资产方收款地址'),chip:'lilac'},
      {tone:'pink',title:L('Verify it yourself','自行查验'),body:L('Anyone can compare a token ID or attestation hash with the attestation record, or check it in a block explorer.','任何人可以凭代币编号或存证哈希比对存证记录，也可以到区块浏览器自行查验。'),proof:L('Attestation transactions open in a block explorer','链上存证交易可在区块浏览器打开'),chip:'pink',verify:true}
    ];
  }
  function notes(){
    return [
      L('Token information in the Assets Plaza is public to everyone.','资产广场的代币信息对所有访客公开。'),
      L('The Lending Plaza project list is public; project details depend on who you are — visitors see basic information only.','借贷广场的项目列表公开；项目详情按身份决定可见范围，游客只看到基本信息。'),
      L('Credit, quoting and disbursement are open to verified lenders only.','授信、报价与放款只对已认证资金方开放。'),
      L('Asset owners register and verify on the Asset Trust Platform; the only way to sign in is Connect wallet.','资产方在资产可信平台完成注册与认证；登录方式只有连接钱包。')
    ];
  }
  const ctas=(docs)=>`<div class="hm-cta-row"><a class="hm-cta" href="#/assets">${L('Assets Plaza','资产广场')}${go()}</a><a class="hm-cta ghost" href="#/marketplace">${L('Lending Plaza','借贷广场')}${go()}</a>${docs?`<a class="hm-cta ghost" href="#/docs">${L('Read the Docs','查看文档')}${go()}</a>`:''}</div>`;

  /* ------------------------------------------------------------ 首页 */
  function footer(){return `<footer class="site-foot home-footer">${CF.marketplaceFooterContent?CF.marketplaceFooterContent():''}</footer>`;}
  const TONES=['#9fd8ff','#a8f5df','#c7a8ff','#ffb5d8','#ffd09a'];
  function homeContent(){
    const metric=(label,value,unit,note,cls)=>`<div class="${cls||''}"><span>${label}</span><strong>${value}${unit?` <small>${unit}</small>`:''}</strong>${note?`<small>${coins(note)}</small>`:''}</div>`;
    const tick=D.activity.map((a,i)=>`<span><i style="background:${TONES[i%5]}"></i>${L(a[0],a[1])} · <b>${coins(a[2])}</b></span>`).join('');
    const latest=D.tokens.filter(t=>t.at&&t.tx).slice().sort((a,b)=>a.at<b.at?1:-1).slice(0,4);
    const S_=steps(),F=features();
    return `<div class="hm-home">
  <div class="hm-stage"><div class="hm-stage-static"><p class="vw-slogan">${V?V.slogan():''}</p><span class="hm-static-astro" aria-hidden="true"></span></div></div>
  <div class="hm-content" id="hm-content" tabindex="-1" role="region" aria-label="${L('Homepage content','首页内容')}">
  <section class="hm-block" id="hm-overview" aria-labelledby="hm-t-overview"><div class="vw-eyebrow">${L('Business overview · demonstration','业务概览 · 演示')}</div>
    <h2 id="hm-t-overview">${phr(L('Platform activity anyone can verify.','平台业务数据，任何人都可以核验。'))}</h2>
    <div class="hm-metrics">
      ${metric(L('Tokenized asset value','代币化资产总值'),nf(T.value),coin('USD'),L('Incl. matured & invalidated tokens · at each token’s current unit value','含已到期与失效代币 · 按各笔当前代币单位价值计算'),'lead')}
      ${metric(L('Total token amount','代币总量'),nf(T.qty),L('tokens','枚'))}
      ${metric(L('Cumulative financing','累计融资额'),nf(T.fin),coin('USD'),L('USDT and USDC at 1:1 to USD','USDT、USDC 按 1:1 折算为 USD'))}
      ${metric(L('Active projects','活跃项目数'),nf(T.active,0))}
      ${metric(L('Partner institutions','合作机构数'),nf(T.inst,0))}
      ${metric(L('On-chain attestations','链上存证笔数'),nf(T.att,0))}
    </div>
    <div class="hm-ticker-row"><div class="hm-ticker" role="region" aria-label="${L('Recent financing activity','近期融资动态')}"><div class="hm-ticker-track">${tick}<span aria-hidden="true" class="hm-dup">${tick}</span></div></div>
      <button type="button" class="hm-motion" data-home-motion aria-pressed="false" title="${L('Pause activity ticker','暂停播放融资动态')}" aria-label="${L('Pause activity ticker','暂停播放融资动态')}">${ic('pause',16)}</button></div>
    <p class="hm-note">${ic('clock',12)} ${L('Illustrative snapshot · source: admitted tokens, financing projects, on-chain disbursements and verified institutions on the platform · network:','演示快照 · 来源：平台已准入代币、融资项目、链上放款与已认证资金方记录 · 网络：')} ${net('ETH')} <span class="hm-nw">· ${L('updated','更新于')} 2026-10-14 08:30 UTC</span></p>
    <div class="hm-chain">
      <div class="hm-chain-head"><div><div class="vw-eyebrow">${L('Latest on-chain attestations','最新链上存证')}</div><p>${L('Attestation transactions recorded on Ethereum for admitted tokens. Copy a hash or open it in a block explorer.','已准入代币在 Ethereum 上的存证交易；可复制哈希或在区块浏览器打开。')}</p></div>
        <button type="button" class="hm-cta ghost sm" data-act="home-verifier">${L('Verify an attestation','校验存证')}${go()}</button></div>
      <div class="hm-chain-rows" role="table" aria-label="${L('Latest on-chain attestations','最新链上存证')}">
        <div class="hm-chain-row hd" role="row"><span role="columnheader">${L('Token ID','代币编号')}</span><span role="columnheader">${L('Block height','区块高度')}</span><span role="columnheader">${L('Attestation transaction hash','链上存证交易哈希')}</span><span role="columnheader">${L('Attested at','存证时间')}</span></div>
        ${latest.map(t=>`<div class="hm-chain-row" role="row"><span role="cell" class="mono">${E(t.no)}</span><span role="cell">${V?V.hashPill(String(t.block),'block',{label:L('block height','区块高度')}):E(t.block)}</span><span role="cell">${V?V.hashPill(t.tx,'tx',{label:L('transaction hash','交易哈希')}):E(t.tx)}</span><span role="cell" class="faint">${E(t.at)}</span></div>`).join('')}
      </div>
    </div>
  </section>
  <section class="hm-block" id="hm-plazas" aria-labelledby="hm-t-plazas"><div class="vw-eyebrow">${L('Two plazas','两大广场')}</div>
    <h2 id="hm-t-plazas">${phr(L('Browse verified assets. Finance them on-chain.','浏览可信资产，在链上完成融资。'))}</h2>
    <div class="hm-plaza-grid">
      <a class="hm-plaza" href="#/assets"><span class="vw-eyebrow c-a">${L('Assets Plaza','资产广场')}</span><h3>${phr(L('Every token, traced to a verified asset.','每一枚代币，都可追溯到可信资产。'))}</h3><p>${L('Receivable tokens admitted from the Asset Trust Platform. Token information is public to everyone.','来自资产可信平台、经准入审核的应收账款代币；代币信息对所有访客公开。')}</p><span class="go">${L('Enter Assets Plaza','进入资产广场')}${go()}</span></a>
      <a class="hm-plaza" href="#/marketplace"><span class="vw-eyebrow c-w">${L('Lending Plaza','借贷广场')}</span><h3>${phr(L('Real assets. On-chain collateral.','真实资产，链上质押。'))}</h3><p>${L('Find your next financing opportunity. The project list is public; credit, quoting and disbursement are open to verified lenders.','寻找下一个融资机会。项目列表公开；授信、报价与放款只对已认证资金方开放。')}</p><span class="go">${L('Enter Lending Plaza','进入借贷广场')}${go()}</span></a>
    </div>
  </section>
  <section class="hm-block" id="hm-process" aria-labelledby="hm-t-process"><div class="vw-eyebrow">${L('Lending process','借贷流程')}</div>
    <h2 id="hm-t-process">${phr(L('From a verified asset to a disbursed loan in four steps.','从可信资产到融资到账，四步完成。'))}</h2>
    <ol class="hm-steps">${S_.map(s=>`<li><span class="hm-diamond">${ic(s.icon,32)}</span><span class="hm-num">${s.n}</span><h3>${s.title}</h3><p class="hm-tag">${s.tag}</p><p class="hm-body">${tail(s.body)}</p><ul class="hm-ticks">${s.ticks.map(t=>`<li>${coins(t)}</li>`).join('')}</ul></li>`).join('')}</ol>
  </section>
  <section class="hm-block" id="hm-features" aria-labelledby="hm-t-features"><div class="vw-eyebrow">${L('Platform features','平台特点')}</div>
    <h2 id="hm-t-features">${phr(L('Built for institutions that verify before they lend.','为“先核验、再放款”的机构而设计。'))}</h2>
    <div class="hm-feature-grid">${F.map(f=>`<article><i class="tone-${f.tone}"></i><h3>${f.title}</h3><p>${f.body}</p><span class="hm-proof">${ic('check',14)}${f.proof}</span>${f.verify?`<div class="hm-feature-act"><button type="button" class="hm-link" data-act="home-verifier">${L('Open attestation verification','打开存证校验')}${go()}</button><a class="hm-link" href="#/docs">${L('Docs','文档')}${go()}</a></div>`:''}</article>`).join('')}</div>
  </section>
  <section class="hm-block" id="hm-partners" aria-labelledby="hm-t-partners"><div class="vw-eyebrow">${L('Partners','合作伙伴')}</div>
    <h2 id="hm-t-partners">${phr(L('One network across data, assets and capital.','数据、资产与资金，一张网络。'))}</h2>
    <div class="hm-partner-grid">${[
      [L('Data & verification','数据与验真'),['Chengyuan Trust','Veritas Inspect','PortSync','LedgerAnchor']],
      [L('Asset originators','资产方'),['Carloha Trading','Meridian Receivables','Pacific Auto Supply','Gulf Motors']],
      [L('Capital partners','资金方'),['Northbridge FO','Harbor Ridge Fund','Kestrel Capital','Aster Bay Capital']]
    ].map(g=>`<div><h3>${g[0]}</h3><p>${g[1].join(' · ')}</p></div>`).join('')}</div>
    <p class="hm-note">${L('Partner names are placeholders for the prototype.','合作伙伴名称为原型占位。')}</p>
  </section>
  <section class="hm-block" id="hm-start" aria-labelledby="hm-t-start"><div class="vw-eyebrow">${L('Before you start','使用须知')}</div>
    <h2 id="hm-t-start">${phr(L('Browse in public. Transact once verified.','公开浏览，认证后办理。'))}</h2>
    <ul class="hm-start-list">${notes().map(t=>`<li>${t}</li>`).join('')}</ul>
    ${ctas(true)}
  </section>
  ${footer()}
  </div></div>`;
  }

  /* ------------------------------------------------------------ Docs */
  function docsContent(){
    const S_=steps(),F=features();
    return `<div class="hm-docs">
  <section class="hm-docs-hero"><div class="vw-eyebrow">${L('Docs','文档')}</div>
    <h1>${L(`How ${wordmark()} <span class="hm-ph">works.</span>`,`${wordmark()} <span class="hm-ph">如何运作</span>`)}</h1>
    <p>${L('From a verified asset to a disbursed loan in four steps. Browse in public; transact once verified.','从可信资产到融资到账，四步完成。公开浏览，认证后办理。')}</p></section>
  <nav class="hm-docs-tabs" aria-label="${L('On this page','本页目录')}">${[
    ['docs-process',L('Lending process','借贷流程')],['docs-features',L('Platform features','平台特点')],['docs-verify',L('Attestation verification','存证校验')],['docs-start',L('Before you start','使用须知')],['docs-disclaimer',L('Disclaimer','免责声明')]
  ].map(t=>`<button type="button" class="btn sm" data-docs-jump="${t[0]}">${t[1]}</button>`).join('')}</nav>
  <section id="docs-process" class="hm-docs-sec" aria-labelledby="docs-t-process"><h2 class="hm-doc-h" id="docs-t-process">${L('Lending process','借贷流程')}</h2>
    <div class="hm-docs-steps">${S_.map(s=>`<article class="vw-tile"><span class="hm-diamond sm"><span>${s.n}</span></span><h3>${s.title}</h3><p class="hm-tag">${s.tag}</p><p class="hm-body">${tail(s.body)}</p><ul class="hm-ticks">${s.ticks.map(t=>`<li>${coins(t)}</li>`).join('')}</ul></article>`).join('')}</div></section>
  <section id="docs-features" class="hm-docs-sec" aria-labelledby="docs-t-features"><h2 class="hm-doc-h" id="docs-t-features">${phr(L('Built for institutions that verify before they lend.','为“先核验、再放款”的机构而设计。'))}</h2>
    <div class="hm-docs-features">${F.map(f=>`<article class="vw-tile"><h3>${f.title}</h3><p class="vw-desc">${f.body}</p><div>${f.verify?`<button type="button" class="btn sm" data-docs-jump="docs-verify">${L('Open attestation verification','打开存证校验')}${go()}</button>`:V?V.chip('● '+f.proof,f.chip):E(f.proof)}</div></article>`).join('')}</div></section>
  <section id="docs-verify" class="hm-docs-sec" aria-labelledby="docs-t-verify"><h2 class="hm-doc-h" id="docs-t-verify">${L('Attestation verification','存证校验')}</h2>
    <div class="vw-tile hm-docs-verify">${verifyForm('docs')}</div></section>
  <section id="docs-start" class="hm-docs-sec" aria-labelledby="docs-t-start"><h2 class="hm-doc-h" id="docs-t-start">${phr(L('Browse in public. Transact once verified.','公开浏览，认证后办理。'))}</h2>
    <div class="vw-tile"><ul class="hm-start-list one">${notes().map(t=>`<li>${t}</li>`).join('')}</ul>${ctas(false)}</div></section>
  <section id="docs-disclaimer" class="hm-docs-sec" aria-labelledby="docs-t-disclaimer"><h2 class="hm-doc-h" id="docs-t-disclaimer">${L('Disclaimer','免责声明')}</h2>
    <div class="vw-tile"><ul class="hm-ticks muted">${[
      L('Token admission does not mean the platform confirms the token’s value, authenticity or the validity of the trade.','准入通过不代表平台确认代币价值、真伪或交易有效性。'),
      L('Asset facts and on-chain attestations are provided by the Asset Trust Platform; the attestation verification compares values with the registered record only.','资产事实与链上存证由资产可信平台提供；存证校验只与登记的存证记录比对。'),
      L('The platform neither pools nor advances funds. Lenders set the annual interest rate and decide on credit themselves; disbursements go from the lender directly to the asset owner.','平台不归集资金、不垫付；年化利率由资金方填写，授信由资金方自行决定；放款由资金方直接转入资产方。'),
      L('All companies, amounts, hashes and transactions in this prototype are demonstration data.','本原型中的企业、金额、哈希与交易均为演示数据。')
    ].map(t=>`<li>${t}</li>`).join('')}</ul></div></section>
</div>`;
  }

  /* ------------------------------------------------------------ 存证校验（首页弹窗与 Docs 共用一套逻辑与数据）
     Local demonstration: matches the illustrative records only. No RPC request, wallet action or real verification claim.
     同号多笔（不同资产槽位）逐笔返回；缺项显示“—”；时间为存证时间（不是铸造时间）。 */
  const VER={modal:{q:'',result:null,busy:false,timer:null,id:'hc-verify'},docs:{q:'',result:null,busy:false,timer:null,id:'hc-docs'}};
  const dash=v=>v===null||v===undefined||v===''?'<span class="faint">—</span>':E(String(v));
  const pill=(v,kind,label)=>v===null||v===undefined||v===''?'<span class="faint">—</span>':V?V.hashPill(String(v),kind,{full:true,label}):E(String(v));
  function lookup(q){const v=q.trim().toLowerCase();return v?D.tokens.filter(t=>t.no.toLowerCase()===v||String(t.hash).toLowerCase()===v):[];}
  function verifyResult(key){
    const st=VER[key],rows=Array.isArray(st.result)?st.result:null;
    if(st.busy)return `<p class="hc-verify-busy" role="status"><span class="hc-spin" aria-hidden="true"></span>${L('Reading registered attestation records…','正在读取登记的存证记录…')}</p>`;
    if(st.result==='empty')return `<p id="${st.id}-error" class="hc-verify-error" role="alert">${L('Enter a token ID or attestation hash.','请输入代币编号或存证哈希。')}</p>`;
    if(st.result==='missing')return `<p class="hc-verify-error" role="status">${L('No matching record found. Check the value and try again.','未找到匹配的登记记录，请核对后重试。')}</p>`;
    if(!rows)return '';
    const record=(r,i)=>`<section class="hc-verify-rec" aria-label="${L('Record','记录')} ${i+1}">${rows.length>1?`<div class="hc-verify-rec-h">${L('Record','记录')} ${i+1} / ${rows.length} · ${L('Asset slot','资产槽位')} ${dash(r.slot)}</div>`:''}<dl>
      <dt>${L('Token ID','代币编号')}</dt><dd>${dash(r.no)}</dd>
      <dt>${L('Asset slot','资产槽位')}</dt><dd>${dash(r.slot)}</dd>
      <dt>${L('Attestation hash','存证哈希')}</dt><dd>${pill(r.hash,null,L('attestation hash','存证哈希'))}</dd>
      <dt>${L('Attestation transaction hash','链上存证交易哈希')}</dt><dd>${pill(r.tx,'tx',L('transaction hash','交易哈希'))}</dd>
      <dt>${L('Block height','区块高度')}</dt><dd>${r.block===null||r.block===undefined?'<span class="faint">—</span>':pill(String(r.block),'block',L('block height','区块高度')).replace(/>(\d+)(<svg)/,(m,n,s)=>'>'+nf(+n,0)+s)}</dd>
      <dt>${L('Attestation chain','存证链')}</dt><dd>${r.chain?net(r.chain):dash(r.chain)}</dd>
      <dt>${L('Attested at','存证时间')}</dt><dd>${dash(r.at)}</dd></dl></section>`;
    return `<p class="hc-verify-ok" role="status">✓ ${L('Consistent with the registered attestation record','与登记的存证记录一致')}${rows.length>1?L(` · ${rows.length} records with this token ID (different asset slots)`,` · 该代币编号共 ${rows.length} 笔记录（资产槽位不同）`):''}</p>${rows.map(record).join('')}`;
  }
  function verifyForm(key){
    const st=VER[key],id=st.id,err=st.result==='empty';
    const examples=key==='docs'?`<div class="hc-verify-examples"><span>${L('Try:','示例：')}</span>${[['TK20260612000147',L('one record','单笔记录')],['TK20260705000288',L('two records','两笔记录')],['TK20260416000203',L('missing fields','缺项记录')]].map(x=>`<button type="button" class="vw-chip" data-verify-example="${x[0]}" data-verify-key="${key}" ${st.busy?'disabled':''}>${x[0]} · ${x[1]}</button>`).join('')}</div>`:'';
    return `<form class="hc-verify${key==='docs'?' hc-verify-inline':''}" id="${id}-form" novalidate>
      <p class="hc-verify-demo">${L('Local demonstration only. Records are illustrative; no live on-chain verification is performed.','仅本地演示。使用示例记录，未进行真实链上校验。')}</p>
      <p>${L('Compare a token ID or attestation hash with the registered on-chain attestation record.','输入代币编号或存证哈希，与登记的链上存证记录比对。')}</p>
      <div class="hc-verify-field"><label for="${id}-input">${L('Value to verify','待校验内容')}</label>
        <div class="hc-verify-line"><input class="inp" id="${id}-input" autocomplete="off" spellcheck="false" value="${E(st.q)}" placeholder="${L('Token ID or 0x attestation hash','代币编号或 0x 开头的存证哈希')}" aria-describedby="${id}-help${err?` ${id}-error`:''}" ${err?'aria-invalid="true"':''} ${st.busy?'readonly':''}>
        <button class="btn primary" type="submit" ${st.busy?'disabled aria-busy="true"':''}>${st.busy?L('Verifying…','校验中…'):L('Verify','校验')}</button></div>
        <p id="${id}-help" class="hc-verify-help">${L('Token ID, e.g. TK20260612000147 · Attestation hash, e.g. 0x followed by 64 hex characters','代币编号示例：TK20260612000147 · 存证哈希示例：0x 开头的 64 位十六进制字符').split(' · ').map(t=>`<span class="hm-ph">${t}</span>`).join(' · ')}</p>${examples}</div>
      <div class="hc-verify-out" aria-live="polite" aria-busy="${st.busy}">${verifyResult(key)}</div></form>`;
  }
  function verifyLayer(){
    return {title:L('Attestation verification','存证校验'),dismiss:true,html:verifyForm('modal'),
      foot:`<a class="btn" href="#/docs">${L('Open in Docs','在文档中打开')}</a><button type="button" class="btn" data-act="closelayer">${L('Close','关闭')}</button>`};
  }
  const stillHere=key=>key==='modal'?S.layer?.key==='home-verify':S.page===DOCS;
  function verify(key){
    const st=VER[key];
    if(st.busy)return;
    st.q=(document.getElementById(st.id+'-input')?.value||'').trim();
    if(!st.q){st.result='empty';CF.render();document.getElementById(st.id+'-input')?.focus();return;}
    st.result=null;st.busy=true;CF.render();
    st.timer=setTimeout(()=>{
      st.timer=null;st.busy=false;
      if(!stillHere(key))return;
      const rows=lookup(st.q);st.result=rows.length?rows:'missing';
      CF.render();document.getElementById(st.id+'-input')?.focus({preventScroll:true});
    },1200);
  }
  function resetVerify(key){const st=VER[key];clearTimeout(st.timer);st.timer=null;st.busy=false;}
  document.addEventListener('submit',event=>{
    const key=event.target.id==='hc-verify-form'?'modal':event.target.id==='hc-docs-form'?'docs':null;
    if(key){event.preventDefault();verify(key);}
  });
  document.addEventListener('input',event=>{
    if(event.target.id==='hc-verify-input')VER.modal.q=event.target.value;
    if(event.target.id==='hc-docs-input')VER.docs.q=event.target.value;
  });

  /* ------------------------------------------------------------ 三维动画：按需加载，离开首页即卸载 */
  let filmState='idle',filmSeen=false,heldHome=null,previousPage=null,lastLang=null,motionPaused=false;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  function filmOpts(){
    return {
      text:{
        canvas:L('Real-time 3D animation: an astronaut travels through space and is surrounded by tokens','实时三维动画：宇航员穿越空间并被代币环绕'),
        hint:L('Scroll to explore','向下滚动探索'),
        sub:S.lang==='en'?'':'让世界资产在此被验证、被流通。',
        skip:L('Skip animation','跳过动画'),
        skipLabel:L('Stop the animation and view the content below','停止动画，查看下方内容'),
        progress:L('Animation progress','动画进度'),
        fallback:L('This browser cannot start 3D. Open the page in a browser that supports WebGL 2 to see the animation.','当前浏览器无法开启 3D。请使用支持 WebGL 2 的浏览器重新打开以观看动画。')
      },
      /* 终幕两个数字与业务概览同源（首页演示数据） */
      stats:[{label:L('Tokenized asset value','代币化资产总值'),value:T.value},{label:L('Cumulative financing','累计融资额'),value:T.fin}],
      content:()=>document.getElementById('hm-content'),
      blocked:e=>!!(S.layer||S.menu||e?.target?.closest?.('#demoPanel,#layers,.dd-list,.nc-panel')),
      brand:'.portal-head .brand',
      startComplete:filmSeen,
      onState(state){if(state==='complete')filmSeen=true;document.documentElement.classList.toggle('hm-film-on',state==='film');}
    };
  }
  function mountFilm(){
    if(S.page!==PAGE)return;
    if(window.VenaFilm){window.VenaFilm.mount(filmOpts());return;}
    if(filmState==='loading'||filmState==='failed')return;
    filmState='loading';
    const script=document.createElement('script');script.src=FILM_SRC;script.async=true;
    script.onload=()=>{filmState='ready';if(S.page===PAGE&&window.VenaFilm)window.VenaFilm.mount(filmOpts());};
    /* 首页导出件会经 首页.html 的 data-export-inline 占位内联动画；其他模块的导出件不带动画脚本，加载失败即退回静态首屏。 */
    script.onerror=()=>{filmState='failed';script.remove();document.documentElement.classList.add('hm-film-missing');};
    document.head.append(script);
  }
  function unmountFilm(){window.VenaFilm?.unmount();document.documentElement.classList.remove('hm-film-on');}
  function applyMotion(){
    const home=document.querySelector('.hm-home');if(!home)return;
    home.classList.toggle('hm-paused',motionPaused);
    const button=home.querySelector('[data-home-motion]');if(!button)return;
    button.setAttribute('aria-pressed',String(motionPaused));
    /* 播放控制是快捷操作：只放图标，说明在 title / aria-label。 */
    const label=motionPaused?L('Resume activity ticker','继续播放融资动态'):L('Pause activity ticker','暂停播放融资动态');
    button.innerHTML=ic(motionPaused?'play':'pause',16);
    button.setAttribute('aria-label',label);button.title=label;
    button.hidden=media.matches;
  }
  function afterRender(){
    if(S.layer?.key!=='home-verify')resetVerify('modal');
    if(S.page!==DOCS)resetVerify('docs');
    const home=S.page===PAGE;
    document.documentElement.toggleAttribute('data-home-view',home);
    const foot=document.getElementById('foot');if(foot)foot.hidden=home;
    if(!home){unmountFilm();document.documentElement.classList.remove('hm-scrolled');heldHome=null;previousPage=S.page;lastLang=S.lang;return;}
    // Header/menu/message refreshes keep the same homepage node (ticker position, focus, scroll).
    if(heldHome){const fresh=document.querySelector('.hm-home');if(fresh&&fresh!==heldHome)fresh.replaceWith(heldHome);heldHome=null;}
    const head=document.querySelector('.portal-head');if(head)document.documentElement.style.setProperty('--hm-head',head.getBoundingClientRect().height+'px');
    mountFilm();applyMotion();
    previousPage=PAGE;lastLang=S.lang;
  }
  function beforeRender(){
    heldHome=S.page===PAGE&&previousPage===PAGE&&lastLang===S.lang?document.querySelector('.hm-home'):null;
  }
  document.addEventListener('click',event=>{
    const pause=event.target.closest('[data-home-motion]'),jump=event.target.closest('[data-docs-jump]'),example=event.target.closest('[data-verify-example]');
    if(pause){event.preventDefault();event.stopImmediatePropagation();motionPaused=!motionPaused;applyMotion();return;}
    if(jump){event.preventDefault();const el=document.getElementById(jump.dataset.docsJump);if(el){el.scrollIntoView({behavior:media.matches?'auto':'smooth',block:'start'});el.querySelector('input,h2')?.focus?.({preventScroll:true});}return;}
    if(example&&!example.disabled){event.preventDefault();const key=example.dataset.verifyKey,input=document.getElementById(VER[key].id+'-input');if(input)input.value=example.dataset.verifyExample;verify(key);}
  },true);
  media.addEventListener('change',()=>{if(S.page===PAGE)applyMotion();});
  /* 动画之后滚到内容区时，顶栏加深色底，避免压在正文上难以辨认。 */
  let scrolledFrame=0;
  window.addEventListener('scroll',()=>{if(S.page!==PAGE||scrolledFrame)return;scrolledFrame=requestAnimationFrame(()=>{scrolledFrame=0;document.documentElement.classList.toggle('hm-scrolled',S.page===PAGE&&scrollY>innerHeight*.6);});},{passive:true});
  window.addEventListener('pagehide',unmountFilm);

  CF.define({id:'public-homepage',pages:[PAGE,DOCS],
    dict:{en:{navHome:'Home',navDocs:'Docs'},zh:{navHome:'首页',navDocs:'文档'}},
    content(page){return page===DOCS?docsContent():homeContent();},
    layers:{'home-verify':verifyLayer},
    onAct(act,value,event){
      if(act==='home-verifier'){event.preventDefault();VER.modal.result=null;CF.openLayer('modal','home-verify');queueMicrotask(()=>document.getElementById('hc-verify-input')?.focus());return true;}
      return false;
    }
  });
  CF.Home={beforeRender,afterRender,
    /* 评审与截图辅助：VenaFilm 未加载时为空操作。 */
    film:()=>window.VenaFilm||null};
})(window.CF);
