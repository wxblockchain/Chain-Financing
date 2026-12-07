/* One ordered dependency list for every customer entry and the offline exporter. */
(function () {
  const resources = {
    "styles": ["tokens.css", "base.css", "../面客端/04-借贷广场/借贷广场.css", "../面客端/03-资产广场/资产广场.css", "../面客端/04-借贷广场/还款计划与确认.css", "../面客端/05-我的控制台/我的控制台.css", "../面客端/01-登录与账户体系/登录与账户体系.css", "../面客端/02-企业账户/企业账户.css", "market.css", "../面客端/00-首页/首页.css", "vena/vena.css", "../面客端/00-首页/首页-vena.css", "../面客端/03-资产广场/资产广场-vena.css", "../面客端/04-借贷广场/借贷广场-vena.css", "../面客端/05-我的控制台/我的控制台-vena.css", "../面客端/02-企业账户/企业账户-vena.css", "../面客端/01-登录与账户体系/登录与账户体系-vena.css", "../面客端/06-消息中心/消息中心-vena.css"],
    "scripts": ["registry.portal.js", "shell.js", "vena/vena.js", "asset-icons.js", "market.js", "file-row.js", "puzzle.js", "portal-init.js", "../面客端/03-资产广场/演示数据.js", "../面客端/04-借贷广场/演示数据.js", "../面客端/02-企业账户/演示数据.js", "../面客端/03-资产广场/项目演示接入.js", "../面客端/03-资产广场/资产广场.js", "../面客端/04-借贷广场/授信报价.js", "../面客端/04-借贷广场/借贷广场.js", "../面客端/05-我的控制台/控制台演示接入.js", "../面客端/05-我的控制台/我的控制台.js", "../面客端/04-借贷广场/还款计划与确认.js", "../面客端/02-企业账户/企业账户.js", "../面客端/01-登录与账户体系/资金方账户.js", "../面客端/01-登录与账户体系/登录与账户体系.js", "../面客端/00-首页/首页演示数据.js", "../面客端/00-首页/首页.js", "../面客端/06-消息中心/演示数据.js", "../面客端/06-消息中心/消息中心.js", "portal-connect.js"]
  };
  const base = document.currentScript.src;
  document.write(resources.styles.map(file => '<link rel="stylesheet" href="' + new URL(file, base).href + '">').join('') +
    resources.scripts.map(file => '<script src="' + new URL(file, base).href + '"><\/script>').join(''));
})();
