/* M3a 代币发行（企业端）· 仓库联看路由。只登记本模块已有画面。 */
TP.registerModule({
  id:'clientIssuance', end:'client', file:'代币发行.html',
  routes:{
    issue:{certified:'list'},
    issueFromAsset:{certified:'info-from-asset'},
    apply0140:{certified:'info-none-cny'},
    assetApplication0131:{certified:'detail-ops'},
    assetApplication0097:{certified:'detail-denied'},
    assetApplication0102:{certified:'detail-minted'},
    // 非 USD 铸造成功的 IA-DEMO-0301（NGN，DEMO-TOKEN-032）
    assetApplication0301:{certified:'detail-minted-ngn'},
    assetApplication0027:{certified:'detail-progress'},
    // M7 消息前往原业务：运营驳回的 IA-DEMO-0012
    assetApplication0160:{certified:'detail-ops-rejected'},
    // 驳回后同一资产重新发起的 IA-DEMO-0048
    assetApplication0048:{certified:'detail-reapplied'}
  }
});
