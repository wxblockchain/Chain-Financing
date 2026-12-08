/* M16 三方数据源 · 仓库联看路由。只登记本模块已有画面。
   sources：运营端“风控 / 三方数据源”菜单；trackRecord:<提单号>：M12“航程与到港”的跟踪状态入口；
   track:<提单号> 保留上游原型路由，两者落在同一既有详情画面。 */
TP.registerModule({
  id:'opsSources', end:'ops', file:'三方数据源.html',
  routes:{
    sources:{ops:'ds-list'},
    'trackRecord:BL-DEMO-5530':{ops:'ds-d-5530'},
    'trackRecord:BL-DEMO-5520':{ops:'ds-d-5520'},
    'trackRecord:BL-DEMO-5501':{ops:'ds-d-5501'},
    'trackRecord:BL-DEMO-5620':{ops:'ds-d-5620'},
    'track:BL-DEMO-5530':{ops:'ds-d-5530'},
    'track:BL-DEMO-5520':{ops:'ds-d-5520'},
    'track:BL-DEMO-5501':{ops:'ds-d-5501'},
    'track:BL-DEMO-5620':{ops:'ds-d-5620'}
  }
});
