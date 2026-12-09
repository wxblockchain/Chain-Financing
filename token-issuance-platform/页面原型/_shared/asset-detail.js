/* ==========================================================================
   asset-detail.js — 可信资产详情（演示数据），供面客端与管理端复用
   按交易双方分两组：核心信息（应收账款与交易双方、主合同、车辆履约与保险摘要、
   唯一主发票、回款进度）与补充信息（与上游供应商、债务人与其下游客户）；材料随所属环节展示。
   三个资产状态由各画面的摘要卡展示，这里不重复；字段与分级以 M2 PRD 为准。
   用法：<div class="asset-detail" data-asset-detail="资产编号"></div>，在 TP.boot 之前调用 TP.fillAssetDetail()。
   ========================================================================== */
(function(TP){
  'use strict';
  TP.addCopy({
  "无质押": "No pledge",
  "链上质押": "On-chain pledge",
  "已收清": "Fully received",
  "上游回款状态": "Upstream repayment status",
  "源端回款状态": "Source repayment status",
  "交易流水号": "Transaction reference",
  "下游客户名称": "Customer name",
  "通过": "Passed",
  "平台结清核验": "Platform settlement check",
  "未经过平台入口校验": "Not checked via platform entry",
  "部分收款": "Partially received",
  "不通过": "Not passed",
  "暂时无法确认": "Temporarily unconfirmed",
  "完整应收金额": "Full receivable amount",
  "最终原币计入回款": "Final credited repayment in original currency",
  "暂计原币计入额": "Provisional credited amount",
  "最近成功获取时间": "Last successfully retrieved",
  "当前回款已更正。原提交条件快照与销毁、解除结果保留，请线下核对处置。": "Current repayment was corrected. Original submission checks and burn/custody-release results are retained. Reconcile and handle this offline.",
  "当前回款资料": "Current repayment data",
  "代币仍在链上质押地址，不能申请销毁。": "The token is still at the on-chain pledge address and cannot be burned.",
  "尚未到期、上游未收清，且代币仍在链上质押地址，不能申请销毁。": "The token is not due, upstream repayment is incomplete, and the token is at the on-chain pledge address. Burning is unavailable.",
  "已到期、上游已收清且平台结清核验通过，完整代币位于铸造到账地址，链上无质押，可以申请销毁。": "Due, fully received upstream and passed the platform settlement check. The full token is at the mint-receiving address with no on-chain pledge. It can be burned.",
  "回款已更正为部分收款，平台结清核验不通过。未调起钱包签名，未产生销毁申请。": "Repayment was corrected to partially received and the platform settlement check did not pass. No wallet signature was requested and no burn request was created.",
  "下游融资信息仅供查看。当前销毁条件均满足，可以申请销毁。": "Downstream financing information is read-only. All current burn conditions are satisfied.",
  "仍有 500.00 USD 差额，暂不能申请销毁。": "A 500.00 USD shortfall remains. Burning is unavailable.",
  "当前结清核验": "Current settlement check",
  "只有计入暂计金额才足额，暂不能申请销毁。": "Full repayment depends on provisional amounts. Burning is unavailable.",
  "最终原币回款已足额，可以申请销毁。": "Final repayment in the original currency covers the full amount. Burning is available.",
  "回款已更正为部分收款，暂不能申请销毁。": "Repayment was corrected to partially received. Burning is unavailable.",
  "本次获取失败，保留最近成功取得的资料。当前结清依据无法确认，暂不能申请销毁。": "Retrieval failed. Previously retrieved data is retained, but current settlement evidence cannot be confirmed. Burning is unavailable.",
  "回款资料已更正，原提交依据与链上结果保留。请联系平台核对。": "Repayment data was corrected. Original submission evidence and on-chain results are retained. Contact platform support.",
  "源端计算到期日": "Source-calculated due date",
  "ERP 对照到期日": "ERP comparison due date",
  "未收款": "Unpaid",
  "支付原币金额": "Payment in original currency",
  "最终原币计入额": "Final credited amount",
  "收付日汇率": "Payment-date exchange rate",
  "计入情况": "Credit status",
  "暂计": "Provisional",
  "仍有 500.00 USD 容差差额。": "A 500.00 USD tolerance shortfall remains.",
  "含暂计回款，最终足额尚无法确认。": "Provisional repayment is included; final full repayment is unconfirmed.",
  "回款资料已更正。": "Repayment data was corrected.",
  "本次获取失败，保留最近成功取得的资料。": "Retrieval failed. Previously retrieved data is retained."
});
  TP.addCopy({"仍有 824.00 USD 容差差额。": "An 824.00 USD tolerance shortfall remains.", "核验时间": "Checked at", "到期时点": "Due instant", "链上完整持有数量": "Full on-chain holding", "提交条件快照": "Submission checks", "业务依据": "Business evidence", "依据取得时间": "Evidence retrieved at"});
  TP.addCopy({"USD 参考已收": "Repayment received (USD reference)", "USD 参考待收": "Outstanding (USD reference)", "USD 参考汇率": "USD reference exchange rate", "汇率依据未取得，无法折算": "Exchange-rate evidence is unavailable; conversion cannot be calculated.", "判定时区": "Due-date time zone", "唯一到期时点（UTC+1）": "Unique due instant (UTC+1)"});
  TP.addCopy({'品牌／型号':'Brand / model','关联资料':'Related documents','车辆清单':'Vehicle list','运输信息':'Transport information','保险信息':'Insurance information','原件未取得':'Original not obtained','读取失败，请稍后重试':'Could not read this file. Please try again later.'});
  var FILE_TOAST = '演示文件，不提供真实文件。';

  function fileRef(name){
    return '<span class="file-ref"><i data-ico="doc"></i><button type="button" class="btn-link file-name" data-toast="'+FILE_TOAST+'">'+name+'</button>'+
      '<button type="button" class="btn icon" data-toast="'+FILE_TOAST+'" aria-label="下载" title="下载"><i data-ico="download"></i></button></span>';
  }
  function day(iso){ var d=iso.slice(0,10); return '<time data-business-date="'+d+'" datetime="'+d+'">'+d+'</time>'; }
  function money(v, ccy){ return '<span class="money"><span class="mono">'+v+'</span><span class="ccy">'+ccy+'</span></span>'; }
  /* 超过两位小数的金额：主显示截断到两位，旁边 .value-pop 图标查看完整值（PRD M2 两位小数截断展示）。 */
  function moneyFull(v, full, ccy){
    return money(v, ccy)+(full ? '<span class="dd value-pop"><button type="button" class="btn icon dd-btn" aria-expanded="false" aria-label="查看完整值" title="查看完整值"><i data-ico="chev"></i></button><span class="dd-list" hidden><span class="mono">'+full+' '+ccy+'</span></span></span>' : '');
  }
  function upstream(v){ return '<span data-upstream>'+v+'</span>'; }
  function mono(v){ return '<span class="mono">'+v+'</span>'; }
  /* L1 缺失说明上游未提供；L2 缺失弱化为未提供。 */
  function missing(l1){ return l1 ? '<span class="missing">上游未提供</span>' : '<span class="missing soft">未提供</span>'; }
  function facts(rows, columns){
    return '<div class="facts-region"><dl class="facts'+(columns===3?' cols-3':columns===2?' cols-2':'')+'">'+rows.map(function(r){ return '<div'+(r[2]?' class="wide"':'')+'><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>'; }).join('')+'</dl></div>';
  }
  function table(cols, rows){
    return '<div class="tablewrap detail-table" tabindex="0" role="region"><table class="tbl auto"><thead><tr>'+cols.map(function(c){ return c.charAt(0)==='#' ? '<th scope="col" class="num">'+c.slice(1)+'</th>' : '<th scope="col">'+c+'</th>'; }).join('')+'</tr></thead><tbody>'+
      rows.map(function(r){ return '<tr>'+r.map(function(v,i){ return '<td'+(cols[i].charAt(0)==='#'?' class="num"':'')+'>'+v+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div>';
  }
  function subHead(title, sub){ return '<div class="sub-h">'+title+(sub?'<span class="sub">'+sub+'</span>':'')+'</div>'; }
  function sec(inner){ return '<div class="card-sec">'+inner+'</div>'; }
  function empty(text){ return '<p class="sub-empty">'+text+'</p>'; }
  function card(title, nav, sub, inner){
    return '<div class="card" data-nav-label="'+nav+'"><div class="card-head"><h3>'+title+'</h3>'+(sub?'<span class="sub">'+sub+'</span>':'')+'</div>'+inner+'</div>';
  }
  function group(title, sub, cards){
    return '<div class="detail-group"><div class="detail-group-h"><h2>'+title+'</h2><span class="sub">'+sub+'</span></div>'+cards+'</div>';
  }

  /* 源端计算到期日固定按 UTC+1 日终；业务日期保持源值，事件时间按查看者时区展示。 */
  var SOURCE_ZONE={name:'UTC+1', offset:'+01:00'};
  function dueInstant(dayIso){ return new Date(new Date(dayIso+'T00:00:00'+SOURCE_ZONE.offset).getTime()+86400000).toISOString(); }
  function dueTime(dayIso){ var t=dueInstant(dayIso); return '<time data-minute data-instant="'+t+'" datetime="'+t+'"></time> <span class="faint" data-zone></span>'; }
  function eventTime(iso){ return '<time data-minute data-instant="'+iso+'" datetime="'+iso+'"></time> <span class="faint" data-zone></span>'; }

  // Static voyage summaries per bill of lading (M2 only): in transit with / without ETA, arrived, no tracking data.
  var VOYAGE_UPDATED='2026-10-28T02:00:00Z';
  var VOYAGE={
    arrived:{status:'已到港',arrived:'2026-10-24',updated:VOYAGE_UPDATED},
    transit:{status:'在途',eta:'2026-11-12',updated:VOYAGE_UPDATED},
    transitNoEta:{status:'在途',updated:VOYAGE_UPDATED},
    untracked:null
  };
  function voyageFields(v){
    var none='-';
    if(!v)return [['航程状态',none+' <span class="faint">无航程跟踪数据</span>'],['到港日期',none],['预计到港日期',none],['跟踪数据更新时间',none]];
    var rows=[['航程状态',v.status],['到港日期',v.arrived?day(v.arrived):'未到港']];
    if(v.status==='在途')rows.push(['预计到港日期',v.eta?day(v.eta):none]);
    rows.push(['跟踪数据更新时间',eventTime(v.updated)]);
    return rows;
  }
  // Static bill-of-lading fixtures: zero / one / multiple, including per-file outcomes.
  // Only VINs belonging to the current asset appear, including for shared originals.
  function billFixtures(id, a){
    if(a.sparse)return [];
    var first='LDEMO0X5'+a.no+'00001', second='LDEMO0X5'+a.no+'00002';
    var bills=[{no:'BL-DEMO-'+a.no,vins:[first,second],file:'BL-DEMO-'+a.no+'.pdf',state:'available',voyage:VOYAGE.arrived}];
    if(a.rich)bills.push({no:'BL-DEMO-'+a.no+'-02',vins:[first],file:'BL-DEMO-'+a.no+'-02.pdf',state:'available',voyage:VOYAGE.transit});
    if(id==='RA-DEMO-0131')bills.push(
      {no:'BL-DEMO-'+a.no+'-02',vins:[first],state:'missing',voyage:VOYAGE.transitNoEta},
      {no:'BL-DEMO-'+a.no+'-03',vins:[first,second],file:'BL-DEMO-'+a.no+'-03.pdf',state:'failed',voyage:VOYAGE.untracked},
      {no:'BL-DEMO-SHARED-'+a.no,vins:[second],state:'restricted',voyage:VOYAGE.transit}
    );
    return bills;
  }
  function originalFile(document){
    return document.state==='missing'?'<span class="missing soft">原件未取得</span>':
      document.state==='restricted'?'<span class="faint">无权读取完整原件</span>':
      fileRef(document.file)+(document.state==='failed'?'<br><span class="missing">读取失败，请稍后重试</span>':'');
  }
  function documentFields(rows, extraClass){
    return '<dl class="facts single vehicle-document-record'+(extraClass?' '+extraClass:'')+'">'+rows.map(function(row){
      return '<div'+(row[2]?' class="'+row[2]+'"':'')+'><dt>'+row[0]+'</dt><dd>'+row[1]+'</dd></div>';
    }).join('')+'</dl>';
  }
  // M2 adds the per-bill voyage summary; other modules keep the bill number and file only.
  function billList(bills, scope){
    return '<div data-bill-list>'+(bills.length?bills.map(function(bill){
      if(scope!=='M2')return documentFields([['提单编号',mono(bill.no)],['提单文件',originalFile(bill)]]);
      return documentFields([['提单编号',mono(bill.no),'wide']].concat(voyageFields(bill.voyage)).concat([['提单文件',originalFile(bill),'wide']]),'bill-voyage-record');
    }).join(''):empty('暂无关联提单'))+'</div>';
  }
  function policyFixtures(a){
    if(a.sparse)return [];
    var policies=[
      {no:'POL-DEMO-'+a.no,insurer:'Demo Insurance Co.',vins:['LDEMO0X5'+a.no+'00001'],file:'POL-DEMO-'+a.no+'.pdf',state:'available'},
      {no:'POL-DEMO-SHARED-'+a.no,insurer:'Demo Insurance Co.',vins:['LDEMO0X5'+a.no+'00002'],state:'restricted'}
    ];
    if(a.rich||a.no==='0436')policies.push({no:'POL-DEMO-'+a.no+'-02',insurer:'Demo Insurance Co.',vins:['LDEMO0X5'+a.no+'00001'],file:'POL-DEMO-'+a.no+'-02.pdf',state:'available'});
    return policies;
  }
  function policyList(policies){
    return '<div data-policy-list>'+(policies.length?policies.map(function(policy){
      return documentFields([['保单号',mono(policy.no)],['保险公司',upstream(policy.insurer)],['保单文件',originalFile(policy)]]);
    }).join(''):empty('暂无保险资料'))+'</div>';
  }
  function documentCount(label,n){
    var text=label+' '+n+' 份',copy={};
    copy[text]=n+' '+(label==='提单'?(n===1?'bill of lading':'bills of lading'):(n===1?'policy':'policies'));
    TP.addCopy(copy);return '<span>'+text+'</span>';
  }
  function vehicleList(a,bills,policies,scope){
    if(a.sparse)return empty('未提供');
    var headings=['','VIN','品牌／型号','数量','当前物流节点','关联资料'];
    return '<div class="vehicle-list" data-vehicle-list><div class="vehicle-grid vehicle-list-head" aria-hidden="true">'+headings.map(function(label){return '<span>'+label+'</span>';}).join('')+'</div>'+
      ['00001','00002'].map(function(suffix,index){
        var vin='LDEMO0X5'+a.no+suffix;
        var linkedBills=bills.filter(function(bill){return bill.vins.indexOf(vin)!==-1;});
        var linkedPolicies=policies.filter(function(policy){return policy.vins.indexOf(vin)!==-1;});
        return '<details class="vehicle-row" data-vehicle-vin="'+vin+'"><summary class="vehicle-grid" tabindex="0">'+
          '<i data-ico="chev"></i><span class="mono"><span class="sr-only">VIN </span>'+vin+'</span>'+
          '<span><span class="sr-only">品牌／型号 </span>Demo Auto / DM-X5 2026</span>'+
          '<span class="num"><span class="sr-only">数量 </span>1</span>'+
          '<span><span class="sr-only">当前物流节点 </span>'+(index===0?'已入库':'已到港')+'</span>'+
          '<span class="vehicle-document-count" data-bill-count="'+linkedBills.length+'" data-policy-count="'+linkedPolicies.length+'"><span class="sr-only">关联资料 </span>'+documentCount('提单',linkedBills.length)+documentCount('保单',linkedPolicies.length)+'</span></summary>'+
          '<div class="vehicle-documents"><section class="vehicle-document-group">'+subHead('运输信息')+billList(linkedBills,scope)+'</section>'+
          '<section class="vehicle-document-group">'+subHead('保险信息')+policyList(linkedPolicies)+'</section></div></details>';
      }).join('')+'</div>';
  }

  /* 演示资产：rich 为补充信息完整的示例；sparse 为 L1 缺项、L2 与补充信息均缺失的示例；其余为一张发票、暂无回款、无债务人下游客户交易。 */
  var PARTY = {
    A:{name:'示例企业 A 有限公司', en:'Example Enterprise A Ltd.', region:'中国香港', id:'DEMO-1234567', kind:'CR'},
    C:{name:'Demo Trading C Pte. Ltd.', region:'新加坡', id:'DEMO-UEN-202600123', kind:'UEN'},
    B:{name:'Demo Buyer B LLC', en:'Demo Buyer B Limited Liability Company', region:'阿联酋', id:'DEMO-TL-889012', kind:'Trade License'},
    M:{name:'Demo Motors Trading FZE', region:'阿联酋', id:'DEMO-FZE-55120', kind:'Trade License'},
    E:{name:'Demo Retail E LLC', region:'阿联酋', id:'DEMO-TL-730045', kind:'Trade License'}
  };
  var ASSETS = {
    "RA-DEMO-0201":{"amt": "50,000.00", "ccy": "USD", "due": "2026-09-30", "no": "0201", "upstream": "已收清", "cr": "A", "db": "B", "repaid": "50,000.00", "balance": "0.00","contractDate":"2026-04-22","invoiceDate":"2026-05-12","receivableDate":"2026-05-14","confirmedAt":"2026-05-16T04:20:00+00:00","reviewAt":"2026-05-17T04:20:00+00:00"},
    "RA-DEMO-0203":{"amt": "24,300.00", "ccy": "USD", "due": "2026-09-30", "no": "0203", "upstream": "已收清", "cr": "A", "db": "B", "repaid": "24,300.00", "balance": "0.00","contractDate":"2026-04-22","invoiceDate":"2026-05-12","receivableDate":"2026-05-14","confirmedAt":"2026-05-16T04:20:00+00:00","reviewAt":"2026-05-17T04:20:00+00:00"},
    "RA-DEMO-0204":{"amt": "65,000.00", "ccy": "USD", "due": "2026-09-30", "no": "0204", "upstream": "已收清", "cr": "A", "db": "B", "repaid": "65,000.00", "balance": "0.00","contractDate":"2026-04-22","invoiceDate":"2026-05-12","receivableDate":"2026-05-14","confirmedAt":"2026-05-16T04:20:00+00:00","reviewAt":"2026-05-17T04:20:00+00:00"},
    "RA-DEMO-0205":{"amt": "18,000.00", "ccy": "USD", "due": "2026-09-30", "no": "0205", "upstream": "已收清", "cr": "A", "db": "B", "repaid": "18,000.00", "balance": "0.00","contractDate":"2026-04-22","invoiceDate":"2026-05-12","receivableDate":"2026-05-14","confirmedAt":"2026-05-16T04:20:00+00:00","reviewAt":"2026-05-17T04:20:00+00:00"},
    "RA-DEMO-0202":{"amt": "72,500.00", "ccy": "USD", "due": "2026-09-30", "no": "0202", "upstream": "已收清", "cr": "A", "db": "B", "repaid": "72,500.00", "balance": "0.00","contractDate":"2026-04-22","invoiceDate":"2026-05-12","receivableDate":"2026-05-14","confirmedAt":"2026-05-16T04:20:00+00:00","reviewAt":"2026-05-17T04:20:00+00:00"},
    "RA-DEMO-0206":{"amt": "32,000.00", "ccy": "USD", "due": "2026-09-30", "no": "0206", "upstream": "已收清", "cr": "A", "db": "B", "repaid": "32,000.00", "balance": "0.00","contractDate":"2026-04-22","invoiceDate":"2026-05-12","receivableDate":"2026-05-14","confirmedAt":"2026-05-16T04:20:00+00:00","reviewAt":"2026-05-17T04:20:00+00:00"},
    "RA-DEMO-0301":{"amt": "1,000,000.00", "ccy": "NGN", "due": "2027-01-31", "no": "0301", "upstream": "部分收款", "cr": "A", "db": "B", "repaid": "400,000.00", "balance": "600,000.00","contractDate":"2026-09-20","invoiceDate":"2026-10-10","receivableDate":"2026-10-12","confirmedAt":"2026-10-14T06:25:00+00:00","reviewAt":"2026-10-15T06:25:00+00:00"},
    "RA-DEMO-0302":{"amt": "720,000.00", "ccy": "CNY", "due": "2027-01-31", "no": "0302", "upstream": "部分收款", "cr": "A", "db": "B", "repaid": "288,000.00", "balance": "432,000.00","contractDate":"2026-09-20","invoiceDate":"2026-10-10","receivableDate":"2026-10-12","confirmedAt":"2026-10-14T06:25:00+00:00","reviewAt":"2026-10-15T06:25:00+00:00"},
    "RA-DEMO-0208":{"amt": "12,345.67", "full": "12,345.675", "ccy": "USD", "due": "2026-09-30", "no": "0208", "upstream": "部分收款", "cr": "A", "db": "B", "repaid": "4,938.27", "balance": "7,407.40","contractDate":"2026-04-22","invoiceDate":"2026-05-12","receivableDate":"2026-05-14","confirmedAt":"2026-05-16T04:20:00+00:00","reviewAt":"2026-05-17T04:20:00+00:00"},
    "RA-DEMO-0211":{"amt": "28,000.00", "ccy": "USD", "due": "2027-03-31", "no": "0211", "upstream": "部分收款", "cr": "A", "db": "B", "repaid": "11,200.00", "balance": "16,800.00","contractDate":"2026-06-05","invoiceDate":"2026-06-25","receivableDate":"2026-06-27","confirmedAt":"2026-06-29T03:00:00+00:00","reviewAt":"2026-06-30T03:00:00+00:00"},
    'RA-DEMO-0128':{cr:'A', db:'B', amt:'50,000.00', due:'2027-03-31', no:'0412', rich:true, repaid:'50,000.00', balance:'0.00'},
    'RA-DEMO-0131':{cr:'A', db:'M', amt:'82,400.00', due:'2027-05-15', no:'0436', repaid:'82,400.00', balance:'0.00',"contractDate":"2026-09-20","invoiceDate":"2026-10-10","receivableDate":"2026-10-12","confirmedAt":"2026-10-14T06:23:00+00:00","reviewAt":"2026-10-15T06:23:00+00:00"},
    'RA-DEMO-0102':{cr:'A', db:'B', amt:'36,000.00', due:'2027-01-31', no:'0371',"contractDate":"2026-09-20","invoiceDate":"2026-10-10","receivableDate":"2026-10-12","confirmedAt":"2026-10-14T06:25:00+00:00","reviewAt":"2026-10-15T06:25:00+00:00"},
    'RA-DEMO-0097':{cr:'A', db:'M', amt:'24,800.00', due:'2027-02-28', no:'0359'},
    'RA-DEMO-0115':{cr:'A', db:'B', amt:'18,600.00', due:'2026-10-15', no:'0233', sparse:true,
      formed:'2026-07-01T10:00:00+04:00', invoiced:'2026-06-28T11:00:00+04:00'},
    'RA-DEMO-0140':{cr:'A', db:'M', amt:'40,000.00', ccy:'CNY', due:'2027-06-30', no:'0460', usdReceived:'0.00', usdOutstanding:'5,555.55', referenceRate:'1 USD = 7.2 CNY'},
    'RA-DEMO-0143':{cr:'A', db:'B', amt:'27,500.00', due:'2027-04-30', no:'0463'},
    'RA-DEMO-0150':{cr:'C', db:'E', amt:'61,200.00', due:'2027-06-20', no:'0502'},
    'RA-DEMO-0160':{cr:'A', db:'B', amt:'12,345.67', full:'12,345.675', due:'2027-04-30', no:'0510'},
    'RA-DEMO-0166':{cr:'A', db:'E', amt:'45,200.00', due:'2027-05-31', no:'0518'},
    'RA-DEMO-0171':{cr:'A', db:'M', amt:'63,750.50', due:'2027-07-15', no:'0526'},
    'RA-DEMO-0210':{cr:'A',db:'B',amt:'100,000.00',due:'2026-10-15',no:'0610',repaid:'99,000.00',balance:'1,000.00',upstream:'已收清',tolerance:true},
    'RA-DEMO-0911':{cr:'A',db:'B',amt:'48,000.00',due:'2027-05-31',no:'0611',provisional:true,upstream:'部分收款'},
    'RA-DEMO-0174':{cr:'A', db:'E', amt:'30,000.00', due:'2027-06-30', no:'0530'}
  };
  // 0128 / 0131 为静态演示：已回款等于原始资产价值、余额为零，上游仍未结清。
  // 不据此计算或改变任何状态；M2 仅运营画面另行呈现非阻断预警。
  /* 债务人与其下游客户的交易（演示）：本企业不是交易一方；一笔部分回款，一笔暂无回款。 */
  var DEBTOR_BUYERS = [
    {name:'Demo Auto Retail G LLC', region:'阿联酋', so:'SO-DEMO-B-2026-0815', ordered:'2026-08-20T10:00:00+04:00', amt:'32,000.00',
      delivered:'2026-09-20T15:00:00+04:00', pod:'POD-DEMO-B-0815.pdf',
      repay:[['2026-10-05T11:00:00+04:00','10,000.00','TXN-DEMO-B0815-1'],['2026-10-25T11:00:00+04:00','10,000.00','TXN-DEMO-B0815-2']]},
    {name:'Demo Auto Hub F Co.', region:'沙特阿拉伯', so:'SO-DEMO-B-2026-0905', ordered:'2026-09-05T10:00:00+03:00', amt:'28,800.00',
      delivered:'2026-10-10T14:00:00+03:00', pod:'POD-DEMO-B-0905.pdf', repay:[]}
  ];

  function party(title, x){
    return '<section class="party-panel"><h4 class="sub-h">'+title+'</h4>'+facts([
      ['企业名称', upstream(x.name), true],
      ['企业英文名称', x.en ? upstream(x.en) : missing(), true],
      ['注册国家 / 地区', upstream(x.region)],
      ['企业登记号码', mono(x.id)]
    ],2)+'</section>';
  }

  // Static screen fixtures. These display approved outcomes; no settlement calculation.
  var REPAY_VIEWS={
    tolerance:{status:'已收清',final:'49,500.00',balance:'500.00',note:'仍有 500.00 USD 容差差额。'},
    provisional:{status:'已收清',final:'49,500.00',balance:'500.00',provisional:'500.00',note:'含暂计回款，最终足额尚无法确认。'},
    settled:{status:'已收清',final:'50,000.00',balance:'0.00'},
    corrected:{status:'部分收款',final:'48,000.00',balance:'2,000.00',note:'回款资料已更正。'},
    failed:{status:'已收清',final:'50,000.00',balance:'0.00',note:'本次获取失败，保留最近成功取得的资料。'},
    crossCurrency:{status:'部分收款',final:'36,000.00',balance:'4,000.00',payment:'5,000.00',paymentCcy:'USD',rate:'1 USD = 7.2 CNY',referencePaid:'4,500.00',referenceBalance:'500.00'}
  };
  // M2's current receipt display; other modules retain their own handoff baseline.
  // Values below are static screen fixtures, never calculated settlement results.
  function m2Repayment(a, ccy, rv, view){
    var failed=view==='receipt-failed'||view==='failed';
    var state=a.upstream||((a.rich||a.repaid)?'部分收款':'未收款');
    // Cannot be calculated: state the reason, never 0 or the provisional amount.
    var uncalculable='<span class="missing soft">暂时无法计算</span>';
    var finalAmount=a.provisional?uncalculable:money(a.repaid||'0.00',ccy);
    var provisionalAmount=a.provisional?uncalculable:money(rv&&rv.provisional||'0.00',ccy);
    var reference=a.referenceRate;
    var rows=[['源端回款状态',state],['最终原币计入回款',finalAmount],['暂计原币计入额',provisionalAmount],
      ['源端已收款比率',a.provisional?'<span class="missing soft">暂时无法计算</span>':view==='tolerance'?'99.00%':view==='provisional'?'100.00% <span class="faint">含暂计</span>':missing()],
      ['源端已收金额（USD 参考）',reference?money(a.usdReceived,'USD'):missing()],
      ['源端待收金额（USD 参考）',reference?money(a.usdOutstanding,'USD'):missing()],
      ['参考汇率',reference?mono(reference):missing()],['参考汇率时间',reference?eventTime('2026-10-30T06:20:00Z'):missing()],
      ['结清日期',missing()],['最近成功获取时间',eventTime('2026-10-30T06:30:00Z')]];
    var note='';
    if(view==='tolerance'||a.tolerance)note+='<div class="note">上游按 1% 容差显示已收清，仍有待收差额。销毁须另行通过平台结清核验。</div>';
    if(rv&&rv.note&&!failed)note+='<div class="note">'+rv.note+'</div>';
    if(a.provisional)note+='<div class="note warn">回款依据为暂计，原币计入额与 USD 参考值暂时无法计算。</div>';
    if(failed)note+='<div class="note warn" role="status">本次回款资料读取失败，以下为最近成功取得的资料。请稍后重试。 '+retryRead()+'</div>';
    var records;
    if(a.provisional){
      records=subHead('回款记录')+empty('回款记录尚未取得');
    }else if(a.rich||a.repaid){
      var cross=rv&&rv.paymentCcy&&rv.paymentCcy!==ccy;
      var cols=cross?['回款日期','#支付原币金额','#本笔原币计入额','计入情况','所用汇率','汇率生效时间','交易流水号','支付凭证编号','支付凭证']:
        ['回款日期','#支付／本笔计入金额','计入情况','交易流水号','支付凭证编号','支付凭证'];
      var receiptRows=[];
      function receipt(amount,kind,suffix){
        var files=[mono('TXN-DEMO-'+a.no+suffix),mono('PV-DEMO-'+a.no+suffix),fileRef('PV-DEMO-'+a.no+suffix+'.pdf')];
        return cross?[day('2026-10-20'),money(rv.payment,rv.paymentCcy),money(amount,ccy),kind,mono(rv.rate),eventTime('2026-10-20T06:00:00Z')].concat(files):
          [day('2026-10-20'),money(amount,ccy),kind].concat(files);
      }
      receiptRows.push(receipt(a.repaid||'20,000.00','最终',''));
      if(rv&&rv.provisional)receiptRows.push(receipt(rv.provisional,'暂计','-P'));
      records=sec(subHead('本笔主发票回款')+table(cols,receiptRows));
    }else records=subHead('回款记录')+empty('暂无回款记录');
    return card('回款进度','回款进度','',note+facts(rows,3)+records);
  }
  function retryRead(){return '<button type="button" class="btn-link" data-toast="演示数据，不执行真实重试。">重试</button>';}

  function core(id, a, ccy, view, scope){
    var rv=REPAY_VIEWS[view];
    if(id==='RA-DEMO-0131')rv={
      tolerance:{status:'已收清',final:'81,576.00',balance:'824.00',note:'仍有 824.00 USD 容差差额。'},
      provisional:{status:'已收清',final:'81,576.00',balance:'824.00',provisional:'824.00',note:'含暂计回款，最终足额尚无法确认。'},
      corrected:{status:'部分收款',final:'80,000.00',balance:'2,400.00',note:'回款资料已更正。'},
      failed:{status:'已收清',final:'82,400.00',balance:'0.00',note:'本次获取失败，保留最近成功取得的资料。'}
    }[view];
    if(rv)a=Object.assign({},a,{upstream:rv.status,repaid:rv.final,balance:rv.balance});
    var contract='SO-DEMO-2026-'+a.no, invoiceNo='SI-DEMO-'+a.no+'-01', sp=a.sparse;
    var receivable=card('应收账款与交易双方','交易双方','',facts([
      ['资产编号',mono(id)],['资产类型','应收账款'],['行业大类','汽车贸易'],
      ['原始资产价值',moneyFull(a.amt,a.full,ccy)],['币种',TP.currencyLabel(ccy)],
      ['应收账款日期',sp?missing(true):day(a.receivableDate||'2026-09-18')],
      ['到期日',dueTime(a.due)],['源端计算到期日',mono(a.due)+' <span class="faint">UTC+1</span>'],
      ['ERP 对照到期日',missing()]
    ],3)+'<div class="party-grid">'+party('债权人',PARTY[a.cr])+party('债务人',PARTY[a.db])+'</div>');

    var order=card('主合同','主合同','',facts([
      ['主合同编号',mono(contract)],['主合同日期',sp?missing():day(a.contractDate||'2026-06-02')],
      ['主合同金额',sp?missing():moneyFull(a.rich?'80,000.00':a.amt,a.rich?null:a.full,ccy)],['本资产关联主发票',mono(invoiceNo)],
      ['主合同文件',sp?(scope==='M2'?'<span class="missing soft">原件未取得</span>':missing()):fileRef(contract+'.pdf')]
    ]));
    var bills=billFixtures(id,a),policies=policyFixtures(a);
    var delivery=card('车辆、物流与保险','车辆与保险','',
      sec(subHead('车辆清单')+vehicleList(a,bills,policies,scope)));

    var invoice=card('主发票','主发票','1 张',table(['主发票编号','主发票日期','#金额','发票文件'],[
      [mono(invoiceNo),day(a.invoiceDate||a.invoiced||'2026-09-15'),moneyFull(a.amt,a.full,ccy),sp?(scope==='M2'?'<span class="missing">原件未取得</span>':missing(true)):fileRef(invoiceNo+'.pdf')]
    ]));
    var failed=view==='receipt-failed';
    var upstreamState=a.upstream||((a.rich||a.repaid)?'部分收款':'未收款');
    // 回款进度字段名与 M2 一致：USD 参考值与“最终 / 暂计原币计入额”同组展示（本分支供 M3a 资产引用使用）。
    if(rv&&rv.referencePaid)a=Object.assign({},a,{usdReceived:rv.referencePaid,usdOutstanding:rv.referenceBalance,referenceRate:'1 USD = 8 CNY'});
    var repayFacts=facts([
      ['源端回款状态',upstreamState],
      ['最终原币计入回款',a.provisional?missing():money(a.repaid||'0.00',ccy)],
      ['暂计原币计入额',rv?money(rv.provisional||'0.00',ccy):(a.provisional?missing():money('0.00',ccy))],
      ['源端已收金额（USD 参考）',a.referenceRate?money(a.usdReceived,'USD'):'<span class="missing soft">未提供</span>'],
      ['源端待收金额（USD 参考）',a.referenceRate?money(a.usdOutstanding,'USD'):'<span class="missing soft">未提供</span>'],
      ['结清日期',missing()],['最近成功获取时间',eventTime('2026-10-30T06:30:00Z')]
    ],3);
    if(rv&&rv.note)repayFacts+='<div class="note warn">'+rv.note+'</div>';
    if(a.referenceRate)repayFacts+=facts([['参考汇率',mono(a.referenceRate)],['参考汇率时间',eventTime('2026-10-30T06:20:00Z')]],2);
    var records=(a.rich||a.repaid)?subHead('回款记录','1 条')+table(['回款日期','#支付金额','#原币计入额','所用汇率','汇率生效日期','交易流水号','支付凭证编号','支付凭证'],[
      [day('2026-10-20'),money(rv&&rv.payment?rv.payment:(a.repaid||'20,000.00'),rv&&rv.paymentCcy?rv.paymentCcy:ccy),money(a.repaid||'20,000.00',ccy),'<span class="mono">'+(rv&&rv.rate?rv.rate:'1 '+ccy+' = 1 '+ccy)+'</span>',day('2026-10-20'),mono('TXN-DEMO-'+a.no),mono('PV-DEMO-'+a.no),fileRef('PV-DEMO-'+a.no+'.pdf')]
    ]):subHead('回款记录')+empty(a.provisional?'原币计入额暂时无法计算':'暂无回款记录');
    var note=a.tolerance?'<div class="note">上游按 1% 容差显示已收清，仍有待收差额。销毁须另行通过平台结清核验。</div>':'';
    if(a.provisional)note+='<div class="note warn">回款依据为暂计，原币计入额与 USD 参考值暂时无法计算。</div>';
    if(failed)note+='<div class="note warn">本次回款资料读取失败，以下为最近成功取得的资料。请稍后重试。</div>';
    var repay=card('回款进度','回款进度','',note+repayFacts+records);
    if(scope==='M2')repay=m2Repayment(a,ccy,rv,view);
    return group('核心信息','债权人与债务人',receivable+order+delivery+invoice+repay);
  }

  function supplement(a){
    var supplier=card('与上游供应商','上游供应商','',a.sparse?empty('暂无采购合同 / 订单信息'):
      facts([['采购合同 / 订单编号',mono('PC-DEMO-'+a.no)],['供应商名称',upstream('Demo Auto Manufacturing Co.')],
        ['供应商英文名称',missing()],['采购金额',money('46,500.00','USD')],
        ['采购合同 / 订单文件',fileRef('PC-DEMO-'+a.no+'.pdf')]])+
      sec(subHead('采购发票')+table(['采购发票编号','#金额','发票文件'],[
        [mono('PI-DEMO-'+a.no),money('46,500.00','USD'),fileRef('PI-DEMO-'+a.no+'.pdf')]
      ])));
    var buyers=card('债务人与其下游客户','债务人下游客户','',a.rich?table(['下游客户名称','下游客户英文名称','销售合同 / 订单编号','#订单金额','销售合同 / 订单文件'],
      DEBTOR_BUYERS.map(function(x){return [upstream(x.name),x.en?upstream(x.en):missing(),mono(x.so),money(x.amt,'USD'),fileRef(x.so+'.pdf')];})):
      empty('暂无债务人下游客户交易信息'));
    return group('补充信息','贸易核查摘要',supplier+buyers);
  }

  function body(id, view, scope, fetchState){
    var a = ASSETS[id], ccy = a.ccy||'USD';
    var freshness=scope==='M2'?'<div class="detail-group-h" data-asset-freshness><span class="sub">资产资料最近成功获取时间 '+eventTime('2026-10-30T06:30:00Z')+'</span></div>':'';
    if(scope==='M2'&&fetchState==='failed')freshness='<div class="note warn" role="status">本次资产资料读取失败，以下为最近成功取得的资料。 '+retryRead()+'</div>'+freshness;
    return freshness+core(id, a, ccy, view, scope) + supplement(a);
  }

  TP.fillAssetDetail = function(options){
    if(options&&options.scope==='M2')TP.addCopy({
      '资产资料最近成功获取时间':'Asset data last successfully retrieved',
      '源端已收款比率':'Source repayment ratio','源端已收金额（USD 参考）':'Source received amount (USD reference)',
      '源端待收金额（USD 参考）':'Source outstanding amount (USD reference)',
      '暂时无法计算':'Cannot currently be calculated','含暂计':'Includes provisional credit',
      '本笔主发票回款':'Receipts for this main invoice','支付／本笔计入金额':'Payment / credit to this receivable',
      '支付原币金额':'Payment in original currency','本笔原币计入额':'Credit to this receivable in original currency',
      '汇率生效时间':'Exchange rate effective at','最终':'Final',
      '回款记录尚未取得':'Repayment records have not been obtained',
      '本次资产资料读取失败，以下为最近成功取得的资料。':'Asset retrieval failed. The last successfully retrieved data is shown below.',
      '演示数据，不执行真实重试。':'Demo data: no retrieval request is sent.',
      '航程状态':'Voyage status','到港日期':'Arrival date','预计到港日期':'Estimated arrival date',
      '跟踪数据更新时间':'Tracking data updated','在途':'In transit','未到港':'Not arrived',
      '无航程跟踪数据':'No voyage tracking data'
    });
    document.querySelectorAll('[data-asset-detail]').forEach(function(el){ el.innerHTML = body(el.dataset.assetDetail, el.dataset.repaymentView||el.dataset.assetDetailState, options&&options.scope, el.dataset.assetFetch); });
    // Summary and embedded asset-reference screens share the same fiat identity.
    document.querySelectorAll('.asset-sum .amount-lg').forEach(function(el){
      var ccy=el.querySelector('.ccy');
      if(ccy && !el.querySelector('.asset-icon,[data-asset]'))el.insertAdjacentHTML('afterbegin',TP.assetIcon(ccy.textContent.trim()));
    });
    initDetailNavigation();
  };

  function initDetailNavigation(){
    document.querySelectorAll('[data-screen]').forEach(function(screen){
      if(!screen.hasAttribute('data-detail-layout') && !screen.querySelector('.asset-sum') && screen.id.indexOf('e-detail')!==0)return;
      var content=screen.querySelector('.content-in');
      if(content.querySelector('[data-detail-nav]'))return;
      // data-detail-layout: every card is a section unless marked data-detail-summary (an asset summary may sit inside a section card).
      var layout=screen.hasAttribute('data-detail-layout');
      var overview=content.querySelector(layout?':scope > .card[data-detail-summary]':':scope > .card:has(.asset-sum), :scope > .card[data-detail-summary]');
      var sections=Array.from(content.querySelectorAll(':scope > .card, :scope > .asset-detail > .card, :scope > .asset-detail > .detail-group > .card')).filter(function(section){return section!==overview;});
      var nav=document.createElement('nav'), lastGroup=null;
      nav.className='detail-nav';nav.dataset.detailNav='';nav.setAttribute('aria-label','详情信息导航');
      sections.forEach(function(section,index){
        var heading=section.querySelector('.card-head :is(h2,h3)');
        var label=section.dataset.navLabel || (heading ? heading.textContent : (screen.id==='e-detail'?'企业信息':'资产概览'));
        // Extra space separates related records, core and supplementary groups.
        var group=section.closest('.detail-group');
        if(index>0 && group!==lastGroup){var sep=document.createElement('span');sep.className='detail-nav-sep';sep.setAttribute('aria-hidden','true');nav.appendChild(sep);}
        lastGroup=group;
        section.id=screen.id+'-section-'+index;
        section.dataset.detailSection='';section.tabIndex=-1;
        if(heading){heading.id=section.id+'-heading';section.setAttribute('aria-labelledby',heading.id);}
        else section.setAttribute('aria-label',label);
        section.querySelectorAll('.tablewrap[role="region"]').forEach(function(el){if(!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby')&&heading)el.setAttribute('aria-labelledby',heading.id);});
        var link=document.createElement('a');link.href='#'+section.id;link.textContent=label;
        link.dataset.detailTarget=section.id;
        if(index===0)link.setAttribute('aria-current','location');
        nav.appendChild(link);
      });
      if(overview)overview.after(nav);
      else if(layout && sections[0])sections[0].before(nav);
      else content.querySelector('.page-head').after(nav);
    });
  }

  // Navigation only: keep the screen route and business data unchanged.
  var selectedTarget=null, selectedY=null;
  TP.refreshDetailNav=function(){
    var nav=document.querySelector('[data-screen]:not([hidden]) [data-detail-nav]');
    if(!nav)return;
    var links=Array.from(nav.querySelectorAll('a')), active=links[0];
    var edge=nav.getBoundingClientRect().bottom+24;
    links.forEach(function(link){
      if(document.getElementById(link.dataset.detailTarget).getBoundingClientRect().top<=edge)active=link;
    });
    if(window.scrollY>0 && window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2)active=links[links.length-1];
    // Several sections can fit at the page bottom. Keep the clicked section
    // selected until the user scrolls away, without adding blank space.
    if(selectedTarget && Math.abs(window.scrollY-selectedY)<2 && links.indexOf(selectedTarget)!==-1)active=selectedTarget;
    else selectedTarget=null;
    links.forEach(function(link){
      if(link===active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  };
  document.addEventListener('click',function(event){
    var link=event.target.closest('[data-detail-target]');if(!link)return;
    event.preventDefault();
    var target=document.getElementById(link.dataset.detailTarget);
    // A file-batch destination exposes the existing files and receives keyboard focus.
    var batch=target.matches('.material-batch') ? target : null;
    if(batch)batch.open=true;
    // Keep the parent heading visible when entering the first card in a group.
    var group=target.closest('.detail-group');
    var position=group && group.querySelector('.card')===target ? group : target;
    position.scrollIntoView({block:'start',behavior:'instant'});
    (batch ? batch.querySelector('summary') : target).focus({preventScroll:true});
    selectedTarget=link;selectedY=window.scrollY;
    TP.refreshDetailNav();
  });
  var scrollPending=false;
  window.addEventListener('scroll',function(){
    if(scrollPending)return;scrollPending=true;
    requestAnimationFrame(function(){scrollPending=false;TP.refreshDetailNav();});
  },{passive:true});
  window.addEventListener('resize',TP.refreshDetailNav);

  TP.addCopy({
    '供应商英文名称':'Supplier English name','下游客户英文名称':'Customer English name',
    '企业名称':'Company name','企业英文名称':'Company English name',
    '核心信息':'Core information','补充信息':'Supplementary information',
    '债权人与债务人':'Creditor and debtor','债权人与上游供应商，债务人与其下游客户':'Creditor with upstream supplier; debtor with its customers',
    '应收账款与交易双方':'Receivable and parties','交易双方':'Parties','资产编号':'Asset ID','资产类型':'Asset type','应收账款':'Accounts receivable',
    '行业大类':'Industry','汽车贸易':'Automotive trade','原始资产价值':'Original asset value','查看完整值':'View full value','形成日期':'Origination date',
    '到期日':'Due date','确权日期':'Confirmation date','确权凭证':'Confirmation certificate','币种':'Currency','债权人':'Creditor','债务人':'Debtor','名称':'Name',
    '注册国家 / 地区':'Country / region of registration','企业登记标识':'Company registration ID',
    '中国香港':'Hong Kong, China','阿联酋':'United Arab Emirates','新加坡':'Singapore','沙特阿拉伯':'Saudi Arabia',
    '销售合同 / 订单':'Sales contract / order','销售订单':'Sales order','销售合同 / 订单编号':'Sales contract / order no.','销售合同 / 订单文件':'Sales contract / order file',
    '订单日期':'Order date','订单金额':'Order amount',
    '标的物明细':'Goods','2 项':'2 items','型号规格':'Model / specification','数量':'Quantity','唯一识别码':'Unique identifier',
    '货物交付':'Delivery','交付地点':'Delivery location','交付日期':'Delivery date','运输单据编号':'Transport document no.','运输单据':'Transport document','交付凭证':'Proof of delivery',
    '销售发票':'Sales invoices','销售发票编号':'Sales invoice no.','开具日期':'Issue date','金额':'Amount','发票文件':'Invoice file','1 张':'1 invoice','2 张':'2 invoices',
    '回款进度':'Repayment progress','债务人对本笔应收账款的回款':'Payments from the debtor against this receivable',
    '累计已回款':'Total repaid','未回款余额':'Outstanding balance','结清日期':'Settlement date',
    '回款记录':'Repayment records','1 条':'1 record','2 条':'2 records','回款日期':'Payment date','回款金额':'Payment amount','回款流水号':'Payment reference',
    '支付凭证编号':'Payment voucher no.','支付凭证':'Payment voucher','暂无回款记录':'No repayment records yet',
    '与上游供应商':'Upstream supplier','上游供应商':'Supplier','采购合同 / 订单':'Purchase contract / order','采购合同 / 订单编号':'Purchase contract / order no.',
    '采购合同 / 订单文件':'Purchase contract / order file','供应商名称':'Supplier','采购日期':'Purchase date','采购金额':'Purchase amount',
    '供应商发货':'Supplier shipment','发货日期':'Shipment date','发货记录':'Shipment record',
    '采购发票':'Purchase invoices','采购发票编号':'Purchase invoice no.',
    '向供应商付款':'Payments to supplier','付款日期':'Payment date','付款金额':'Payment amount','付款流水号':'Payment reference','付款凭证':'Payment voucher',
    '暂无采购合同 / 订单信息':'No purchase contract or order information','暂无发货记录':'No shipment record','暂无采购发票':'No purchase invoices','暂无付款记录':'No payment records',
    '债务人与其下游客户':'Debtor and its customers','债务人下游客户':'Debtor’s customers','2 笔交易 · 回款不计入本笔应收账款':'2 transactions · repayments do not count toward this receivable',
    '暂无债务人下游客户交易信息':'No transactions between the debtor and its customers',
    '上游未提供':'Not provided by upstream','未提供':'Not provided',
    '查看':'View','下载':'Download',/* 资产状态与通用列名：面客端、管理端共用 */
    '回款状态':'Repayment status','未到期':'Not due','暂时无法确认':'Unable to confirm',
    '确权状态':'Confirmation','结清状态':'Settlement','逾期状态':'Overdue status','发行状态':'Issuance status',
    '已确权':'Confirmed','已撤销确权':'Confirmation revoked','原始到期日':'Original due date','未结清':'Unsettled','已结清':'Settled','未逾期':'Not overdue','已逾期':'Overdue',
    '暂时无法获取':'Temporarily unavailable','可发行':'Available','发行申请中':'Application in progress','已驳回':'Rejected','已发行':'Issued',
    '确权 · 结清 · 逾期':'Confirm · Settle · Overdue','资产价值':'Asset value','操作':'Actions',
    '资产详情':'Asset details','关联记录':'Related records','申请明细':'Application records','发行申请':'Issuance application','申请状态':'Application status',
    '资产概览':'Overview','详情信息导航':'Detail sections',
    '返回列表':'Back to list','重试':'Retry','请稍后重试。':'Please try again later.','关闭':'Close','默认':'Default','读取失败':'Load failed',
    '待运营审核':'Pending operator review','铸造成功':'Minted','代币':'Token','应收账款 · 汽车贸易 · 时区':'Accounts receivable · Automotive trade · Time zone'
  });
})(window.TP=window.TP||{});
