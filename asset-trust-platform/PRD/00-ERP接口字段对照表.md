# 资产可信平台 · PRD 字段 × ERP 接口对照表（ERP 接口 V1.8）

供研发对接使用：每个 PRD 字段取自 ERP 哪个接口的哪个字段、平台怎样计算。PRD 只定义业务规则，本表不改变 PRD；两者不一致时以 PRD 为准，并在对应模块的 issue 中反馈。

- **ERP 接口**：《Carloha Car Cloud 资产可信化平台业务接口文档》V1.8（2026-12-02，客户本次提供的 37 页 PDF）及 2026-11-30 提供的《附件列表及附件下载接口文档》（本次未提供新版）；保单号与清关集装箱来源按 2026-12-02 用户补充说明：INS 的 billno 即保单号，清关集装箱号使用 CC.cntrs[].cntrno，顶层 cntrno 将从接口表删除。
- **PRD**：`cly-v6.0.0` 分支 `asset-trust-platform/PRD/` 现行版本，含 2026-11-30 用户确认的修改；字段名按[字段命名与术语对照表](00-字段命名与术语对照表.md)（内销 → 主合同、主发票，内采单价 → 主发票单价）。本次仅更新接口字段映射；2026-11-30 已确认的业务口径继续有效，备注中的“11-30 新增”表示该次确认的规则。
- **规模**：共 535 行。✅ 有值 483，🔷 平台生成 43，🌐 外部数据 9，⚠️ 待确认 0，❌ 无值 0。保单号取 INS.billno；清关集装箱号取 CC.cntrs[].cntrno。

## 1. 阅读说明

| 列 | 含义 |
| --- | --- |
| 区块 | 字段所在的页面、分区或 PRD 功能编号 |
| 取值方式 | **ERP 直取**：接口字段原值；**平台计算**：由接口字段计算、匹配或折算；**平台生成**：平台自身产生，不需要接口；**外部数据**：航运跟踪等非 ERP 来源 |
| 接口 | 接口简称，见第 2 节；`平台·Mx` 表示取自平台模块 |
| ERP 字段 | `简称.字段`；子表字段写作 `PI.vehicles.amount` |
| 状态 | ✅ 有值、🔷 平台生成、🌐 外部数据、⚠️ 待确认（接口有字段但口径待确认）、❌ 无值（接口没有对应字段） |

## 2. 接口清单

所有业务接口都是 POST 分页查询，入参 `modifytimefrom`、`modifytimeto`、`pageSize`、`pageNo`，按修改时间增量拉取。地址前缀 `https://kingdee-ierp.carloha-cn.cn/ierp/kapi/v2/ae30/`。

| 简称 | 接口 | 路径 | 在 PRD 中对应 |
| --- | --- | --- | --- |
| PO | 新车采购订单 | `vm/vm_purchaseorder/vpoquerylist` | 外采合同、外采合同车辆与单价、车辆属性（品牌、车型、颜色）、外采交货日期（vehicles.deliverydate） |
| DO | 新车内销订单 | `abd/abd_custbill06/visquerylist` | 主合同、主合同车辆与主合同单价（vehicles.amount）、价格条款（incoterms）、付款条件（paycondition） |
| PI | 新车采购／内销形式发票 | `abd/abd_custbill03/vppiquerylist` | 主发票（srcbillid 指向 DO，一张主发票即一笔应收账款）、外采发票（srcbillid 指向 PO）、账期 |
| PAY | 新车采购／内销付款 | `abd/abd_custbill04/vppquerylist` | 主发票收款（pi_id 指向主发票，即应收账款回款）、外采付款（pi_id 指向外采发票） |
| SO | 新车销售订单（零售） | `vm/vm_saleorder/vsoquerylist` | 外销合同（零售） |
| WO | 新车批售订单 | `vm/vm_wholesaleorder/vgoquerylist` | 外销合同（批售） |
| REC | 新车销售收款单 | `afm/afm_recbill/vsorquerylist` | 外销收款（sourcebillid 指向 SO／WO） |
| BL | 新车采购提单 | `abd/abd_custbill05/vpblquerylist` | 提单、装船日期、集装箱、提单车辆、发货方、收货方 |
| CC | 新车采购清关单 | `abd/abd_custbill08/vpcquerylist` | 清关单、清关车辆、进口方、出口方、集装箱号（cntrs[].cntrno） |
| INS | 新车采购保单 | `abd/abd_custbill07/vpiquerylist` | 保单号（billno）、保险金额、关联提单（bls.bl_id） |
| IM | 整车出入库明细 | `vm/inventoryMovement/query` | 出入库记录、外销出库（biztype＝H）、在库情况 |
| ATT | 附件列表／附件下载 | `abd/attachmentPanel/list、abd/attachmentPanel/download` | 各单据附件：按 entityNumber＋businessId 查列表，再按 attachmentId 下载；单文件最大 50 MiB |
| EXT | 外部航运跟踪（非 ERP；三方数据源 M16 接入的 Traqo 航运跟踪，每 5 天更新） | `—` | 到港日期、航程状态、航程跟踪；M16 的跟踪状态、跟踪额度与跟踪数据；只有 M16 跟踪状态为跟踪中、已结束的提单有跟踪数据 |
| 平台·Mx | 平台模块 | `—` | M2 企业关联、M7a／M7b 申请、M8 预警、M9 审核与上链、M11 汇率、M14 收付记录等 |

附件接口的 entityNumber：`vm_purchaseorder`（PO）、`abd_custbill06`（DO；附件文档写作“新车采购合同”，已确认是同一对象）、`abd_custbill03`（PI）、`abd_custbill04`（PAY）、`vm_saleorder`（SO）、`vm_wholesaleorder`（WO）、`afm_recbill`（REC）、`abd_custbill05`（BL）、`abd_custbill08`（CC）、`abd_custbill07`（INS）。整车出入库没有附件。附件只按所属单据区分，不再细分类别。

## 3. 通用取值规则

- **只采信已审核单据**：各接口审核人 `auditor_id` 有值即视为审核通过；`auditor_id` 变为空（反审核）时从平台移除。
- **主发票与外采发票**：PI 中 `srcbillid` 指向 DO 的是主发票，指向 PO 的是外采发票。
- **主发票收款与外采付款**：PAY 中 `pi_id` 指向主发票的是主发票收款（应收账款回款），指向外采发票的是外采付款。
- **外销收款**：REC 的 `sourcebillid` 指向 SO 或 WO 的订单，按此归到外销合同；每行 `entry[]` 有各自的收款日期、实收金额和交易流水号。
- **企业对应**：主发票（PI）的 `seller_id`、`buyer_id` 是稳定的 ERP 企业主数据 ID，按 M2 关联到平台企业，得出债权人、债务人；M2 关联 ERP 企业的候选只取主发票的卖方、买方。提单、清关单的发货方、收货方、进口方、出口方按 ID 与主发票卖方、买方匹配；外销收款的付款方、保单的被保险人和投保人按名称比对。
- **金额**：主发票、外采发票金额只取 PI 的 `totalamount`，不论有无折扣。币种取各接口的 `currency_number`（SO／WO 为 `deal_currency_number`）。
- **账期**：取 PI 的 `paymentterms`（整数天）。应收账款到期日＝平台计算的起算日＋账期；PI 的 `paymentstartdate`、`paymentduedate` 只作 ERP 原值对照。
- **删除**：不考虑 ERP 物理删除的情况，单据只经反审核（`auditor_id` 变为空）移出平台。
- **收付与单据**：收款单（REC）的每行 `entry` 作为一笔收付记录。一条付款（PAY）只对应一张发票，一张收款单（REC）只对应一份订单；一张发票可有多次付款，一份订单可有多笔收款。收付按全额计入所对应的单据。
- **合同条款**：主合同不展示账期，展示价格条款（DO `incoterms`）和付款条件（DO `paycondition`）；外采合同、外销合同的接口没有这两项。
- **编号与 ID**：各单据之间按关联 ID 匹配，ID 唯一；外销合同号唯一。批售订单（WO）的 `deal_price` 为单车价，外销合同金额＝Σ（deal_price × 该行 VIN 数）。
- **美元折算**：原币金额按 M11 汇率折算，USD 取原值，NGN、CNY 分别按 USD/NGN、USD/CNY 折算；其他币种为“无法折算”，页面展示“-”。逐笔收付的美元值取 M14 按收付日期确定的值。
- **展示遮盖**：外采供应商、外销客户名称按 M4 规则遮盖（首末词完整、中间词保留首字母）；收付账号只显示后 4 位。遮盖只影响页面展示，比对、计数仍按原值。
- **保单来源**：关联提单取 INS 的 `bls[].bl_id`，以 BL.id 对应提单；保险金额仍取 `sum_insured` 及 `currency_number`。保单号取 INS 的 `billno`（2026-12-02 已确认其业务含义即保单号）；V1.8 删除 `policy_no` 后统一使用 billno，保单本身仍以 INS.id 识别。
- **清关集装箱来源**：清关单集装箱号统一取 CC 的 `cntrs[].cntrno`；用于清关单展示及按集装箱号查找。明细未提供时按现行 PRD 缺失值规则展示，不回退顶层 `cntrno`；客户已确认顶层字段将从接口表删除。车辆关联仍按 VIN，不按集装箱号对应车辆。
- **车辆关联**：各接口的 VIN（`vin`、`vehicle_vin`）按忽略大小写和空白的规则统一后关联，规则见 M5。

## 4. 字段对照

### M2 运营登录与企业管理（7 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 关联 ERP 企业 F-EN-10·候选项 | ERP 名称 | ERP 直取 | PI | PI.seller_name、buyer_name | 取已采信主发票中的主合同卖方、买方名称，按 ERP 原值展示；名称为空不可选 | ✅ 有值 | — |
| 关联 ERP 企业 F-EN-10·候选项 | ERP 企业标识 | ERP 直取 | PI | PI.seller_id、buyer_id | 识别 ERP 企业只看此标识；按标识去重，已关联平台企业的不列入候选 | ✅ 有值 | 已确认（20261124）：seller_id／buyer_id 是稳定的 ERP 企业主数据 ID |
| 关联 ERP 企业 F-EN-10·候选项 | 候选范围 | ERP 直取 | PI | PI.seller_id／seller_name、buyer_id／buyer_name（srcbillid 指向 DO 的主发票） | 只取已采信主发票的卖方、买方；其他单据的交易主体不进入候选 | ✅ 有值 | 已确认（11-30）：只取主发票 |
| 关联 ERP 企业 F-EN-10·候选项 | 名称一致比对 | 平台计算 | PI＋平台·M2 | ERP 名称（PI.seller_name、buyer_name） | ERP 名称与企业名称或英文名称任一相同即一致；不分大小写、空白归一；不一致提示后改为 ERP 名称 | ✅ 有值 | — |
| 关联 ERP 企业 F-EN-10·候选项 | 涉及应收账款笔数（主合同卖方／主合同买方） | 平台计算 | PI | PI.seller_id；PI.buyer_id（PI.srcbillid＝DO.id 的主发票） | 按 M3 口径分别统计该 ERP 企业作为主合同卖方、主合同买方的应收账款笔数 | ✅ 有值 | — |
| 企业列表 F-EN-01／企业详情 F-EN-03 | 关联 ERP 企业（ERP 名称、ERP 企业标识） | ERP 直取 | PI | seller_id／buyer_id；seller_name／buyer_name | 企业列表展示 ERP 名称，企业详情展示 ERP 名称与 ERP 企业标识；未关联展示“未关联”；可按 ERP 名称或标识查找 | ✅ 有值 | 已确认（2026-12-09）：同一 ERP 企业标识在各单据上的名称相同且不变 |
| 企业列表 F-EN-01／企业详情 F-EN-03 | 关联时间、关联人 | 平台生成 | 平台 | — | 运营保存关联时由平台记录，并记入企业操作记录 | 🔷 平台生成 | — |

### M3 应收账款（70 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 列表 F-M3-02／概要 6.2 | 应收账款编号 | 平台生成 | PI | PI.seller_id＋PI.billno（识别键）；PI.id | 每张已审核主发票（srcbillid 指向 DO）按主合同卖方＋主发票号识别，首次取得时生成，一一对应不变 | 🔷 平台生成 | 识别键明确为卖方＋主发票号；外采发票不形成应收账款 |
| 列表 F-M3-02／概要 6.2 | 债权人 | 平台计算 | PI＋平台·M2 | PI.seller_id；PI.seller_name | seller_id 按 M2 关联取平台企业名称；未关联时展示 seller_name，并标“未对应平台企业” | ✅ 有值 | — |
| 列表 F-M3-02／概要 6.2 | 债务人 | 平台计算 | PI＋平台·M2 | PI.buyer_id；PI.buyer_name | buyer_id 按 M2 关联取平台企业名称；未关联时展示 buyer_name，并标“未对应平台企业” | ✅ 有值 | — |
| 列表 F-M3-02／概要 6.2 | 应收账款金额 | ERP 直取 | PI | PI.totalamount；PI.currency_number | 主发票原币金额＋币种代码，不折算；totalamount 为最终金额 | ✅ 有值 | 11-30 新增：两端都按原币展示 |
| 列表 F-M3-02／概要 6.2／F-M3-04 | 应收账款到期日 | 平台计算 | PI＋BL | 应收账款起算日；PI.paymentterms | 应收账款起算日＋账期（日历日）；起算日未确定或无账期为“未确定”；标出临近到期（0—7 天） | ✅ 有值 | — |
| 列表 F-M3-02／概要 6.2 | 剩余天数 | 平台计算 | 平台·M3 | — | 未到期“剩余 N 天”＝到期日−今天（UTC+1）；已到期“已到期 N 天”；标出临近到期（0—7 天）；到期日未确定为“-” | ✅ 有值 | — |
| 列表 F-M3-02／概要 6.2／F-M3-04 | 到期状态 | 平台计算 | 平台·M3 | — | 到期日未确定／未到期（今天 UTC+1 ≤ 到期日）／已到期 | ✅ 有值 | — |
| 列表 F-M3-02 | 预警 | 平台生成 | 平台·M8 | — | M8 未处理关联预警条数（“N 条”，可进 M8）或“无”；同口径供“预警（有／无）”筛选 | 🔷 平台生成 | 由“预警／预警信息”改名 |
| 概要 6.2／F-M3-04 | 应收账款起算日 | 平台计算 | PI＋BL | PI.vehicles.vin；BL.vehicles.vin；BL.shipment_date | 每车取初始提单（含该 VIN、装船日期最早的已审核 BL）的装船日期，全部车中取最晚；缺车为“未确定（尚有 N 辆车未装船）” | ✅ 有值 | — |
| 概要 6.2／F-M3-04 | 账期 | ERP 直取 | PI | PI.paymentterms | 主发票账款天数（Long，天），按原值展示 | ✅ 有值 | — |
| 概要 6.2（F-M3-03） | 已收款金额（美元） | 平台计算 | PAY＋PI＋平台·M11 | PAY.pi_id；PAY.amount；PAY.currency_number；PAY.bizdate | pi_id＝本主发票的已审核 PAY 逐条计入原币（异币按收付日期汇率），合计按本页汇率折美元；无回款 0.00 USD | ✅ 有值 | 11-30 新增：以 USD 展示；PAY 只有单个 pi_id，无分配金额字段（见 notes） |
| 概要 6.2（F-M3-03） | 待收款金额（美元） | 平台计算 | PI＋PAY＋平台·M11 | — | 应收账款金额（美元）− 已收款金额（美元），小于 0 取 0.00 USD；容差内已收清时注明 | ✅ 有值 | 11-30 新增：以 USD 展示 |
| 概要 6.2／回款状态 8.2（F-M3-05） | 回款状态 | 平台计算 | PAY＋PI | — | 无回款＝未收款；已收款比率≥99.00%＝已收清；其余（含无法计算）＝部分收款；按原币判定 | ✅ 有值 | 收清容差 1%；可按回款状态筛选 |
| 概要 6.2（F-M3-14） | 关联预警 | 平台生成 | 平台·M8 | — | 未处理 N 条（可进 M8）、已处理 M 条；无任何关联预警为“无” | 🔷 平台生成 | 由“关联风控预警”改名 |
| 概要 6.2（F-M3-10） | 确权申请结果 | 平台生成 | 平台·M7a | — | 最近一笔申请的申请状态＋申请编号；驳回、关闭附原因；无申请为“未申请” | 🔷 平台生成 | 替代 V1.6 列表“申请状态” |
| 概要 6.2（F-M3-15） | 资料校验 | 平台计算 | PI＋DO＋ATT | PI.bizdate、paymentterms、totalamount、currency_number、vehicles.vin／amount；DO.contract_date、contact_price、currency_number；ATT | 按 F-M3-15 校验项判缺失／无效，结果为通过／不通过（列问题项）／暂无法判断 | ✅ 有值 | 新增；主合同付款条件、账期不是校验项 |
| 进度与核对 9.1（F-M3-11） | 应收账款金额（美元） | 平台计算 | PI＋平台·M11 | PI.totalamount；PI.currency_number | USD 取原值；NGN、CNY ÷ 本页 M11 对应币种对的当前汇率；无汇率或其他币种为“无法折算” | ✅ 有值 | 11-30 新增：只用于核验 |
| 进度与核对 9.1（F-M3-11） | 所用汇率 | 平台生成 | 平台·M11 | — | 本页取一次 M11 当前汇率，展示“1 USD = R NGN”或“1 USD = R CNY”及生效时间；原币为 USD 时不展示 | 🔷 平台生成 | 新增 |
| 进度与核对·资产健康度 F-M3-11 | 已收款比率 | 平台计算 | PAY＋PI＋平台·M11 | PAY.amount；PI.totalamount | 回款计入金额合计（原币）÷ PI.totalamount；向下截取两位；同时给出已收款（美元）／应收账款（美元） | ✅ 有值 | — |
| 进度与核对·资产健康度 F-M3-11 | 终端销售进度 | 平台计算 | PI＋IM＋平台·M5 | PI.vehicles.vin；IM.vehicles.vin；IM.biztype（H 销售出库／I 销售退库）；IM.bizdate | M5 当前物流节点为“已外销出库”的车辆数 ÷ 本发票车辆数；退库后不计，多次出库计 1 辆 | ✅ 有值 | 判定改为按 M5 当前节点（V1.6 按是否有出库记录） |
| 进度与核对·资产健康度 F-M3-11 | 终端回款金额（美元） | 平台计算 | REC＋SO＋WO＋PI＋平台·M11 | REC.sourcebillid；REC.entry.amountreceived；REC.currency_number；SO.vehicle_vin；WO.vehicles.vins.vehicle_vin、deal_price | 每车当前有效外销合同去重：零售计全部收款；批售×本发票车辆外销单价合计÷合同金额 | ✅ 有值 | 已确认（11-30）：WO deal_price 为单车价 |
| 进度与核对·资产健康度 F-M3-11 | 终端回款进度 | 平台计算 | REC＋SO＋WO＋PI＋平台·M11 | 见终端回款金额（美元） | 终端回款金额（美元）÷ 应收账款金额（美元）；有分摊时注明“含 N 份批售合同按外销单价比例分摊” | ✅ 有值 | 批售分摊依赖 WO.deal_price 口径 |
| 进度与核对·资产健康度 F-M3-11 | 应收账款保险金额（美元） | 平台计算 | INS＋BL＋PI＋平台·M11 | INS.sum_insured；INS.currency_number；INS.bls.bl_id；BL.vehicles.vin；PI.vehicles.amount | 本发票各车车辆保险金额（美元，按 M13 F-M13-05）合计；无保单按 0 | ✅ 有值 | — |
| 进度与核对·资产健康度 F-M3-11 | 保险覆盖率 | 平台计算 | INS＋BL＋PI＋平台·M11 | 见应收账款保险金额（美元） | 应收账款保险金额（美元）÷ 应收账款金额（美元）；任一车在多张保单时“无法计算”并注明 N 辆 | ✅ 有值 | — |
| 基础交易·主发票 10.1（F-M3-12） | 主发票号 | ERP 直取 | PI | PI.billno | 本笔对应的已审核主发票（srcbillid 指向 DO） | ✅ 有值 | — |
| 基础交易·主发票 10.1（F-M3-12） | 主发票日期 | ERP 直取 | PI | PI.bizdate | 发票日期，原样展示 | ✅ 有值 | — |
| 基础交易·主发票 10.1（F-M3-12） | 主发票金额 | ERP 直取 | PI | PI.totalamount；PI.currency_number | 原币金额＋币种，即应收账款金额 | ✅ 有值 | 由“主发票金额及币种”改名 |
| 基础交易·主发票 10.1（F-M3-12） | 主发票金额（美元） | 平台计算 | PI＋平台·M11 | PI.totalamount；PI.currency_number | USD 取原值；NGN、CNY ÷ 本页 M11 对应币种对的当前汇率；无汇率或其他币种为“无法折算” | ✅ 有值 | 11-30 新增 |
| 基础交易·主发票 10.1（F-M3-12） | 账期 | ERP 直取 | PI | PI.paymentterms | 主发票账款天数，与概要相同 | ✅ 有值 | — |
| 基础交易·主发票 10.1（F-M3-12） | ERP 账款起算日 | ERP 直取 | PI | PI.paymentstartdate | 只供对照，不替代平台计算的起算日 | ✅ 有值 | — |
| 基础交易·主发票 10.1（F-M3-12） | ERP 账款到期日 | ERP 直取 | PI | PI.paymentduedate | 只供对照，不改变平台到期日和到期状态 | ✅ 有值 | — |
| 基础交易·主发票 10.1（F-M3-12） | 主发票附件 | ERP 直取 | ATT | ATT.list(entityNumber=abd_custbill03, businessId=PI.id)；rows[].attachmentId、name | 该主发票单据下全部附件，展示名称与取得时间，可查看下载 | ✅ 有值 | 附件只按所属单据区分 |
| 基础交易·主发票 10.1（F-M3-12） | 首次取得时间 | 平台生成 | 平台·M3 | — | 平台首次取得该主发票的时间，到分钟，按查看者时区 | 🔷 平台生成 | — |
| 基础交易·主合同摘要 10.2（F-M3-12） | 主合同号 | ERP 直取 | PI＋DO | PI.srcbillid → DO.id；DO.contract_number | 按 PI.srcbillid 找已审核 DO；未取得时整部分为“主合同未取得” | ✅ 有值 | — |
| 基础交易·主合同摘要 10.2（F-M3-12） | 主合同日期 | ERP 直取 | DO | DO.contract_date | 合同签订日期，原样展示 | ✅ 有值 | — |
| 基础交易·主合同摘要 10.2（F-M3-12） | 主合同金额 | ERP 直取 | DO | DO.contact_price；DO.currency_number | 合同自身原币金额＋币种；覆盖多张主发票时不等于应收账款金额 | ✅ 有值 | 由“主合同金额及币种”改名 |
| 基础交易·主合同摘要 10.2（F-M3-12） | 主合同金额（美元） | 平台计算 | DO＋平台·M11 | DO.contact_price；DO.currency_number | USD 取原值；NGN、CNY ÷ 本页 M11 对应币种对的当前汇率；无汇率或其他币种为“无法折算” | ✅ 有值 | 11-30 新增 |
| 基础交易·主合同摘要 10.2（F-M3-12） | 价格条款 | ERP 直取 | DO | DO.incoterms | 按 ERP 原值展示，与付款条件放在一起 | ✅ 有值 | 已确认（11-30）：删除合同账期，改为展示价格条款 |
| 基础交易·主合同摘要 10.2（F-M3-12） | 主合同付款条件 | ERP 直取 | DO | DO.paycondition | 按 ERP 原值展示 | ✅ 有值 | — |
| 基础交易·主合同摘要 10.2（F-M3-12） | 主合同附件 | ERP 直取 | ATT | ATT.list(entityNumber=abd_custbill06, businessId=DO.id)；rows[].attachmentId、name | 该主合同单据下全部附件，展示名称与取得时间 | ✅ 有值 | 已确认（11-30）：abd_custbill06 即主合同（DO） |
| 车辆清单 F-M3-13 | VIN | ERP 直取 | PI | PI.vehicles.vin | 主发票车辆明细每车一行，按 ERP 顺序；可进 M5 | ✅ 有值 | — |
| 车辆清单 F-M3-13 | 物流节点 | 平台计算 | 平台·M5＋BL＋CC＋IM＋EXT | PO.vehicles.deliverydate；BL.shipment_date；CC.bizdate；IM.biztype／bizdate | 原样展示 M5 判定的当前物流节点；无记录为“暂无物流记录” | ✅ 有值 | 节点判定见 M5 |
| 车辆清单 F-M3-13·价格对比 | 外采单价（美元） | 平台计算 | PI＋PO＋平台·M11 | 外采发票 PI.vehicles.amount＋PI.currency_number；PO.vehicles.amount＋PO.currency_number | 按 M5 价格链：含本车的外采发票（srcbillid 指向 PO）单价，最近一张；无则取 PO 单价标“合同价”；再折美元 | ✅ 有值 | — |
| 车辆清单 F-M3-13·价格对比 | 主发票单价（美元） | 平台计算 | PI＋平台·M11 | PI.vehicles.amount；PI.currency_number | 取本主发票车辆明细中本车 amount，按本页汇率折美元 | ✅ 有值 | 改为取本主发票（V1.6 为多张取最近） |
| 车辆清单 F-M3-13·价格对比 | 外销单价（美元） | 平台计算 | SO＋WO＋平台·M11 | SO.vehicle_vin、deal_price、deal_currency_number；WO.vehicles.vins.vehicle_vin、vehicles.deal_price、deal_currency_number | 当前有效外销合同（已审核外销合同中合同日期最新的一份）：零售取 SO.deal_price；批售取含本车的 vehicles 行 deal_price；再折美元 | ✅ 有值 | 已确认（11-30）：WO deal_price 为单车价 |
| 车辆清单 F-M3-13 | 外销收款金额（美元） | 平台计算 | REC＋SO＋WO＋平台·M11 | REC.sourcebillid；REC.entry.amountreceived；REC.currency_number | 当前有效外销合同下已审核 REC 逐笔折美元合计；批售为整份合同合计并标“合同合计” | ✅ 有值 | REC.sourcebillid＝SO／WO 订单 |
| 车辆清单 F-M3-13·采购 | 外采合同号 | ERP 直取 | PO | PO.vehicles.vin；PO.contract_number | 按 VIN 找含本车的已审核 PO；未取得为“未取得” | ✅ 有值 | 11-30 新增 |
| 车辆清单 F-M3-13·采购 | 外采供应商 | ERP 直取 | PO | PO.supplier_name | 按 M4 名称遮盖规则遮盖后展示，企业、个人都遮盖 | ✅ 有值 | 11-30 新增：遮盖展示 |
| 车辆清单 F-M3-13·采购 | 外采交货日期 | ERP 直取 | PO | PO.vehicles.deliverydate | 按 VIN 取采购明细行 deliverydate；无为“未交货” | ✅ 有值 | 由“外采收货日期”改名；deliverydate 视为实际交货日期 |
| 车辆清单 F-M3-13·采购 | 外采合同附件 | ERP 直取 | ATT | ATT.list(entityNumber=vm_purchaseorder, businessId=PO.id)；rows[].name | 只展示附件名称，不展示取得时间 | ✅ 有值 | 11-30 新增：附件按所属单据区分 |
| 车辆清单 F-M3-13·主合同 | 主合同号 | ERP 直取 | PI＋DO | PI.srcbillid → DO.id；DO.contract_number | 同基础交易主合同号；未取得为“未取得” | ✅ 有值 | — |
| 车辆清单 F-M3-13·主合同 | 主合同买方 | ERP 直取 | PI | PI.buyer_name | 按 ERP 原值展示，不遮盖 | ✅ 有值 | — |
| 车辆清单 F-M3-13·运输与保险 | 初始提单号 | ERP 直取 | BL | BL.vehicles.vin；BL.billno；BL.shipment_date | 含本车 VIN 的已审核 BL 中装船日期最早的一张；无或无装船日期为“未装船” | ✅ 有值 | 由“提单号”改名，只列初始提单；BL.billno 即提单号 |
| 车辆清单 F-M3-13·运输与保险 | 装船日期 | ERP 直取 | BL | BL.shipment_date | 初始提单的装船日期；无为“未装船” | ✅ 有值 | — |
| 车辆清单 F-M3-13·运输与保险 | 提单附件 | ERP 直取 | ATT | ATT.list(entityNumber=abd_custbill05, businessId=BL.id)；rows[].name | 初始提单的附件，只展示名称 | ✅ 有值 | 11-30 新增：由“附件：提单、保单”拆出 |
| 车辆清单 F-M3-13·运输与保险 | 保单号 | ERP 直取 | INS＋BL | INS.bls.bl_id → BL.id；INS.billno | 按 M13：关联提单含本车 VIN 的已审核保单，多张全部列出；保单号取 billno，无保单为“未投保” | ✅ 有值 | 已确认（2026-12-02）：billno 即保单号；V1.8 删除 policy_no 后取 billno |
| 车辆清单 F-M3-13·运输与保险 | 车辆保险金额（美元） | 平台计算 | INS＋BL＋PI＋平台·M11 | INS.sum_insured；INS.currency_number；BL.vehicles.vin；PI.vehicles.amount | 按 M13：主发票单价（美元）× 该保单保险覆盖率；多张保单与保单号逐一对应 | ✅ 有值 | — |
| 车辆清单 F-M3-13·运输与保险 | 保单附件 | ERP 直取 | ATT | ATT.list(entityNumber=abd_custbill07, businessId=INS.id)；rows[].name | 与保单号逐一对应，只展示名称 | ✅ 有值 | 11-30 新增：由“附件：提单、保单”拆出 |
| 车辆清单 F-M3-13·外销 | 外销合同号 | ERP 直取 | SO＋WO | SO.vehicle_vin、contractno；WO.vehicles.vins.vehicle_vin、contractno | 当前有效外销合同：已审核外销合同中合同日期最新的一份，见 M3 当前有效外销合同的判定；无为“暂无外销” | ✅ 有值 | — |
| 车辆清单 F-M3-13·外销 | 外销客户 | ERP 直取 | SO＋WO | SO.customer_name；WO.customer_name | 按 M4 名称遮盖规则遮盖后展示，企业、个人都遮盖 | ✅ 有值 | 11-30 新增：遮盖展示 |
| 车辆清单 F-M3-13·外销 | 外销出库日期 | ERP 直取 | IM | IM.vehicles.vin；IM.biztype＝H；IM.bizdate | 当前节点为“已外销出库”时取最近一次销售出库日期；否则为“未出库” | ✅ 有值 | 改为只展示最近一次（V1.6 全部列出） |
| 车辆清单 F-M3-13·外销 | 外销收款日期 | 平台计算 | REC | REC.sourcebillid；REC.entry.receiveddate | 当前有效外销合同下最后一笔外销收款的收款日期；无为“未收款” | ✅ 有值 | — |
| 车辆清单 F-M3-13·外销 | 外销合同附件 | ERP 直取 | ATT | ATT.list(entityNumber=vm_saleorder／vm_wholesaleorder, businessId=SO.id／WO.id)；rows[].name | 当前有效外销合同的附件，只展示名称 | ✅ 有值 | 11-30 新增：附件按所属单据区分 |
| 回款记录 8.3（F-M3-05） | 交易流水号 | ERP 直取 | PAY | PAY.txnno | 可进入 M14 对应收付记录；按收付日期从新到旧 | ✅ 有值 | — |
| 回款记录 8.3（F-M3-05） | 收付日期 | ERP 直取 | PAY | PAY.bizdate | 付款日期，原样展示 | ✅ 有值 | — |
| 回款记录 8.3（F-M3-05） | 付款方 | ERP 直取 | PAY | PAY.payer_name | — | ✅ 有值 | — |
| 回款记录 8.3（F-M3-05） | 收款方 | ERP 直取 | PAY | PAY.payee_name | — | ✅ 有值 | — |
| 回款记录 8.3（F-M3-05） | 金额及币种 | ERP 直取 | PAY | PAY.amount；PAY.currency_number | 本条登记到本主发票的原币金额 | ✅ 有值 | 已确认（11-30）：一笔收付只对应一张单据，按全额计入 |
| 回款记录 8.3（F-M3-05） | 计入金额 | 平台计算 | PAY＋平台·M11 | PAY.amount；PAY.currency_number；PAY.bizdate | 仅异币展示：按收付日期当日最后时刻 M11 汇率换成应收原币并注明汇率；当日未结束标“暂计” | ✅ 有值 | 新增 |
| 回款记录 8.3（F-M3-05） | 金额（美元） | 平台计算 | PAY＋平台·M11 | — | 计入金额按本页 M11 当前汇率折美元；无法折算为“-” | ✅ 有值 | 改为以计入金额折算 |

### M4 合同信息·共用（5 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 共用规则 3.1 采信范围 | 采信范围（仅已审核单据） | ERP 直取 | DO＋PO＋SO＋WO＋PI＋PAY＋REC＋IM | 各接口 auditor_id；auditdate；modifytime | auditor_id 有值视为已审核，只采信这类单据；反审核、作废、删除后移除并重算 | ✅ 有值 | 已确认（11-30）：审核人 auditor_id 有值即审核通过；不考虑物理删除 |
| 合同资料的采信与归集 F-M4-01 · 4.2 | 发票归属（主发票／外采发票） | 平台计算 | PI＋DO＋PO | PI.srcbillid | srcbillid 指向 DO 为主发票，指向 PO 为外采发票 | ✅ 有值 | 已确认业务事实 |
| 合同资料的采信与归集 F-M4-01 · 4.2 | 收付归属（主发票收款／外采付款／外销收款） | 平台计算 | PAY＋PI＋REC＋SO＋WO | PAY.pi_id → PI.srcbillid；REC.sourcebillid | PAY 按 pi_id 所指发票归主发票收款或外采付款；REC.sourcebillid 指向 SO/WO 即外销收款 | ✅ 有值 | 已确认（11-30）：一笔收付只对应一张单据，按全额计入 |
| 附件查看 3.5（三类合同共用） | 附件名称 | ERP 直取 | ATT | ATT.rows[].name；ATT.rows[].attachmentId | 按所属单据 entityNumber＋businessId 取列表；在线查看、下载走 ATT 下载 | ✅ 有值 | 附件只按所属单据区分；单文件最大 50 MiB |
| 附件查看 3.5（三类合同共用） | 附件取得时间 | 平台生成 | — | — | 平台取得附件的时间，展示到分钟，按本人 M2 时区并标明时区 | 🔷 平台生成 | — |

### M4 合同信息·主合同（46 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 主合同列表 F-M4-11／概要 7.1 | 主合同号 | ERP 直取 | DO | DO.contract_number | 一张已审核 DO 即一份主合同；缺合同号不进入本模块（M15 不展示单据级的接收结果） | ✅ 有值 | V1.6 草稿经 PI.srcbillid 反查，已改为 DO 直取 |
| 主合同详情 F-M4-12 · 7.1 概要 | 主合同订单编号 | ERP 直取 | DO | DO.billno | 辅助展示，不可点击；列表可按其查找 | ✅ 有值 | — |
| 主合同列表 F-M4-11／概要 7.1 | 主合同日期 | ERP 直取 | DO | DO.contract_date | 合同日期；列表默认按此倒序，空值排最后；DO.bizdate 为订单日期，不使用 | ✅ 有值 | — |
| 主合同列表 F-M4-11／概要 7.1 | 主合同卖方 | ERP 直取 | DO | DO.seller_name；DO.seller_id | 完整展示，不遮盖；筛选按 seller_id 区分 | ✅ 有值 | — |
| 主合同列表 F-M4-11／概要 7.1 | 主合同买方 | ERP 直取 | DO | DO.buyer_name；DO.buyer_id | 完整展示，不遮盖；筛选按 buyer_id 区分 | ✅ 有值 | — |
| 主合同列表 F-M4-11／概要 7.1 | 主合同金额 | ERP 直取 | DO | DO.contact_price；DO.currency_number | 原币金额连同币种代码为一个字段，如“150,000.00 USD” | ✅ 有值 | ERP 字段名原文为 contact_price |
| 主合同列表 F-M4-11／概要 7.1 | 主合同金额（美元） | 平台计算 | DO＋平台·M11 | DO.contact_price；DO.currency_number | 按 M11 查看时当前汇率折算：USD 取原值，NGN、CNY 各按对应币种对÷R；其他币种或无汇率显示“-” | ✅ 有值 | 11-30 新增 |
| 主合同详情 F-M4-12 · 7.1 概要 | 价格条款 | ERP 直取 | DO | DO.incoterms | 原值展示 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.1 概要 | 交货地点 | ERP 直取 | DO | DO.deliveryloc | 原值展示 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.1 概要 | 付款条件 | ERP 直取 | DO | DO.paycondition | 原文展示，不解析为账期 | ✅ 有值 | — |
| 主合同列表 F-M4-11 | 预警 | 平台生成 | 平台·M8 | — | 本合同未处理关联预警条数；没有时显示“无” | 🔷 平台生成 | — |
| 主合同详情 F-M4-12 · 7.1 概要 | 关联预警 | 平台生成 | 平台·M8 | — | 未处理、已处理条数及进入 M8 的入口；都没有时显示“无关联预警” | 🔷 平台生成 | — |
| 主合同列表 F-M4-11 · 查找 | 查找：主合同号／主合同订单编号／主发票号／VIN | ERP 直取 | DO＋PI | DO.contract_number；DO.billno；PI.billno（PI.srcbillid＝DO.id）；DO.vehicles.vin | 编号部分匹配；主发票号返回所属主合同；VIN 返回含该车的全部主合同 | ✅ 有值 | — |
| 主合同列表 F-M4-11 · 筛选 | 筛选：主合同卖方／主合同买方／主合同币种／主合同日期区间／未处理预警 | ERP 直取 | DO＋平台·M8 | DO.seller_id；DO.buyer_id；DO.currency_number；DO.contract_date | 多条件同时生效；卖方、买方按 ERP ID 区分；预警条件取 M8 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·开票进度 | 主合同已开票金额（美元） | 平台计算 | PI＋平台·M11 | PI.totalamount；PI.currency_number（PI.srcbillid＝DO.id） | 本合同全部主发票金额（美元）合计，仅计 M3 形成应收账款的发票；无发票为 0.00 USD | ✅ 有值 | PI.totalamount 为最终金额 |
| 主合同详情 F-M4-12 · 7.2 执行进度·开票进度 | 主合同未开票金额（美元） | 平台计算 | — | — | 主合同金额（美元）− 主合同已开票金额（美元），小于 0 取 0 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·开票进度 | 主合同开票比率 | 平台计算 | — | — | 已开票 ÷ 主合同金额；同币种按原币；两位小数向下截取，不封顶 | ✅ 有值 | 现行 PRD 每项进度四值同时展示，V1.6 草稿缺此行 |
| 主合同详情 F-M4-12 · 7.2 执行进度·收款进度 | 主合同已收款金额（美元） | 平台计算 | PAY＋平台·M3 | PAY.amount；PAY.currency_number（PAY.pi_id ∈ 本合同主发票） | 取 M3 各主发票已收款金额（美元）合计；无收款为 0.00 USD | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·收款进度 | 主合同未收款金额（美元） | 平台计算 | — | — | 主合同已开票（美元）− 主合同已收款（美元），按合同合计相减，小于 0 取 0 | ✅ 有值 | V1.6 草稿为各发票待收款合计，已按现行 PRD 更正 |
| 主合同详情 F-M4-12 · 7.2 执行进度·收款进度 | 主合同已收款比率 | 平台计算 | — | — | 已收款 ÷ 已开票；无主发票时显示“-” | ✅ 有值 | 现行 PRD 新列 |
| 主合同详情 F-M4-12 · 7.2 执行进度·终端销售进度 | 已售车辆数 | 平台计算 | DO＋IM＋平台·M5 | DO.vehicles.vin；IM.vehicles.vin；IM.biztype（H 销售出库、I 销售退库） | 本合同车辆中 M5 当前物流节点为“已外销出库”的辆数；退库回库不计 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·终端销售进度 | 本合同车辆数 | 平台计算 | DO | DO.vehicles.vin | 主合同车辆明细 VIN 数；无车辆明细时进度显示“-” | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·终端销售进度 | 未售车辆数 | 平台计算 | — | — | 本合同车辆数 − 已售车辆数 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·终端销售进度 | 终端销售进度 | 平台计算 | — | — | 已售 ÷ 本合同车辆数，注明“已售 X 辆／共 Y 辆” | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·终端回款进度 | 终端回款金额（美元） | 平台计算 | REC＋SO＋WO＋平台·M14＋平台·M11 | REC.sourcebillid；REC.entry.amountreceived；REC.currency_number；WO.vehicles.deal_price | 每车取最近一份外销合同的外销已收款；批售按本合同车辆外销单价占比分摊；同合同只计一次 | ✅ 有值 | REC.sourcebillid 即 SO/WO 订单（已确认）；分摊比例由平台按 WO 单价计算，ERP 不提供 |
| 主合同详情 F-M4-12 · 7.2 执行进度·终端回款进度 | 终端未回款金额（美元） | 平台计算 | — | — | 主合同金额（美元）− 终端回款金额（美元），小于 0 取 0 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·终端回款进度 | 终端回款进度 | 平台计算 | — | — | 终端回款金额 ÷ 主合同金额（美元），不封顶；有比例低于 100% 的批售分摊时注明份数 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.2 执行进度·成本对照 | 外采总成本（美元） | 平台计算 | PI＋PO＋平台·M11 | PI.vehicles.amount；PI.currency_number；PO.vehicles.amount；PO.currency_number | 本合同全部车辆外采单价（美元）合计；任一车无外采合同显示“-”并注明辆数 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 主发票号 | ERP 直取 | PI | PI.billno（PI.srcbillid＝DO.id） | 仅列 M3 形成应收账款的主发票；按主发票日期倒序；点击进入 M3 应收账款详情 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 主发票日期 | ERP 直取 | PI | PI.bizdate | 发票日期原样展示 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 主发票金额 | ERP 直取 | PI | PI.totalamount；PI.currency_number | 取总计金额（最终金额）连同币种，与 M3 应收账款金额相同 | ✅ 有值 | 11-30 新增；V1.6 草稿缺此行 |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 主发票金额（美元） | 平台计算 | PI＋平台·M11 | PI.totalamount；PI.currency_number | 按 M11 查看时当前汇率折算：USD 取原值，NGN、CNY 各按对应币种对÷R；其他币种或无汇率显示“-” | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 账期 | ERP 直取 | PI | PI.paymentterms | 主发票账期（天），取 ERP 原值；未提供显示“-” | ✅ 有值 | 11-30 新增；paymentterms 为 Long（天） |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 应收账款到期日 | 平台计算 | PI＋BL＋平台·M3 | —（取 M3 计算结果） | 取 M3 该笔应收账款到期日；M3 为“未确定”时显示“未确定” | ✅ 有值 | PI.paymentduedate 为 ERP 原值，不作为本字段 |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 已收款金额（美元） | 平台计算 | PAY＋平台·M3 | PAY.amount；PAY.currency_number（PAY.pi_id＝PI.id） | 取 M3 该笔应收账款已收款金额 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 待收款金额（美元） | 平台计算 | 平台·M3 | — | 取 M3 该笔应收账款待收款金额 | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.3 主发票清单 | 主发票附件 | ERP 直取 | ATT | entityNumber＝abd_custbill03；businessId＝PI.id | 主发票单据下的附件 | ✅ 有值 | 附件只按所属单据区分 |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | VIN | ERP 直取 | DO | DO.vehicles.vin | 按合同车辆明细顺序；点击进入 M5；无车辆显示“暂无合同车辆” | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | 归属主发票号 | ERP 直取 | PI | PI.vehicles.vin；PI.billno（PI.srcbillid＝DO.id） | 含本车的主发票号，多张全部列出；无则显示“未开票” | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | 物流节点 | 平台计算 | PO＋BL＋CC＋IM＋EXT＋平台·M5 | PO.vehicles.deliverydate；BL／CC／IM 见 M5 | 原样展示 M5 判定的当前物流节点 | ✅ 有值 | 外采交货日期取 PO.vehicles.deliverydate（已确认） |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | 外采单价（美元） | 平台计算 | PI＋PO＋平台·M11 | PI.vehicles.amount；PI.currency_number；PO.vehicles.amount；PO.currency_number | 取最近外采发票本车单价，未开票取外采合同单价并标“合同价”，再折美元；无外采合同显示“暂无外采” | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | 主发票单价（美元） | 平台计算 | PI＋DO＋平台·M11 | PI.vehicles.amount；PI.currency_number；DO.vehicles.amount；DO.currency_number | 取最近主发票本车单价，未开票取主合同车辆单价并标“合同价”，再折美元 | ✅ 有值 | V1.6 草稿缺 DO 合同价兜底，已补 |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | 外销合同号 | ERP 直取 | SO＋WO | SO.contractno（SO.vehicle_vin）；WO.contractno（WO.vehicles.vins.vehicle_vin） | 取本车最近一份外销合同（按 bizdate），多份标共几份；无则显示“暂无外销” | ✅ 有值 | V1.6 草稿缺此行 |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | 外销单价（美元） | 平台计算 | SO＋WO＋平台·M11 | SO.deal_price；SO.deal_currency_number；WO.vehicles.deal_price；WO.deal_currency_number | 最近一份外销合同中本车单价折美元；批售取本车所在行 deal_price；无则“暂无外销” | ✅ 有值 | — |
| 主合同详情 F-M4-12 · 7.4 车辆清单 | 外销收款情况 | 平台计算 | 平台·M5＋REC | —（取 M5 判定结果） | 原样展示 M5 结果：无外销合同／未收款／部分收款／已收款／已有收款 | ✅ 有值 | 替代 V1.6“外销收款金额（美元）”，车辆清单不展示单车外销收款 |
| 主合同详情 F-M4-12 · 附件 | 主合同文件 | ERP 直取 | ATT | entityNumber＝abd_custbill06；businessId＝DO.id | 主合同（DO）单据下的附件 | ✅ 有值 | 已确认（11-30）：主合同附件即 abd_custbill06 |

### M4 合同信息·外采合同（39 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 外采合同列表 F-M4-03／概要 9.1 | 外采合同号 | ERP 直取 | PO | PO.contract_number | 一张已审核 PO 即一份外采合同；缺合同号不进入本模块 | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.1 概要 | 外采订单编号 | ERP 直取 | PO | PO.billno | 辅助展示，不可点击；列表可按其查找 | ✅ 有值 | — |
| 外采合同列表 F-M4-03／概要 9.1 | 外采合同日期 | ERP 直取 | PO | PO.contract_date | 合同日期；列表默认按此倒序，空值排最后；PO.bizdate 为订单日期，不使用 | ✅ 有值 | — |
| 外采合同列表 F-M4-03／概要 9.1 | 采购公司 | ERP 直取 | PO | PO.buyer_name；PO.buyer_id | 外采合同买方，完整展示；筛选按 buyer_id 区分 | ✅ 有值 | — |
| 外采合同列表 F-M4-03／概要 9.1 | 外采供应商 | ERP 直取 | PO | PO.supplier_name；PO.supplier_id | 按 M4 personal-name-mask 遮盖：3 词以上首末词完整、中间词首字母+***，2 词、单词、中文另有规则 | ✅ 有值 | 11-30 新增遮盖；任何输出不含完整名称，比对与计算用原值 |
| 外采合同列表 F-M4-03／概要 9.1 | 外采合同金额 | ERP 直取 | PO | PO.contact_price；PO.currency_number | 原币金额连同币种代码为一个字段 | ✅ 有值 | currency 在接口中标为“本位币”，已确认即合同交易币种 |
| 外采合同列表 F-M4-03／概要 9.1 | 外采合同金额（美元） | 平台计算 | PO＋平台·M11 | PO.contact_price；PO.currency_number | 按 M11 查看时当前汇率折算：USD 取原值，NGN、CNY 各按对应币种对÷R；其他币种或无汇率显示“-” | ✅ 有值 | 11-30 新增 |
| 外采合同列表 F-M4-03 | 预警 | 平台生成 | 平台·M8 | — | 本合同未处理关联预警条数；没有时显示“无” | 🔷 平台生成 | — |
| 外采合同详情 F-M4-05 · 9.1 概要 | 关联预警 | 平台生成 | 平台·M8 | — | 未处理、已处理条数及进入 M8 的入口；都没有时显示“无关联预警” | 🔷 平台生成 | — |
| 外采合同列表 F-M4-03 · 查找 | 查找：外采合同号／外采订单编号／外采发票号／VIN | ERP 直取 | PO＋PI | PO.contract_number；PO.billno；PI.billno（PI.srcbillid＝PO.id）；PO.vehicles.vin | 编号部分匹配；不按外采供应商名称（完整或遮盖）匹配 | ✅ 有值 | — |
| 外采合同列表 F-M4-03 · 筛选 | 外采供应商筛选候选 | 平台计算 | PO | PO.supplier_name；PO.supplier_id | 遮盖名称＋全角括号内 ERP 标识后 4 位（≤4 位写全部，无标识不加括号） | ✅ 有值 | 11-30 新增；PO 无供应商编码，ERP 标识取 supplier_id |
| 外采合同列表 F-M4-03 · 筛选 | 筛选：采购公司／外采合同币种／外采合同日期区间／未处理预警 | ERP 直取 | PO＋平台·M8 | PO.buyer_id；PO.currency_number；PO.contract_date | 多条件同时生效；预警条件取 M8；列表不按外采供应商排序 | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.2 执行进度·开票进度 | 外采已开票金额（美元） | 平台计算 | PI＋平台·M11 | PI.totalamount；PI.currency_number（PI.srcbillid＝PO.id） | 本合同全部外采发票金额（美元）合计；无外采发票为 0.00 USD | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.2 执行进度·开票进度 | 外采未开票金额（美元） | 平台计算 | — | — | 外采合同金额（美元）− 外采已开票金额（美元），小于 0 取 0 | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.2 执行进度·开票进度 | 外采开票比率 | 平台计算 | — | — | 外采已开票 ÷ 外采合同金额；同币种按原币；不封顶 | ✅ 有值 | 现行 PRD 新列 |
| 外采合同详情 F-M4-05 · 9.2 执行进度·付款进度 | 外采已付款金额（美元） | 平台计算 | PAY＋平台·M14＋平台·M11 | PAY.amount；PAY.currency_number；PAY.bizdate（PAY.pi_id ∈ 本合同外采发票） | 各外采发票已付款按原币计入（异币种按收付日期汇率换算）后合计，再按当前汇率折美元 | ✅ 有值 | V1.7 PAY 只有单个 pi_id，分配金额即全额 |
| 外采合同详情 F-M4-05 · 9.2 执行进度·付款进度 | 外采未付款金额（美元） | 平台计算 | — | — | 外采已开票（美元）− 外采已付款（美元），小于 0 取 0 | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.2 执行进度·付款进度 | 外采已付款比率 | 平台计算 | — | — | 外采已付款 ÷ 外采已开票；无外采发票时显示“-” | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.3 车辆清单 | VIN | ERP 直取 | PO | PO.vehicles.vin | 按合同车辆明细顺序，每车一行；点击进入 M5 | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.3 车辆清单 | 归属外采发票号 | ERP 直取 | PI | PI.vehicles.vin；PI.billno（PI.srcbillid＝PO.id） | 多张全部列出，点击定位外采发票清单；无则显示“未开票” | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.3 车辆清单 | 物流节点 | 平台计算 | PO＋BL＋CC＋IM＋EXT＋平台·M5 | PO.vehicles.deliverydate；BL／CC／IM 见 M5 | 原样展示 M5 判定的当前物流节点 | ✅ 有值 | — |
| 外采合同详情 F-M4-05 · 9.3 车辆清单 | 外采单价 | ERP 直取 | PI＋PO | PI.vehicles.amount；PI.currency_number；PO.vehicles.amount；PO.currency_number | 取最近外采发票本车单价及币种；未开票取外采合同单价及币种并标“合同价” | ✅ 有值 | V1.6“外采币种”单列行已并入（金额连同币种为一个字段） |
| 外采合同详情 F-M4-05 · 9.3 车辆清单 | 外采单价（美元） | 平台计算 | PI＋PO＋平台·M11 | 同外采单价 | 按 M11 查看时当前汇率折算：USD 取原值，NGN、CNY 各按对应币种对÷R；其他币种或无汇率显示“-”；“合同价”标记随之标出 | ✅ 有值 | 11-30 新增 |
| 外采合同详情 F-M4-05 · 9.3 车辆清单 | 外采交货日期 | ERP 直取 | PO | PO.vehicles.deliverydate | 按 VIN 取采购明细行 deliverydate；无值显示“未交货” | ✅ 有值 | 已确认 deliverydate 即实际交货日期；V1.6 名称“外采收货日期”已改 |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采发票号 | ERP 直取 | PI | PI.billno（PI.srcbillid＝PO.id） | 按外采发票日期倒序；无发票显示“暂无外采发票” | ✅ 有值 | — |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采发票日期 | ERP 直取 | PI | PI.bizdate | 发票日期原样展示 | ✅ 有值 | — |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采发票金额 | ERP 直取 | PI | PI.totalamount；PI.currency_number | 取总计金额（最终金额）连同币种 | ✅ 有值 | 11-30 新增 |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采发票金额（美元） | 平台计算 | PI＋平台·M11 | PI.totalamount；PI.currency_number | 按 M11 查看时当前汇率折算：USD 取原值，NGN、CNY 各按对应币种对÷R；其他币种或无汇率显示“-” | ✅ 有值 | — |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 账期 | ERP 直取 | PI | PI.paymentterms | 外采发票账期（天），取 ERP 原值；未提供显示“-” | ✅ 有值 | 11-30 新增；paymentterms 为 Long（天） |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采已付款金额（美元） | 平台计算 | PAY＋平台·M14＋平台·M11 | PAY.amount；PAY.currency_number；PAY.bizdate（PAY.pi_id＝PI.id） | 本发票下付款按原币计入（异币种按收付日期汇率）后按当前汇率折美元，旁注“按当前汇率” | ✅ 有值 | V1.7 PAY 只有单个 pi_id，分配金额即全额 |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采未付款金额（美元） | 平台计算 | — | — | 外采发票金额（美元）− 外采已付款金额（美元），小于 0 取 0 | ✅ 有值 | — |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采已付款比率 | 平台计算 | — | — | 外采已付款 ÷ 外采发票金额；同币种按原币；不封顶 | ✅ 有值 | — |
| 外采发票与付款 F-M4-06 · 10.1 外采发票清单 | 外采发票附件 | ERP 直取 | ATT | entityNumber＝abd_custbill03；businessId＝PI.id | 外采发票单据下的附件 | ✅ 有值 | 附件只按所属单据区分 |
| 外采发票与付款 F-M4-06 · 10.2 付款记录 | 交易流水号 | ERP 直取 | PAY | PAY.txnno | 点击进入 M14 收付记录详情；无付款显示“暂无付款” | ✅ 有值 | — |
| 外采发票与付款 F-M4-06 · 10.2 付款记录 | 收付日期 | ERP 直取 | PAY | PAY.bizdate | 付款日期；按收付日期倒序 | ✅ 有值 | V1.6 名称“付款日期”已统一为收付日期 |
| 外采发票与付款 F-M4-06 · 10.2 付款记录 | 外采发票号 | ERP 直取 | PAY＋PI | PAY.pi_billno；PAY.pi_id | 本笔付款登记到的外采发票；点击定位外采发票清单 | ✅ 有值 | 现行 PRD 新列，V1.6 草稿缺此行 |
| 外采发票与付款 F-M4-06 · 10.2 付款记录 | 金额 | ERP 直取 | PAY | PAY.amount；PAY.currency_number | 本笔付款的全额连同币种；一笔付款只对应一张发票 | ✅ 有值 | 已确认（11-30）：一笔收付只对应一张单据，按全额计入 |
| 外采发票与付款 F-M4-06 · 10.2 付款记录 | 金额（美元） | 平台计算 | 平台·M14 | —（取 M14 确定值） | 取 M14 按收付日期当日汇率确定的美元值，之后不随 M11 变化 | ✅ 有值 | V1.6 草稿按 M11 当前汇率，已按现行 PRD 更正 |
| 外采合同详情 F-M4-05 · 附件 | 外采合同文件 | ERP 直取 | ATT | entityNumber＝vm_purchaseorder；businessId＝PO.id | 外采合同（PO）单据下的附件 | ✅ 有值 | — |

### M4 合同信息·外销合同（32 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 外销合同列表 F-M4-13／概要 12.1 | 外销合同号 | ERP 直取 | SO＋WO | SO.contractno；WO.contractno | 一张已审核 SO/WO 即一份外销合同；缺合同号不进入本模块 | ✅ 有值 | V1.6“外销卖方＋合同号识别”已按现行 PRD 改为合同号识别 |
| 外销合同列表 F-M4-13／概要 12.1 | 外销合同日期 | ERP 直取 | SO＋WO | SO.bizdate；WO.bizdate | 取外销订单日期；列表默认按此倒序，空值排最后 | ✅ 有值 | — |
| 外销合同列表 F-M4-13／概要 12.1 | 外销卖方 | ERP 直取 | SO＋WO | SO.org_name；WO.org_name；org_id | 销售组织即外销卖方，完整展示；筛选按 org_id 区分 | ✅ 有值 | — |
| 外销合同列表 F-M4-13／概要 12.1 | 外销客户 | ERP 直取 | SO＋WO | SO.customer_name；WO.customer_name | 按 M4 personal-name-mask 遮盖：3 词以上首末词完整、中间词首字母+***，2 词、单词、中文另有规则；不展示客户其他信息 | ✅ 有值 | 11-30 新增遮盖；任何输出不含完整名称，比对与计算用原值 |
| 外销合同列表 F-M4-13／概要 12.1 | 销售方式 | 平台计算 | SO＋WO | —（按来源接口） | 来自 SO 为“零售”，来自 WO 为“批售” | ✅ 有值 | — |
| 外销合同列表 F-M4-13／概要 12.1 | 外销合同金额 | 平台计算 | SO＋WO | SO.deal_price；SO.deal_currency_number；WO.vehicles.deal_price；WO.vehicles.vins；WO.deal_currency_number | 零售取 SO.deal_price；批售为各行 deal_price × 该行 VIN 数之和；连同币种为一个字段 | ✅ 有值 | 已确认（11-30）：WO deal_price 为单车价 |
| 外销合同列表 F-M4-13／概要 12.1 | 外销合同金额（美元） | 平台计算 | SO＋WO＋平台·M11 | 同外销合同金额 | 按 M11 查看时当前汇率折算：USD 取原值，NGN、CNY 各按对应币种对÷R；其他币种或无汇率显示“-” | ✅ 有值 | 11-30 新增 |
| 外销合同列表 F-M4-13 | 预警 | 平台生成 | 平台·M8 | — | 本合同未处理关联预警条数；没有时显示“无” | 🔷 平台生成 | — |
| 外销合同详情 F-M4-14 · 12.1 概要 | 关联预警 | 平台生成 | 平台·M8 | — | 未处理、已处理条数及进入 M8 的入口；都没有时显示“无关联预警” | 🔷 平台生成 | — |
| 外销合同列表 F-M4-13 · 查找 | 查找：外销合同号／VIN | ERP 直取 | SO＋WO | SO.contractno；WO.contractno；SO.vehicle_vin；WO.vehicles.vins.vehicle_vin | 合同号部分匹配；不按外销客户名称（完整或遮盖）匹配 | ✅ 有值 | — |
| 外销合同列表 F-M4-13 · 筛选 | 外销客户筛选候选 | 平台计算 | SO＋WO | customer_name；customer_number；customer_id | 遮盖名称＋全角括号内 ERP 标识后 4 位（≤4 位写全部，无标识不加括号） | ✅ 有值 | 已确认（11-30）：标识用 customer_number，没有时用 customer_id；外采供应商用 supplier_id |
| 外销合同列表 F-M4-13 · 筛选 | 筛选：外销卖方／外销币种／外销合同日期区间／销售方式／未处理预警 | ERP 直取 | SO＋WO＋平台·M8 | org_id；deal_currency_number；bizdate；来源接口 | 多条件同时生效；预警条件取 M8；列表不按外销客户排序 | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.2 执行进度·收款进度 | 外销已收款金额（美元） | 平台计算 | REC＋平台·M14＋平台·M11 | REC.sourcebillid（＝SO.id／WO.id）；REC.entry.amountreceived；REC.currency_number；REC.entry.receiveddate | 各笔收款按全额计入合同币种（异币种按收付日期汇率）后合计，再按当前汇率折美元 | ✅ 有值 | REC 一张只有一个 sourcebillid，entry[] 是同一订单的收款明细行；每行按全额计入该订单 |
| 外销合同详情 F-M4-14 · 12.2 执行进度·收款进度 | 外销未收款金额（美元） | 平台计算 | — | — | 外销合同金额（美元）− 外销已收款（美元），小于 0 取 0 | ✅ 有值 | 现行 PRD 新列 |
| 外销合同详情 F-M4-14 · 12.2 执行进度·收款进度 | 外销已收款比率 | 平台计算 | — | — | 外销已收款 ÷ 外销合同金额；同币种按原币；不封顶 | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.2 执行进度·出库进度 | 已出库车辆数 | 平台计算 | IM＋平台·M5 | IM.vehicles.vin；IM.bizdate；IM.biztype（H 销售出库、I 销售退库） | 本合同车辆中最近一条外销出库经 M5 对应本合同、且当前节点为“已外销出库”的辆数 | ✅ 有值 | IM 无订单关联字段，出库对应外销合同由 M5 按日期规则判定 |
| 外销合同详情 F-M4-14 · 12.2 执行进度·出库进度 | 本合同车辆数 | 平台计算 | SO＋WO | SO.vehicle_vin；WO.vehicles.vins.vehicle_vin | 本合同车辆 VIN 数 | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.2 执行进度·出库进度 | 未出库车辆数 | 平台计算 | — | — | 本合同车辆数 − 已出库车辆数 | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.2 执行进度·出库进度 | 出库比率 | 平台计算 | — | — | 已出库 ÷ 本合同车辆数，注明“已出库 X 辆／共 Y 辆”；无车辆显示“-” | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.2 执行进度 | 最近一笔收款的收付日期 | 平台计算 | REC | REC.entry.receiveddate（REC.sourcebillid＝本合同） | 本合同最后一笔外销收款的收付日期；无收款显示“暂无收款” | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.3 车辆清单 | VIN | ERP 直取 | SO＋WO | SO.vehicle_vin；WO.vehicles.vins.vehicle_vin | 按合同车辆顺序；批售逐车列出；点击进入 M5 | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.3 车辆清单 | 物流节点 | 平台计算 | PO＋BL＋CC＋IM＋EXT＋平台·M5 | 见 M5 | 原样展示 M5 判定的当前物流节点 | ✅ 有值 | — |
| 外销合同详情 F-M4-14 · 12.3 车辆清单 | 外销单价 | ERP 直取 | SO＋WO | SO.deal_price；SO.deal_currency_number；WO.vehicles.deal_price；WO.deal_currency_number | 零售取 SO.deal_price；批售取本车所在行 deal_price；连同币种为一个字段 | ✅ 有值 | V1.6“外销币种”单列行已并入 |
| 外销合同详情 F-M4-14 · 12.3 车辆清单 | 外销单价（美元） | 平台计算 | SO＋WO＋平台·M11 | 同外销单价 | 按 M11 查看时当前汇率折算：USD 取原值，NGN、CNY 各按对应币种对÷R；其他币种或无汇率显示“-” | ✅ 有值 | 11-30 新增 |
| 外销合同详情 F-M4-14 · 12.3 车辆清单 | 外销出库日期 | ERP 直取 | IM＋平台·M5 | IM.bizdate；IM.vehicles.vin；IM.biztype＝H | 经 M5 对应到本合同的销售出库日期，多次全部列出；无则显示“未出库” | ✅ 有值 | — |
| 外销收款记录 F-M4-15 | 交易流水号 | ERP 直取 | REC | REC.entry.txnno | 按收款明细行，一行一笔；点击进入 M14；无收款显示“暂无收款记录” | ✅ 有值 | 与 M14 一致按 entry 行取 |
| 外销收款记录 F-M4-15 | 收付日期 | ERP 直取 | REC | REC.entry.receiveddate | 收款日期；按收付日期倒序 | ✅ 有值 | V1.6 名称“收款日期”已统一为收付日期 |
| 外销收款记录 F-M4-15 | 付款方 | ERP 直取 | REC | REC.payername | 按 M4 personal-name-mask 遮盖：3 词以上首末词完整、中间词首字母+***，2 词、单词、中文另有规则 | ✅ 有值 | 11-30 新增遮盖；payername 为文本、无客户 ID，可能与 customer_name 不一致 |
| 外销收款记录 F-M4-15 | 收款方 | ERP 直取 | REC | REC.openorg_name | 收款主体，完整展示 | ✅ 有值 | V1.6 合并行“付款方 → 收款方”已拆两列；与 M14 同取 openorg_name |
| 外销收款记录 F-M4-15 | 金额 | ERP 直取 | REC | REC.entry.amountreceived；REC.currency_number | 该行收款的全额连同币种；一张 REC 只对应一个订单 | ✅ 有值 | 已确认（11-30）：一笔收付只对应一张单据，按全额计入 |
| 外销收款记录 F-M4-15 | 金额（美元） | 平台计算 | 平台·M14 | —（取 M14 确定值） | 取 M14 按收付日期当日汇率确定的美元值，之后不随 M11 变化 | ✅ 有值 | V1.6 草稿按 M11 当前汇率，已按现行 PRD 更正 |
| 外销合同详情 F-M4-14 · 附件 | 外销合同文件 | ERP 直取 | ATT | entityNumber＝vm_saleorder／vm_wholesaleorder；businessId＝SO.id／WO.id | 外销合同（SO/WO）单据下的附件 | ✅ 有值 | 已确认外销合同文件为 SO/WO 附件 |

### M5 车辆履约（70 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 列表 F-M5-03／概要 F-M5-05 | VIN | ERP 直取 | PO＋PI＋DO＋BL＋CC＋SO＋WO＋IM | PO.vehicles.vin；PI.vehicles.vin；DO.vehicles.vin；BL.vehicles.vin；CC.vehicles.vin；SO.vehicle_vin；WO.vehicles.vins.vehicle_vin；IM.vehicles.vin | 各单据 VIN 去空白、转大写后合并去重，一个 VIN 一辆车；只采信已审核单据 | ✅ 有值 | — |
| 列表 F-M5-03／概要 F-M5-05 | 当前物流节点 | 平台计算 | PO＋BL＋CC＋IM＋EXT | 见物流节点进度 F-M5-02 各记录 | 取最新一条物流记录的节点：已外采交货／在途／已到港／已清关／已入库／已外销出库；无记录为“暂无物流记录” | ✅ 有值 | 到港节点来自外部航运数据，其余来自 ERP |
| 列表 F-M5-03／概要 F-M5-05 | 在库情况 | 平台计算 | IM | IM.vehicles.vin；IM.biztype；IM.bizdate；IM.auditdate；IM.billno | 比较最近一次入库与出库（bizdate→auditdate→billno）：在库／不在库／无出入库记录 | ✅ 有值 | 已确认（11-30）：按关联 ID 匹配，ID 唯一 |
| 列表 F-M5-03／概要 F-M5-05 | 所属应收账款 | ERP 直取 | PI＋DO | PI.billno；PI.bizdate；PI.vehicles.vin；PI.srcbillid（→DO.id） | 含本车的主发票号；列表取发票日期最近一张并标共几张，概要列出全部；无则“未关联应收账款” | ✅ 有值 | 主发票＝PI.srcbillid 指向 DO；外采发票＝指向 PO |
| 列表 F-M5-03 | 外销收款情况 | 平台计算 | SO＋WO＋REC＋平台·M14 | REC.sourcebillid（→SO.id／WO.id）；REC.entry.amountreceived；REC.currency_number；SO.deal_price；WO.vehicles.deal_price | 最近外销合同的收款（各笔按全额计入，换算为合同币种）比外销单价（批售比合同合计）：无外销合同／未收款／部分收款／已收款／已有收款 | ✅ 有值 | 已确认（11-23）：REC.sourcebillid 指向 SO／WO，外销收款按此归到外销合同 |
| 列表 F-M5-03 | 预警 | 平台生成 | 平台·M8 | — | M8 提供本车未处理关联预警条数；没有时展示“无” | 🔷 平台生成 | — |
| 概要 F-M5-05 | 最近一次出入库类型 | 平台计算 | IM | IM.biztype；IM.bizdate；IM.auditdate | 最近一条出入库记录的类型名称（biztype 代码转名称）；无记录时“-” | ✅ 有值 | — |
| 概要 F-M5-05 | 最近一次出入库日期 | 平台计算 | IM | IM.bizdate | 最近一条出入库记录的业务日期；无记录时“-” | ✅ 有值 | — |
| 概要 F-M5-05 | 未处理关联预警 | 平台生成 | 平台·M8 | — | M8 提供本车未处理关联预警条数；都没有时展示“无关联预警” | 🔷 平台生成 | — |
| 概要 F-M5-05 | 已处理关联预警 | 平台生成 | 平台·M8 | — | M8 提供本车已处理关联预警条数 | 🔷 平台生成 | — |
| 车辆属性 F-M5-19 | 品牌 | ERP 直取 | PO | PO.vehicles.brand_name；PO.vehicles.vin；PO.contract_date | 取外采合同日期最近一份外采合同中本车明细行原值，不展示编码；无外采合同时“暂无记录” | ✅ 有值 | — |
| 车辆属性 F-M5-19 | 车型 | ERP 直取 | PO | PO.vehicles.model_name；PO.vehicles.vin；PO.contract_date | 取外采合同日期最近一份外采合同中本车明细行原值，不展示编码；无外采合同时“暂无记录” | ✅ 有值 | — |
| 车辆属性 F-M5-19 | 外饰颜色 | ERP 直取 | PO | PO.vehicles.modelcolor_name；PO.vehicles.vin；PO.contract_date | 取外采合同日期最近一份外采合同中本车明细行原值，不展示编码；无外采合同时“暂无记录” | ✅ 有值 | — |
| 物流节点进度 F-M5-02 | 外采交货记录（日期、外采合同号） | ERP 直取 | PO | PO.vehicles.deliverydate；PO.contract_number；PO.vehicles.vin | 每份含本车且有交货日期的外采合同一条 | ✅ 有值 | 已确认（11-24）：PO.vehicles.deliverydate 即外采交货日期，客户上线时提供准确日期 |
| 物流节点进度 F-M5-02 | 装船记录（日期、提单号） | ERP 直取 | BL | BL.shipment_date；BL.billno；BL.vehicles.vin | 每张含本车的提单一条，转运时多条 | ✅ 有值 | 已确认（11-23）：BL.billno 即提单号 |
| 物流节点进度 F-M5-02 | 到港记录（日期、提单号） | 外部数据 | EXT＋BL | EXT 到港日期；BL.billno | 取 M12 外部航运数据中本车所在提单的到港日期，每张提单一条 | 🌐 外部数据 | 外部航运跟踪数据（按提单号／船名航次），不属于 ERP，无需 ERP 补充 |
| 物流节点进度 F-M5-02 | 清关记录（日期、清关单号） | ERP 直取 | CC | CC.bizdate；CC.billno；CC.vehicles.vin | 每张列有本车的清关单一条 | ✅ 有值 | — |
| 物流节点进度 F-M5-02 | 入库记录（日期、出入库单号、类型） | ERP 直取 | IM | IM.bizdate；IM.billno；IM.biztype（A、I）；IM.vehicles.vin | 只有 A 采购入库（展示内销收货）、I 销售退库各生成一条；其他入库类型不生成 | ✅ 有值 | — |
| 物流节点进度 F-M5-02 | 外销出库记录（日期、外销合同号） | ERP 直取 | IM＋SO＋WO | IM.bizdate（biztype=H）；IM.billno；SO.contractno／WO.contractno | 每条 H 销售出库一条，归到日期不晚于出库日的最近外销合同；无合同时展示 IM.billno | ✅ 有值 | — |
| 出入库记录 F-M5-11 | 出入库单号 | ERP 直取 | IM | IM.billno | 原值展示，不可点击 | ✅ 有值 | — |
| 出入库记录 F-M5-11 | 方向 | 平台计算 | IM | IM.biztype | 入库：A、C、E、F、I；出库：B、D、G、H、J、K、L；其他代码不采信（M15 不展示单据级的接收结果） | ✅ 有值 | 已确认（11-24）：出入库方向按此划分 |
| 出入库记录 F-M5-11 | 出入库类型 | ERP 直取 | IM | IM.biztype | 代码转名称展示；A 展示“内销收货”、H 展示“外销出库”，其余按 ERP 类型名 | ✅ 有值 | ERP 只返回代码，代码与名称对照由平台维护 |
| 出入库记录 F-M5-11 | 出入库日期 | ERP 直取 | IM | IM.bizdate | 按出入库日期从新到旧排列，同日按 auditdate | ✅ 有值 | — |
| 价格链 F-M5-15 | 外采单价（原币） | 平台计算 | PI＋PO | 外采发票 PI.vehicles.amount＋PI.currency_number；无外采发票时 PO.vehicles.amount＋PO.currency_number | 取含本车最近一张外采发票的本车单价；无外采发票时取外采合同单价并标“合同价”；USD 时不另展示 | ✅ 有值 | 11-30 新增：原币与美元分两个字段；外采发票＝PI.srcbillid 指向 PO |
| 价格链 F-M5-15 | 外采单价（美元） | 平台计算 | PI＋PO＋平台·M11 | 外采发票 PI.vehicles.amount＋PI.currency_number；无外采发票时 PO.vehicles.amount＋PO.currency_number | 上一项原币原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 价格链 F-M5-15 | 主发票单价（原币） | 平台计算 | PI＋DO | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 取含本车最近一张主发票的本车单价；未开票时取主合同单价并标“合同价”；USD 时不另展示 | ✅ 有值 | 11-30 新增：原币与美元分两个字段；主发票＝PI.srcbillid 指向 DO；外采发票＝指向 PO |
| 价格链 F-M5-15 | 主发票单价（美元） | 平台计算 | PI＋DO＋平台·M11 | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 上一项原币原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 价格链 F-M5-15 | 外销单价（原币） | 平台计算 | SO＋WO | SO.deal_price＋SO.deal_currency_number；WO.vehicles.deal_price＋WO.deal_currency_number | 最近一份外销合同中本车单价：零售按 SO.vehicle_vin；批售取 VIN 所在 WO.vehicles 行 | ✅ 有值 | 已确认（11-30）：WO deal_price 为单车价 |
| 价格链 F-M5-15 | 外销单价（美元） | 平台计算 | SO＋WO＋平台·M11 | SO.deal_price＋SO.deal_currency_number；WO.vehicles.deal_price＋WO.deal_currency_number | 上一项原币原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 价格链 F-M5-15 | 外销收款金额（原币） | 平台计算 | REC＋平台·M14 | REC.entry.amountreceived；REC.currency_number；REC.sourcebillid（→SO／WO） | 最近外销合同下各笔收款按全额计入，按币种分别合计；批售标“合同合计”；无收款为“暂无收款” | ✅ 有值 | 11-30 新增：原币与美元分两个字段；已确认（11-23）：REC.sourcebillid 指向 SO／WO，外销收款按此归到外销合同 |
| 价格链 F-M5-15 | 外销收款金额（美元） | 平台计算 | REC＋平台·M14 | REC.entry.amountreceived；REC.currency_number | 各笔取 M14 按收付日期汇率确定的美元值相加；任一笔无法折算则“无法折算” | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 采购段 F-M5-16 | 外采合同号 | ERP 直取 | PO | PO.contract_number；PO.vehicles.vin | 按 VIN 找到外采合同，每份一组 | ✅ 有值 | — |
| 采购段 F-M5-16 | 外采合同日期 | ERP 直取 | PO | PO.contract_date | — | ✅ 有值 | — |
| 采购段 F-M5-16 | 外采供应商 | ERP 直取 | PO | PO.supplier_name | 按 M4 名称遮盖规则遮盖后展示（企业、个人都遮盖）；比对用原值 | ✅ 有值 | 11-30 新增：展示遮盖（规则见 M4 名称遮盖） |
| 采购段 F-M5-16 | 采购公司 | ERP 直取 | PO | PO.buyer_name | 原值完整展示 | ✅ 有值 | 不遮盖（M4 名称遮盖规则不适用） |
| 采购段 F-M5-16 | 外采合同单价 | ERP 直取 | PO | PO.vehicles.amount＋PO.currency_number | 本车在外采合同明细行中的单价（原币） | ✅ 有值 | — |
| 采购段 F-M5-16 | 外采发票号 | ERP 直取 | PI | PI.billno（PI.srcbillid＝PO.id）；PI.vehicles.vin | 逐张列出含本车的外采发票；无则“暂无外采发票”；合同未采信的发票单独一组 | ✅ 有值 | 外采发票＝PI.srcbillid 指向 PO |
| 采购段 F-M5-16 | 外采发票日期 | ERP 直取 | PI | PI.bizdate | — | ✅ 有值 | — |
| 采购段 F-M5-16 | 外采发票单价 | ERP 直取 | PI | PI.vehicles.amount＋PI.currency_number | 本车在该发票中的单价（原币）；与外采合同单价币种或金额不同时标“合同与发票单价不一致” | ✅ 有值 | — |
| 采购段 F-M5-16 | 外采单价（价格链取值） | 平台计算 | PI＋PO | 外采发票 PI.vehicles.amount＋PI.currency_number；无外采发票时 PO.vehicles.amount＋PO.currency_number | 取含本车最近一张外采发票的本车单价；无外采发票时取外采合同单价并标“合同价” | ✅ 有值 | — |
| 采购段 F-M5-16 | 外采单价（价格链取值，美元） | 平台计算 | PI＋PO＋平台·M11 | 外采发票 PI.vehicles.amount＋PI.currency_number；无外采发票时 PO.vehicles.amount＋PO.currency_number | 上一项原币原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | — |
| 采购段 F-M5-16 | 外采交货日期 | ERP 直取 | PO | PO.vehicles.deliverydate | 按 VIN 取外采合同明细行的厂家出库日期；无则“未交货” | ✅ 有值 | 已确认（11-24）：PO.vehicles.deliverydate 即外采交货日期，客户上线时提供准确日期 |
| 主合同段 F-M5-17 | 主合同号 | ERP 直取 | DO | DO.contract_number；DO.vehicles.vin | 按 VIN 找到主合同，每份一组 | ✅ 有值 | — |
| 主合同段 F-M5-17 | 主合同日期 | ERP 直取 | DO | DO.contract_date | — | ✅ 有值 | — |
| 主合同段 F-M5-17 | 主合同卖方 | ERP 直取 | DO | DO.seller_name | 原值完整展示 | ✅ 有值 | 不遮盖（M4 名称遮盖规则不适用） |
| 主合同段 F-M5-17 | 主合同买方 | ERP 直取 | DO | DO.buyer_name | 原值完整展示 | ✅ 有值 | 不遮盖（M4 名称遮盖规则不适用） |
| 主合同段 F-M5-17 | 主合同单价 | ERP 直取 | DO | DO.vehicles.amount＋DO.currency_number | 本车在主合同明细行中的单价（原币，来源原值） | ✅ 有值 | — |
| 主合同段 F-M5-17 | 主发票号 | ERP 直取 | PI | PI.billno（PI.srcbillid＝DO.id）；PI.vehicles.vin | 逐张列出含本车的主发票；未开票展示“未开票”；合同未采信的发票单独一组 | ✅ 有值 | 主发票＝PI.srcbillid 指向 DO；外采发票＝指向 PO |
| 主合同段 F-M5-17 | 主发票日期 | ERP 直取 | PI | PI.bizdate | — | ✅ 有值 | — |
| 主合同段 F-M5-17 | 主发票单价 | ERP 直取 | PI | PI.vehicles.amount＋PI.currency_number | 本车在该张主发票中的单价（原币，来源原值） | ✅ 有值 | — |
| 主合同段 F-M5-17 | 主发票单价（价格链取值） | 平台计算 | PI＋DO | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 取含本车最近一张主发票的本车单价；未开票时取主合同单价并标“合同价”；带币种 | ✅ 有值 | 含原“主发票单价币种” |
| 主合同段 F-M5-17 | 主发票单价（价格链取值，美元） | 平台计算 | PI＋DO＋平台·M11 | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 上一项原币原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | — |
| 运输与保险段 F-M5-06 | 提单号 | ERP 直取 | BL | BL.billno；BL.vehicles.vin | 每张含本车的提单一组，按装船日期从新到旧 | ✅ 有值 | 已确认（11-23）：BL.billno 即提单号 |
| 运输与保险段 F-M5-06 | 装船日期 | ERP 直取 | BL | BL.shipment_date | — | ✅ 有值 | — |
| 运输与保险段 F-M5-06 | 保单号 | ERP 直取 | INS＋BL | INS.billno；INS.bls.bl_id（＝BL.id） | 承保本车所在提单的保单逐张列出，保单号取 billno；无保单为“暂无保单” | ✅ 有值 | 已确认（2026-12-02）：billno 即保单号；V1.8 删除 policy_no 后取 billno |
| 外销段 F-M5-18 | 外销合同号 | ERP 直取 | SO＋WO | SO.contractno／WO.contractno；SO.vehicle_vin／WO.vehicles.vins.vehicle_vin | 零售按 SO.vehicle_vin、批售按 WO.vehicles.vins.vehicle_vin 找到外销合同，每份一组 | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销合同日期 | ERP 直取 | SO＋WO | SO.bizdate／WO.bizdate | 取外销订单日期 | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销卖方 | ERP 直取 | SO＋WO | SO.org_name／WO.org_name | 销售组织，原值完整展示 | ✅ 有值 | 不遮盖（M4 名称遮盖规则不适用） |
| 外销段 F-M5-18 | 外销客户 | ERP 直取 | SO＋WO | SO.customer_name／WO.customer_name | 按 M4 名称遮盖规则遮盖后展示（企业、个人都遮盖）；比对用原值 | ✅ 有值 | 11-30 新增：展示遮盖（规则见 M4 名称遮盖） |
| 外销段 F-M5-18 | 外销币种 | ERP 直取 | SO＋WO | SO.deal_currency_number／WO.deal_currency_number | — | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销单价 | ERP 直取 | SO＋WO | SO.deal_price；WO.vehicles.deal_price | 零售取 SO.deal_price；批售取本车所在 WO.vehicles 行的 deal_price | ✅ 有值 | 已确认（11-30）：WO deal_price 为单车价 |
| 外销段 F-M5-18 | 外销单价（美元） | 平台计算 | SO＋WO＋平台·M11 | SO.deal_price＋SO.deal_currency_number；WO.vehicles.deal_price＋WO.deal_currency_number | 外销单价原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销出库日期 | ERP 直取 | IM | IM.bizdate（biztype=H）；IM.vehicles.vin | 归到本合同的销售出库日期，多次全部列出；无则“未出库” | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销收款·交易流水号 | ERP 直取 | REC | REC.entry.txnno；REC.sourcebillid（→SO／WO） | 逐笔列出该合同下的收款；可进入 M14 收款详情；无则“暂无收款” | ✅ 有值 | 已确认（11-23）：REC.sourcebillid 指向 SO／WO，外销收款按此归到外销合同 |
| 外销段 F-M5-18 | 外销收款·收付日期 | ERP 直取 | REC | REC.entry.receiveddate | 与 M14 收付日期一致 | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销收款·收款币种 | ERP 直取 | REC | REC.currency_number | — | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销收款·收款金额 | ERP 直取 | REC＋平台·M14 | REC.entry.amountreceived | 该笔收款的全额（一笔外销收款只对应一份外销合同）；批售标“批售合同整体收款” | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销收款·收款金额（美元） | 平台计算 | 平台·M14 | REC.entry.amountreceived；REC.currency_number | 取 M14 按收付日期汇率确定的该笔全额的美元值；M14 暂计时标“暂计” | ✅ 有值 | — |
| 外销段 F-M5-18 | 外销收款金额合计 | 平台计算 | REC＋平台·M14 | REC.entry.amountreceived；REC.currency_number | 各笔收款按全额计入，原币按币种分别合计；无收款为“暂无收款” | ✅ 有值 | 已确认（11-23）：REC.sourcebillid 指向 SO／WO，外销收款按此归到外销合同 |
| 外销段 F-M5-18 | 最近收付日期 | 平台计算 | REC | REC.entry.receiveddate | 该合同最后一笔外销收款的收付日期；无收款为“暂无收款” | ✅ 有值 | 原“外销收款日期”改名 |

### M7a 应收查看与确权申请（38 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 债权人应收账款列表 F-M7a-01 | 主发票号 | ERP 直取 | PI | PI.billno | 同 M3 主发票号 | ✅ 有值 | — |
| 债权人应收账款列表 F-M7a-01 | 债务人 | 平台计算 | PI＋平台·M2 | PI.buyer_id；PI.buyer_name | 同 M3 债务人；未对应时展示 buyer_name | ✅ 有值 | — |
| 债权人应收账款列表 F-M7a-01 | 应收账款金额 | ERP 直取 | PI | PI.totalamount；PI.currency_number | 原币，同 M3 | ✅ 有值 | — |
| 债权人应收账款列表 F-M7a-01 | 应收账款到期日 | 平台计算 | PI＋BL | 同 M3 | 同 M3；未确定为“未确定” | ✅ 有值 | 不展示剩余天数 |
| 债权人应收账款列表 F-M7a-01 | 到期状态 | 平台计算 | 平台·M3 | — | 同 M3 | ✅ 有值 | — |
| 债权人应收账款列表 F-M7a-01 | 回款状态 | 平台计算 | PAY＋PI | — | 同 M3 | ✅ 有值 | — |
| 债权人应收账款列表 F-M7a-01 | 申请状态、申请资格 | 平台生成 | 平台·M7a | — | 申请资格引用 M3 到期／回款状态、资料校验、M8 阻断预警与申请状态判断 | 🔷 平台生成 | — |
| 应收账款详情 F-M7a-09·概要 | 债权人／债务人 | 平台计算 | PI＋平台·M2 | PI.seller_id／seller_name；PI.buyer_id／buyer_name | 同 M3；未对应时展示 ERP 名称并标“未对应平台企业” | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·概要 | 应收账款金额（原币及币种） | ERP 直取 | PI | PI.totalamount；PI.currency_number | 同 M3，不折算，企业端不展示美元值 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·概要 | 已收款金额（美元） | 平台计算 | PAY＋PI＋平台·M11 | 同 M3 | 同 M3；无法折算展示文字“无法折算” | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·概要 | 待收款金额（美元） | 平台计算 | PI＋PAY＋平台·M11 | 同 M3 | 同 M3；容差内已收清时注明 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·概要 | 应收账款起算日 | 平台计算 | PI＋BL | 同 M3 | 同 M3；未确定展示原因 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·概要 | 应收账款到期日 | 平台计算 | PI＋BL | 同 M3 | 同 M3；不展示剩余天数 | ✅ 有值 | 与 M3 不同：无剩余天数 |
| 应收账款详情 F-M7a-09·概要 | 到期状态／回款状态 | 平台计算 | 平台·M3 | — | 同 M3 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主发票 | 主发票号、主发票日期 | ERP 直取 | PI | PI.billno；PI.bizdate | 同 M3 基础交易·主发票 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主发票 | 主发票金额（原币及币种） | ERP 直取 | PI | PI.totalamount；PI.currency_number | 同 M3 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主发票 | 主发票金额（美元） | 平台计算 | PI＋平台·M11 | PI.totalamount；PI.currency_number | 同 M3，按本页当前汇率 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主发票 | 账期 | ERP 直取 | PI | PI.paymentterms | 主发票账款天数；缺失展示“-” | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主发票 | 主发票附件 | ERP 直取 | ATT | ATT.list(entityNumber=abd_custbill03, businessId=PI.id) | 同 M3 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主合同 | 主合同号、主合同日期 | ERP 直取 | PI＋DO | PI.srcbillid → DO.id；DO.contract_number；DO.contract_date | 同 M3；主合同不存在时整部分为“主合同未取得” | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主合同 | 主合同金额（原币及币种） | ERP 直取 | DO | DO.contact_price；DO.currency_number | 同 M3 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主合同 | 主合同金额（美元） | 平台计算 | DO＋平台·M11 | DO.contact_price；DO.currency_number | 同 M3；金额未提供时为“未提供” | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主合同 | 价格条款 | ERP 直取 | DO | DO.incoterms | 按 ERP 原值展示，与付款条件放在一起 | ✅ 有值 | 已确认（11-30）：删除合同账期，改为展示价格条款 |
| 应收账款详情 F-M7a-09·主合同 | 主合同付款条件 | ERP 直取 | DO | DO.paycondition | 同 M3 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·主合同 | 主合同附件 | ERP 直取 | ATT | ATT.list(entityNumber=abd_custbill06, businessId=DO.id) | 同 M3 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·车辆清单 | 车辆数量 | 平台计算 | PI | PI.vehicles | 主发票车辆明细行数；无车辆为“暂无车辆” | ✅ 有值 | M3 无此项 |
| 应收账款详情 F-M7a-09·车辆清单 | VIN | ERP 直取 | PI | PI.vehicles.vin | 按 ERP 顺序；不可点击 | ✅ 有值 | — |
| 应收账款详情 F-M7a-09·车辆清单 | 主发票单价（原币及币种） | ERP 直取 | PI | PI.vehicles.amount；PI.currency_number | 本车在本主发票中的原币单价，不折算 | ✅ 有值 | 与 M3 不同：M3 运营端展示美元 |
| 应收账款详情 F-M7a-09·确权申请 | 当前申请结果、历次申请 | 平台生成 | 平台·M7a | — | 申请编号、申请状态、原因、发起时间 | 🔷 平台生成 | — |
| 申请详情与当次依据 F-M7a-06·9.1／9.2 | 申请编号、申请状态、发起人、发起时间、发起方式、处理记录 | 平台生成 | 平台·M7a | — | 平台记录；债权人、债务人、应收账款金额取当次依据 | 🔷 平台生成 | — |
| 申请详情与当次依据 F-M7a-06·当次依据 9.3 | 到期状态、回款状态 | 平台计算 | 平台·M3 | — | 提交成功时按 M3 当前值一次性记录，之后不随 ERP、汇率变化；取值同 M3 | ✅ 有值 | — |
| 申请详情与当次依据 F-M7a-06·当次依据 9.3 | 应收账款编号、债权人、债务人、应收账款金额、应收账款起算日、应收账款到期日 | 平台计算 | PI＋BL＋平台·M2 | PI.seller_id、buyer_id、totalamount、currency_number；BL.shipment_date；PI.paymentterms | 提交成功时按 M3 当前值一次性记录，之后不随 ERP、汇率变化；金额另存美元值与汇率，只供核验 | ✅ 有值 | — |
| 申请详情与当次依据 F-M7a-06·当次依据 9.3 | 主发票号、主发票日期、主发票金额、主发票金额（美元）、账期、主发票附件 | ERP 直取 | PI＋ATT＋平台·M11 | PI.billno、bizdate、totalamount、currency_number、paymentterms；ATT(abd_custbill03, PI.id) | 提交成功时按 M3 当前值一次性记录，之后不随 ERP、汇率变化；美元按提交时汇率；附件为当时版本 | ✅ 有值 | — |
| 申请详情与当次依据 F-M7a-06·当次依据 9.3 | 主合同号、主合同日期、主合同金额、主合同金额（美元）、价格条款、主合同付款条件、主合同附件 | ERP 直取 | DO＋ATT＋平台·M11 | DO.contract_number、contract_date、contact_price、currency_number、incoterms、paycondition；ATT(abd_custbill06, DO.id) | 提交成功时按 M3 当前值一次性记录，之后不随 ERP、汇率变化；账期 DO 无字段，记“-” | ✅ 有值 | 已确认（11-30）：删除主合同账期，改为价格条款（DO.incoterms） |
| 申请详情与当次依据 F-M7a-06·当次依据 9.3 | 车辆数量、VIN、主发票单价（原币及币种） | ERP 直取 | PI | PI.vehicles.vin、amount；PI.currency_number | 提交成功时按 M3 当前值一次性记录，之后不随 ERP、汇率变化；单价按原币 | ✅ 有值 | — |
| 申请详情与当次依据 F-M7a-06·当次依据 9.3 | 已收款金额（美元）、待收款金额（美元） | 平台计算 | PAY＋PI＋平台·M11 | 同 M3 | 提交成功时按 M3 当前值一次性记录，之后不随 ERP、汇率变化；按提交时汇率 | ✅ 有值 | — |
| 申请详情与当次依据 F-M7a-06·当次依据 9.3 | 折算汇率 | 平台生成 | 平台·M11 | — | 提交成功时 M11 当前汇率及生效时间；原币为 USD 时不展示 | 🔷 平台生成 | — |
| 批量发起确权申请 F-M7a-04·确认 8.2 | 逐笔清单与应收账款金额合计 | 平台计算 | PI＋BL＋平台·M11 | PI.billno、totalamount、currency_number | 逐笔取 M3 当前值；合计按确认时汇率折美元，任一笔无法折算则合计“无法折算” | ✅ 有值 | 跨币种合计以 USD |

### M7b 确权待办与确认处理（12 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 确权申请列表 F-M7b-01 | 主发票号 | ERP 直取 | PI | PI.billno | 取 M7a 当次依据 | ✅ 有值 | — |
| 确权申请列表 F-M7b-01 | 债权人 | 平台计算 | PI＋平台·M2 | PI.seller_id；PI.seller_name | 取当次依据中的债权人企业名称 | ✅ 有值 | — |
| 确权申请列表 F-M7b-01 | 应收账款金额 | ERP 直取 | PI | PI.totalamount；PI.currency_number | 取当次依据原币，不随资料或汇率变化 | ✅ 有值 | 与 M3 不同：取当次依据 |
| 确权申请列表 F-M7b-01 | 应收账款到期日 | 平台计算 | PI＋BL | 同 M3 | 取发起时的到期日 | ✅ 有值 | — |
| 确权申请列表 F-M7b-01 | 申请编号、发起时间、申请状态、状态更新时间、待办数量 | 平台生成 | 平台·M7a | — | 平台记录 | 🔷 平台生成 | — |
| 申请详情与当次依据 F-M7b-02 | 申请信息（债权人、债务人、应收账款金额）、当次依据 | 平台计算 | 平台·M7a＋DO＋BL＋PAY＋ATT | 同 M7a 当次依据 | 同 M7a 当次依据，全部内容可见 | ✅ 有值 | — |
| 申请详情与当次依据 F-M7b-02 | 处理记录、驳回原因 | 平台生成 | 平台·M7a | — | 平台记录；驳回原因按原文 | 🔷 平台生成 | — |
| 应收账款详情 F-M7b-05·概要 | 债权人、债务人、应收账款编号、应收账款金额、已收款金额（美元）、待收款金额（美元）、应收账款起算日、应收账款到期日、到期状态、回款状态 | 平台计算 | PI＋BL＋PAY＋平台·M2 | 同 M7a 应收账款详情 | 同 M7a 详情（M3 当前资料）；债权人不会缺失 | ✅ 有值 | — |
| 应收账款详情 F-M7b-05·主发票 | 主发票号、主发票日期、主发票金额、主发票金额（美元）、账期、主发票附件 | ERP 直取 | PI＋ATT＋平台·M11 | 同 M7a | 同 M7a；账期缺失“-” | ✅ 有值 | — |
| 应收账款详情 F-M7b-05·主合同 | 主合同号、主合同日期、主合同金额、主合同金额（美元）、价格条款、主合同付款条件、主合同附件 | ERP 直取 | PI＋DO＋ATT＋平台·M11 | 同 M7a | 同 M7a；账期 DO 无字段，展示“-” | ✅ 有值 | 已确认（11-30）：删除主合同账期，改为价格条款（DO.incoterms） |
| 应收账款详情 F-M7b-05·车辆清单 | 车辆数量、VIN、主发票单价（原币及币种） | ERP 直取 | PI | PI.vehicles.vin、amount；PI.currency_number | 同 M7a | ✅ 有值 | — |
| 应收账款详情 F-M7b-05·确权申请结果 | 申请编号、申请状态、原因 | 平台生成 | 平台·M7a | — | 发给本企业的最近一笔申请 | 🔷 平台生成 | — |

### M8 风控预警（30 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RK-01 VIN 重复 | 主发票车辆 VIN；在融资资产当次依据车辆 | 平台计算 | PI＋平台·M9 | PI.vehicles.vin（PI.srcbillid＝DO.id）；M9 当次依据车辆 | 同一 VIN 占用两笔及以上不同应收账款即触发 | ✅ 有值 | 在融资资产占用来自平台 M9 数据 |
| RK-03 发票金额与车辆明细不一致 | 主发票车辆单价合计；主发票金额 | 平台计算 | PI | PI.vehicles.amount（合计）；PI.totalamount；PI.currency_number | 主发票车辆单价合计（PI.vehicles.amount）≠ PI.totalamount 即触发 | ✅ 有值 | 已确认（11-30）：主发票金额只取 totalamount，不论有无折扣 |
| RK-04 主发票与主合同主体不一致 | 主发票卖方、买方；主合同卖方、买方 | 平台计算 | PI＋DO | PI.seller_id、buyer_id（name）；PI.srcbillid→DO.seller_id、buyer_id（name） | 两方都有 ID 按 ID 比较，否则按名称口径比较 | ✅ 有值 | — |
| RK-06 主发票单价与主合同单价不一致 | 同一 VIN 的主发票单价、主合同单价及币种 | 平台计算 | PI＋DO | PI.vehicles.vin、amount、PI.currency_number；DO.vehicles.vin、amount、DO.currency_number | 按 VIN 比较，币种不同或金额不同即触发 | ✅ 有值 | — |
| RK-07 基础交易合同日期存疑 | 主合同日期；主发票日期 | 平台计算 | DO＋PI | DO.contract_date；PI.bizdate | 主合同日期晚于主发票日期即触发 | ✅ 有值 | — |
| RK-08 账款起算日不一致 | ERP 账款起算日；应收账款起算日（M3） | 平台计算 | PI＋BL | PI.paymentstartdate；应收账款起算日按 M3（BL.shipment_date） | ERP 值与 M3 平台计算值不同即提示 | ✅ 有值 | — |
| RK-09 账款到期日不一致 | ERP 账款到期日；应收账款到期日（M3） | 平台计算 | PI＋BL | PI.paymentduedate；应收账款到期日按 M3（起算日＋PI.paymentterms） | ERP 值与 M3 平台计算值不同即提示 | ✅ 有值 | — |
| RK-34 平台企业名称与 ERP 名称不一致 | 平台企业名称、英文名称；ERP 名称 | 平台计算 | PI＋平台·M2 | PI.seller_name、buyer_name（按关联的 seller_id／buyer_id）；M2 企业名称、企业英文名称 | 按 M2 名称一致口径，两名称都不一致即触发 | ✅ 有值 | 依赖平台 M2 企业资料与关联结果 |
| RK-36 核心资料变更 | 主发票日期、主合同买方、币种、金额、账期、VIN 与主发票单价 | 平台计算 | PI | PI.bizdate；buyer_id/buyer_name；currency_number；totalamount；paymentterms；vehicles.vin、amount | 再次取得值与 M3 原资料不同即触发；卖方不比较 | ✅ 有值 | 原资料由平台 M3 保存 |
| RK-10 回款风险 | 剩余天数；回款状态；终端回款进度 | 平台计算 | PI＋BL＋PAY＋REC＋SO＋WO＋平台·M11 | 按 M3 口径：到期日（BL.shipment_date＋PI.paymentterms）；PAY.amount（主发票收款）；REC.entry.amountreceived | 按 M3 口径；剩余天数≤临近到期天数、未收清、终端回款进度<100% 同时满足 | ✅ 有值 | 临近到期天数为平台风控参数 |
| RK-11 逾期 | 到期状态；回款状态 | 平台计算 | PI＋BL＋PAY | 按 M3 口径：到期日；PAY.amount、bizdate（主发票收款） | 按 M3 口径；已到期且未收清即触发 | ✅ 有值 | — |
| RK-12 严重逾期 | 已到期天数；回款状态 | 平台计算 | PI＋BL＋PAY | 按 M3 口径：到期日；PAY.amount、bizdate（主发票收款） | 按 M3 口径；已到期天数达严重逾期天数且未收清 | ✅ 有值 | 严重逾期天数为平台风控参数 |
| RK-13 终端已回款或已售完、主合同未收齐 | 终端回款进度及达到日；终端销售进度及最后出库日；回款状态 | 平台计算 | REC＋SO＋WO＋IM＋PAY＋平台·M11 | 按 M3 口径：REC.entry.amountreceived、receiveddate（sourcebillid→SO/WO）；IM.vehicles.vin、bizdate（biztype＝H）；PAY.amount | 按 M3 口径；任一项成立、未收清且超过截留等待天数 | ✅ 有值 | 截留等待天数为平台风控参数 |
| RK-14 主发票收款主体不一致 | 回款付款方、收款方；主合同买方、卖方 | 平台计算 | PAY＋PI | PAY.payer_id/name、payee_id/name；PI.buyer_id/name、seller_id/name（PAY.pi_id→PI） | 付款方≠主合同买方或收款方≠主合同卖方即触发，按 ID 比较 | ✅ 有值 | — |
| RK-15 外采单价高于主发票单价 | 外采单价；主发票单价 | 平台计算 | PI＋PO＋DO＋平台·M11 | 按 M5 价格链：外采 PI.vehicles.amount（无发票取 PO.vehicles.amount）；主 PI.vehicles.amount（未开票取 DO.vehicles.amount） | 按 M5 价格链口径；外采单价高于主发票单价即触发，相等不触发，按主发票单价币种比较 | ✅ 有值 | 跨币种依赖 M11 当前汇率 |
| RK-16 外销单价低于主发票单价 | 外销单价；主发票单价 | 平台计算 | SO＋WO＋PI＋DO＋平台·M11 | SO.deal_price（vehicle_vin）；WO.vehicles.deal_price（vins.vehicle_vin）；主发票单价按 M5 价格链 | 按 M5 价格链口径；外销单价低于主发票单价即触发，相等不触发，每份外销合同分别比较 | ✅ 有值 | 跨币种依赖 M11 当前汇率 |
| RK-18 形式发票金额合计大于合同金额 | 主合同已开票金额、主合同金额；外采已开票金额、外采合同金额 | 平台计算 | PI＋DO＋PO＋平台·M11 | PI.totalamount 按 srcbillid 归集；DO.contact_price；PO.contact_price；currency_number | 按 M4 执行进度口径；已开票金额高于合同金额即提示 | ✅ 有值 | 跨币种依赖 M11 当前汇率 |
| RK-20 外采付款主体不一致 | 外采付款付款方、收款方；采购公司、外采供应商 | 平台计算 | PAY＋PI＋PO | PAY.payer_id/name、payee_id/name；PAY.pi_id→PI.srcbillid→PO.buyer_id/name、supplier_id/name | 付款方≠采购公司或收款方≠外采供应商即触发，按 ID 比较 | ✅ 有值 | — |
| RK-21 外采付款金额高于外采形式发票金额 | 外采已付款金额；外采发票金额 | 平台计算 | PAY＋PI＋平台·M11 | PAY.amount（按 pi_id 归集）；PI.totalamount、currency_number | 按 M4 口径；本发票下已付款高于发票金额即提示 | ✅ 有值 | — |
| RK-22 外采款项登记存疑 | 已交货车辆本发票单价合计；外采已付款金额 | 平台计算 | PI＋PO＋PAY＋平台·M11 | PI.vehicles.vin、amount；PO.vehicles.deliverydate；PAY.amount（按 pi_id 归集） | 已有外采交货日期车辆的本发票单价合计高于已付款即提示 | ✅ 有值 | — |
| RK-23 基础交易货物流存疑 | 初始提单装船日期；外采交货日期 | 平台计算 | BL＋PO | BL.vehicles.vin、shipment_date（取最早）；PO.vehicles.deliverydate | 初始提单装船日期早于外采交货日期即触发 | ✅ 有值 | — |
| RK-24 清关主体与主发票不一致 | 清关进口方、出口方；该车所在主发票的主合同买方、卖方 | 平台计算 | CC＋PI＋DO | CC.consignee_id/name、shipper_id/name、vehicles.vin；PI.vehicles.vin→srcbillid→DO.buyer_id/name、seller_id/name | 按车辆所在主发票比较，按 ERP 企业标识匹配，进口方≠买方或出口方≠卖方即提示；进口方或出口方没有企业标识时不比较 | ✅ 有值 | 已确认（11-30）：清关进口方、出口方按 ID 与主发票买方、卖方匹配 |
| RK-25 清关船名航次与提单不一致 | 清关单船名航次；提单船名航次 | 平台计算 | CC＋BL | CC.vesselname、voyageno、vehicles.vin；BL.vesselname、voyageno、vehicles.vin | 按 VIN 对应，与该车任何提单都不一致即提示 | ✅ 有值 | — |
| RK-26 BL 信息与外部数据不一致 | 船公司、船名航次、装运港、卸货港、装船日期；外部航程跟踪值 | 外部数据 | BL＋EXT | BL.carrier、vesselname、voyageno、port_loading、port_discharge、shipment_date | 任一项与外部数据不一致即触发；外部数据无本提单或该项时不比较 | 🌐 外部数据 | 外部数据按 M12 口径取得，覆盖与准确性由研发核验 |
| RK-28 车辆销售款未全部收回 | 外销收款合计；已出库车辆外销单价 | 平台计算 | REC＋SO＋WO＋IM＋平台·M11 | REC.entry.amountreceived（sourcebillid→SO/WO）；SO.deal_price；WO.vehicles.deal_price；IM.vehicles.vin（biztype＝H） | 只看已外销出库车辆，收款合计低于外销单价（合计）即提示 | ✅ 有值 | — |
| RK-29 外销收款方不一致 | 外销收款的收款方；外销卖方 | 平台计算 | REC＋SO＋WO | REC.openorg_id/name；SO/WO.org_id/name（REC.sourcebillid→SO/WO） | 收款方≠外销卖方即触发；付款方不比较 | ✅ 有值 | 已确认（11-30）：按名称比对 |
| RK-31 保险未足额覆盖 | 保单保险覆盖率；应收账款保险覆盖率 | 平台计算 | INS＋BL＋PI＋平台·M11 | 按 M13／M3 口径：INS.sum_insured、currency_number、bls.bl_id；BL.vehicles.vin、shipment_date；PI.vehicles.amount | 按 M13／M3 口径；覆盖率低于 100% 即提示 | ✅ 有值 | — |
| RK-32 保单信息与基础交易不一致 | 被保险人；覆盖车辆主合同卖方；价格条款 | 平台计算 | INS＋BL＋PI＋DO | INS.insured_party、bls.bl_id→BL.vehicles.vin；DO.seller_name、incoterms | 被保险人≠主合同卖方即提示；价格条款非 CIF/CIP 不比较 | ✅ 有值 | 已确认（11-30）：被保险人按名称比对 |
| RK-35 同一车辆被多张保单覆盖 | 覆盖本车的保单数 | 平台计算 | INS＋BL | INS.bls.bl_id→BL.vehicles.vin | 本车经关联提单出现在两张及以上保单即触发 | ✅ 有值 | — |
| RK-33 交易流水号重复 | 交易流水号 | 平台计算 | PAY＋REC | PAY.txnno；REC.entry.txnno | 同一流水号（不分大小写、忽略空格）出现在两条及以上收付登记即触发 | ✅ 有值 | REC 按明细行拆分时，同一收款单内重复流水号也会触发 |

### M9 运营审核（16 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 运营审核列表 F-M9-01 | 主发票号 | ERP 直取 | PI | PI.billno | 取当次依据 | ✅ 有值 | — |
| 运营审核列表 F-M9-01 | 债权人 | 平台计算 | PI＋平台·M2 | PI.seller_id；PI.seller_name | 取当次依据 | ✅ 有值 | — |
| 运营审核列表 F-M9-01 | 债务人 | 平台计算 | PI＋平台·M2 | PI.buyer_id；PI.buyer_name | 取当次依据 | ✅ 有值 | — |
| 运营审核列表 F-M9-01 | 应收账款金额 | ERP 直取 | PI | PI.totalamount；PI.currency_number | 取当次依据原币 | ✅ 有值 | — |
| 运营审核列表 F-M9-01 | 应收账款到期日 | 平台计算 | PI＋BL | 同 M3 | 取发起时的到期日 | ✅ 有值 | — |
| 运营审核列表 F-M9-01 | 预警 | 平台生成 | 平台·M8 | — | 同 M3 列表预警口径，取当前结果 | 🔷 平台生成 | — |
| 运营审核列表 F-M9-01 | 申请编号、债务人确认时间、上链、申请状态、状态更新时间、待审核数量 | 平台生成 | 平台·M7a | — | 平台记录 | 🔷 平台生成 | — |
| 申请详情 F-M9-02·申请信息 5.1／处理记录 5.2 | 申请编号、申请状态、发起人、发起时间、发起方式、处理记录、审核说明 | 平台生成 | 平台·M7a | — | 平台记录；债权人、债务人取当次依据 | 🔷 平台生成 | — |
| 申请详情 F-M9-02·当次依据 5.3 | 当次依据（全部分类） | 平台计算 | 平台·M7a＋DO＋BL＋PAY＋ATT | 同 M7a 当次依据 | 同 M7a；运营端缺失值显示“-” | ✅ 有值 | 已确认（11-30）：主合同改为展示价格条款 |
| 申请详情 F-M9-02·当前情况 5.4 | 当前到期状态 | 平台计算 | 平台·M3 | — | M3 当前到期状态；须为“未到期” | ✅ 有值 | — |
| 申请详情 F-M9-02·当前情况 5.4 | 当前回款状态 | 平台计算 | 平台·M3 | — | M3 当前回款状态；须为未收款或部分收款 | ✅ 有值 | — |
| 申请详情 F-M9-02·当前情况 5.4 | 资料校验 | 平台计算 | 平台·M3＋DO＋ATT | 同 M3 资料校验 | M3 F-M3-15 当前结果；须为“通过” | ✅ 有值 | — |
| 申请详情 F-M9-02·当前情况 5.4 | 资产健康度 | 平台计算 | 平台·M3 | 同 M3 进度与核对 | M3 四项指标当前值，只作提示 | ✅ 有值 | — |
| 申请详情 F-M9-02·关联风控预警 5.5 | 关联风控预警 | 平台生成 | 平台·M8 | — | 按 M8 当前结果 | 🔷 平台生成 | — |
| 审核通过 F-M9-03·上链数据 6.4 | 资产标识、交易双方、金额与期限、车辆明细、基础合同 | 平台计算 | 平台·M7a＋DO＋BL | PI.billno、totalamount、currency_number、bizdate、paymentterms、vehicles；DO.contract_number、contract_date、contact_price | 取当次依据原文上链；起算日、到期日为平台计算值 | ✅ 有值 | — |
| 审核通过 F-M9-03·上链数据 6.4／上链信息 5.7 | 文件指纹、上链记录、上链凭证 | 平台生成 | 平台·M9 | ATT（主发票、主合同附件） | 附件与当次依据只上哈希；上链时间、签名地址、凭证由平台生成 | 🔷 平台生成 | — |

### M11 汇率管理（1 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 全模块 | 汇率（1 USD = R NGN、1 USD = R CNY）、生效时间 | 平台生成 | 平台·M11 | — | 无 ERP 字段，平台维护 | 🔷 平台生成 | — |

### M12 提单信息（40 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 列表 F-M12-02／详情 F-M12-03 | 提单号 | ERP 直取 | BL | BL.billno | 以提单号识别提单；缺提单号的单据不采信 | ✅ 有值 | 已确认（11-23）：BL.billno 即提单号 |
| 列表 F-M12-02／详情 F-M12-03 | 船公司 | ERP 直取 | BL | BL.carrier | 原值展示 | ✅ 有值 | — |
| 列表 F-M12-02／详情 F-M12-03 | 船名航次 | ERP 直取 | BL | BL.vesselname＋BL.voyageno | 船名与航次组合展示，如“OCEAN STAR 025W” | ✅ 有值 | — |
| 列表 F-M12-02／详情 F-M12-03 | 装运港 | ERP 直取 | BL | BL.port_loading | 原值展示 | ✅ 有值 | — |
| 列表 F-M12-02／详情 F-M12-03 | 卸货港 | ERP 直取 | BL | BL.port_discharge | 原值展示 | ✅ 有值 | — |
| 列表 F-M12-02／详情 F-M12-03 | 装船日期 | ERP 直取 | BL | BL.shipment_date | 默认按装船日期从新到旧排列 | ✅ 有值 | — |
| 列表 F-M12-02／详情 F-M12-03 | 车辆数 | 平台计算 | BL | BL.vehicles.vin | 不重复 VIN 个数（去空白、不区分大小写） | ✅ 有值 | — |
| 列表 F-M12-02／详情 F-M12-03 | 提单货值（美元） | 平台计算 | BL＋PI＋DO＋平台·M11 | BL.vehicles.vin；主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 逐车取 M5 价格链主发票单价折美元后合计，含合同价车；任一车缺值或无法折算、无车辆时为“-” | ✅ 有值 | 修正：未开票车辆按主合同单价（合同价）计入 |
| 列表 F-M12-02／航程与到港 F-M12-05 | 到港日期 | 外部数据 | EXT | EXT 到港日期 | 取外部航运数据中本提单到港日期；有跟踪数据且尚未到港展示“未到港”，无跟踪数据时为“-” | 🌐 外部数据 | 外部航运跟踪数据（按提单号／船名航次），不属于 ERP，无需 ERP 补充 |
| 列表 F-M12-02／清关进度 F-M12-06 | 清关状态 | 平台计算 | BL＋CC | BL.vehicles.vin；CC.vehicles.vin | 已清关车辆数 k、车辆总数 N：k=0 未清关；0<k<N 部分清关；k=N>0 全部清关 | ✅ 有值 | — |
| 列表 F-M12-02 | 预警 | 平台生成 | 平台·M8 | — | M8 提供本提单（含清关单）未处理关联预警条数；没有时“无” | 🔷 平台生成 | — |
| 详情 F-M12-03 | 发货人 | ERP 直取 | BL | BL.shipper_name（BL.shipper_id） | 原值完整展示，不遮盖 | ✅ 有值 | V1.7 改为 id＋名称；不遮盖；M8 比对可按 id |
| 详情 F-M12-03 | 收货人 | ERP 直取 | BL | BL.consignee_name（BL.consignee_id） | 原值完整展示，不遮盖 | ✅ 有值 | V1.7 改为 id＋名称；不遮盖；M8 比对可按 id |
| 详情 F-M12-03 | 集装箱数 | 平台计算 | BL | BL.cntrs.cntrno | 本提单登记的不重复集装箱个数 | ✅ 有值 | — |
| 详情 F-M12-03 | 集装箱号 | ERP 直取 | BL | BL.cntrs.cntrno | 按提单登记的集装箱列出，不对应到车辆 | ✅ 有值 | — |
| 详情 F-M12-03 | 未处理关联预警 | 平台生成 | 平台·M8 | — | M8 提供未处理条数；都没有时“无关联预警” | 🔷 平台生成 | — |
| 详情 F-M12-03 | 已处理关联预警 | 平台生成 | 平台·M8 | — | M8 提供已处理条数 | 🔷 平台生成 | — |
| 航程与到港 F-M12-05 | 航程状态 | 外部数据 | EXT | EXT 到港日期 | 外部数据有到港日期为“已到港”，否则“在途”；不按装船或清关日期推算 | 🌐 外部数据 | 外部航运跟踪数据（按提单号／船名航次），不属于 ERP，无需 ERP 补充 |
| 航程与到港 F-M12-05 | 航程跟踪（时间、地点、动态） | 外部数据 | EXT | EXT 航程动态 | 船舶动态和集装箱动态一起按时间从新到旧逐条展示；没有时“暂无航程动态” | 🌐 外部数据 | 外部航运跟踪数据（按提单号／船名航次），不属于 ERP，无需 ERP 补充 |
| 清关进度 F-M12-06 | 已清关车辆数／车辆总数 | 平台计算 | BL＋CC | BL.vehicles.vin；CC.vehicles.vin | 详情展示“已清关 k／共 N 辆”，按 VIN 对应 | ✅ 有值 | — |
| 清关单 F-M12-06 | 清关单号 | ERP 直取 | CC | CC.billno；CC.vehicles.vin | 列出 VIN 与本提单车辆对应的清关单，按清关日期从新到旧 | ✅ 有值 | — |
| 清关单 F-M12-06 | 清关日期 | ERP 直取 | CC | CC.bizdate | — | ✅ 有值 | — |
| 清关单 F-M12-06 | 进口方 | ERP 直取 | CC | CC.consignee_name（CC.consignee_id） | 原值完整展示，不遮盖 | ✅ 有值 | V1.7 改为 id＋名称；不遮盖；M8 比对可按 id |
| 清关单 F-M12-06 | 出口方 | ERP 直取 | CC | CC.shipper_name（CC.shipper_id） | 原值完整展示，不遮盖 | ✅ 有值 | V1.7 改为 id＋名称；不遮盖；M8 比对可按 id |
| 清关单 F-M12-06 | 船名航次 | ERP 直取 | CC | CC.vesselname＋CC.voyageno | — | ✅ 有值 | — |
| 清关单 F-M12-06 | 集装箱号 | ERP 直取 | CC | CC.cntrs[].cntrno | 按清关单展示集装箱明细中的集装箱号，供集装箱号查找使用；不对应到车辆，缺失按现行 PRD 缺失值规则展示 | ✅ 有值 | 已确认（2026-12-02）：使用 cntrs[].cntrno；顶层 cntrno 将从接口表删除，不作回退来源 |
| 清关单 F-M12-06 | 本提单中对应车辆数 | 平台计算 | CC＋BL | CC.vehicles.vin；BL.vehicles.vin | 清关单 VIN 中属于本提单的个数 | ✅ 有值 | — |
| 车辆清单 F-M12-07 | VIN | ERP 直取 | BL | BL.vehicles.vin | 按提单车辆顺序，去重后展示规范写法 | ✅ 有值 | — |
| 车辆清单 F-M12-07 | 主发票单价 | 平台计算 | PI＋DO | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 按 M5 价格链：最近主发票本车单价；未开票取主合同单价标“合同价”；无则“未关联主合同” | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 车辆清单 F-M12-07 | 主发票单价（美元） | 平台计算 | PI＋DO＋平台·M11 | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 上一项原币原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 车辆清单 F-M12-07 | 清关单号 | ERP 直取 | CC | CC.billno；CC.vehicles.vin | 取清关日期最近一张并标共几张；无则“未清关” | ✅ 有值 | — |
| 车辆清单 F-M12-07 | 清关日期 | ERP 直取 | CC | CC.bizdate | 同清关单号所取的一张；无则“未清关” | ✅ 有值 | — |
| 车辆清单 F-M12-07 | 清关进口方 | ERP 直取 | CC | CC.consignee_name（CC.consignee_id） | 原值完整展示，不遮盖；无则“未清关” | ✅ 有值 | V1.7 改为 id＋名称；不遮盖；M8 比对可按 id |
| 车辆清单 F-M12-07 | 清关出口方 | ERP 直取 | CC | CC.shipper_name（CC.shipper_id） | 原值完整展示，不遮盖；无则“未清关” | ✅ 有值 | V1.7 改为 id＋名称；不遮盖；M8 比对可按 id |
| 车辆清单 F-M12-07 | 清关船名航次 | ERP 直取 | CC | CC.vesselname＋CC.voyageno | 无则“未清关” | ✅ 有值 | — |
| 关联保单 F-M12-08 | 保单号 | ERP 直取 | INS | INS.billno；INS.bls.bl_id（＝BL.id） | 关联提单含本提单的已审核保单，按保单日期从新到旧；保单号取 billno | ✅ 有值 | 已确认（2026-12-02）：billno 即保单号；V1.8 删除 policy_no 后取 billno |
| 关联保单 F-M12-08 | 保单日期 | ERP 直取 | INS | INS.policy_date | — | ✅ 有值 | — |
| 关联保单 F-M12-08 | 保险公司 | ERP 直取 | INS | INS.policy_company | 原值完整展示，不遮盖 | ✅ 有值 | — |
| 附件 F-M12-09 | 提单附件 | ERP 直取 | ATT | entityNumber=abd_custbill05；businessId=BL.id；rows[].attachmentId、name | 本提单全部附件，不细分类别；没有时“暂无附件” | ✅ 有值 | 已确认（11-24）：附件只按所属单据区分，不再细分类别 |
| 附件 F-M12-09 | 清关单附件 | ERP 直取 | ATT | entityNumber=abd_custbill08；businessId=CC.id；rows[].attachmentId、name | 对应清关单的全部附件，可区分属于哪张清关单；无清关单为“暂无清关单” | ✅ 有值 | 已确认（11-24）：附件只按所属单据区分，不再细分类别 |

### M13 保单信息（24 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 列表 F-M13-02／详情 F-M13-03 | 保单号 | ERP 直取 | INS | INS.billno | 保单号取 billno，供展示、查找、排列与跨模块编号跳转使用；以 INS.id 识别同一张保单 | ✅ 有值 | 已确认（2026-12-02）：billno 即保单号；V1.8 删除 policy_no 后取 billno |
| 列表 F-M13-02／详情 F-M13-03 | 保单日期 | ERP 直取 | INS | INS.policy_date | 只展示，不参与计算；默认按其从新到旧排列 | ✅ 有值 | — |
| 列表 F-M13-02／详情 F-M13-03 | 保险公司 | ERP 直取 | INS | INS.policy_company | 原值完整展示，不遮盖；列表可按其筛选 | ✅ 有值 | — |
| 列表 F-M13-02／详情 F-M13-03 | 被保险人 | ERP 直取 | INS | INS.insured_party | 原值完整展示，不遮盖 | ✅ 有值 | — |
| 列表 F-M13-02／保障核对 F-M13-04 | 保险金额（美元） | 平台计算 | INS＋平台·M11 | INS.sum_insured＋INS.currency_number | 保险金额原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | — |
| 列表 F-M13-02 | 关联提单数 | 平台计算 | INS | INS.bls.bl_id | 关联提单张数，未采信提单也计入 | ✅ 有值 | — |
| 列表 F-M13-02／保障核对 F-M13-04 | 车辆数（覆盖车辆数） | 平台计算 | INS＋BL | INS.bls.bl_id→BL.vehicles.vin | 已采信关联提单上的 VIN 去重计数，未采信提单车辆不计 | ✅ 有值 | — |
| 列表 F-M13-02 | 预警 | 平台生成 | 平台·M8 | — | M8 提供本保单未处理关联预警条数；没有时“无” | 🔷 平台生成 | — |
| 详情 F-M13-03 | 投保人 | ERP 直取 | INS | INS.policy_holder | 原值完整展示，不遮盖 | ✅ 有值 | — |
| 详情 F-M13-03 | 币种 | ERP 直取 | INS | INS.currency_number | — | ✅ 有值 | — |
| 详情 F-M13-03 | 保险金额 | ERP 直取 | INS | INS.sum_insured＋INS.currency_number | 整张保单保险金额（原币），带币种 | ✅ 有值 | — |
| 详情 F-M13-03 | 未处理关联预警 | 平台生成 | 平台·M8 | — | M8 提供未处理条数；都没有时“无关联预警” | 🔷 平台生成 | — |
| 详情 F-M13-03 | 已处理关联预警 | 平台生成 | 平台·M8 | — | M8 提供已处理条数 | 🔷 平台生成 | — |
| 保障核对 F-M13-04 | 保险货值（美元） | 平台计算 | INS＋BL＋PI＋DO＋平台·M11 | INS.bls.bl_id；BL.vehicles.vin；主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 覆盖车辆主发票单价（美元，M5 价格链，含合同价）合计；有车缺值、提单未采信或无车时无法计算 | ✅ 有值 | — |
| 保障核对 F-M13-04 | 保险覆盖率 | 平台计算 | — | — | 保险金额（美元）÷ 保险货值（美元），两位小数向下截取；分母为 0 或缺值时无法计算 | ✅ 有值 | — |
| 车辆清单 F-M13-05 | VIN | ERP 直取 | INS＋BL | INS.bls.bl_id→BL.vehicles.vin | 已采信关联提单车辆按 VIN 去重；按提单号、VIN 排列 | ✅ 有值 | — |
| 车辆清单 F-M13-05 | 提单号 | ERP 直取 | BL | BL.billno | 本车所在的本保单关联提单，在两张上时都列出 | ✅ 有值 | 已确认（11-23）：BL.billno 即提单号 |
| 车辆清单 F-M13-05 | 主发票单价 | 平台计算 | PI＋DO | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 按 M5 价格链取值，合同价标“合同价”；都没有时“无主发票单价” | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 车辆清单 F-M13-05 | 主发票单价（美元） | 平台计算 | PI＋DO＋平台·M11 | 主发票 PI.vehicles.amount＋PI.currency_number；无主发票时 DO.vehicles.amount＋DO.currency_number | 上一项原币原币按 M11 当前汇率折算（NGN 用 1 USD＝R NGN，CNY 用 1 USD＝R CNY）；USD 取原值；其他币种无法折算；无汇率为无可用汇率 | ✅ 有值 | 11-30 新增：原币与美元分两个字段 |
| 车辆清单 F-M13-05 | 车辆保险金额（美元） | 平台计算 | — | — | 主发票单价（美元）× 本保单保险覆盖率，四舍五入两位；覆盖率无法计算时同为无法计算 | ✅ 有值 | — |
| 关联提单 F-M13-06 | 提单号 | ERP 直取 | INS＋BL | INS.bls.bl_id→BL.billno | 按装船日期从新到旧；提单未采信时标“提单未采信”、不可点击，取不到号显示“-” | ✅ 有值 | 已确认（11-23）：BL.billno 即提单号 |
| 关联提单 F-M13-06 | 装船日期 | ERP 直取 | BL | BL.shipment_date | 提单未采信时“-” | ✅ 有值 | — |
| 关联提单 F-M13-06 | 车辆数 | 平台计算 | BL | BL.vehicles.vin | 该提单不重复 VIN 个数；提单未采信时“-” | ✅ 有值 | — |
| 附件 F-M13-06 | 保单附件 | ERP 直取 | ATT | entityNumber=abd_custbill07；businessId=INS.id；rows[].attachmentId、name | 本保单全部附件统一列为保单附件，不细分类别；没有时“暂无附件” | ✅ 有值 | 已确认（11-24）：附件只按所属单据区分，不再细分类别 |

### M14 资金收付（23 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 采信与分类 F-M14-01 | 收付记录的单位 | 平台计算 | PAY＋REC | PAY.id；REC.id＋REC.entry[].id | PAY 一张单据为一笔收付记录；REC 按收款明细行（entry）各为一笔，各有日期、金额、流水号 | ✅ 有值 | 已确认（11-30）：收款单每行明细为一笔收付记录 |
| 采信与分类 F-M14-01 | 采信条件（已审核） | 平台计算 | PAY＋REC | PAY.auditor_id；REC.auditor_id；modifytime（增量） | auditor_id 有值视为已审核，只采信这类单据；按 modifytime 增量取得，内容变化后以新内容为准 | ✅ 有值 | 已确认（11-30）：审核人 auditor_id 有值即审核通过；不考虑物理删除 |
| 采信与分类 F-M14-01 | 移除（反审核、作废） | 平台计算 | PAY＋REC | PAY.auditor_id；REC.auditor_id | auditor_id 由有值变为空时从本模块移除；不考虑物理删除 | ✅ 有值 | 已确认（11-30）：不考虑物理删除 |
| 采信与分类 F-M14-01 | 不进入本模块：无法判定收付类型 | 平台计算 | PAY＋PI＋REC | PAY.pi_id→PI.srcbillid；REC.sourcebillid | PAY.pi_id 为空、所指发票未取得或 srcbillid 不指向 DO/PO；REC.sourcebillid 为空，不进入本模块（M15 不展示单据级的接收结果） | ✅ 有值 | — |
| 采信与分类 F-M14-01 | 不进入本模块：缺少金额或币种 | 平台计算 | PAY＋REC | PAY.amount、currency_number；REC.entry.amountreceived、REC.currency_number | 任一为空时不进入本模块（M15 不展示单据级的接收结果） | ✅ 有值 | — |
| 列表 F-M14-02／详情的内容 6.1 | 收付类型 | 平台计算 | PAY＋PI＋REC | PAY.pi_id→PI.id，PI.srcbillid→DO.id／PO.id；REC | pi_id 所指发票 srcbillid 指向 DO＝主发票收款，指向 PO＝外采付款；REC＝外销收款 | ✅ 有值 | 11-30 新增：类型名称为外采付款／主发票收款／外销收款；PI.biztype 取值未列枚举，不作判定依据 |
| 列表 F-M14-02／详情的内容 6.1 | 交易流水号 | ERP 直取 | PAY＋REC | PAY.txnno；REC.entry.txnno | 按原值展示；未提供展示“-”仍可进详情 | ✅ 有值 | — |
| 列表 F-M14-02／详情的内容 6.1 | 收付日期 | ERP 直取 | PAY＋REC | PAY.bizdate；REC.entry.receiveddate | 按原样展示，不做时区换算；默认按收付日期从新到旧排序 | ✅ 有值 | REC 表头 bizdate 不作收付日期 |
| 列表 F-M14-02／详情的内容 6.1 | 付款方 | ERP 直取 | PAY＋REC | PAY.payer_name（payer_id）；REC.payername | 外销收款的付款方（外销客户）按 M4 名称遮盖展示，其余完整展示 | ✅ 有值 | REC 付款方只有名称、无 ERP 主体 ID |
| 列表 F-M14-02／详情的内容 6.1 | 收款方 | ERP 直取 | PAY＋REC | PAY.payee_name（payee_id）；REC.openorg_name（openorg_id） | 外采付款的收款方（外采供应商）按 M4 名称遮盖展示，其余完整展示 | ✅ 有值 | REC 收款方取核算组织 |
| 列表 F-M14-02／详情的内容 6.1 | 金额 | ERP 直取 | PAY＋REC | PAY.amount＋currency_number；REC.entry.amountreceived＋REC.currency_number | 这笔收付的原币金额及币种代码，原值展示，数值在前、币种代码在后，带千分位 | ✅ 有值 | — |
| 列表 F-M14-02／详情的内容 6.1 | 金额（美元） | 平台计算 | PAY＋REC＋平台·M11 | PAY.amount、currency_number、bizdate；REC.entry.amountreceived、currency_number、entry.receiveddate | USD 取原值；NGN、CNY ÷ 收付日期（UTC+1）当日终 M11 对应币种对的汇率，确定后不变；当日及以后暂计；其他币种无法折算 | ✅ 有值 | 替代原“查看时当前汇率”口径 |
| 详情的内容 6.1 | 所用汇率（NGN、CNY 收付） | 平台计算 | 平台·M11 | — | 展示确定金额（美元）所用 M11 汇率值及生效时间；暂计时展示暂计汇率 | 🔷 平台生成 | — |
| 详情的内容 6.1 | 关联预警 | 平台生成 | 平台·M8 | — | M8 提供本记录未处理、已处理条数及入口；都没有时“无关联预警” | 🔷 平台生成 | — |
| 基本信息·关联业务 F-M14-04 | 外采发票号（外采付款） | ERP 直取 | PAY＋PI | PAY.pi_billno（pi_id→PI.billno，PI.srcbillid＝PO.id） | 展示“外采发票＋编号”，进 M4 外采合同详情并定位该发票 | ✅ 有值 | — |
| 基本信息·关联业务 F-M14-04 | 应收账款编号＋主发票号（主发票收款） | 平台计算 | PAY＋PI＋平台·M3 | PAY.pi_billno（pi_id→PI.billno，PI.srcbillid＝DO.id）；应收账款编号由 M3 生成 | 主发票已形成应收账款时展示两者并进 M3；未形成时只展示主发票号，不可点击 | ✅ 有值 | — |
| 基本信息·关联业务 F-M14-04 | 外销合同号（外销收款） | ERP 直取 | REC＋SO＋WO | REC.sourcebillid→SO.id／WO.id→contractno；REC.sourcebilltype | 按源单找到外销订单，零售、批售都按外销合同展示与跳转 | ✅ 有值 | 已确认（11-30）：按关联 ID 匹配，ID 唯一 |
| 基本信息·收付双方与账户 6.2 | 付款银行 | ERP 直取 | PAY＋REC | PAY.payerbankname；REC.payerbankname | 按原值展示 | ✅ 有值 | — |
| 基本信息·收付双方与账户 6.2 | 付款账号 | ERP 直取 | PAY＋REC | PAY.payerbankaccno；REC.payeracctbanknum | 只显示最后 4 位，其余每位“*”；4 位及以下全部“*”；不提供完整值 | ✅ 有值 | 11-30 新增遮盖展示 |
| 基本信息·收付双方与账户 6.2 | 收款银行 | ERP 直取 | PAY＋REC | PAY.payeebankname；REC.payeebank_name | 按原值展示 | ✅ 有值 | — |
| 基本信息·收付双方与账户 6.2 | 收款账号 | ERP 直取 | PAY＋REC | PAY.payeebankaccno；REC.accountbank_bankaccountnumber | 只显示最后 4 位，其余每位“*”；4 位及以下全部“*”；不提供完整值 | ✅ 有值 | 11-30 新增遮盖展示 |
| 凭证附件 6.3 | 外采付款／主发票收款／外销收款凭证 | ERP 直取 | ATT＋download | entityNumber＝abd_custbill04（businessId＝PAY.id）／afm_recbill（businessId＝REC.id）；rows[].attachmentId、name | 列出全部附件名称，可在线查看与下载；无附件时“暂无凭证” | ✅ 有值 | 单文件最大 50 MiB；REC 附件挂在整张收款单，按明细行拆分时各行共用同一组附件 |
| 凭证附件 6.3 | 凭证取得时间 | 平台生成 | 平台 | — | 平台取得附件的时间，展示到分钟并标时区 | 🔷 平台生成 | — |

### M15 数据监控（12 行）

本段只列客户 ERP 的 12 个接口，接口名称与承接模块同 M15 [接口清单](运营端/M15-数据监控/01-数据监控-PRD.md#interface-list)；航运跟踪不是 ERP 接口，见 M16 段。各接口的取得条数（F-M15-02）按本次调用实际返回的行数合计，不取服务端报告的符合条件总数（totalCount）；一次调用包含几次分页请求由研发确定，ERP 接口的地址、认证、分页、错误码与超时由研发按接口文档对接。

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 数据接入 接口列表 F-M15-01 | 主发票 | ERP 直取 | PI | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M3、M4（主发票承接 M3；同一接口的外采发票承接 M4） | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 主合同 | ERP 直取 | DO | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M4、M3 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 外采合同 | ERP 直取 | PO | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M4、M5 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 外销合同（零售） | ERP 直取 | SO | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M4、M5 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 外销合同（批售） | ERP 直取 | WO | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M4、M5 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 提单 | ERP 直取 | BL | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M12 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 清关单 | ERP 直取 | CC | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M12 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 保单 | ERP 直取 | INS | 按 modifytime 增量分页（pageNo、pageSize） | 承接 M13 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 付款 | ERP 直取 | PAY | 按 modifytime 增量分页（pageNo、pageSize） | 外采付款、主发票收款来源；承接 M14 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 收款 | ERP 直取 | REC | 按 modifytime 增量分页（pageNo、pageSize） | 外销收款来源；承接 M14 | ✅ 有值 | — |
| 数据接入 接口列表 F-M15-01 | 出入库 | ERP 直取 | IM | 按 modifytime 增量分页（pageNo、pageSize）；返回 status、errorCode、message | 入库、销售出库等出入库记录来源；承接 M5 | ✅ 有值 | 已确认（11-30）：补登记 |
| 数据接入 接口列表 F-M15-01 | 附件 | ERP 直取 | ATT＋download | 按 entityNumber＋businessId 取，非增量 | 各单据附件来源；承接 M3、M4、M12、M13、M14（整车出入库没有附件，不含 M5） | ✅ 有值 | 已确认（11-30）：补登记 |

### M16 三方数据源（12 行）

航运跟踪接口的数据来源为外部航运跟踪（EXT，非 ERP），承接 M16，在数据监控（M15）中作为一个接口登记与告警，调用与取得条数的计法见 M15 [接口清单](运营端/M15-数据监控/01-数据监控-PRD.md#interface-list)；不列入 M15 段。

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 跟踪记录 F-M16-06 | 提单号 | ERP 直取 | BL | BL.billno | 已采信提单一张一行 | ✅ 有值 | — |
| 跟踪记录 F-M16-06 | 船公司 | ERP 直取 | BL | BL.carrier | 原值展示；平台据此对应船公司代码 | ✅ 有值 | 名称与代码的对应方式由研发确定 |
| 跟踪记录 F-M16-06 | 装船日期 | ERP 直取 | BL | BL.shipment_date | — | ✅ 有值 | — |
| 跟踪记录详情 F-M16-06 | 跟踪号（集装箱号） | ERP 直取 | BL | BL.cntrs.cntrno | 按集装箱号跟踪时逐个使用；格式不符的不跟踪 | ✅ 有值 | — |
| 跟踪记录详情 F-M16-06 | 对应结果（装运港、卸货港） | 平台计算 | BL | BL.port_loading、port_discharge | 对应到港口代码或“对应不上” | ✅ 有值 | 名称与代码的对应方式由研发确定 |
| 跟踪范围 F-M16-01 | 上线时是否已全部清关 | 平台计算 | 平台·M12 | — | 按 M12 清关进度判断，全部清关的为“不跟踪” | ✅ 有值 | — |
| 跟踪记录 F-M16-06 | 跟踪方式 | 平台生成 | — | — | 按提单号／按集装箱号 | 🔷 平台生成 | — |
| 跟踪记录 F-M16-06 | 跟踪状态及原因 | 外部数据 | EXT＋BL | Traqo 查找与跟踪结果 | 按 F-M16-03 判定 | 🌐 外部数据 | — |
| 跟踪记录 F-M16-06 | 跟踪数据更新时间 | 平台生成 | — | — | 平台最近一次成功取得的时间 | 🔷 平台生成 | — |
| 数据源概况 F-M16-06 | 本期跟踪额度、额度周期 | 外部数据 | EXT | Traqo 账户额度 | 已用、总额度、剩余及周期起止 | 🌐 外部数据 | — |
| 跟踪数据 F-M16-05 | 船公司代码、起运港与卸货港（含代码）、首段船名航次、集装箱号、集装箱装船日期、预计到港日期、实际到港日期、航程动态 | 外部数据 | EXT | Traqo 跟踪数据 | 只取实际发生的值，预计到港日期单独提供；按集装箱号跟踪时按 F-M16-02 合成 | 🌐 外部数据 | 字段映射由研发对接 Traqo 时确定 |
| 航线 F-M16-06 | 港口位置、航段（已航行／未航行）、最近动态地点 | 外部数据 | EXT | Traqo 港口位置与航线 | 只对跟踪中、已结束的提单展示；缺港口位置时不画该港口及相连航段，不推算 | 🌐 外部数据 | 12-10 新增；能否用于展示及地图服务由研发确定 |

### M17 运营端首页（43 行）

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 外采与外销总览 F-M17-03 | 累计外采数量 | 平台计算 | PO | PO.vehicles.vin、deliverydate | 按 M5 口径；有外采交货日期的车辆辆数 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 累计外采成本 | 平台计算 | PO＋PI＋平台·M11 | 外采单价按 M5 价格链：PI.vehicles.amount（无发票取 PO.vehicles.amount） | 按 M5 口径；外采单价（美元）合计，注明含 N 辆合同价 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 供应商数量 | 平台计算 | PO | PO.supplier_id（无 ID 时 supplier_name） | 外采车辆的外采供应商按 ID 去重计数 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 累计外销数量 | 平台计算 | IM | IM.vehicles.vin、bizdate、biztype（H 销售出库） | 按 M5 当前物流节点“已外销出库”计辆数 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 累计外销收入 | 平台计算 | IM＋SO＋WO＋平台·M11 | SO.deal_price；WO.vehicles.deal_price；deal_currency_number | 按 M5 价格链；已销售车辆外销单价（美元）合计 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 终端客户数 | 平台计算 | SO＋WO | SO/WO.customer_id（无 ID 时 customer_name） | 已销售车辆的外销客户按 ID 去重计数 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 当年度外采数量（同比） | 平台计算 | PO | PO.vehicles.deliverydate | 同累计外采数量，外采交货日期在当年度内；同比对比上年同期 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 当年度外采成本（同比） | 平台计算 | PO＋PI＋平台·M11 | 同累计外采成本；PO.vehicles.deliverydate | 同累计外采成本，限当年度；同比对比上年同期 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 当年度外销数量（同比） | 平台计算 | IM | IM.bizdate（biztype＝H） | 最近一次外销出库日期在当年度内；同比对比上年同期 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 当年度外销收入（同比） | 平台计算 | IM＋SO＋WO＋平台·M11 | 同累计外销收入；IM.bizdate | 同累计外销收入，限当年度；同比对比上年同期 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 本月外采数量 | 平台计算 | PO | PO.vehicles.deliverydate | 外采交货日期在本月内的外采车辆辆数 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 本月外采成本 | 平台计算 | PO＋PI＋平台·M11 | 同累计外采成本；PO.vehicles.deliverydate | 同累计外采成本，限本月 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 本月外销数量 | 平台计算 | IM | IM.bizdate（biztype＝H） | 最近一次外销出库日期在本月内的已销售车辆辆数 | ✅ 有值 | — |
| 外采与外销总览 F-M17-03 | 本月外销收入 | 平台计算 | IM＋SO＋WO＋平台·M11 | 同累计外销收入；IM.bizdate | 同累计外销收入，限本月 | ✅ 有值 | — |
| 趋势与环比 F-M17-04 | 外采数量趋势与环比 | 平台计算 | PO | PO.vehicles.deliverydate | 按 F-M17-03 口径，周期换成近 12 个月或自然年 | ✅ 有值 | — |
| 趋势与环比 F-M17-04 | 外采成本趋势与环比 | 平台计算 | PO＋PI＋平台·M11 | 同累计外采成本 | 按 F-M17-03 口径，周期换成近 12 个月或自然年 | ✅ 有值 | — |
| 趋势与环比 F-M17-04 | 外销数量趋势与环比 | 平台计算 | IM | IM.bizdate（biztype＝H） | 按 F-M17-03 口径，周期换成近 12 个月或自然年 | ✅ 有值 | — |
| 趋势与环比 F-M17-04 | 外销收入趋势与环比 | 平台计算 | IM＋SO＋WO＋平台·M11 | 同累计外销收入 | 按 F-M17-03 口径，周期换成近 12 个月或自然年 | ✅ 有值 | — |
| 业务周期 F-M17-05 | 平均周期 | 平台计算 | IM＋PO | IM.bizdate（biztype＝H，最近一次）；PO.vehicles.deliverydate | 单车周期＝最近外销出库日期−外采交货日期；按 PRD 汇总 | ✅ 有值 | — |
| 业务周期 F-M17-05 | 最长时间 | 平台计算 | IM＋PO | IM.bizdate（biztype＝H，最近一次）；PO.vehicles.deliverydate | 单车周期＝最近外销出库日期−外采交货日期；按 PRD 汇总 | ✅ 有值 | — |
| 业务周期 F-M17-05 | 最短时间 | 平台计算 | IM＋PO | IM.bizdate（biztype＝H，最近一次）；PO.vehicles.deliverydate | 单车周期＝最近外销出库日期−外采交货日期；按 PRD 汇总 | ✅ 有值 | — |
| 业务周期 F-M17-05 | 不同天数的车辆数量 | 平台计算 | IM＋PO | IM.bizdate（biztype＝H，最近一次）；PO.vehicles.deliverydate | 单车周期＝最近外销出库日期−外采交货日期；按 PRD 汇总 | ✅ 有值 | — |
| 总体盈利 F-M17-06 | 总体盈利水平 | 平台计算 | SO＋WO＋PO＋PI＋平台·M11 | 外销单价 SO.deal_price／WO.vehicles.deal_price；外采单价按 M5 价格链 | 单车盈利＝外销单价（美元）÷外采单价（美元）−1；按 PRD 汇总 | ✅ 有值 | — |
| 总体盈利 F-M17-06 | 最高盈利水平 | 平台计算 | SO＋WO＋PO＋PI＋平台·M11 | 外销单价 SO.deal_price／WO.vehicles.deal_price；外采单价按 M5 价格链 | 单车盈利＝外销单价（美元）÷外采单价（美元）−1；按 PRD 汇总 | ✅ 有值 | — |
| 总体盈利 F-M17-06 | 最低盈利水平 | 平台计算 | SO＋WO＋PO＋PI＋平台·M11 | 外销单价 SO.deal_price／WO.vehicles.deal_price；外采单价按 M5 价格链 | 单车盈利＝外销单价（美元）÷外采单价（美元）−1；按 PRD 汇总 | ✅ 有值 | — |
| 总体盈利 F-M17-06 | 不同盈利水平的售车数量 | 平台计算 | SO＋WO＋PO＋PI＋平台·M11 | 外销单价 SO.deal_price／WO.vehicles.deal_price；外采单价按 M5 价格链 | 单车盈利＝外销单价（美元）÷外采单价（美元）−1；按 PRD 汇总 | ✅ 有值 | — |
| 应收账款 F-M17-07 | 应收账款发生额 | 平台计算 | PI＋平台·M11 | PI.totalamount、currency_number（主发票） | 按 M3 口径；全部应收账款金额（美元）合计 | ✅ 有值 | — |
| 应收账款 F-M17-07 | 应收账款余额 | 平台计算 | PI＋PAY＋平台·M11 | 按 M3 口径：PI.totalamount；PAY.amount（主发票收款） | 按 M3 口径；待收款金额（美元）合计，小于 0 计 0 | ✅ 有值 | — |
| 应收账款 F-M17-07 | 约定账期 | 平台计算 | PI＋平台·M11 | PI.paymentterms；PI.totalamount | 按应收账款金额（美元）加权的账期平均 | ✅ 有值 | — |
| 应收账款 F-M17-07 | 实际账期 | 平台计算 | PAY＋PI＋BL＋平台·M11 | PAY.bizdate、amount；应收账款起算日按 M3（BL.shipment_date） | 已收清应收账款按回款计入金额加权的（收付日期−起算日）平均 | ✅ 有值 | — |
| 应收账款 F-M17-07 | 期发生额（趋势） | 平台计算 | PI＋平台·M11 | PI.bizdate、totalamount | 主发票日期在该期内的应收账款金额（美元）合计 | ✅ 有值 | — |
| 应收账款 F-M17-07 | 期末余额（趋势） | 平台计算 | PI＋PAY＋平台·M11 | PI.bizdate、totalamount；PAY.bizdate、amount | 按 M3 口径；截至期末的待收款金额（美元）合计 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 历史逾期次数 | 平台计算 | PI＋BL＋PAY | 按 M3 口径：到期日；PAY.bizdate、amount | 逾期中与逾期已收清的应收账款笔数 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 历史逾期金额合计 | 平台计算 | PI＋PAY＋平台·M11 | PI.totalamount；PAY.amount（收付日期不晚于到期日） | 到期时未收回金额（美元）合计 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 逾期明细：应收账款编号 | 平台生成 | 平台·M3 | — | M3 生成，可进入应收账款详情 | 🔷 平台生成 | — |
| 账款逾期 F-M17-08 | 逾期明细：卖方／买方 | ERP 直取 | PI＋平台·M2 | PI.seller_id/name、buyer_id/name | 按 M3 对应平台企业名称；未对应时展示 ERP 名称 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 逾期明细：应收账款金额 | ERP 直取 | PI | PI.totalamount、currency_number | 原币金额及币种 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 逾期明细：应收账款到期日 | 平台计算 | PI＋BL | 按 M3 口径：BL.shipment_date＋PI.paymentterms | 按 M3 口径 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 逾期明细：实际收款日期 | 平台计算 | PAY | PAY.bizdate、amount（主发票收款） | 收清日；逾期中展示“未收清” | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 逾期明细：逾期天数 | 平台计算 | PI＋BL＋PAY | 到期日；收清日 | 逾期中＝今天−到期日；逾期已收清＝收清日−到期日 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 逾期明细：逾期金额（美元） | 平台计算 | PI＋PAY＋平台·M11 | 同历史逾期金额合计 | 按逾期汇总口径，单笔 | ✅ 有值 | — |
| 账款逾期 F-M17-08 | 逾期明细：逾期状态 | 平台计算 | PI＋BL＋PAY | 到期日；回款状态（M3） | 逾期中／逾期已收清 | ✅ 有值 | — |
| 数据更新时间 3.5 | 数据更新时间 | 平台生成 | 平台 | — | 平台最近一次汇总计算的时间 | 🔷 平台生成 | — |
<a id="external-operating-stats"></a>
### 对外供数·企业经营统计（15 行）

供资产可信平台向代币发行平台提供企业历史经营统计时取值，统计项与口径见[《资产可信平台与代币发行平台数据清单》第 8 章](../../00-cly-v7.0.0变更记录/资产可信平台与代币发行平台数据清单.md#8-企业历史经营统计)。“本企业”指 M2 关联的 ERP 企业 ID；下表各 ERP 企业 ID 与主发票 `seller_id`、`buyer_id` 为同一套 ERP 企业主数据。金额只取原币金额及币种，不折算。外销没有发票层，本企业为外销卖方时销售发票为“不适用”。

| 区块 | PRD 字段 | 取值方式 | 接口 | ERP 字段 | 取值说明 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 销售与回款 | 销售·主合同 | 平台计算 | DO | DO.seller_id；DO.contract_date；DO.contact_price；DO.currency_number | seller_id＝本企业时计入；按合同日期归月 | ✅ 有值 | — |
| 销售与回款 | 销售·外销订单 | 平台计算 | SO＋WO | org_id；SO.bizdate、WO.bizdate；零售 deal_price，批售 Σ（deal_price × 该行 VIN 数）；deal_currency_number | org_id＝本企业时计入；按外销订单日期归月 | ✅ 有值 | — |
| 销售与回款 | 销售发票·主发票 | 平台计算 | PI | PI.seller_id；PI.bizdate；PI.totalamount；PI.currency_number（PI.srcbillid＝DO.id） | seller_id＝本企业时计入；按主发票日期归月 | ✅ 有值 | — |
| 销售与回款 | 销售回款·主发票收款 | 平台计算 | PAY | PAY.payee_id；PAY.bizdate；PAY.amount；PAY.currency_number（PAY.pi_id 指向主发票） | payee_id＝本企业时计入；按收付日期归月 | ✅ 有值 | — |
| 销售与回款 | 销售回款·外销收款 | 平台计算 | REC | REC.openorg_id；REC.entry.receiveddate；REC.entry.amountreceived；REC.currency_number | openorg_id＝本企业时计入；每行 entry 为一笔；按收款日期归月 | ✅ 有值 | — |
| 销售与回款 | 客户·主合同 | 平台计算 | DO | DO.buyer_id；DO.buyer_name | 本企业为主合同卖方时，按 buyer_id 去重；无标识时按名称原值 | ✅ 有值 | — |
| 销售与回款 | 客户·外销订单 | 平台计算 | SO＋WO | customer_number；无则 customer_id；customer_name | 本企业为外销卖方时，按标识去重；无标识时按名称原值；个人客户按一位计 | ✅ 有值 | — |
| 采购与支付 | 采购·主合同 | 平台计算 | DO | DO.buyer_id；DO.contract_date；DO.contact_price；DO.currency_number | buyer_id＝本企业时计入；按合同日期归月 | ✅ 有值 | — |
| 采购与支付 | 采购·外采订单 | 平台计算 | PO | PO.buyer_id；PO.contract_date；PO.contact_price；PO.currency_number | buyer_id＝本企业时计入；按外采合同日期归月 | ✅ 有值 | — |
| 采购与支付 | 采购发票·主发票 | 平台计算 | PI | PI.buyer_id；PI.bizdate；PI.totalamount；PI.currency_number（PI.srcbillid＝DO.id） | buyer_id＝本企业时计入；按主发票日期归月 | ✅ 有值 | — |
| 采购与支付 | 采购发票·外采发票 | 平台计算 | PI＋PO | PI.bizdate；PI.totalamount；PI.currency_number（PI.srcbillid＝PO.id）；PO.buyer_id | 所属外采合同的 buyer_id＝本企业时计入；按发票日期归月 | ✅ 有值 | — |
| 采购与支付 | 采购付款·主发票付款 | 平台计算 | PAY | PAY.payer_id；PAY.bizdate；PAY.amount；PAY.currency_number（PAY.pi_id 指向主发票） | payer_id＝本企业时计入；与卖方的主发票收款为同一批记录，各按本企业一方统计 | ✅ 有值 | — |
| 采购与支付 | 采购付款·外采付款 | 平台计算 | PAY | PAY.payer_id；PAY.bizdate；PAY.amount；PAY.currency_number（PAY.pi_id 指向外采发票） | payer_id＝本企业时计入；按收付日期归月 | ✅ 有值 | — |
| 采购与支付 | 供应商·主合同 | 平台计算 | DO | DO.seller_id；DO.seller_name | 本企业为主合同买方时，按 seller_id 去重；无标识时按名称原值 | ✅ 有值 | — |
| 采购与支付 | 供应商·外采订单 | 平台计算 | PO | PO.supplier_id；PO.supplier_name | 本企业为外采买方时，按 supplier_id 去重；无标识时按名称原值 | ✅ 有值 | — |

## 5. 待确认事项

当前没有需要用户确认的接口字段映射事项，已确认口径见 6.2。

**由研发核验、不需要用户决定的事项**

- IM `biztype` 只返回代码 A–L，平台维护代码与名称的对照（H 销售出库即外销出库），按 11-24 确认的出入方向使用。
- USD、NGN、CNY 以外的币种（M3 Q-M3-16），需研发按 ERP 实际数据核验。
- PO `vehicles.deliverydate` 已确认作为外采交货日期，上线前客户提供准确日期时复核。
- 上游交货单据没有接口，需客户新增（11-24 已确认）。
- 出入库日期的字符串格式仍由开发按实际数据处理；清关集装箱号按已确认的明细字段取值。

## 6. 接口版本变化与已确认口径

### 6.1 V1.8 相对 V1.7 的变化

页码为客户 PDF 的物理页序（共 37 页）。接口字段增删、更名可在返回参数表和返回示例中核对；保单号含义、清关集装箱来源及顶层字段将删除的口径以 2026-12-02 用户补充确认为准（见 6.2）。

| 接口与位置 | V1.7 | V1.8 | 对本表与使用模块的影响 |
| --- | --- | --- | --- |
| INS 保单，旧版／新版第 14–15 页 | `linked_bl`（Entries），子项 `bl_id`（Long） | 改名为 `bls`（Entries），子项 `bl_id`（Long）保留 | 所有当前映射统一改为 INS.bls.bl_id，仍按 BL.id 对应提单；涉及 M3 保险汇总与车辆保单、M5 保单归集、M8 的 RK-31／RK-32／RK-35、M12 关联保单、M13 覆盖车辆与关联提单 |
| INS 保单，旧版／新版第 14–15 页 | `policy_no`（String，保单号） | 字段删除；保留的 `billno` 已确认即保单号（2026-12-02 用户补充说明） | M3、M5、M12、M13 四行“保单号”统一映射 INS.billno，均为“有值”；M8 按保单号查找、展示及跳转沿用 M13 提供的保单号 |
| INS 保单，旧版／新版第 14–15 页 | `selling_price`（Decimal，售价） | 字段删除 | 上一版对照表没有使用此字段；保险金额继续取 sum_insured，保险货值仍按覆盖车辆的主发票单价口径计算 |
| CC 清关单，旧版／新版第 17–18 页及用户补充确认 | 顶层 `cntrno`（String，集装箱号） | 新增 `cntrs`（Entries），子项 `cntrno`（String）；本次提供的 PDF 尚列顶层字段，客户已确认将从接口表删除 | M12 清关单集装箱号统一取 CC.cntrs[].cntrno，状态为“有值”；顶层字段不参与取值或回退 |
| 其余业务接口与公共部分 | V1.7 定义 | 对比两份完整 PDF，未发现其他接口字段、类型、说明、路径、请求参数或公共返回规则变化 | 已确认业务取值规则继续适用；表格序号和分页排版随上述增删变化，不另计业务变化 |
| ATT 附件接口 | 独立《附件列表及附件下载接口文档》 | 本次未提供附件接口新版 | 继续引用 2026-11-30 提供的文档；无法据此断言服务端附件接口已变更或未变更 |

当前共 519 行，保单号相关四行均取 INS.billno，清关集装箱号取 CC.cntrs[].cntrno，状态均为“有值”。待确认与无值均为 0；保险覆盖与车辆归集的业务计算规则沿用原规则。

### 6.2 已确认口径

| 日期 | 事项 | 结论 |
| --- | --- | --- |
| 2026-11-23 | 收款单源单 | REC `sourcebillid` 即 SO／WO 订单，外销收款按此归到外销合同 |
| 2026-11-23 | 提单号 | BL `billno` 即提单号 |
| 2026-11-23 | 账期类型 | PI `paymentterms` 为整数天（V1.5.2 起） |
| 2026-11-24 | 企业 ID | PI／DO `seller_id`、`buyer_id` 是稳定的 ERP 企业主数据 ID |
| 2026-12-09 | 企业 ID 同一套主数据 | PO `buyer_id`、SO／WO `org_id`、PAY `payer_id`／`payee_id`、REC `openorg_id` 与 PI／DO `seller_id`、`buyer_id` 为同一套 ERP 企业主数据 |
| 2026-11-24 | 金额 | PI `totalamount` 为最终金额 |
| 2026-11-24 | 外采交货日期 | PO `vehicles.deliverydate` 视为实际交货日期 |
| 2026-11-24 | 附件分类 | 只按所属单据区分，不再细分 |
| 2026-11-24 | 外销合同文件 | 作为 SO／WO 的附件提供 |
| 2026-11-24 | 出入库方向 | 入库：A、C、E、F、I；出库：B、D、G、H、J、K、L |
| 2026-11-30 | 名称与展示 | 内销 → 主合同、主发票；内采单价 → 主发票单价（取值规则不变）；应收账款金额展示原币，已收款、待收款、跨币种合计用美元；发票、合同展示原币金额、美元金额、账期；外采供应商、外销客户名称遮盖；收付账号只显示后 4 位 |
| 2026-11-30 | 合同账期 | 删除合同账期；主合同展示价格条款（DO `incoterms`），与付款条件（DO `paycondition`）放在一起 |
| 2026-11-30 | 收付与单据 | 付款每条只对应一张发票，收款单每张只对应一份订单；一张发票可有多次付款，一份订单可有多笔收款；按全额计入 |
| 2026-11-30 | 发票金额 | 只取 PI `totalamount`，不论有无折扣 |
| 2026-11-30 | 审核状态 | 审核人 `auditor_id` 有值即视为审核通过 |
| 2026-11-30 | 物理删除 | 不考虑 ERP 物理删除的情况 |
| 2026-11-30 | 批售单价 | WO `deal_price` 为单车价 |
| 2026-11-30 | 主合同附件 | 附件接口的 `abd_custbill06` 即内销订单（主合同） |
| 2026-11-30 | 单据区分 | 按关联 ID 匹配，ID 唯一 |
| 2026-11-30 | 提单、清关主体 | 按 ID 与主发票卖方、买方匹配 |
| 2026-11-30 | 外销收款付款方、被保险人、投保人 | 按名称比对 |
| 2026-11-30 | 格式 | 清关集装箱号、出入库日期等格式由开发按实际数据处理 |
| 2026-11-30 | 合同号 | 合同号唯一 |
| 2026-11-30 | 收款记录粒度 | 收款单每行明细为一笔收付记录 |
| 2026-11-30 | M2 关联候选 | 只取主发票的卖方、买方 |
| 2026-11-30 | M15 接口清单 | 删去“ERP 企业”（企业信息来自主发票的买卖双方）；补登记出入库、附件 |
| 2026-11-30 | 筛选标识 | 外销客户用 `customer_number`，没有时用客户 ID；外采供应商用供应商 ID |
| 2026-12-02 | 保单号 | 保单查询接口 `/ierp/kapi/v2/ae30/abd/abd_custbill07/vpiquerylist` 的 `billno` 即保单号；V1.8 删除 `policy_no` 后，统一取 INS.billno |
| 2026-12-02 | 清关集装箱号 | 客户已明确使用 CC 的 `cntrs[].cntrno`；顶层 `cntrno` 将从接口表删除，不作为展示、查找或回退来源 |

### 6.3 V1.7 相对 V1.6 的变化

| 接口 | 变化 | 对本表的影响 |
| --- | --- | --- |
| BL 提单 | `shipper`、`consignee`（文本）改为 `shipper_id`／`shipper_name`（发货方）、`consignee_id`／`consignee_name`（收货方） | M12 发货人、收货人改取 `_name`；M8 提单主体比对可按 ID（按 11-30 已确认口径） |
| CC 清关单 | `importer`、`exporter`（文本）改为 `consignee_id`／`consignee_name`（进口方）、`shipper_id`／`shipper_name`（出口方） | M12 进口方、出口方改取 `_name`；M8 清关主体比对可按 ID（按 11-30 已确认口径） |
| 其他接口、附件接口 | 无变化 | — |
