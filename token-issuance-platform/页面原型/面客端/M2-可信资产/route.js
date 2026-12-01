/* M2 可信资产（企业端）· 仓库联看路由。只登记本模块已有画面。 */
TP.registerModule({
  id:'clientAssets', end:'client', file:'可信资产.html',
  routes:{
    "currentAsset-0102":{"certified": "d-issued"},
    "currentAsset-0131":{"certified": "d-applying"},
    "currentAsset-0201":{"certified": "d-current-0201"},
    "currentAsset-0202":{"certified": "d-current-0202"},
    "currentAsset-0203":{"certified": "d-current-0203"},
    "currentAsset-0204":{"certified": "d-current-0204"},
    "currentAsset-0205":{"certified": "d-current-0205"},
    "currentAsset-0206":{"certified": "d-current-0206"},
    "currentAsset-0208":{"certified": "d-current-0208"},
    "currentAsset-0211":{"certified": "d-current-0211"},
    "currentAsset-0301":{"certified": "d-current-0301"},
    "currentAsset-0302":{"certified": "d-current-0302"},

    assets:{certified:'list'},
    assetToken001:{certified:'d-issued'}
  }
});
