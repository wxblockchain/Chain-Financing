/* M1 display preview: bilingual copy and time-zone formatting only.
   No wallet, authorization, validation, account persistence or request simulation.
   The browser retains only the visitor's language; account preferences require API integration. */
(function(TP){
  'use strict';
  var EN = {
    '代币发行平台':'Token Issuance Platform','企业端':'Enterprise portal','主导航':'Main navigation',
    '业务':'Business','用户中心':'User center','可信资产':'Trusted assets','代币发行':'Token issuance','我的代币':'My tokens','销毁申请':'Burn requests',
    '企业账户':'Enterprise accounts','数币账户':'Digital currency accounts','企业信息':'Company information','用户信息':'User information',
    '企业登录与用户中心 · 代币发行平台':'Sign in & user center · Token Issuance Platform',
    '连接钱包登录':'Sign in with your wallet','使用在资产可信平台登记的钱包地址登录':'Use the wallet address registered on the Asset Trust Platform',
    '连接钱包':'Connect wallet','连接成功':'Wallet connected','确认签名':'Confirm signature','钱包签名返回':'Wallet signature returned',
    '登录成功':'Signed in','验签通过':'Signature verified','等待钱包签名返回':'Waiting for wallet signature',
    '支持网络：':'Supported network:','钱包地址':'Wallet address','区块链网络':'Blockchain network',
    '钱包已连接，请继续确认登录签名。':'Your wallet is connected. Continue to confirm the sign-in signature.',
    '继续：确认签名':'Continue to signature','确认并发起签名':'Confirm and request signature',
    '本次将请求一次登录签名。签名只用于证明你拥有该钱包，不发起交易、不消耗 gas，也不转移或授权任何资产。':'One sign-in signature will be requested. It only proves ownership of this wallet. It does not initiate a transaction, use gas, transfer assets or grant asset permissions.',
    '签名已通过校验，正在建立登录。':'Your signature has been verified. Signing you in.',
    '请在钱包中确认签名':'Confirm the signature in your wallet','请核对钱包中显示的地址与上方一致。':'Check that the wallet address matches the address above.',
    '正在向资产可信平台获取账户信息。':'Retrieving account information from the Asset Trust Platform.',
    '暂时无法确认身份，请重试。':'We could not confirm your identity. Please try again.',
    '资产可信平台登记的钱包地址已变更，请重新登录。':'Your registered wallet address has changed on the Asset Trust Platform. Please sign in again.',
    '取消':'Cancel','重新登录':'Sign in again','登录地址':'Sign-in address','当前登录地址':'Current sign-in address','本次登录地址':'Current sign-in address',
    '当前地址暂未关联企业账户':'This address is not associated with an enterprise account',
    '完成注册并登记该地址后，才能使用本平台的业务功能。':'Register and add this address to use business features on this platform.',
    '前往资产可信平台进行注册':'Register on the Asset Trust Platform','注册并登记该地址后，请退出并重新登录。':'After registering this address, sign out and sign in again.',
    '前往注册':'Go to registration','联系平台管理人员':'Contact platform support','复制邮箱':'Copy email',
    '即将前往资产可信平台':'Open the Asset Trust Platform','你将离开本平台，前往「资产可信平台」。':'You are leaving this platform to open the Asset Trust Platform.',
    '前往':'Continue','关闭':'Close','当前位置':'Current location',
    '这些信息由资产可信平台维护，本平台只读。':'This information is maintained by the Asset Trust Platform and is read-only here.',
    '已认证':'Verified','审核中':'Under review','企业 id':'Company ID','当前有效认证结论':'Current verification status',
    '企业名称':'Company name','英文名称':'English name','注册国家 / 地区':'Country / region of registration','香港 CR 编号':'Hong Kong CR number','香港 BR 编号':'Hong Kong BR number','注册地址':'Registered address',
    '中国香港':'Hong Kong, China','中国':'China',
    '企业认证尚未通过，暂不能办理代币发行等业务。认证状态请在资产可信平台查看。':'Company verification is pending. Token issuance and other business actions are unavailable. Check your status on the Asset Trust Platform.',
    '暂无企业信息':'No company information','企业信息需在资产可信平台完善。':'Complete your company information on the Asset Trust Platform.',
    '企业信息读取失败':'Could not load company information','暂时无法读取，请稍后重试。':'Information could not be loaded. Please try again later.','重试':'Try again',
    
    '用该地址重新登录':'Sign in with this address','查看代币':'View token','代币详情在“我的代币”模块，请在完整原型目录中打开查看。':'Token details are in the My tokens module. Open the full prototype folder to view them.','本次登录':'Current session','同步时间':'Last synced',
    '个人资料':'Personal information','姓名':'Name','英文姓名':'English name','邮箱':'Email','国籍':'Nationality','证件类型':'ID type','证件号码':'ID number',
    '与企业的关系':'Relationship to company','授权代表':'Authorized representative','身份证':'National ID','暂不展示':'Not displayed',
    '暂无个人信息':'No personal information','个人信息由资产可信平台维护。':'Personal information is maintained by the Asset Trust Platform.',
    '个人信息读取失败':'Could not load personal information','偏好设置':'Preferences','语言':'Language','界面语言':'Interface language','时区':'Time zone',
    '选择界面显示语言。':'Choose the interface language.','时间按该时区展示，业务时间本身不变。':'Times are displayed in this time zone. The underlying business times do not change.',
    '偏好保存失败，已恢复原值，请重新选择。':'Could not save your preference. The previous value has been restored. Please select it again.',
    '预览偏好已更新。':'Preview preference updated.',
    '管理本企业用于接收代币的数币账户。':'Manage company digital currency accounts for receiving tokens.',
    '新增账户':'Add account','账户备注名':'Account label','数币地址':'Digital currency address','来源':'Source','创建时间':'Created at','操作':'Actions',
    '1 个':'1 account','3 个':'3 accounts','4 个':'4 accounts','企业新增':'Added by company','编辑':'Edit','删除':'Delete',
    '还没有新增账户。需要用其他地址接收代币时，可新增账户并签名验证。':'No additional accounts. Add and verify an address to receive tokens in another wallet.',
    '数币账户暂时无法读取':'Could not load digital currency accounts','请稍后重试。':'Please try again later.',
    '需先在资产可信平台完成认证':'Complete verification on the Asset Trust Platform',
    '企业认证通过后才能办理业务。当前认证状态请在资产可信平台查看。':'Business actions require company verification. Check the current status on the Asset Trust Platform.',
    '前往资产可信平台完成认证':'Go to verification','新增数币账户':'Add digital currency account','填写信息':'Enter details','签名验证':'Verify ownership',
    '只支持':'Only ',
    '地址。只能登记本企业能用钱包签名的地址，交易所充值地址等由第三方托管的地址无法登记。':' addresses are supported. Only register an address your company can sign for. Third-party custodial addresses, such as exchange deposit addresses, cannot be registered.',
    '只读':'Read-only','0x 开头，共 42 位':'Starts with 0x, 42 characters','登记后不能修改。':'Cannot be changed after registration.',
    '例如：收币地址':'For example: receiving wallet','下一步：签名验证':'Next: verify ownership','本企业已有该地址（登录地址）。':'This company already has this address (sign-in address).',
    '查看已有账户':'View existing account','上一步':'Back','发起签名':'Request signature',
    '请用上述地址在钱包中签名一次。签名只用于证明该地址归本企业控制，不发起交易，不转移或授权任何资产，也不改变当前登录。':'Sign once in your wallet using the address above. The signature only proves company control of the address. It does not initiate a transaction, transfer assets, grant asset permissions or change this session.',
    '请在钱包中切换到上述地址并确认签名':'Switch to the address above in your wallet and confirm the signature',
    '签名完成后，本次登录仍对应原登录地址。':'This session will continue to use the original sign-in address.',
    '签名的地址和要登记的地址不是同一个。请在钱包中切换到要登记的地址后重试，账户尚未登记。':'The signing address does not match the address being registered. Switch to the correct address and try again. No account has been registered.',
    '重新签名':'Sign again','账户已登记':'Account registered','编辑账户备注名':'Edit account label','保存':'Save','已保存':'Saved','已删除':'Deleted',
    '地址登记后不能修改。需要更换地址时，请新增账户并签名验证，再删除旧账户。':'The registered address cannot be changed. To use another address, add and verify a new account, then delete the old one.',
    '删除数币账户':'Delete digital currency account','删除后，该账户不再出现在列表和发行申请的可选范围中，且不可恢复；需要时可重新新增并签名验证。':'This account will be removed from the list and issuance application choices. Deletion cannot be undone. You can register it again by verifying ownership.',
    '无法删除数币账户':'Cannot delete account','该地址为登录地址，由系统维护，不能删除。':'This is the sign-in address. It is maintained by the system and cannot be deleted.',
    '该账户已被代币 DEMO-TOKEN-001 引用，不能删除；已销毁的代币仍构成引用。':'This account is referenced by token DEMO-TOKEN-001 and cannot be deleted. Burned tokens still count as references.',
    '复制地址':'Copy address','复制本次钱包地址':'Copy wallet address for this session','退出登录':'Sign out','已退出登录':'Signed out','我的账户':'My account',
    '此入口在单模块附件中不展开，请在完整原型的 index.html 中打开。':'This entry is not included in the single-module file. Open it from index.html in the full prototype.','该入口尚未纳入原型。':'This destination is not included in the prototype.','演示文件，不提供真实文件。':'Demo file. No real file is available.',
    '需先完成认证':'Verification required','预览：复制完整值':'Preview: copy full value','已复制':'Copied','复制失败，请重试。':'Could not copy. Please try again.',
    '正在保存偏好，请稍候。':'Saving your preference. Please wait.','偏好保存中':'Saving preference',
    '演示：此处离开本平台，前往资产可信平台':'Preview: open the Asset Trust Platform',
    '画面目录 · 演示数据':'Screen catalog · Sample data','画面目录':'Screen catalog','评审工具 · 演示数据':'Review tool · Sample data',
    '画面目录（评审工具）':'Screen catalog (review tool)','主流程下一屏：':'Next screen: ',
    '平台反馈':'Platform status','账户信息':'Account information','账户信息加载中':'Loading account information','正在加载账户信息':'Loading account information','账户信息加载失败':'Could not load account information','登录已结束':'Session ended',
    '请在钱包插件中完成签名，签名返回并验签通过后将直接进入平台。':'Complete the signature in your wallet extension. You will enter the platform once the returned signature is verified.',
    '登录':'Sign in','游客':'Visitor','游客引导':'Visitor guidance','前往资产可信平台：确认':'Leave platform: confirmation',
    '登录成功：调取身份':'Signed in: retrieving identity','登录失败：无法确认身份':'Sign-in failed: identity unavailable','登录已结束：地址变更':'Session ended: address changed',
    '未认证（审核中）':'Not verified (under review)','无企业归属（空）':'No company association','读取失败':'Load failed','账户入口展开':'Account menu open',
    '默认':'Default','无个人信息（空）':'No personal information','偏好保存失败：恢复原值':'Preference save failed: previous value',
    '列表':'List','登录地址变更后':'After sign-in address change','未设置备注名':'No account name','仅登录地址（空）':'Sign-in address only','未认证：受限引导':'Verification required',
    '新增 · 填写信息':'Add: enter details','新增 · 填写有误':'Add: form error','新增 · 签名说明':'Add: signature explanation','新增 · 等待签名':'Add: waiting for signature','新增 · 签名地址不一致':'Add: signing address mismatch','新增 · 登记成功':'Add: registered',
    '编辑备注名':'Edit label','删除确认':'Delete confirmation','删除：登录地址不可删除':'Delete: sign-in address protected','删除：已被引用不可删除':'Delete: referenced account protected'
  };
  /* 模块追加本模块文案的英文；页面标题取 TP.pageTitle（中文原文），英文同样查本表。 */
  TP.addCopy=function(map){Object.keys(map).forEach(function(k){EN[k]=map[k];});};
  TP.addCopy({"查看本企业当前登录地址；发行申请自动使用该地址接收代币。": "View your company’s current sign-in address. New issuance applications automatically use it to receive tokens."});
  var originalText=new WeakMap(), originalAttrs=new WeakMap();
  TP.addCopy({"初始风险因子": "Initial risk factor", "风险因子": "Risk factor", "新风险因子": "New risk factor", "原风险因子": "Previous risk factor", "代币价值": "Token value", "原代币价值": "Previous token value", "新代币价值": "New token value", "汇率快照": "Exchange rate snapshot", "汇率来源": "Exchange rate source", "汇率查询时间": "Exchange rate queried at", "调整风险因子": "Adjust risk factor", "调整风险因子步骤": "Risk factor adjustment steps", "填写新风险因子": "Enter new risk factor", "合约与风险因子": "Contract and risk factor", "触发方式": "Trigger", "风险因子调整": "Risk factor adjustment", "每日定时更新": "Daily scheduled update", "代币单位价值更新记录": "Token unit value update history", "暂无代币单位价值更新记录": "No token unit value updates", "前往代币台账": "Open token ledger", "系统": "System", "大于 0 且不超过 1，最多 4 位小数。": "Greater than 0 and no greater than 1, up to 4 decimal places.", "风险因子须大于 0 且不超过 1，最多 4 位小数。": "The risk factor must be greater than 0 and no greater than 1, with up to 4 decimal places.", "大于 0 且不超过 1，最多 4 位小数，且不能与当前风险因子相同。": "Greater than 0 and no greater than 1, up to 4 decimal places; must differ from the current risk factor.", "新风险因子不能等于当前风险因子。": "The new risk factor must differ from the current risk factor.", "确认后立即提交链上更新。结果确认前当前值保持不变。": "Confirming immediately submits the on-chain update. Current values remain unchanged until the result is confirmed.", "暂时无法获取汇率，请稍后再试。尚未发起铸造。": "The exchange rate is unavailable. Try again later. Minting has not started.", "暂时无法获取汇率，请稍后再试。当前值保持不变。": "The exchange rate is unavailable. Try again later. Current values remain unchanged.", "每日定时更新处理中，结果确认前当前值保持不变。": "The scheduled update is in progress. Current values remain unchanged until the result is confirmed.", "每日定时更新未成功，当前值保持不变，下次执行时重算。": "The scheduled update failed. Current values remain unchanged and will be recalculated in the next run.", "已有更新处理中，结果确认前不能再次提交。": "An update is in progress. Another cannot be submitted until its result is confirmed.", "原风险因子和各项价值保留，失败已记入更新记录；可另行提交新的调整。": "The previous risk factor and values are retained. The failure is recorded in update history. A new adjustment can be submitted.", "按原币金额 1:1": "1:1 with the amount in the original currency", "新风险因子 0.95，新风险因子 0.95，新代币单位价值 1 COU = 0.95 USD。": "New risk factor: 0.95，New risk factor: 0.95; new token unit value: 1 COU = 0.95 USD.", "新风险因子 0.95，新代币单位价值 1 COU = 0.95 USD。": "New risk factor: 0.95; new token unit value: 1 COU = 0.95 USD.", "风险因子 0.95；代币单位价值 1 COU = 0.95 USD；资产价值 34,200.00 USD；代币价值 34,200.00 USD。": "Risk factor: 0.95; token unit value: 1 COU = 0.95 USD; asset value: 34,200.00 USD; token value: 34,200.00 USD.", "新风险因子 0.95，新风险因子 0.9，新代币单位价值 1 COU = 0.0006 USD。": "New risk factor: 0.95，New risk factor: 0.9; new token unit value: 1 COU = 0.0006 USD.", "新风险因子 0.9，新代币单位价值 1 COU = 0.0006 USD。": "New risk factor: 0.9; new token unit value: 1 COU = 0.0006 USD.", "风险因子 0.9；代币单位价值 1 COU = 0.0006 USD；资产价值 900,000.00 NGN；代币价值 600.00 USD。": "Risk factor: 0.9; token unit value: 1 COU = 0.0006 USD; asset value: 900,000.00 NGN; token value: 600.00 USD.", "新风险因子 0.95，新风险因子 0.8，新代币单位价值 1 COU = 0.1 USD。": "New risk factor: 0.95，New risk factor: 0.8; new token unit value: 1 COU = 0.1 USD.", "新风险因子 0.8，新代币单位价值 1 COU = 0.1 USD。": "New risk factor: 0.8; new token unit value: 1 COU = 0.1 USD.", "风险因子 0.8；代币单位价值 1 COU = 0.1 USD；资产价值 576,000.00 CNY；代币价值 72,000.00 USD。": "Risk factor: 0.8; token unit value: 1 COU = 0.1 USD; asset value: 576,000.00 CNY; token value: 72,000.00 USD."});
  TP.addCopy({"请填写新风险因子和调整原因。":"Enter the new risk factor and a reason for adjustment."});
  /* cly-v7 asset integration: shared display copy, no business validation. */
  TP.addCopy({
  "企业邮箱": "Company email",
  "企业登记号码": "Company registration number",
  "州／省": "State / province",
  "关系说明": "Relationship details",
  "与企业关系为其他": "Other relationship to the company",
  "其他关系说明未提供": "Other relationship details unavailable",
  "企业邮箱未提供": "Company email unavailable",
  "企业用户关系为其他": "Company user with another relationship",
  "尚未完成入驻，需要认证的业务暂不可用。请前往资产可信平台完善资料。": "Onboarding is incomplete. Complete your details on the Asset Trust Platform to use verified business services.",
  "尚未完成入驻，完成后可查看企业账户。": "Complete onboarding to view the company account.",
  "受委托办理本企业资产发行事项": "Authorized to handle asset issuance for the company",
  "应收账款日期": "Receivable date",
  "源端计算到期日": "Calculated source due date",
  "ERP 对照到期日": "ERP due date for reference",
  "主合同": "Main contract",
  "主合同编号": "Main contract no.",
  "主合同日期": "Main contract date",
  "主合同金额": "Main contract amount",
  "主合同文件": "Main contract file",
  "主发票": "Main invoice",
  "主发票编号": "Main invoice no.",
  "主发票日期": "Main invoice date",
  "确权与审核": "Confirmation and review",
  "确权申请编号": "Confirmation request no.",
  "债务人确认": "Debtor confirmation",
  "已确认": "Confirmed",
  "确认时间": "Confirmed at",
  "运营审核结果": "Operator review result",
  "审核通过": "Approved",
  "审核生效时间": "Review effective at",
  "审核存证": "Review attestation",
  "审核当次依据": "Evidence used for review",
  "关联资产": "Linked asset",
  "当次文件": "Review evidence file",
  "车辆、物流与保险": "Vehicles, logistics and insurance",
  "车辆与保险": "Vehicles and insurance",
  "车辆与当前物流节点": "Vehicles and current logistics status",
  "品牌": "Brand",
  "VIN": "VIN",
  "当前物流节点": "Current logistics status",
  "已入库": "Warehoused",
  "运输中": "In transit",
  "关联提单": "Linked bills of lading",
  "提单编号": "Bill of lading no.",
  "提单文件": "Bill of lading file",
  "暂无关联提单": "No linked bills of lading",
  "保单摘要": "Insurance summary",
  "保单号": "Policy no.",
  "保险公司": "Insurer",
  "关联 VIN": "Linked VIN",
  "保单文件": "Policy file",
  "暂无保险资料": "No insurance information",
  "外采交易摘要": "Purchase trade summary",
  "外采交易": "Purchase trade",
  "外采合同编号": "Purchase contract no.",
  "外采合同日期": "Purchase contract date",
  "外采合同金额": "Purchase contract amount",
  "外采合同文件": "Purchase contract file",
  "外采发票": "Purchase invoices",
  "外采发票编号": "Purchase invoice no.",
  "暂无外采交易资料": "No purchase trade information",
  "外销交易摘要": "Resale trade summary",
  "外销交易": "Resale trade",
  "外销合同编号": "Resale contract no.",
  "客户名称": "Customer name",
  "合同日期": "Contract date",
  "合同金额": "Contract amount",
  "合同文件": "Contract file",
  "暂无外销合同资料": "No resale contracts",
  "贸易核查摘要": "Trade review summary",
  "上游回款状态": "Upstream repayment status",
  "平台结清核验": "Platform settlement check",
  "结清核验时间": "Settlement checked at",
  "结清核验依据": "Settlement evidence",
  "通过": "Passed",
  "不通过": "Not passed",
  "未收款": "Unpaid",
  "部分收款": "Partially paid",
  "已收清": "Fully paid (upstream)",
  "最近成功获取时间": "Last successful retrieval",
  "支付金额": "Payment amount",
  "原币计入额": "Amount credited in receivable currency",
  "所用汇率": "Exchange rate used",
  "原币计入额暂时无法计算": "Credited amount cannot be calculated",
  "上游按 1% 容差显示已收清，仍有待收差额。销毁须另行通过平台结清核验。": "The upstream status uses a 1% tolerance; a balance remains. A separate platform settlement check is required for burning.",
  "回款依据为暂计，原币计入额与 USD 参考值暂时无法计算。": "Repayment evidence is provisional. The credited amount and USD reference value cannot be calculated.",
  "本次回款资料读取失败，以下为最近成功取得的资料。请稍后重试。": "Repayment retrieval failed. The last successfully retrieved information remains below. Try again later.",
  "当前回款资料无法确认，暂不能申请发行。已取得的资产信息仍可查看。": "Current repayment information cannot be confirmed. Issuance is unavailable; previously retrieved asset information remains visible.",
  "回款读取失败 · 保留最近资料": "Repayment retrieval failed · previous information kept",
  "已收清 · 容差内仍有差额": "Paid upstream · balance within tolerance",
  "回款暂计 · 原币计入额无法计算": "Provisional repayment · credited amount unavailable",
  "已确权且运营审核通过，满足发起条件": "Confirmed and approved by the operator · eligible",
  "暂无已通过运营审核并成功上链的资产。": "No assets with an effective operator approval and successful attestation yet.",
  "申请时资产信息": "Asset information recorded with the application",
  "当前资产资料": "Current asset information",
  "提交时申请信息": "Application information at submission",
  "有效审核依据无法核对": "Effective review evidence cannot be verified",
  "有效审核依据暂时无法核对": "Effective review evidence is unavailable",
  "暂时无法核对有效审核依据，本次未发起铸造。请稍后重试。": "Effective review evidence cannot be verified. Minting has not started. Try again later.",
  "已到期、上游已收清且平台结清核验通过，代币完整位于发行地址且无链上质押，可以申请销毁。": "Due, paid upstream and platform settlement check passed. The full token is at the issuance address with no on-chain pledge. A burn can be requested.",
  "尚未到期、上游未收清，且代币仍在链上质押地址。暂不能申请销毁。": "Not due, not paid upstream, and the token is at an on-chain pledge address. A burn is unavailable.",
  "下游融资结果与链上记录不一致，请核对。链上持有与其他销毁条件已满足，可以申请销毁。": "Downstream financing and on-chain records conflict. Review the discrepancy. On-chain holding and the other burn conditions are met; a burn can be requested.",
  "下游融资信息读取失败，可重新获取。链上持有与其他销毁条件已满足，可以申请销毁。": "Downstream financing retrieval failed and can be retried. On-chain holding and the other burn conditions are met; a burn can be requested.",
  "链上质押地址不为空，暂不能申请销毁。": "An on-chain pledge address is present. A burn is unavailable.",
  "上游已收清，但平台结清核验暂时无法确认，暂不能申请销毁。": "Paid upstream, but the platform settlement check cannot be confirmed. A burn is unavailable.",
  "平台结清核验所需依据暂时无法取得，其他代币信息仍可查看。": "Settlement evidence is unavailable. Other token information remains visible.",
  "平台结清核验暂时无法确认，未产生销毁申请。请稍后重试。": "The platform settlement check cannot be confirmed. No burn request was created. Try again later.",
  "上游回款状态已更正为部分收款，平台结清核验不通过。未调起钱包签名，未产生销毁申请。": "Repayment was corrected to partially paid. The platform settlement check did not pass. Wallet signing was not opened and no burn request was created.",
  "上游已收清，但平台结清核验不通过，暂不能申请销毁。": "Paid upstream, but the platform settlement check did not pass. A burn is unavailable.",
  "本笔回款尚不满足平台结清要求。": "This repayment does not meet the platform settlement requirements.",
  "上游回款状态已更正，平台结清核验不通过，暂不能申请销毁。": "Upstream repayment was corrected. The platform settlement check did not pass; a burn is unavailable.",
  "下游融资不一致 · 不阻断销毁": "Downstream financing conflict · does not block burning",
  "下游融资读取失败 · 不阻断销毁": "Downstream financing unavailable · does not block burning",
  "上游已收清 · 平台核验不通过": "Paid upstream · platform check not passed",
  "回款已更正 · 按当前事实限制": "Repayment corrected · current restriction",
  "签名前回款更正 · 未发起交易": "Repayment corrected before signing · no transaction",
  "链上持有与质押": "On-chain holding and pledge",
  "完整持有且无链上质押": "Full holding with no on-chain pledge",
  "完整持有数量": "Full holding quantity",
  "本笔主发票回款与原币计入依据": "Repayments and credited amounts for this main invoice",
  "历史申请的原始核验记录": "Original checks for a historical request",
  "历史申请 · 保留原条件快照": "Historical request · original snapshot retained",
  "解除后回款更正 · 保留原结果": "Repayment corrected after release · original result kept",
  "当前回款已更正。原销毁及解除结果保留，相关事项由运营跟进。": "Current repayment was corrected. The original burn and release results remain; the operator will follow up.",
  "销毁失败 · 链上质押未解除": "Burn failed · on-chain pledge remains"
});
  TP.addCopy({"上游已收清，当前不能发起发行。": "Paid upstream. A new issuance cannot be started.", "当前必要资料无法确认，暂不能发起发行。": "Required current information cannot be confirmed. Issuance is unavailable.", "USD 已收参考值": "Repaid reference value (USD)", "USD 待收参考值": "Outstanding reference value (USD)", "参考汇率": "Reference exchange rate", "参考汇率时间": "Reference exchange rate time", "汇率生效日期": "Exchange rate effective date"});
  TP.addCopy({"企业英文名称":"Company English name","型号":"Model"});
  TP.addCopy({"应收账款日期": "Receivable date", "确权与审核依据": "Confirmation and review evidence", "确认与审核": "Confirmation and review", "有效确权申请编号": "Effective confirmation request ID", "债务人确认结论": "Debtor confirmation", "已确认": "Confirmed", "债务人确认时间": "Debtor confirmation time", "运营审核结论": "Operator review result", "审核通过": "Approved", "审核生效时间": "Review effective time", "审核上链存证": "Review blockchain reference", "审核当次依据 · 主发票": "Review evidence · main invoice", "主合同": "Main contract", "主合同编号": "Main contract no.", "主合同日期": "Main contract date", "主合同金额": "Main contract amount", "主合同文件": "Main contract file", "本资产关联主发票": "Main invoice for this asset", "车辆识别代号（VIN）": "Vehicle identification number (VIN)", "车辆履约与保险摘要": "Vehicle logistics and insurance", "履约与保险": "Logistics and insurance", "当前物流节点": "Current logistics milestone", "已入库": "Warehoused", "已到港": "Arrived at port", "关联提单": "Related bills of lading", "提单编号": "Bill of lading no.", "本资产关联 VIN": "VINs linked to this asset", "提单文件": "Bill of lading file", "保单摘要": "Insurance summary", "保单号": "Policy no.", "保险公司": "Insurer", "保单文件": "Policy file", "无权读取完整原件": "Full original access restricted", "暂无关联提单": "No related bills of lading", "暂无保险资料": "No insurance information", "主发票": "Main invoice", "当前资料": "Current information", "主发票编号": "Main invoice no.", "主发票日期": "Main invoice date", "主发票文件": "Main invoice file", "未取得": "Not obtained", "2 笔交易": "2 transactions", "外销合同编号": "Resale contract no.", "合同金额": "Contract amount", "外销合同文件": "Resale contract file", "应收账款日期未提供": "Receivable date not provided", "主发票原件未取得": "Main invoice original not obtained", "债务人已确认、运营审核已通过，满足发起条件": "Debtor confirmed, operator review approved and eligible"});
  TP.addCopy({"应收原币金额": "Receivable amount in original currency", "最终原币计入回款": "Final credited repayment", "暂计计入额": "Provisional credited amount", "最终原币计入回款未足额，暂不能申请销毁。": "Final credited repayments are below the receivable amount. A burn is unavailable.", "仅计入暂计金额后才足额，平台结清核验暂时无法确认。其他代币信息仍可查看。": "The amount is sufficient only when provisional repayments are included. Platform settlement cannot be confirmed. Other token information remains visible."});
  TP.addCopy({"结清核验依据":"Settlement check evidence"});
  TP.language='en'; TP.zone='UTC';
  function translated(value){
    var key=value.trim(), result=EN[key];
    if(result===undefined && key.indexOf('主流程下一屏：')===0){var next=key.slice('主流程下一屏：'.length);result='Next screen: '+(EN[next]||next);}
    if(result===undefined && (key.indexOf('账户：')===0 || key.indexOf('账号：')===0)) result='Account: '+key.slice(3);
    return result===undefined ? value : value.replace(key,result);
  }
  TP.localize=function(root){
    root=root||document.body;
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT), node;
    while((node=walker.nextNode())){
      if(node.parentElement.closest('script,style,textarea,[data-instant],[data-zone],[data-upstream]'))continue;
      if(!originalText.has(node))originalText.set(node,node.nodeValue);
      // data-en 给同字异义的元素（如“启用”操作与“启用”状态）指定本元素英文。
      var text=originalText.get(node), own=node.parentElement.getAttribute('data-en');
      node.nodeValue=TP.language!=='en'?text:(own!==null&&text.trim()?text.replace(text.trim(),own):translated(text));
    }
    [root].concat(Array.from(root.querySelectorAll('*'))).forEach(function(el){
      if(!el.getAttribute || el.closest("[data-upstream]"))return;
      var attrs=originalAttrs.get(el)||{};
      ['aria-label','placeholder','title'].forEach(function(attr){
        if(el.hasAttribute(attr)){
          if(attrs[attr]===undefined)attrs[attr]=el.getAttribute(attr);
          el.setAttribute(attr,TP.language==='en'?translated(attrs[attr]):attrs[attr]);
        }
      });originalAttrs.set(el,attrs);
    });
    document.documentElement.lang=TP.language==='en'?'en':'zh-CN';
    var title=TP.pageTitle||'企业登录与用户中心 · 代币发行平台';
    document.title=TP.language==='en'?(EN[title]||title):title;
  };
  TP.renderDisplay=function(){
    document.querySelectorAll('[data-language]').forEach(function(el){el.value=TP.language;});
    document.querySelectorAll('[data-timezone]').forEach(function(el){
      if(!Array.from(el.options).some(function(o){return o.value===TP.zone;}))el.add(new Option(TP.zone,TP.zone));
      el.value=TP.zone;
    });
    document.querySelectorAll('[data-zone]').forEach(function(el){el.textContent=TP.zone;});
    var fmt=new Intl.DateTimeFormat('en-CA',{timeZone:TP.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    document.querySelectorAll('[data-instant]').forEach(function(el){
      var parts={};fmt.formatToParts(new Date(el.dataset.instant)).forEach(function(p){parts[p.type]=p.value;});
      var day=parts.year+'-'+parts.month+'-'+parts.day, clock=parts.hour+':'+parts.minute;
      // data-day 只展示换算后的日期；data-compact 日期 + 副文本时间；data-minute 日期 + 时分；默认完整日期时间。
      el.replaceChildren(document.createTextNode(day+(el.hasAttribute('data-compact')||el.hasAttribute('data-day')?'':el.hasAttribute('data-minute')?' '+clock:' '+clock+':'+parts.second)));
      if(el.hasAttribute('data-compact')){var sub=document.createElement('span');sub.className='cell-sub';sub.textContent=clock;el.appendChild(sub);}
    });
    TP.localize();
    if(TP.refreshPasswordToggles)TP.refreshPasswordToggles();
  };
  TP.setLanguage=function(value){
    if(value!=='en'&&value!=='zh')return;
    TP.language=value;
    try{localStorage.setItem('tp-visitor-language',value);}catch(e){/* Preview can still switch when storage is unavailable. */}
    TP.renderDisplay();
  };
  TP.initDisplay=function(){
    try{var saved=localStorage.getItem('tp-visitor-language');if(saved==='en'||saved==='zh')TP.language=saved;}catch(e){}
    try{TP.zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch(e){TP.zone='UTC';}
  };
  document.addEventListener('change',function(e){
    if(e.target.matches('[data-language]')){
      if(e.target.value===TP.language)return;
      TP.setLanguage(e.target.value);TP.refreshLanguageTools();TP.renderDisplay();
    }else if(e.target.matches('[data-timezone]')){
      if(e.target.value===TP.zone)return;
      try{new Intl.DateTimeFormat('en',{timeZone:e.target.value});}catch(err){e.target.value=TP.zone;return;}
      TP.zone=e.target.value;TP.renderDisplay();
    }else return;
    var row=e.target.closest('.preferences'), feedback=row&&row.querySelector('.preference-feedback');
    if(feedback){feedback.textContent='预览偏好已更新。';TP.localize(feedback);}
  });
})(window.TP=window.TP||{});
