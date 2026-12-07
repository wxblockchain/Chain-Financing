/* M11 · 列表与按币种对的业务目标；通知打开时显示当前状态。 */
TP.registerModule({
  id:'opsFx', end:'ops', file:'汇率管理.html',
  routes:{fx:{ops:'fx-home'},'fx-ngn':{ops:'fx-ngn'},'fx-cny':{ops:'fx-cny'}}
});
