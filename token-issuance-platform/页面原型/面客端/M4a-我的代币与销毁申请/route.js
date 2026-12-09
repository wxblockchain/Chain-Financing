/* M4a 我的代币与销毁申请 · 仓库联看路由。只登记本模块已有画面。 */
TP.registerModule({
  id:'clientTokens', end:'client', file:'我的代币与销毁申请.html',
  routes:{
    tokens:{certified:'t-list'},
    burn:{certified:'b-list'},
    tokenDemo001:{certified:'t-future'},
    // M2 资产详情 / M3a 申请详情前往对应代币详情（与我的代币列表“查看”同一画面）
    tokenDemo021:{certified:'t-ready'},
    tokenDemo022:{certified:'t-financed'},
    tokenDemo023:{certified:'t-active'},
    tokenDemo024:{certified:'t-burned'},
    tokenDemo025:{certified:'t-released'},
    tokenDemo026:{certified:'t-main-failed'},
    tokenDemo032:{certified:'t-ngn'},
    tokenDemo033:{certified:'t-cny'},
    // M7 NT-C11 机构追加了发行材料：DEMO-TOKEN-021 代币详情（含补充记录）
    tokenSupplement021:{certified:'t-ready~supplement'},
    // M7 消息前往原业务：销毁申请的当前画面
    burnApplication0031:{certified:'a-success'},
    burnApplication0019:{certified:'a-release-record'},
    burnApplication0018:{certified:'a-message'},
    burnApplication0024:{certified:'a-old-active'},
    burnApplication0021:{certified:'a-failed'}
  }
});
