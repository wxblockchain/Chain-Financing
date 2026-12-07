/* ==========================================================================
   registry.portal.js — 借贷平台 · 面客端页面登记表与导航
   面客端与运营端是两个部署单元，各自加载自己这一张登记表，不互相覆盖。
   layout: site（官网层整幅）/ portal（顶栏工作区）/ focus（居中卡片）。
   流程页与详情页由各业务模块在自己的文件里追加登记，不在本文件预先占位。
   ========================================================================== */
(function (CF) {
  CF.PAGES = CF.PAGES || {};
  CF.ENTRY = CF.ENTRY || {};
  CF.NAV = CF.NAV || {};

  var pages = {
    /* WS-432: public homepage requested again; existing /assets entry stays valid. */
    "P-HOME-01": { layout: "site", navKey: "navHome", route: "/home" },
    /* 资产广场（已上架代币只读域）。编号取 PRD《资产广场 · 已上架代币只读域》的
       面客子段 P-F-AM-01；模块字母 AM = Asset Marketplace。
       只有列表页进顶栏导航，代币详情页 P-F-AM-02 由该模块在自己的文件里追加登记。 */
    "P-F-AM-01": { layout: "portal", navKey: "navAssets", route: "/assets" },

    /* 借贷广场。未登录访客可浏览，信息不隐藏，动作需登录。 */
    "P-LS-01": { layout: "portal", navKey: "navPlaza", route: "/marketplace" },

    /* WS-738：Docs（借贷流程、平台特点、存证校验、使用须知），由首页模块渲染。 */
    "P-DOCS-01": { layout: "portal", navKey: "navDocs", route: "/docs" },

    /* 我的控制台。登录后的个人数据聚合页。 */
    "P-MC-01": { layout: "portal", navKey: "navConsole", route: "/console", auth: true },
    "P-F-MC-01": { layout: "portal", crumbKey: "navNotifications", route: "/notifications", auth: true, retainList: true },
    "P-F-MC-02": { layout: "portal", crumbKey: "navNotification", parent: "P-F-MC-01", route: "/notification", auth: true, retainList: true }
  };

  for (var id in pages) {
    var p = pages[id];
    CF.PAGES[id] = { end: "asset", layout: p.layout, navKey: p.navKey, crumbKey: p.crumbKey, parent: p.parent, retainList: p.retainList, auth: !!p.auth };
    CF.ENTRY[id] = p.route;
  }

  /* 首页只由左侧品牌图标进入，不占主导航；首页 HTML 自带 /home 入口。
     用户信息与企业／机构信息挂账号下拉，不占主导航位；
     流程页与详情页由列表或深链带出，同样不占导航位。 */
  CF.NAV.asset = ["P-F-AM-01", "P-LS-01", "P-DOCS-01", "P-MC-01"];
})(window.CF = window.CF || {});
