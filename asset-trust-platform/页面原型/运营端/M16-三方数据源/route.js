/* M16 三方数据源 · 仓库联看路由。只登记本模块已有画面。
   sources：运营端“风控 / 三方数据源”菜单；trackRecord:<提单号>：M12“航程与到港”的跟踪状态入口，落在选中该提单的三方数据源页面；
   track:<提单号> 为早期登记的同义入口，保留可用。 */
(function(){
  var sel = {'BL-DEMO-5530':'ds-list', 'BL-DEMO-5520':'ds-5520', 'BL-DEMO-5501':'ds-5501', 'BL-DEMO-5620':'ds-5620', 'BL-DEMO-5590':'ds-missing'};
  var routes = {sources:{ops:'ds-list'}};
  Object.keys(sel).forEach(function(no){ routes['trackRecord:'+no] = routes['track:'+no] = {ops:sel[no]}; });
  TP.registerModule({id:'opsSources', end:'ops', file:'三方数据源.html', routes:routes});
})();
