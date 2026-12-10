# 代币发行平台 · 信息披露端页面原型

信息披露端是面向公众的官网型站点，用 WAVE 浅色视觉，与面客端、管理端的控制台原型分开维护。本目录的共用层由 WS-757 维护，各模块原型由 WS-724 至 WS-730 分别在自己的目录里重构。业务字段、规则、校验和异常分支以 `token-issuance-platform/PRD/信息披露端/` 下各模块 PRD 的最新版为准。原型中的数据均为演示数据。

## 目录

```text
信息披露端/
├─ README.md                 本说明（WS-757 维护）
├─ _shared/                  共用层（WS-757 维护，模块不改）
│  ├─ 参考页面.html          视觉与交互基线：首页、发行企业、企业页、代币列表、代币详情
│  ├─ 页面重构参照说明.md    壳层、视觉、组件、文案与权限、图表规则、模块分工
│  ├─ disclosure.css         共用样式（WAVE token、壳层、组件、图表）
│  ├─ disclosure.js          画面切换、导航高亮、钱包按钮状态、关闭画面目录
│  ├─ fonts/                 Syne、Lato（woff2，SIL OFL 1.1，许可证随附）
│  └─ export.py              导出单文件离线件（内联样式、脚本和字体）
├─ 整合原型/                  WS-758 起：首页 → 企业信息 → 代币详情 + 公共框架，分阶段续写
├─ DISC-01-代币信息/          WS-725（旧模块，只作素材）
├─ DISC-02-发行文件只读/      WS-726
├─ DISC-03-底层应收与交易/    WS-727
├─ DISC-04-融资与履约/        WS-729
├─ DISC-05-钱包身份与披露权限/ WS-730
├─ DISC-06-企业披露与统计/    WS-724
└─ DISC-07-经营与行业资料/    WS-728
```

模块目录名与 PRD 目录名一致。每个模块目录至少包含：

- `index.html`：模块原型入口，包含本模块全部画面；
- `README.md`：画面清单（画面 ID、页面、状态、身份）、PRD 版本、验证范围和已知缺口。

## 模块页面骨架

```html
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>代币信息披露 · 模块名（演示数据）</title>
<link rel="stylesheet" href="../_shared/disclosure.css">
</head>
<body>
<!-- 从 _shared/参考页面.html 原样复制：SVG 图案定义、页头、页脚、画面目录的结构 -->
<header class="site-head">…</header>
<main>
  <div class="screen" data-screen="issuer" data-nav="issuers" data-wallet="0x8A…3F21">…</div>
  <div class="screen" data-screen="issuer-public" data-nav="issuers">…</div>
</main>
<footer>…</footer>
<details id="catalogue">…</details>
<script src="../_shared/disclosure.js"></script>
</body>
</html>
```

- `data-screen`：画面 ID，地址为 `index.html#/画面ID`；同一模块内不重复。
- `data-nav`：该画面所属的主导航（`home`、`issuers`、`tokens`）。
- `data-wallet`：已连接钱包的画面写缩略地址，页头按钮显示该地址；不写则显示“连接钱包”。页头按钮需带 `data-wallet-btn` 属性。
- 画面目录默认收起，列出本模块全部画面；它只用于原型，不属于产品功能。

## 链接约定

- 主导航：首页 → `../_shared/参考页面.html#/home`；发行企业 → `../DISC-06-企业披露与统计/index.html#/issuers`；代币 → `../DISC-01-代币信息/index.html#/tokens`。
- 跨模块跳转写相对路径，例如 `../DISC-03-底层应收与交易/index.html#/receivable`。目标画面 ID 以对方模块 README 的画面清单为准；对方尚未提供时，先指向对方模块入口，并在本模块 README 中记录。
- 首页暂无对应 PRD 模块，目前以参考页的首页为准（PRD 待补）。

## 协作与提交

- 分支 `cly-v7.1.0`，直接提交。每个模块只改自己的目录；`_shared/`、本 README 和 `页面原型/README.md` 由 WS-757 维护。
- 需要新增或修改共用样式、组件、脚本时，在 WS-757 提出，不在模块内复制或覆盖共用文件。模块特有的少量样式可以写在模块页面的 `<style>` 中，并使用 `disclosure.css` 已有的变量。
- 提交前先 `git pull --rebase origin cly-v7.1.0`，提交信息以议题号开头，例如 `proto(WS-724): …`。
- 评审附件用 `python3 _shared/export.py DISC-0X-…/index.html <输出.html>` 生成单文件。单文件里跨模块链接不可用，仓库内的多文件版本可以互相跳转。

## 基线版本

| 日期 | 议题 | 内容 |
| --- | --- | --- |
| 2026-12-10 | WS-758 | 新增 `整合原型/`：按 PRD v2.0 的“首页、企业信息、代币详情 + 公共规则”结构整站续写，阶段 1 完成公共框架与首页；源文件在 `整合原型/src/`，`python3 整合原型/build.py` 生成。旧 DISC-01 至 DISC-07 目录只作素材，不再迭代 |
| 2026-12-10 | WS-757 | 建立共用层与参考页面（v9）：首页、发行企业列表、企业页（已连接钱包／权限不足／数据未更新）、代币列表（全部／按企业筛选）、代币详情。发行企业卡只保留“近 6 月成功融资”小卡片 |
