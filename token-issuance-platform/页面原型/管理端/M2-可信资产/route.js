/* M2 可信资产（管理端）· 仓库联看路由。只登记本模块已有画面。
   variants：停用机构 / 已改邮箱示例沿用运营或机构的同一组画面。 */
TP.registerModule({
  id:'adminAssets', end:'admin', file:'可信资产.html',
  variants:['regoff', 'regnew', 'opsnew', 'regd'],
  routes:{
    "currentAsset-0102":{"ops": "o-issued", "opsnew": "o-issued", "reg": "r-issued", "regd": "r-issued", "regoff": "r-issued", "regnew": "r-issued"},
    "currentAsset-0131":{"ops": "o-applying", "opsnew": "o-applying", "reg": "r-detail", "regd": "r-detail", "regoff": "r-detail", "regnew": "r-detail"},
    "currentAsset-0201":{"ops": "o-current-0201", "opsnew": "o-current-0201", "reg": "r-current-0201", "regd": "r-current-0201", "regoff": "r-current-0201", "regnew": "r-current-0201"},
    "currentAsset-0202":{"ops": "o-current-0202", "opsnew": "o-current-0202", "reg": "r-current-0202", "regd": "r-current-0202", "regoff": "r-current-0202", "regnew": "r-current-0202"},
    "currentAsset-0203":{"ops": "o-current-0203", "opsnew": "o-current-0203", "reg": "r-current-0203", "regd": "r-current-0203", "regoff": "r-current-0203", "regnew": "r-current-0203"},
    "currentAsset-0204":{"ops": "o-current-0204", "opsnew": "o-current-0204", "reg": "r-current-0204", "regd": "r-current-0204", "regoff": "r-current-0204", "regnew": "r-current-0204"},
    "currentAsset-0205":{"ops": "o-current-0205", "opsnew": "o-current-0205", "reg": "r-current-0205", "regd": "r-current-0205", "regoff": "r-current-0205", "regnew": "r-current-0205"},
    "currentAsset-0206":{"ops": "o-current-0206", "opsnew": "o-current-0206", "reg": "r-current-0206", "regd": "r-current-0206", "regoff": "r-current-0206", "regnew": "r-current-0206"},
    "currentAsset-0208":{"ops": "o-current-0208", "opsnew": "o-current-0208", "reg": "r-current-0208", "regd": "r-current-0208", "regoff": "r-current-0208", "regnew": "r-current-0208"},
    "currentAsset-0211":{"ops": "o-current-0211", "opsnew": "o-current-0211", "reg": "r-current-0211", "regd": "r-current-0211", "regoff": "r-current-0211", "regnew": "r-current-0211"},
    "currentAsset-0301":{"ops": "o-current-0301", "opsnew": "o-current-0301", "reg": "r-current-0301", "regd": "r-current-0301", "regoff": "r-current-0301", "regnew": "r-current-0301"},
    // M3b IA-DEMO-0048 / IA-DEMO-0012 申请详情前往 RA-DEMO-0160（驳回后重新申请）
    "currentAsset-0160":{"ops": "o-reapplied", "opsnew": "o-reapplied"},
    "currentAsset-0302":{"ops": "o-current-0302", "opsnew": "o-current-0302", "reg": "r-current-0302", "regd": "r-current-0302", "regoff": "r-current-0302", "regnew": "r-current-0302"},

    assets:{ops:'o-list', opsnew:'o-list', reg:'r-list', regoff:'r-list', regnew:'r-list'},
    ents:{ops:'e-list', opsnew:'e-list'},
    reviewAsset:{ops:'o-applying', opsnew:'o-applying', reg:'r-detail', regoff:'r-detail', regnew:'r-detail'},
    reviewCompany:{ops:'e-detail', opsnew:'e-detail'},
    burnAsset001:{ops:'o-issued', opsnew:'o-issued'}
  }
});
