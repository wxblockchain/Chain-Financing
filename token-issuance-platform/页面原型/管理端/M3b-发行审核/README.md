# M3b · 发行审核与机构材料

## 本期数据对接原型修订

本模块已同步本期原型，源码画面 151 → 152 屏。实际修改、画面 ID／行号、角色与验证见[整体调整说明](../../变更记录/cly-v7.0.0-页面原型整体调整说明.md)和[画面定位清单](../../变更记录/cly-v7.0.0-画面定位清单.csv)。规则、校验与异常分支以最新 PRD 为准；平台结清核验按 PRD v0.3 的最终原币回款 100% 口径呈现，暂计不算达标。以下原基线与核验记录保留为历史，不视为本期新增设计或联调结果。

## 原基线与历史记录

## 2026-12-01 · 代币价值口径同步

<!-- 合入前的专项记录；本期实际状态以文件开头的整体调整说明为准。 -->
## WS-701 · 发行复核与资产依据说明（2026-12-01）

本轮按 WS-701 更新设计交付文档，属于 `existing-system adaptation / console`。业务基线为 `cly-v7.0.0` 的 PRD 修订 `1e66dd66`，并承接 `d6c4e63c` 对 M3a 准入来源的补充。**本轮仅修改说明文档，HTML、共享组件与路由继承未改；下列“待同步”不是已完成画面。** 规则、校验与异常分支以 PRD 为准。

源端币种字段按原值承接，不预设具体源币种，也不再列 CNY 供数缺口；既有 USD / NGN / CNY 估值样例仍是演示数据，不证明真实供数能力。

依据：[发行复核中的资产依据](../../../PRD/管理端/M3b-代币发行-审核与铸造/01-代币发行-审核与铸造-PRD.md#asset-basis)、[运营处理并发起铸造](../../../PRD/管理端/M3b-代币发行-审核与铸造/01-代币发行-审核与铸造-PRD.md#A-ISSUE-04)、[代币价值口径](../../../PRD/管理端/M3b-代币发行-审核与铸造/01-代币发行-审核与铸造-PRD.md#value-rules)、[铸造失败及重试](../../../PRD/管理端/M3b-代币发行-审核与铸造/01-代币发行-审核与铸造-PRD.md#mint-failed)。

- 申请摘要的完整原币金额、币种、到期记录和接收地址取本次申请。源端审核当次依据、申请提交记录、源端当前资料分别核对，不能用当前文件替换审核当次文件；源端审核须已成功上链生效。
- 运营复核企业四项业务签名与本次申请、有效确权审核的对应关系；名单内机构看申请及其权限内材料，不读取企业业务签名。当前合同、回款、履约、保单沿关联资产入口查看，保留最近成功获取时间，不在申请详情复制全套资料。
- 完整原币金额 1:1 确定铸造数量；申请到期记录承接源端计算日期在 UTC+1 当天 24:00 的唯一时点，ERP 对照日期不替代。源端参考金额及其实际所用汇率只供资产核对；发行端复核汇率、风险因子及单位价值继续按既有规则展示。
- 申请、签名与必要资产依据不能对应或无法取得时，呈现“本次暂时无法完成核对”，不提交铸造、申请保持原状态。提交后逾期、结清或普通资料刷新本身不触发该限制，不自动取消、重签或重算。
- 重试继续使用首次锁定的合约、风险因子、汇率快照、单位价值、数量、接收地址及机构名单；原申请金额、币种和到期记录保留。刷新不替换参数，源端风险等级不映射为风险因子。

### 页面 × 主状态与到达方式

从 [index.html](../../index.html) 进入运营「发行审核」或机构「机构待办」；下列 ID 可由默认关闭的画面目录定位。

| 页面 / 主状态 / 身份 | 现有入口或画面 | 本次状态 |
| --- | --- | --- |
| 运营列表：默认 / 空 / 读取失败 | `o-list-unassigned` / `o-list-empty` / `o-list-error` | 继承未改；源码确认存在，未做浏览器回归 |
| 申请详情：运营处理中 / 当前资料读取失败 | `o-wait-ops` / `o-cache` | 当次依据、申请记录、当前资料的分组和读取失败语义待同步 |
| 铸造主流程：参数 → 复核 → 提交 → 链上结果 | USD 的 `o-pass-ready` → `o-pass-confirm`；NGN / CNY 的 `o-pass-ready-*` → `o-pass-confirm-*` → `o-pass-submitting-*` → `o-mint-signing-*` → `o-mint-waiting-*` → `o-mint-success-*` → `o-success-*` | 既有步骤继承；复核依据及唯一到期记录待同步 |
| 复核异常：必要依据缺失或不能对应 | 现有 `o-sign-error` 仅表达业务签名读取失败；无独立完整依据异常画面 | 待同步（未验证），不能以该旧画面宣称覆盖全部依据问题 |
| 铸造失败 → 原参数重试 | `o-failed` → `o-retry`；非美元见前轮 `o-retry-ngn` / `o-retry-cny` | 路径及锁定参数继承；与原申请依据对应的表达待同步 |
| 机构：获分配 / 已铸造只读 / 无权 | `task-application` / `task-token` / `task-denied` | 继承权限画面；未验证真实鉴权 |

### 同步缺口与核验边界

源码中的 `o-cache` 仍显示最近一次取得的关联资产且保留“通过并铸造”入口，没有区分“仅当前资料刷新失败”和“必要复核依据无法确认”。同步时应按 PRD 区分两者，不能把普通资料刷新失败一律扩大为阻断，也不能在必要依据缺失时允许提交。现有复核步骤未完整表达有效审核关联；旧到期演示仍有 UTC+4 对应时点，未完成新口径核验。

本期不做：HTML 修订、全量源数据复制、企业重签、自动取消或重算、状态机 / API / M6 / 上链字段扩展。实际仅做 PRD 与源码对照、文档链接及引用画面 ID 检查；未做浏览器或真实铸造验证。有效审核依据、跨系统关联及文件可得性仍由研发核验。

以下为前轮交付记录，原有“本轮核验”等结论仅对应当时版本。

## 前轮交付 · 代币价值口径同步（2026-12-01）

2026-12-01 · existing-system adaptation / console。依据 `cly-v6.0.0` 的 PRD 提交 `85eb0871` 与变更说明 `4a652884`，承接当前原型及共享规范的视觉结果；规则、校验与异常分支以 PRD 为准。企业、资产、金额、风险因子、汇率、来源、日期及链上标识均为演示数据，不调用真实汇率、钱包、合约或通知服务。

打开方式沿用本目录 HTML，或完整同步后从 [index.html](../../index.html) 进入；新增画面均收录在默认关闭的「画面目录 · 演示数据」。源码仍引用 `_shared`，单文件评审件由 `_shared/export.py` 生成，生成件不入库。

- 运营输入改为初始风险因子（默认 1，大于 0 且不超过 1，最多 4 位小数）；初始代币单位价值、资产价值、代币价值与汇率快照只读。取消直接填写单位价值。
- 铸造复核保留原申请四项签名业务值、合约、不可撤销后果；重试展示锁定的初始风险因子和汇率快照。USD 不展示汇率快照。

| 画面组 | 到达方式与状态 | 本轮覆盖 |
| --- | --- | --- |
| USD 铸造 | `o-pass` / `o-pass-ready` → `o-pass-confirm` → 原有提交与铸造结果；`o-pass-factor-error` 为格式提示，`o-pass-truncated` 改为四位风险因子样例 | 修改；原结果步骤与错误分支保留 |
| NGN / CNY 铸造 | `o-wait-ops-ngn` / `-cny` → `o-pass-ready-ngn` / `-cny` → `o-pass-confirm-ngn` / `-cny` → `o-pass-submitting-ngn` / `-cny` → `o-mint-signing-ngn` / `-cny` → `o-mint-waiting-ngn` / `-cny` → `o-mint-success-ngn` / `-cny` → `o-success-ngn` / `-cny` | 新增；目录「运营 · NGN / CNY 铸造」 |
| 非美元异常与重试 | `o-pass-rate-error-ngn` / `-cny`：汇率失败、不能继续；`o-failed-ngn` / `-cny` → `o-retry-ngn` / `-cny` → `o-retry-submitting-ngn` / `-cny` | 新增；只读沿用初始快照 |
| 申请空态、读取失败、机构身份与材料 | 原目录及真实菜单 | 继承未改；未新增机构操作 |

本期不做：汇率查询、风险因子校验与计算、签名或链上规则演示。其他按钮在新增估值样例中只呈现可用状态，主流程按上表跳转。DEMO-TOKEN-032 / 033 可从铸造成功结果进入 M4b 对应代币详情。

## 本轮核验

Chromium：本模块受影响 / 新增 52 屏，源码中文 / English × 1280 / 1440 / 1920 px（312 组），离线导出件中文 / English × 1280 px（104 组）；无脚本错误、页面或弹窗横向溢出。目录覆盖本模块全部画面。 主流程、跨模块跳转、错误页签与按币种返回已实测。

仅验证原型画面；未验证 Safari / Firefox、1280 px 以下、真实汇率接口、钱包、合约、权限后端或通知发送，也不替代 Eval 执行。未出屏的规则、校验与异常分支以 PRD 为准。

## 历史交付记录

以下内容对应此前版本；旧画面数量、字段口径和测试结论不代表本次修订。当前口径以上节和现行 PRD 为准。


2026-11-10 · PRD 基线 `9aed0f2` · existing-system adaptation / console · 中文与 English。企业、机构、账号、文件、时间及数值为演示数据。

## UI 更新（2026-11-10）

承接 `8b2e546`，保留 PRD `9aed0f2` 的业务口径，沿用现有配色、字体、组件与尺寸 token。

- 发起铸造的三个第 2 步画面：先以双列呈现代币数量、初始代币单位价值、资产价值和交易所用合约，数值采用现有 16 px 字号、币种保持辅助字号；“复核申请”的五项参考信息随后，细线分区。单位价值“铸造时写入所选合约”、原始完整值、地址与签名复制、确认后果及错误说明均保留。弹窗仍为 600 × 700 px，正文滚动、底栏固定。
- 五张申请列表：企业名称复用共享首尾保留的省略组件，24ch 阅读上限，悬停及键盘激活可看全名；资产编号保持单行，时间字段保留阅读下限，窄桌面继续只在表内横滚，右侧操作固定。未增加筛选或分页。
- 47 个材料批次：展开控制统一共享 `chev` SVG 与开合方向，“查看文件 / 收起文件”保留双语可访问名称；仍由原生 summary 响应键盘，预览及返回不改变展开状态。
- 保留 124 屏、原业务文案、字段、演示数值、精度、输入及按钮属性、可见范围、状态与路由；仅增加共用名称呈现调用。

本轮实际核验：源码与离线附件各 124 屏 × 中文 / English × 1280 / 1440 / 1920 px，共 1488 组，无脚本错误、整页或弹窗横向溢出、空白业务时间；列表允许在表内横滚。1280 × 800 下三个第 2 步画面的关键数值与合约首屏完整可见，参考信息、完整签名复制入口、后果提示和错误说明可滚动核对，底栏可达。长英文名称保留首尾并可通过 title / 无障碍名称 / Enter 查看全文；材料 Enter / Space 展开、预览与 Esc 返回、0.80009 精度与 65,927.416 完整值浮层、C+G 分配及结果回填通过。业务文本、关键属性与业务脚本和 `8b2e546` 对照一致。组件规范同步 v1.96。Safari / Firefox、1280 px 以下宽度与真实业务服务未验证。

## PRD 9aed0f2 同步：上链范围（2026-11-10）

- PRD 删除“上链字段”六项清单，只规定初始代币单位价值随铸造写入所选合约，其他上链字段由研发定义。
- 发起铸造第 2 步（`o-pass-confirm`、`o-pass-unavailable`、`o-pass-save-error`）：“写入链上的内容”改为“复核申请”，保留资产编号、原始资产价值、到期日、接收地址、企业业务签名值；初始代币单位价值移入“铸造数量与价值”，提示“铸造时写入所选合约”；资产价值去掉“不上链”。
- 第 1 步（`o-pass`、`o-pass-ready`、`o-pass-truncated`）资产价值说明去掉“不上链”。重试弹窗原本未列上链字段，无需改动；`o-mint-sign-failed`“交易未上链，没有铸造交易哈希”描述交易状态，保留。
- 核验：Chromium 逐屏打开源码与单文件附件全部 124 屏 × 中文 / English × 1280 / 1440 / 1920 px，无脚本错误、整页或弹窗横向溢出、空白时间。

## 上一轮交付（PRD 3841bd6）

在 `cly-v6.0.0` 的 `6c3d69b` 上应用 Hallmark 设计师交付的 `M3b-原型-PRD3841bd6.patch`（补丁原基线 `fd5e2ed`），无冲突。本轮业务改动仅为 `material-upload-application*` 7 个弹窗的中英文说明：铸造成功后发行企业可查看、下载本批材料，不再写“看不到上传账号”。

视觉优化仅增强分组候选的本次选择态：已选机构行用现有主色浅底，名称字重 600，与原生单选圆点同时表达；“暂不分配”、已保存的分配以及确认结果不使用该选择底色。其余既有风格、信息布局、固定尺寸弹窗和文件批次组件保留，无新 token。

组件规范同步至 v1.88，并修正其中机构材料组件仍写“不展示完整分配名单”的过时说明，按当前 PRD 写明机构可见名单、不可见企业业务签名/内部失败说明/同资产其他申请。

应用补丁后，HTML 源码与上游交付逐字节比对一致；本轮视觉修订只改共享 CSS 的 M3b 显式选择态，不改字段、演示值、计算、业务脚本、禁用条件或路由。124 屏 ID 及内部跳转目标保持。

## 实际核验

- Chromium：源码与本次导出件各 124 屏 × 中文 / English × 1280 / 1440 / 1920 px，共 1488 组布局；无脚本错误、整页或弹窗横向溢出、空白业务时间，底部操作可达。
- 分配：未选时下一步禁用；首次选 C+G、确认后进入对应名单详情；已有 C+D 新增 G、确认后进入 C+D+G；既有类型不能替换；选择态与实际单选一致。
- 数值与确认：0.80009 单位价值完整保留，资产价值展示 65,927.41 USD，浮层可核对完整值 65,927.416 USD；发起铸造复核信息仍可达，Tab 焦点约束与 Esc 返回正常。
- 可见范围与历史：机构详情未出现企业业务签名或同资产其他申请；成功申请本页无上传操作；0207 / 0208 两笔历史分别列出；重新申请与原驳回记录可互跳，500 字意见全文保留。
- 追加材料入口：完整原型中由 `task-token` 进入 M4b `rl-027`，本模块不复制追加动作或消息。
- 800 px 短屏：中英文的分配、铸造确认、材料上传弹窗底栏可达。
- 本地受限 `srcdoc` 嵌入：操作进度时间、分组确认、Esc 返回、表内键盘横向滚动正常。这是本地模拟，未核验平台实际嵌入容器。

未验证 Safari / Firefox、1280 px 以下宽度及真实后端权限、文件服务、钱包、精度校验和链上最终性。本次为原型呈现与定向交互核验，不替代 PRD 的全部业务验收或 Eval 执行；合约无损承载及单位价值精度仍由研发、测试验证。

机构类型名称沿用项目 v1.80 约定，在 English 界面保持中文原名；企业/机构名称及驳回意见原文也不翻译，未擅自改变此约定。

## 打开与运行

- 完整原型：[index.html](../../index.html)，运营进入发行审核，机构进入机构待办。
- 当前源页：[发行审核.html](发行审核.html)，初始入口 `o-list-unassigned`。画面目录保留全部 124 屏。
- 本轮离线原型：`WS514-M3b-UI更新-20261110.html`，可直接双击，无需服务或网络；跨模块完整页面仅在仓库联看中提供。
- 从源生成：在 `页面原型/` 执行 `python3 _shared/export.py --source 管理端/M3b-发行审核/发行审核.html --output <仓库外路径>.html`。
- 运营主流程：`o-list-unassigned → o-wait-reg → assign-empty → assign-ready-confirm → o-assigned-* → o-pass → o-pass-ready → o-pass-confirm → o-pass-submitting → o-mint-signing / o-mint-waiting / o-mint-success`。分配步骤按原生单选回填本次机构；铸造及文件操作仍为预设画面，不执行真实业务。
- 机构主流程：`task-list → task-application → material-upload-application → material-upload-application-ready → task-application-uploaded`；历史从 `task-history` 进入，成功后经“前往追加材料”进入 M4b。

## 画面目录（124 屏）

| 分组 | 画面 |
| --- | --- |
| 运营 · 申请列表 | `o-list` 申请列表；`o-list-empty` 暂无申请；`o-list-noresults` 筛选无结果；`o-list-error` 列表读取失败；`o-list-mint` 铸造失败申请列表；`o-list-unassigned` 待分配机构 · 申请列表 |
| 运营 · 申请详情 | `o-wait-reg` 待分配机构；`o-wait-ops` 运营处理中；`o-ops-rejected` 运营驳回；`o-minting` 铸造中；`o-failed` 铸造失败；`o-success` 铸造成功；`o-detail-error` 读取失败；`o-detail-denied` 无权查看或申请不存在；`o-cache` 资产信息暂时无法获取；`o-minting-disabled` 铸造中 · 原合约平台停用；`o-minting-timeout` 铸造中 · 已超时；`o-sign-error` 业务签名读取失败；`o-assigned-one` / `o-with-material` / `o-material-error`；`o-assigned-D` / `-E` / `-CE` / `-DE` / `-CDE` 不同名单；`o-assigned-G`、`o-assigned-CG`、`o-assigned-DG`、`o-assigned-CDG` 含法律服务机构 G 的名单；`o-reapplied` 重新申请 · 待分配机构（IA-DEMO-0048）；`o-reapplied-original` 运营驳回 · 同一资产已重新申请（IA-DEMO-0012） |
| 机构材料 · 查看与下载 | `o-file-view`；`o-file`；`o-file-download` |
| 运营 · 驳回 | `o-reject`；`o-reject-ready`；`o-reject-error`；`o-reject-save-error`；`o-reject-confirm`；`o-reject-submitting` |
| 运营 · 通过并铸造 | `o-pass` 未选合约；`o-pass-ready` 已选合约；`o-pass-truncated` 资产价值超过两位小数；`o-pass-none`；`o-pass-load-error`；`o-pass-unavailable`；`o-pass-save-error`；`o-pass-confirm` |
| 运营 · 铸造进度 | `o-pass-submitting`；`o-mint-signing`；`o-mint-waiting`；`o-mint-timeout`；`o-mint-success`；`o-mint-failed`；`o-mint-sign-failed` |
| 运营 · 铸造重试 | `o-retry`；`o-retry-platform-disabled` 原合约平台停用 · 仍可重试；`o-retry-failed` 重试未能发起；`o-retry-submitting` |
| 操作反馈 | `o-changed` 申请状态已变化 |
| 机构分配 | 首次分配：`assign-empty` 未选择；`assign-ready` 已选 C + D；`assign-ready-confirm` 确认；`assign-saving` 提交中；`assign-fail` 保存失败；`assign-none` 无启用机构；`assign-error` 读取失败。新增机构：`assign-add-{已有}` 与 `assign-add-{已有}-confirm`，已有名单覆盖 C、D、E、G、CD、CE、DE、CG、DG；`assign-add-CD-E-conflict` 类型已被占用。共 26 屏 |
| 机构待办与材料 | `task-list` 待办列表；`task-history` 已关闭申请；`task-empty` 暂无待办；`task-history-empty` 暂无历史申请；`task-list-noresults` 待办 · 筛选无结果；`task-history-noresults` 已关闭申请 · 筛选无结果；`task-error` 待办读取失败；`task-denied` 不在名单内 · 无权查看 |
| 机构待办 · 申请详情 | `task-application` 待首次上传；`task-application-shared` 其他机构已上传；`task-application-uploaded` 首次材料已完成；`task-failed` 铸造失败 · 可继续追加；`task-token` 铸造成功 · 只读；`task-rejected` 运营驳回 · 只读；`task-disabled` 停用机构 · 继续办理；`task-material-error` 材料读取失败 |
| 机构材料上传与预览 | `material-upload-application*` 7 屏；`material-preview`；`material-file-error`；`ops-material-file-*` / `reg-material-file-*` 各 6 屏（含铸造后追加 `*-post`） |

## 未单独绘制的画面

已关闭申请历史的读取失败未单独出屏，继续沿用上游注明的 `task-error` 表现；本轮未增加画面或业务分支。
