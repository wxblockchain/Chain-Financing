"""阶段 3（WS-760）代币列表与代币详情页面生成器：写出 P3-代币详情/src/画面.html（由 _shared/build.py 拼装为 P3-代币详情/代币详情.html）。

代币卡与代币详情各分区由同一份演示数据生成，公众与资金方画面共用分区片段，避免两套画面数值不一致。
_shared/build.py 会先运行各模块 src/生成.py 再拼装。

画面（data-screen）：
  tokens / tokens-issuer / tokens-empty / tokens-fail / tokens-partial      代币列表
  token / token-funder / token-revert / token-fail / token-burned / token-missing   代币详情
  token-connect* / token-wallet / token-wallet-stale                      从代币详情连接钱包、当前钱包（复制公共框架画面，背景换成代币详情）
  file-view-bl                                                            底层资产业务文件（提单）原文预览与原件下载
页面数据均为演示数据。规则、校验与异常分支以 PRD v2.2 P3-代币详情（18a810fd）、C-公共规则 为准。
公众：单位价值与代币价值可见；发行文件、底层资产业务文件等受限内容统一为一处“权限不足”，不随本币是否有该类记录变化。
资金方：文件名称与元数据不脱敏，可预览原文、下载原件；地址按链上原值；内部业务编号、交易流水号等只显示后 4 位。
"""
import pathlib, re

SRC = pathlib.Path(__file__).resolve().parent            # 本模块 src/
SHARED = SRC.parent.parent / '_shared'
OUT = SRC / '画面.html'

WALLET = '0x8A…3F21'
TZ8 = '（UTC+08:00）'
SYNC_OK = '2026-12-10 09:00'
SYNC_OLD = '2026-12-09 09:00'
NET = '示例 EVM 网络'
NET_B = '示例网络 B'

# ======================= DATA（演示数据） =======================
# 代币列表：与首页代币卡、发行企业卡（甲 5、乙 4、丙 3，共 12 枚，已全部销毁 2 枚）一致；按成功铸造时间由近到远
TOKENS = [  # 名称后缀, 原发行企业, 网络, 未销毁数量, 代币价值（USD，新算值最多 6 位小数）, 有效性, 销毁情况；同一筛选条件下顺序稳定
    ('F', '企业丙（演示）', NET, '1,200,000.000000', '1,200,000.00', '有效', '未销毁'),
    ('E', '企业乙（演示）', NET, '450,000.000000', '450,000.00', '有效', '未销毁'),
    ('D', '企业甲（演示）', NET, '300,000.000000', '300,000.00', '有效', '未销毁'),
    ('A', '企业甲（演示）', NET, '800,000.000001', '800,000.000001', '有效', '部分销毁'),
    ('B', '企业甲（演示）', NET, '500,000.000000', '500,000.00', '失效', '未销毁'),
    ('J', '企业乙（演示）', NET_B, '0.000000', None, '有效', '全部销毁'),
    ('C', '企业乙（演示）', NET_B, '650,000.000000', '650,000.00', '有效', '部分销毁'),
    ('G', '企业甲（演示）', NET, '0.000000', None, '有效', '全部销毁'),
    ('H', '企业丙（演示）', NET, '900,000.000000', '900,000.00', '失效', '未销毁'),
    ('K', '企业乙（演示）', NET, '380,000.000000', '380,000.00', '有效', '未销毁'),
    ('L', '企业丙（演示）', NET_B, '520,000.000000', '520,000.00', '有效', '未销毁'),
    ('N', '企业甲（演示）', NET, '250,000.000000', '250,000.00', '有效', '未销毁'),
]
DETAIL = {'A': 'token', 'G': 'token-burned'}   # 有正式详情画面的代币；其余代币名称进入代币 A 的公众画面（演示）

ISSUER_HREF = {'企业甲（演示）': 'issuer'}       # 其他企业的企业页未单独出屏，进入企业甲画面（演示）

CONTRACT = '0x5FbDB2315678afecb367f032d93F642f64180aa3'
MINT_TX = '0x3b9f6c1e2a7d48b05c91e6f2d0a4b7c38e15f9a26d0c47b1e8a3f5d92c6b0e71'
VALUE_TX = '0xa7d0c41e9b2f6853d07a1ce4f92b8d3605e7c1a94f2d8b6e03c75a1d9e4b19f3'

# ======================= 小工具 =======================
def ic(name, cls='ic'):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'

def na(text='暂时无法取得'):
    return f'<span class="na">{ic("i-alert")}{text}</span>'

def mask(v):
    return f'<span class="mask">{v}</span>'

def last4(v):   # 企业内部标识、交易流水号等：只显示后 4 位，其余以 * 代替（DISC-05-F05）
    return mask('****' + v[-4:])

def state_box(title, text='', acts='', empty=False):
    cls = 'state-box empty' if empty else 'state-box'
    icon = ic('i-file') if empty else ic('i-alert')
    p = f'<p>{text}</p>' if text else ''
    a = f'<div class="acts">{acts}</div>' if acts else ''
    return f'<div class="{cls}">{icon}<div><b>{title}</b>{p}</div>{a}</div>'

def screen(sid, group, title, body, nav='tokens', **attrs):
    extra = ''.join(f' data-{k.replace("_", "-")}="{v}"' for k, v in attrs.items())
    return (f'<div class="screen" data-screen="{sid}" data-nav="{nav}" data-group="{group}" data-title="{title}"{extra}>\n'
            f'{body}\n</div><!--/screen-->')

def crumbs(*items):
    out = ['<a href="#/home">首页</a>']
    for label, href in items[:-1]:
        out.append(f'<i>/</i><a href="#/{href}">{label}</a>')
    out.append(f'<i>/</i><span aria-current="page">{items[-1][0]}</span>')
    return '<nav class="crumbs" aria-label="位置">' + ''.join(out) + '</nav>'

def f(label, value, cls=''):
    c = f' class="f {cls}"' if cls else ' class="f"'
    return f'<div{c}><span>{label}</span><b>{value}</b></div>'

def fm(label, value, cls=''):   # 等宽长值（地址、哈希）
    c = f'f {cls}'.strip()
    return f'<div class="{c}"><span>{label}</span><b class="mono">{value}</b></div>'

def fgrid(*items, cols=''):
    c = f'fgrid {cols}'.strip()
    return f'<div class="{c}">' + ''.join(items) + '</div>'

def tag(text, kind='neutral'):
    return f'<span class="tag {kind}">{text}</span>'

def sec(key, idx, title, meta, body, link=''):
    return (f'<section class="sec tsec" data-sec="{key}"><div class="sec-t"><div><span class="idx">{idx}</span><h2>{title}</h2>'
            f'<p class="sec-meta">{meta}</p></div>{link}</div>{body}</section>')

def panel(*parts, cls=''):
    c = f'panel {cls}'.strip()
    return f'<div class="{c}">' + ''.join(parts) + '</div>'

def sub(title, note='', right=''):
    n = f'<span>{note}</span>' if note else ''
    return f'<div class="sub-h"><b>{title}</b>{n}{right}</div>'

def lock_line(what, href='#/token-connect', btn='连接钱包'):
    return (f'<div class="lock-line">{ic("i-lock")}<span><b>权限不足</b> · {what}</span>'
            f'<a class="pill" href="{href}">{btn}</a></div>')

def table(head, rows, num=()):
    h = ''.join(f'<th{" class=\"n\"" if i in num else ""}>{x}</th>' for i, x in enumerate(head))
    body = []
    for r in rows:
        cls = ''
        if isinstance(r, tuple) and r and r[0] == '__void__':
            cls, r = ' class="void"', r[1]
        body.append(f'<tr{cls}>' + ''.join(f'<td{" class=\"n\"" if i in num else ""}>{x}</td>' for i, x in enumerate(r)) + '</tr>')
    return f'<div class="tbl-x"><table class="ltable"><thead><tr>{h}</tr></thead><tbody>{"".join(body)}</tbody></table></div>'

def doc(title, right, items):
    dl = ''.join(f'<dt>{k}</dt><dd>{v}</dd>' for k, v in items)
    return f'<div class="doc"><div class="doc-h"><b>{title}</b><span>{right}</span></div><dl>{dl}</dl></div>'

def got(t):
    return f'取得 {t}{TZ8}'

# ======================= 代币卡与代币列表 =======================
def tcard(t, fail=None):
    s, iss, net, qty, val, valid, burn = t
    fail = fail or {}
    href = DETAIL.get(s, 'token')
    burned = burn == '全部销毁'
    gray = ' style="filter:grayscale(1);opacity:.55"' if burned else ''
    iss_link = f'<a class="t-iss" href="#/{ISSUER_HREF.get(iss, "issuer")}">{iss}</a>'
    q = na() if 'qty' in fail else f'{qty}<small>DEMO-{s}</small>'
    if 'qty' in fail:
        q_html = f'<div><span>未销毁数量</span>{na()}</div>'
    else:
        q_html = f'<div><span>未销毁数量</span><b>{q}</b></div>'
    if burned:
        v_html = '<div><span>代币价值</span><b class="muted-v">不形成</b></div>'
    elif 'val' in fail or 'qty' in fail:
        v_html = ''   # 单位价值或对应数量缺失：不展示代币价值
    else:
        v_html = f'<div><span>代币价值</span><b>{val}<small>USD</small></b></div>'
    vt = na() if 'valid' in fail else tag(valid, 'ok' if valid == '有效' else 'warn')
    bt = '' if 'qty' in fail else tag(burn, 'info' if burn == '部分销毁' else 'neutral')
    return (f'<article class="tcard">\n  <div class="t-top">\n'
            f'    <span class="t-ico" aria-hidden="true"><svg class="t-icon" viewBox="0 0 200 200"{gray}><use href="#coin"/></svg></span>\n'
            f'    <div class="t-id"><a class="t-name" href="#/{href}">示例应收代币 {s}</a>{iss_link}</div>\n'
            f'    <span class="t-net"><svg class="net-i" viewBox="0 0 24 24" aria-hidden="true"><use href="#net"/></svg>{net}</span>\n  </div>\n'
            f'  <div class="t-metrics">{q_html}{v_html}</div>\n'
            f'  <div class="t-tags">{vt}{bt}</div>\n</article>')

def chips(label, opts, cur, href='tokens'):
    out = [f'<span class="f-label">{label}</span>']
    for o in opts:
        h = o[1] if isinstance(o, tuple) else href
        name = o[0] if isinstance(o, tuple) else o
        a = ' aria-current="true"' if name == cur else ''
        out.append(f'<a class="fchip" href="#/{h}"{a}>{name}</a>')
    return '<div class="filters">' + ''.join(out) + '</div>'

def fpanel(iss='全部', net='全部', valid='全部', clear=False):
    clr = '<a class="clear" href="#/tokens">清除筛选</a>' if clear else ''
    return ('<div class="fpanel">'
            + chips('原发行企业', [('全部', 'tokens'), ('企业甲（演示）', 'tokens-issuer'), ('企业乙（演示）', 'tokens'), ('企业丙（演示）', 'tokens')], iss).replace('</div>', clr + '</div>', 1)
            + chips('网络', [('全部', 'tokens'), (NET, 'tokens'), (NET_B, 'tokens-empty')], net)
            + chips('有效性', [('全部', 'tokens'), ('有效', 'tokens'), ('失效', 'tokens')], valid)
            + '</div>')

def list_page(body, crumb, head_note, top='', back=''):
    head = f'<div class="page-head"><div><h1>代币</h1><p>{head_note}</p></div></div>'
    return f'<div class="wrap page">{crumbs(*crumb)}{back}{top}{head}{body}</div>'

TIME_LINE = f'<p class="sec-time">未销毁数量与代币价值时点 <b>{SYNC_OK}</b>{TZ8}</p>'

S = ['<!-- 代币列表与代币详情（DISC-01、DISC-02、DISC-03、DISC-04、DISC-07）：阶段 3（WS-760）。本文件由 src/生成.py 生成，请改生成器，勿手改。 -->']

page1 = TOKENS[:9]
S.append(screen('tokens', '代币列表', '默认 · 全部（公众与已连接相同）',
                list_page(fpanel() + f'<div class="fsum">{TIME_LINE}</div>'
                          + '<div class="tokens">' + ''.join(tcard(t) for t in page1) + '</div>'
                          + '<nav class="pager" aria-label="分页"><span aria-current="page">1</span><a href="#/tokens">2</a><a href="#/tokens">下一页 →</a></nav>',
                          [('代币', '')], f'共 {len(TOKENS)} 枚')))

jia = [t for t in TOKENS if t[1] == '企业甲（演示）']
S.append(screen('tokens-issuer', '代币列表', '按原发行企业筛选 · 企业甲（从企业页进入）',
                list_page(fpanel(iss='企业甲（演示）', clear=True) + f'<div class="fsum">{TIME_LINE}</div>'
                          + '<div class="tokens">' + ''.join(tcard(t) for t in jia) + '</div>',
                          [('发行企业', 'issuers'), ('企业甲（演示）', 'issuer'), ('代币', '')], f'共 {len(jia)} 枚',
                          back='<a class="back" href="#/issuer">← 返回 企业甲（演示）</a>')))

S.append(screen('tokens-empty', '代币列表', '空 · 当前筛选条件下没有代币',
                list_page(fpanel(iss='企业丙（演示）', net=NET_B, clear=True)
                          + state_box('当前筛选条件下没有代币', '', '<a class="pill solid" href="#/tokens">清除筛选</a>', empty=True),
                          [('代币', '')], '共 0 枚')))

S.append(screen('tokens-fail', '代币列表', '读取失败（代表性异常）',
                list_page(fpanel() + state_box('代币列表暂时无法取得', '本次读取未成功，可重新读取。', '<button class="pill solid" type="button">重新读取</button>'),
                          [('代币', '')], '')))

part_fail = {'C': {'qty'}, 'K': {'valid'}, 'H': {'val'}}
S.append(screen('tokens-partial', '代币列表', '单项暂时无法取得：未销毁数量、有效性；单位价值缺失不展示代币价值',
                list_page(fpanel() + f'<div class="fsum">{TIME_LINE}</div>'
                          + '<div class="tokens">' + ''.join(tcard(t, part_fail.get(t[0])) for t in TOKENS[6:] + TOKENS[:3]) + '</div>'
                          + '<nav class="pager" aria-label="分页"><a href="#/tokens">1</a><span aria-current="page">2</span></nav>',
                          [('代币', '')], f'共 {len(TOKENS)} 枚 · 第 2 页')))

# ======================= 代币详情：分区片段 =======================
def thead(funder, burned=False, stale_val=False):
    if burned:
        name, sym, valid, burn = '示例应收代币 G', 'DEMO-G', '有效', '全部销毁'
        kp = [('成功铸造数量', '250,000.000000<small>DEMO-G</small>', ''), ('未销毁数量', '0.000000<small>DEMO-G</small>', f'时点 {SYNC_OK}'),
              ('代币价值', '<span class="kv-s">不形成</span>', '已全部销毁')]
        iss = '企业甲（演示）'
    else:
        name, sym, valid, burn = '示例应收代币 A', 'DEMO-A', '有效', '部分销毁'
        val_note = f'<span class="flag stale">未更新</span> 单位价值适用 {SYNC_OLD}' if stale_val else f'时点 {SYNC_OK}'
        kp = [('成功铸造数量', '1,000,000.000001<small>DEMO-A</small>', '精度 6 位小数'),
              ('未销毁数量', '800,000.000001<small>DEMO-A</small>', f'时点 {SYNC_OK}'),
              ('代币价值', '800,000.000001<small>USD</small>', val_note)]
        iss = '企业甲（演示）'
    gray = ' style="filter:grayscale(1);opacity:.55"' if burned else ''
    iss_href = 'issuer-funder' if funder else 'issuer'
    k = ''.join(f'<div class="kv"><span>{a}</span><b>{b}</b>{f"<em>{c}</em>" if c else ""}</div>' for a, b, c in kp)
    return (f'<section class="thead"><div class="th-id">'
            f'<span class="t-ico xl" aria-hidden="true"><svg class="t-icon" viewBox="0 0 200 200"{gray}><use href="#coin"/></svg><svg class="net-badge" viewBox="0 0 24 24"><use href="#net"/></svg></span>'
            f'<div><div class="th-title"><h1>{name}</h1>{tag(valid, "ok")}{tag(burn, "neutral" if burned else "info")}</div>'
            f'<p class="t-sub"><span class="sym">{sym}</span> · ERC-3525 · 应收账款代币</p>'
            f'<p class="th-iss">原发行企业　<a href="#/{iss_href}">{iss}</a><span class="meta">中国香港</span></p></div></div>'
            f'<div class="th-kpis">{k}</div></section>')

def seg(sid, funder):
    items = [('id', '身份'), ('issue', '发行'), ('hold', '持有与销毁'), ('value', '价值')]
    if funder:
        items += [('files', '发行文件'), ('asset', '底层资产'), ('industry', '行业资料'), ('pledge', '质押与融资')]
    else:
        items += [('locked', '更多内容')]
    a = ''.join(f'<a href="#/{sid}" data-jump="{k}"{" aria-current=\"true\"" if i == 0 else ""}>{v}</a>' for i, (k, v) in enumerate(items))
    return f'<nav class="seg" aria-label="代币详情分区">{a}</nav>'

def sec_identity(funder, burned=False):
    s = 'G' if burned else 'A'
    tid = '105' if burned else '101'
    items = [f('来源发行平台', '示例代币发行平台（演示）'), f('业务代币编号', last4(f'TK-2026-000{tid}')),
             f('代币名称', f'示例应收代币 {s}'), f('符号', f'DEMO-{s}'), f('代币标准', 'ERC-3525'), f('代币类型', '应收账款代币'),
             f('网络', f'<svg class="net-i" viewBox="0 0 24 24" aria-hidden="true"><use href="#net"/></svg>{NET}'), f('链 ID', '31337'),
             f('发行合约名称', 'DemoReceivableToken'), f('资产槽位', 'A'), f('链上代币 ID', tid),
             f('原发行企业', f'<a class="link" href="#/{"issuer-funder" if funder else "issuer"}">企业甲（演示）</a><small>中国香港</small>')]
    if funder:
        items.append(f('发行归属依据', f'成功发行记录 · 发行申请 {last4("AP-2026-000707" if burned else "AP-2026-000915")}'))
    grid = fgrid(*items, cols='c4') + fgrid(fm('发行合约地址', CONTRACT, 'all'))
    return sec('id', '01 · IDENTITY', '代币身份', '业务身份与链上身份分别标识 · ' + got(SYNC_OK), panel(grid))

def sec_issue(funder, burned=False):
    if burned:
        pub = [f('成功铸造数量', '250,000.000000 DEMO-G'), f('数量精度', '6 位小数'), f('成功铸造时间', '2026-07-30 13:50（UTC+08:00）')]
    else:
        pub = [f('成功铸造数量', '1,000,000.000001 DEMO-A'), f('数量精度', '6 位小数'), f('成功铸造时间', '2026-09-15 14:20（UTC+08:00）')]
    body = [fgrid(*pub, cols='c3')]
    if funder:
        if burned:
            more = [f('发行时原币金额', '918,125.00 AED'), f('到期记录', '2026-11-28（UTC+04:00）<small>依据：应收账款到期日（发行记录）</small>'),
                    f('成功发行申请', last4('AP-2026-000707')), f('底层资产', f'<a class="link" href="#/token-burned" data-jump="asset">应收 {last4("RCV-2026-000341")}</a>'),
                    fm('成功交易凭据', '0x8d21c07fa94b3e6b5d1c2a0f97e4a83b6c5d1e2f0a9b8c7d6e5f4a3b2c1d0e9f', 'span2'),
                    fm('铸造到账地址', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', 'span2')]
        else:
            more = [f('发行时原币金额', '3,672,500.00 AED'), f('到期记录', '2027-01-27（UTC+04:00）<small>依据：应收账款到期日（发行记录）</small>'),
                    f('成功发行申请', last4('AP-2026-000915')), f('底层资产', f'<a class="link" href="#/token-funder" data-jump="asset">应收 {last4("RCV-2026-000588")}</a>'),
                    fm('成功交易凭据', MINT_TX, 'span2'), fm('铸造到账地址', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', 'span2')]
        body.append(fgrid(*more, cols='c4'))
    else:
        body.append(lock_line('成功交易凭据、铸造到账地址、发行时原币金额、到期依据、发行申请与底层资产'))
    return sec('issue', '02 · ISSUANCE', '成功发行', '只计成功生效的铸造 · ' + got(SYNC_OK), panel(*body))

def burn_panel(funder, burned=False, fail=False):
    if burned:
        tiles = fgrid(f('成功销毁数量', '250,000.000000 DEMO-G'), f('未销毁数量', '0.000000 DEMO-G'), cols='')
        ratio = ''
        recs = [('2026-10-30 09:12（UTC+08:00）', '150,000.000000 DEMO-G', '本平台', '0x1f…'), ('2026-11-29 15:40（UTC+08:00）', '100,000.000000 DEMO-G', '本平台', '0x2e…')]
        cover = f'无非平台入口销毁；统计时点 {SYNC_OK}{TZ8}，范围为本代币全部成功铸造与成功销毁记录。'
        prog = ''
    else:
        tiles = fgrid(f('成功销毁数量', '200,000.000000 DEMO-A'), f('未销毁数量', '800,000.000001 DEMO-A'), cols='')
        ratio = ('<div class="ratio"><div class="segbar" role="img" aria-label="未销毁 800,000.000001，成功销毁 200,000.000000">'
                 '<i class="s1" style="flex:800000"><title>未销毁 800,000.000001 DEMO-A</title></i><i class="s2" style="flex:200000"><title>成功销毁 200,000.000000 DEMO-A</title></i></div>'
                 '<div class="legend"><span><i class="sw s1"></i>未销毁</span><span><i class="sw s2"></i>成功销毁</span></div></div>')
        recs = [('2026-11-20 10:05（UTC+08:00）', '150,000.000000 DEMO-A', '本平台', '0x4c…'), ('2026-11-28 16:30（UTC+08:00）', '50,000.000000 DEMO-A', '非平台入口', '0x9a…')]
        cover = f'含 1 笔已确认的非平台入口销毁；统计时点 {SYNC_OK}{TZ8}，范围为本代币全部成功铸造与成功销毁记录。'
        prog = ('<div class="f"><span>销毁进度</span><b>确认中 30,000.000000 DEMO-A <small>发起 2026-12-09 18:20（UTC+08:00）· 未计入成功销毁</small></b></div>')
    if funder:
        tx = {'0x4c…': '0x4c7e…a19d', '0x9a…': '0x9a03…5be2', '0x1f…': '0x1f6b…7c30', '0x2e…': '0x2e9d…04af'}
        rows = [(t, q, src, f'<span class="mono">{tx[h]}</span>') for t, q, src, h in recs]
        rec = table(['成功销毁时间', '数量', '入口', '成功凭据'], rows, num=(1,))
    else:
        rec = table(['成功销毁时间', '数量'], [(t, q) for t, q, _, _ in recs], num=(1,))
    parts = [sub('销毁', got(SYNC_OK)), tiles, ratio, rec, f'<p class="note">{cover}</p>']
    if funder:
        parts.insert(4, prog)
    else:
        parts.append(lock_line('销毁进度与成功销毁凭据'))
    return panel(*[p for p in parts if p])

def hold_panel(funder, burned=False, fail=False):
    valid = tag('有效', 'ok')
    if not funder:
        return panel(sub('持有与有效性', got(SYNC_OK)),
                     '<div class="pub-hold">' + f('有效性', valid) + lock_line('持有地址与数量、持有企业、有效性依据') + '</div>')
    v = fgrid(f('有效性', valid), f('有效性依据', '发行端有效性结果<small>2026-12-10 08:00（UTC+08:00）</small>'), cols='')
    if burned:
        return panel(sub('持有与有效性', got(SYNC_OK)), v)
    if fail:
        return panel(sub('持有与有效性', got(SYNC_OK)), v, sub('当前持有'),
                     state_box('当前持有暂时无法取得', '本次读取未成功，其他分区照常。', '<button class="pill" type="button">重新读取</button>'))
    rows = [(f'<span class="mono">0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc</span>', '企业乙（演示）', '600,000.000001 DEMO-A'),
            (f'<span class="mono">0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65</span>', '<span class="prot">企业未确认</span>', '200,000.000000 DEMO-A')]
    return panel(sub('持有与有效性', got(SYNC_OK)), v,
                 sub('当前持有', f'{NET} · 链上查询时点 2026-12-10 08:55（UTC+08:00）'),
                 table(['持有地址', '持有企业', '数量'], rows, num=(2,)))

def sec_hold(funder, burned=False, fail=False):
    lay = 'g2 even' if funder and not burned else 'stack'
    return sec('hold', '03 · HOLDING &amp; BURN', '持有、有效性与销毁', '持有、有效性与销毁分别表达；原发行企业不随转让改变',
               f'<div class="{lay}">{hold_panel(funder, burned, fail)}{burn_panel(funder, burned)}</div>')

def sec_value(funder, burned=False, stale=False):
    if burned:
        pub = fgrid(f('对应数量', '0.000000 DEMO-G'), f('当前有效单位价值', '1.00 USD<small>生效 2026-07-30 13:50（UTC+08:00）</small>'),
                    f('代币价值', '不形成<small>已全部销毁</small>'), cols='c3')
        hist = [('2026-07-30 13:50（UTC+08:00）', '—', '1.00 USD', '250,000.00 USD', '<span class="mono">0x8d21…0e9f</span>')]
    else:
        t = SYNC_OLD if stale else SYNC_OK
        flag = '<span class="flag stale">未更新</span> ' if stale else ''
        pub = fgrid(f('对应数量', f'800,000.000001 DEMO-A<small>未销毁数量 · 时点 {SYNC_OK}</small>'),
                    f('当前有效单位价值', f'{flag}1.00 USD<small>生效 2026-11-25 11:00（UTC+08:00）</small>'),
                    f('代币价值', f'{flag}800,000.000001 USD<small>对应数量 × 当前有效单位价值</small>'), cols='c3')
        hist = [('2026-09-15 14:20（UTC+08:00）', '—', '1.00 USD', '1,000,000.000001 USD', '<span class="mono">0x3b9f…0e71</span>'),
                ('2026-10-20 10:00（UTC+08:00）', '1.00 USD', '0.98 USD', '980,000.000001 USD', '<span class="mono">0x6e12…b4c8</span>'),
                ('2026-11-25 11:00（UTC+08:00）', '0.98 USD', '1.00 USD', '800,000.000001 USD', '<span class="mono">0xa7d0…19f3</span>')]
    meta = f'单位：USD · 链上成功生效值 · 最近成功取得 {SYNC_OLD if stale else SYNC_OK}{TZ8}'
    if stale:
        meta = f'单位：USD · <span class="flag stale">未更新</span> 最近成功取得 {SYNC_OLD}{TZ8}'
    parts = [pub]
    if funder:
        init = f('初始单位价值', '1.00 USD<small>铸造成功时 · ' + ('2026-07-30 13:50' if burned else '2026-09-15 14:20') + '（UTC+08:00）</small>')
        cur_tx = fm('当前有效单位价值生效交易', '0x8d21c07fa94b3e6b5d1c2a0f97e4a83b6c5d1e2f0a9b8c7d6e5f4a3b2c1d0e9f' if burned else VALUE_TX, 'span2')
        parts.append(fgrid(init, cur_tx, cols='c3'))
        parts.append(sub('成功变动记录', '只含成功生效的记录；初始记录没有调整前值'))
        parts.append(table(['生效时间', '调整前', '调整后', '对应代币价值', '交易'], hist, num=(1, 2, 3)))
    else:
        parts.append(lock_line('初始单位价值、成功变动记录及链上交易'))
    return sec('value', '04 · VALUE', '单位价值与代币价值', meta, panel(*parts))

FILES = [  # 类别, 名称, 所属, 提供方及类型, 提供时间, 哈希, 原件 (view|none|void)
    ('本笔铸造依据', '铸造依据确认书_DEMO-A.pdf', '发行申请 ' + last4('AP-2026-000915'), '企业甲（演示）· 发行企业', '2026-09-12', '0x7a41c9…e3d0', 'btn'),
    ('实际发行或持有人权利文件', '持有人权利协议_DEMO-A.pdf', '示例应收代币 A', '示例律师事务所（演示）· 法律机构', '2026-09-10', '0x9f3c2a…5d6e', 'view'),
    ('相关托管／法律／审计材料', '托管确认函.pdf', '示例应收代币 A', '示例托管机构（演示）· 托管机构', '2026-09-11', '0x2c8e51…a7b4', 'btn'),
    ('相关托管／法律／审计材料', '机构审计报告.pdf', '发行申请 ' + last4('AP-2026-000915'), '示例会计师事务所（演示）· 审计机构', '2026-09-13', '', 'btn'),
    ('相关托管／法律／审计材料', '智能合约审计证明', 'DemoReceivableToken', '示例安全审计机构（演示）· 合约审计机构', '2026-08-28', '0x51f0d7…c2e9', 'none'),
    ('相关托管／法律／审计材料', '法律意见书（初稿）.pdf', '发行申请 ' + last4('AP-2026-000915'), '示例律师事务所（演示）· 法律机构', '2026-09-05', '0x0be6a3…77f1', 'void'),
]

def frow(name, meta, hashv, act, void=False):
    h = f'<span class="mono">哈希 {hashv}</span>' if hashv else ''
    return (f'<div class="frow{" void" if void else ""}">{ic("i-file")}<div class="fn"><b>{name}</b><span>{meta}</span>{h}</div>'
            f'<div class="fa">{act}</div></div>')

DL = '<button class="pill" type="button">下载</button>'

def file_act(kind, href='#/file-view'):
    """原件可得：预览（打开原文）+ 下载（与预览相同的原件）；明确无原件：不提供预览和下载，记录与哈希照常。"""
    if kind == 'view':
        return f'<a class="pill" href="{href}">预览</a>{DL}'
    if kind == 'btn':
        return f'<button class="pill" type="button">预览</button>{DL}'
    if kind == 'none':
        return '<span class="muted">无原件</span>'
    return ''

def sec_files(funder, burned=False):
    # 仅资金方调用：发行文件对公众不展示，公众只在“更多内容”的统一权限不足中看到“发行文件”一项
    if burned:
        rows = [frow('铸造依据确认书_DEMO-G.pdf', '本笔铸造依据 · 发行申请 ' + last4('AP-2026-000707') + ' · 企业甲（演示）· 发行企业 · 提供 2026-07-28', '0x44be07…91ac', file_act('btn')),
                frow('持有人权利协议.pdf', '实际发行或持有人权利文件 · 示例应收代币 G · 示例律师事务所（演示）· 法律机构 · 提供 2026-07-26', '0x6d1f3a…b250', file_act('btn'))]
        return sec('files', '05 · ISSUE FILES', '发行文件', '共 2 份 · 可预览原文、下载原件 · ' + got(SYNC_OK), panel('<div class="flist">' + ''.join(rows) + '</div>'))
    groups = {}
    for c, n, own, prov, t, h, k in FILES:
        groups.setdefault(c, []).append((n, own, prov, t, h, k))
    out = []
    for c, items in groups.items():
        rs = []
        for n, own, prov, t, h, k in items:
            meta = f'{own} · {prov} · 提供 {t}（UTC+08:00）'
            if k == 'void':
                meta += ' · 已被替代（2026-09-10 16:00（UTC+08:00））'
                rs.append(frow(n, meta, h, tag("已被替代", "warn") + file_act('btn'), void=True))
            else:
                rs.append(frow(n, meta, h, file_act(k)))
        out.append(f'<div class="fcat"><h4>{c}</h4>{"".join(rs)}</div>')
    return sec('files', '05 · ISSUE FILES', '发行文件', f'共 {len(FILES)} 份，其中 1 份已被替代 · 可预览原文、下载原件 · ' + got(SYNC_OK),
               panel('<div class="flist">' + ''.join(out) + '</div>'))

def sec_locked():
    items = ['发行文件', '底层可信资产', '有效确权申请', '合同与发票', '本笔应收回款', '上游采购与付款', '下游销售与收款', '底层资产业务文件',
             '行业资料', '提单航程与到港', '质押记录', '融资项目', '准入与当前融资占用']
    li = ''.join(f'<li>{x}</li>' for x in items)
    body = (f'<div class="lock-panel tall">{ic("i-lock", "ic lk")}<div><b>权限不足</b><p>以下内容需连接钱包，确认资格后查看。</p><ul>{li}</ul></div>'
            '<a class="pill solid" href="#/token-connect">连接钱包</a></div>')
    return f'<section class="sec tsec" data-sec="locked">{body}</section>'

# ----- 底层可信资产（资金方） -----
def sec_asset(burned=False):
    if burned:
        rcv = fgrid(f('应收编号', last4('RCV-2026-000341')), f('主发票', last4('INV-2026-0528')), f('应收账款类型', '一般商品贸易应收'),
                    f('债权人', '企业甲（演示）<small>中国香港</small>'), f('债务人', '示例买方 Q（演示）<small>阿联酋</small>'),
                    f('原始金额', '918,125.00 AED'), f('已有 USD 参考值', '250,000.00 USD<small>汇率 3.6725 · 生效 2026-05-28</small>'),
                    f('应收账款日期与账期', '2026-05-28 · 180 天'), cols='c4')
        res = fgrid(f('到期', '已到期<small>依据：到期日 2026-11-28 · 适用 2026-12-10</small>'), f('回款', '已收清<small>依据：美元回款结论 · 适用 2026-11-26</small>'),
                    f('确权申请', '有效<small>依据：确权申请 ' + last4('CA-2026-000609') + ' · 适用 2026-06-10</small>'), cols='c3')
        cfm = fgrid(f('有效确权申请', last4('CA-2026-000609')), f('债务人确认', '已确认<small>2026-06-04 11:20（UTC+04:00）</small>'),
                    f('运营审核', '审核通过<small>2026-06-10 15:00（UTC+08:00）</small>'), cols='c3')
        pay = table(['收款日期', '付款方 → 收款方', '原币整笔', '计入本笔', '美元结果'],
                    [('2026-11-26', '示例买方 Q（演示）→ 企业甲（演示）', '918,125.00 AED', '918,125.00 AED', '250,000.00 USD<small>汇率 3.6725 · 2026-11-26</small>')], num=(2, 3, 4))
        return sec('asset', '06 · UNDERLYING ASSET', '底层可信资产', '本币对应 1 笔可信资产 · 一般商品贸易，无行业资料 · ' + got(SYNC_OK),
                   panel(sub('应收', '应收编号 ' + last4('RCV-2026-000341')), rcv, sub('当前业务结果', '各项分别表达'), res)
                   + panel(sub('有效确权申请'), cfm)
                   + panel(sub('本笔应收回款', '美元已收 250,000.00 USD · 待收 0.00 USD · 回款比率 100.00% · 已收清 · 适用 2026-11-26'), pay))
    rcv = fgrid(f('应收编号', last4('RCV-2026-000588')), f('主发票', last4('INV-2026-0731') + '<small>与本笔应收一一对应</small>'), f('应收账款类型', '跨境贸易应收'),
                f('权利摘要', '一般贸易 · T/T 180 天 · 转让已登记'),
                f('债权人', '企业甲（演示）<small>中国香港</small>'), f('债务人', '示例买方 K（演示）<small>阿联酋</small>'),
                f('原始金额', '3,672,500.00 AED'), f('已有 USD 参考值', '1,000,000.00 USD<small>汇率 3.6725 · 生效 2026-07-31</small>'),
                f('应收账款日期', '2026-07-31'), f('账期', '180 天'), f('起算与到期', '主发票日期起算 · 到期 2027-01-27'), f('ERP 对照日期', '2026-08-02'), cols='c4')
    res = fgrid(f('到期', '未到期<small>依据：到期日 2027-01-27 · 适用 2026-12-10</small>'),
                f('回款', '部分回款<small>依据：美元回款结论 · 适用 2026-12-08</small>'),
                f('确权申请', '有效<small>依据：确权申请 ' + last4('CA-2026-000821') + ' · 适用 2026-08-20</small>'), cols='c3')
    p1 = panel(sub('应收', '本币对应 1 笔可信资产'), rcv, sub('当前业务结果', '各项分别表达，附各自依据与适用时点'), res)

    cfm = fgrid(f('申请编号', last4('CA-2026-000821')), f('资产与交易主体', '应收 ' + last4('RCV-2026-000588') + ' · 企业甲（演示）／示例买方 K（演示）'),
                f('债务人确认', '已确认<small>2026-08-12 14:00（UTC+04:00）</small>'), f('运营审核', '审核通过<small>2026-08-20 10:30（UTC+08:00）</small>'), cols='c4')
    basis = fgrid(f('审核当次应收金额', '3,672,500.00 AED'), f('审核当次单据', '主合同、主发票、提单 2 份'),
                  f('存证时间', '2026-08-20 10:32（UTC+08:00）'), fm('存证凭证', '0xd4e8a1f07b3c96e25a10f4d8c7b2e9a3f6c05d18b7e2a94c3f1d06b8e5a7c210'), cols='c4')
    cmp_rows = [('主发票日期', '2026-07-31', '2026-07-31'), ('交易双方', '企业甲（演示）／Sample Buyer K LLC', '企业甲（演示）／示例买方 K（演示）'),
                ('金额与币种', '3,672,500.00 AED', '3,672,500.00 AED'), ('账期', '180 天', '180 天'), ('车辆与主发票单价', '12 辆 · 306,041.67 AED／辆', '12 辆 · 306,041.67 AED／辆')]
    p2 = panel(sub('有效确权申请', '债务人确认与运营审核分别给出结论'), cfm, sub('审核当次依据与存证'), basis,
               sub('原始核心资料与当前资料', '各自保留，不互相替换'), table(['项目', '原始核心资料', '当前资料'], cmp_rows))

    up = [doc('外采合同', last4('PC-2026-0620'), [('采购主体', '企业甲（演示）'), ('供应商', '示例车企 S（演示）'), ('日期', '2026-06-20'), ('金额', '6,480,000.00 CNY'), ('车辆', '12 辆'), ('交货', '2026-07-08')]),
          doc('外采发票', last4('PI-2026-0705'), [('日期', '2026-07-05'), ('金额', '6,480,000.00 CNY'), ('所属合同', last4('PC-2026-0620'))]),
          doc('实际付款', '2026-07-10', [('付款方 → 收款方', '企业甲（演示）→ 示例车企 S（演示）'), ('原始整笔', '6,480,000.00 CNY'), ('已有美元值', '900,000.00 USD<small> · 汇率 7.2000 · 2026-07-10</small>'), ('流水号', last4('TX20263307'))])]
    mid = [doc('主合同', last4('SC-2026-0715'), [('买卖双方', '企业甲（演示）→ 示例买方 K（演示）'), ('日期', '2026-07-05'), ('金额', '3,672,500.00 AED'), ('价格条款', 'CIF 杰贝阿里'), ('付款条件', 'T/T 180 天'), ('关联', '主发票 1 张 · 车辆 12 辆 · 提单 2 份 · 保单 1 张')]),
           doc('主发票', last4('INV-2026-0731'), [('日期', '2026-07-31'), ('金额', '3,672,500.00 AED'), ('账期', '180 天'), ('ERP 账款日期', '2026-08-02'), ('所属合同', last4('SC-2026-0715'))])]
    down = [doc('外销合同 · 批售', last4('DS-2026-0918'), [('销售主体', '示例买方 K（演示）'), ('客户', '示例经销商 R（演示）'), ('日期', '2026-09-18'), ('金额', '1,150,000.00 USD'), ('车辆', '12 辆')]),
            doc('出库', '2026-09-25', [('车辆', '12 辆'), ('出库单', last4('OUT-2026-0925'))]),
            doc('实际收款', '2026-10-20', [('付款方 → 收款方', '示例经销商 R（演示）→ 示例买方 K（演示）'), ('原始整笔', '690,000.00 USD'), ('本笔分摊', '来源未提供'), ('流水号', last4('TX20268812'))])]
    flow = ('<div class="flow3">'
            f'<div class="fcol"><h4>上游采购与付款 {tag("上游", "neutral")}</h4>{"".join(up)}</div>'
            f'<div class="fcol"><h4>本笔应收：主合同与主发票 {tag("本笔", "info")}</h4>{"".join(mid)}</div>'
            f'<div class="fcol"><h4>下游销售与收款 {tag("下游", "neutral")}</h4>{"".join(down)}</div></div>')
    p3 = panel(sub('合同、发票与上下游交易', '仅与本笔可信资产关联的记录；合同、发票与应收金额各自保留，不相加'), flow)

    rk = ('<div class="ctiles c4">'
          '<div class="kv"><span>美元已收</span><b>600,000.00<small>USD</small></b></div>'
          '<div class="kv"><span>美元待收</span><b>400,000.00<small>USD</small></b></div>'
          '<div class="kv"><span>回款比率</span><b>60.00%</b></div>'
          '<div class="kv"><span>回款结论</span><b>部分回款<small>适用 2026-12-08</small></b></div></div>')
    pay = table(['收款日期', '付款方 → 收款方', '原币整笔', '计入本笔', '折算', '凭证'],
                [('2026-10-30', '示例买方 K（演示）→ 企业甲（演示）', '2,203,500.00 AED', '2,203,500.00 AED', '600,000.00 USD<small>汇率 3.6725 · 生效 2026-10-30</small>', last4('TX20261030')),
                 ('2026-12-05', '示例买方 K（演示）→ 企业甲（演示）', '900,000.00 AED<small>共享收款，关联 2 笔应收</small>', '暂计 450,000.00 AED<small>暂计，待来源确认</small>', '尚无美元结果', last4('TX20261205'))],
                num=(2, 3))
    p4 = panel(sub('本笔应收回款', '主发票原始收款与计入本笔分别列示 · 计入汇总 2,653,500.00 AED（含暂计 450,000.00 AED）'), rk, pay)

    bf = [('主合同.pdf', '合同 · ' + last4('SC-2026-0715') + ' · 企业甲（演示）提供 · 2026-08-10', '0x1d7e…c840', file_act('btn')),
          ('主发票.pdf', '发票 · ' + last4('INV-2026-0731') + ' · 企业甲（演示）提供 · 2026-08-10', '0x88a2…f017', file_act('btn')),
          ('收款凭证_2026-10-30.pdf', '收付款凭证 · 2026-10-30 收款 · 企业甲（演示）提供 · 2026-11-02', '0x5b04…9e21', file_act('btn')),
          ('确权申请书.pdf', '确权申请文件 · ' + last4('CA-2026-000821') + ' · 企业甲（演示）提供 · 2026-08-10', '', file_act('btn')),
          ('审核当次依据清单', '审核当次依据文件 · ' + last4('CA-2026-000821') + ' · 资产可信平台运营提供 · 2026-08-20', '0xd4e8…c210', '<span class="muted">无原件</span>'),
          ('提单_SHAJEA2608001.pdf', '提单 · 应收关联 · 示例航运（演示）出具，企业甲（演示）提供 · 2026-08-05', '0x3f61…b7d2', file_act('view', '#/file-view-bl')),
          ('清关单_CD-2026-0916.pdf', '清关单 · 示例买方 K（演示）提供 · 2026-09-17', '0x7cc9…10ab', file_act('btn')),
          ('保单_POL-2026-0802.pdf', '保单 · 企业甲（演示）提供 · 2026-08-02', '0xa2f5…6e93', file_act('btn'))]
    p5 = panel(sub('底层资产业务文件', f'共 {len(bf)} 份 · 可预览原文、下载原件'),
               '<div class="flist">' + ''.join(frow(n, m, h, a) for n, m, h, a in bf) + '</div>')
    return sec('asset', '06 · UNDERLYING ASSET', '底层可信资产', '可信资产及其关联记录 · 结构化敏感信息已脱敏 · ' + got(SYNC_OK), p1 + p2 + p3 + p4 + p5)

def sec_industry():
    veh = table(['VIN', '品牌车型', '外饰颜色', '外采价', '主发票价', '外销价', '提单'],
                [(last4('LSVAU2180N2180417'), '示例品牌 M7（演示）', '珍珠白', '540,000.00 CNY', '306,041.67 AED', '95,833.33 USD', 'SHAJEA2608001'),
                 (last4('LSVAU2180N2180418'), '示例品牌 M7（演示）', '曜石黑', '540,000.00 CNY', '306,041.67 AED', '95,833.33 USD', 'SHAJEA2608001'),
                 (last4('LSVAU2180N2180419'), '示例品牌 M7（演示）', '星河灰', '540,000.00 CNY', '306,041.67 AED', '95,833.33 USD', 'SHAJEA2608001'),
                 (last4('LSVAU2180N2180526'), '示例品牌 M5（演示）', '珍珠白', '540,000.00 CNY', '306,041.67 AED', '95,833.33 USD', 'SHAJEA2608002')], num=(3, 4, 5))
    p1 = panel(sub('车辆及价格', '12 辆 · 各价格分别列示，不相加', '<button class="pill" type="button" style="margin-left:auto;height:32px;font-size:13px">显示全部 12 辆</button>'), veh)
    nodes = [('外采交货', '2026-07-08', '交货单'), ('初始装船', '2026-08-03', '上海港'), ('转运', '2026-08-21', '新加坡'), ('到港', '2026-09-12', '杰贝阿里 · 履约记录'),
             ('清关', '2026-09-16', '清关单'), ('入库', '2026-09-17', '入库单'), ('外销出库', '2026-09-25', '出库单 12 辆')]
    tl = '<ol class="tl">' + ''.join(f'<li><b>{a}</b>{b}<span>{c}</span></li>' for a, b, c in nodes) + '</ol>'
    cur = fgrid(f('当前物流节点', '已外销出库<small>依据：出库单 ' + last4('OUT-2026-0925') + ' · 2026-09-25</small>'), f('在库情况', '在库 0 辆<small>依据：库存记录 · 2026-12-09</small>'), cols='')
    p2 = panel(sub('履约与出入库', '各节点保留来源日期；履约“到港”与提单航程“已到港”分别列示'), tl, cur)

    def bl(no, n_veh, cont, status, kind, arrive, eta, upd, ship_dyn, box_dyn):
        head = (f'<div class="bl-h"><b>提单</b><span class="mono">{no}</span><span class="hist">示例航运（演示）· DEMO STAR / 026W · {n_veh} 辆 · 集装箱 {cont} 个</span>'
                f'{tag(status, kind)}</div>')
        info = fgrid(f('发货人 → 收货人', '企业甲（演示）→ 示例买方 K（演示）'), f('装货港 → 卸货港', '上海 → 杰贝阿里'), f('装船日期', '2026-08-03'),
                     f('关联单据', f'清关单 {'CD-2026-0916'} · 保单 {'POL-2026-0802'}'), cols='c4')
        v = [f('航程状态', status)]
        if arrive:
            v.append(f('到港日期', arrive))
        if eta:
            v.append(f('预计到港日期', eta + '<small>仅为预计</small>'))
        v.append(f('跟踪数据更新时间', upd + '<small>来源约每 5 天更新</small>'))
        voy = f'<div class="voy">{"".join(v)}</div>'
        dyn = ''
        if ship_dyn:
            dyn = ('<div class="dyn"><div><h5>船舶航程动态</h5>' + table(['时间', '地点', '动态'], ship_dyn)
                   + '</div><div><h5>集装箱航程动态</h5>' + table(['集装箱号', '时间', '地点', '动态'], box_dyn) + '</div></div>')
        return f'<div class="bl">{head}{info}{voy}{dyn}</div>'
    b1 = bl('SHAJEA2608001', 8, 3, '已到港', 'ok', '2026-09-12', '2026-09-10', '2026-12-06 08:00（UTC）',
            [('2026-08-03 22:10（UTC+08:00）', '上海', '离港'), ('2026-08-21 06:40（UTC+08:00）', '新加坡', '靠港中转'), ('2026-09-12 13:25（UTC+04:00）', '杰贝阿里', '抵港')],
            [('DEMU2041187', '2026-09-12 18:00（UTC+04:00）', '杰贝阿里', '卸船'), ('DEMU2041192', '2026-09-12 18:30（UTC+04:00）', '杰贝阿里', '卸船'), ('DEMU2041205', '2026-09-13 09:10（UTC+04:00）', '杰贝阿里', '提柜')])
    b2 = bl('SHAJEA2608002', 4, 1, '无跟踪数据', 'neutral', '', '', '2026-12-06 08:00（UTC）', [], [])
    p3 = panel(sub('提单航程与到港', '“已到港”只表示航程到港，不表示已清关或交付'), b1, b2)

    cd = fgrid(f('清关单', 'CD-2026-0916'), f('清关日期', '2026-09-16'), f('进口主体', '示例买方 K（演示）'), f('船名航次', 'DEMO STAR / 026W'),
               f('集装箱', '3 个'), f('车辆', '8 辆'), f('关联提单', 'SHAJEA2608001'), cols='c4')
    pol = fgrid(f('保单', 'POL-2026-0802'), f('保单日期', '2026-08-02'), f('保险公司', '示例保险（演示）'), f('投保人／被保险人', '企业甲（演示）／企业甲（演示）'),
                f('保险金额', '4,039,700.00 AED<small>已有美元金额 1,100,000.00 USD</small>'), f('覆盖率', '110%'), f('逐车保险金额', '91,666.67 USD／辆'),
                f('关联', '提单 2 份 · 车辆 12 辆'), cols='c4')
    p4 = panel(sub('清关单'), cd, sub('保单', '整张保单金额不分摊到应收；保险覆盖不代表赔付'), pol)
    return sec('industry', '07 · INDUSTRY', '行业资料', '汽车跨境贸易 · 与本笔可信资产实际关联的资料 · ' + got(SYNC_OK), p1 + p2 + p3 + p4)

def sec_pledge(fail=False):
    adm = fgrid(f('当前准入', '已通过<small>第 2 次提交 · 结论 2026-10-08 16:00（UTC+08:00）</small>'),
                f('第 1 次提交', '已退回<small>2026-09-25 11:30（UTC+08:00）· 原因：托管确认函待补充</small>'),
                f('当前融资质押结果', '有<small>核实 2026-12-10 08:30（UTC+08:00）</small>'),
                f('核实范围', '示例借贷平台（演示）· 本币相关 2 个项目及全部质押记录'), cols='c4')
    p0 = panel(sub('准入与当前融资占用', got(SYNC_OK)), adm)
    if fail:
        recs = panel(sub('质押记录'), state_box('质押记录暂时无法取得', '本次读取未成功，其他分区照常。', '<button class="pill" type="button">重新读取</button>'))
        return sec('pledge', '08 · PLEDGE &amp; PROJECT', '质押与融资项目', '只展示本币的质押记录及其所属项目；不展示放款、还款等融资金额', p0 + recs)

    def pcard(no, tags, fields, proj, hist):
        return (f'<div class="pcard"><div class="pc-h"><b>质押记录</b><span class="mono">{last4(no)}</span><span class="tags">{tags}</span></div>'
                f'{fgrid(*fields, cols="c4")}{proj}<p class="hist">{hist}</p></div>')

    def project(name, pid, ent, ent_href, state, end, contracts):
        items = [f('实际融资企业', f'<a class="link" href="#/{ent_href}">{ent}</a>'), f('项目当前状态', state)]
        if end:
            items.append(f('项目结束结果', end))
        items += [fm('质押合约', contracts[0], 'all'), fm('放款合约', contracts[1], 'span2'), fm('还款合约', contracts[2], 'span2')]
        return (f'<div class="proj"><div class="proj-h"><b>所属融资项目 · {name}</b><span class="hist">{last4(pid)}</span>'
                f'<a class="link" href="#/{ent_href}">查看 {ent} 企业融资月度统计 →</a></div>{fgrid(*items, cols="c4")}</div>')

    c1 = ('0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9', '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9', '0x5FC8d32690cc91D4c39d9d3abcBD16989F875707')
    r2 = pcard('PL-2026-000622', tag('已计入有效质押', 'ok') + tag('执行 明确成功', 'neutral'),
               [f('质押主体', '企业乙（演示）'), f('质押数量', '申请 500,000.000000 DEMO-A<small>成功 500,000.000000 DEMO-A</small>'),
                f('质押价值', '500,000.00 USD<small>计价时点 2026-12-10 08:30（UTC+08:00）</small>'), f('有效质押计入', '已计入'),
                f('质押成功时间', '2026-11-22 10:15（UTC+08:00）'), fm('质押前地址', '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc', 'span3')],
               project('示例融资项目 P2（演示）', 'PRJ-2026-1002', '企业丁（演示）', 'issuer-nonissuer-funder', '融资中', '', c1),
               '已有成功历史：2026-11-22 质押成功（来源已保存的全部记录）')
    r1 = pcard('PL-2026-000409', tag('已解押退回', 'neutral') + tag('执行 明确成功', 'neutral'),
               [f('质押主体', '企业甲（演示）'), f('质押数量', '申请 300,000.000000 DEMO-A<small>成功 300,000.000000 DEMO-A</small>'),
                f('已退回数量', '300,000.000000 DEMO-A'), f('质押成功时间', '2026-10-12 09:40（UTC+08:00）'),
                f('业务释放时间', '2026-11-18 17:00（UTC+08:00）'), f('转回成功时间', '2026-11-19 10:05（UTC+08:00）'),
                fm('质押前地址', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', 'span2')],
               project('示例融资项目 P1（演示）', 'PRJ-2026-1001', '企业甲（演示）', 'issuer-funder', '已结清', '已结清<small>2026-11-18 16:30（UTC+08:00）· 来源原因：到期还清</small>', c1),
               '已有成功历史：2026-10-12 质押成功 · 2026-11-18 业务释放 · 2026-11-19 转回成功')
    p1 = panel(sub('质押记录', '共 2 条 · 按质押成功时间由近到远'), r2, r1)
    return sec('pledge', '08 · PLEDGE &amp; PROJECT', '质押与融资项目', '只展示本币的质押记录及其所属项目；不展示放款、还款等融资金额 · ' + got(SYNC_OK), p0 + p1)

def sec_occupy_only():
    adm = fgrid(f('当前融资质押结果', '无<small>核实 2026-12-10 08:30（UTC+08:00）</small>'), f('核实范围', '示例借贷平台（演示）· 本币全部相关项目与记录'), cols='')
    return sec('pledge', '08 · PLEDGE &amp; PROJECT', '当前融资占用', '本币没有准入记录与质押记录 · ' + got(SYNC_OK), panel(adm))

# ======================= 代币详情：页面 =======================
BACK = '<a class="back" href="#/tokens-issuer">← 返回代币列表</a>'
CRUMB_A = [('代币', 'tokens'), ('示例应收代币 A', '')]

def detail(sid, funder, top='', fail=False, stale=False):
    body = [crumbs(*CRUMB_A), BACK, top, thead(funder, stale_val=stale), seg(sid, funder),
            sec_identity(funder), sec_issue(funder), sec_hold(funder, fail=fail), sec_value(funder, stale=stale)]
    if funder:
        body += [sec_files(funder), sec_asset(), sec_industry(), sec_pledge(fail=fail)]
    else:
        body.append(sec_locked())
    return '<div class="wrap page">' + ''.join(body) + '</div>'

S.append(screen('token', '代币详情', '默认 · 公众', detail('token', False), connect='token-connect'))
S.append(screen('token-funder', '代币详情', '已连接 · 可查看全部', detail('token-funder', True), wallet=WALLET, wallet_panel='token-wallet'))
revert = (f'<div class="revert" role="status">{ic("i-alert")}<span><b>当前资格暂时无法确认，现在仅显示公开内容。</b>'
          f'身份资料本次同步未成功，最近成功取得 {SYNC_OLD}{TZ8}。</span><a class="pill" href="#/token-wallet-stale">查看当前身份</a></div>')
S.append(screen('token-revert', '代币详情', '资格暂时无法确认 · 回到公开内容',
                detail('token-revert', False, top=revert).replace('href="#/token-connect"', 'href="#/token-wallet-stale"').replace('>连接钱包</a>', '>查看当前身份</a>'),
                wallet=WALLET, wallet_panel='token-wallet-stale'))
stale = (f'<div class="stale"><b>数据未更新</b><span>单位价值本次同步未成功，单位价值与代币价值为最近一次成功取得的结果：{SYNC_OLD}{TZ8}。</span>'
         '<button class="pill" type="button">重新读取</button></div>')
S.append(screen('token-fail', '代币详情', '读取失败：当前持有、质押记录暂时无法取得；单位价值未更新（代表性异常）',
                detail('token-fail', True, top=stale, fail=True, stale=True), wallet=WALLET, wallet_panel='token-wallet'))

burned_body = ('<div class="wrap page">' + crumbs(('代币', 'tokens'), ('示例应收代币 G', '')) + BACK + thead(True, burned=True)
               + '<nav class="seg" aria-label="代币详情分区">'
               + ''.join(f'<a href="#/token-burned" data-jump="{k}"{" aria-current=\"true\"" if i == 0 else ""}>{v}</a>' for i, (k, v) in enumerate(
                   [('id', '身份'), ('issue', '发行'), ('hold', '持有与销毁'), ('value', '价值'), ('files', '发行文件'), ('asset', '底层资产'), ('pledge', '融资占用')]))
               + '</nav>'
               + sec_identity(True, burned=True)
               + sec_issue(True, burned=True) + sec_hold(True, burned=True) + sec_value(True, burned=True) + sec_files(True, burned=True)
               + sec_asset(burned=True) + sec_occupy_only() + '</div>')
S.append(screen('token-burned', '代币详情', '已全部销毁 · 无持有、质押与行业资料，分区按已有数据出现', burned_body, wallet=WALLET, wallet_panel='token-wallet'))

S.append(screen('token-missing', '代币详情', '代币不可读（不存在或未纳入披露）',
                '<div class="wrap page">' + crumbs(('代币', 'tokens'), ('代币', '')) + '<div class="page-head"><div><h1>代币</h1></div></div>'
                + state_box('无法阅读该代币', '该代币不存在或未纳入披露。', '<a class="pill" href="#/tokens">返回代币列表</a>') + '</div>'))

# ======================= 底层资产业务文件原文（提单） =======================
bl_side = ('<aside class="v-side" aria-label="文件信息"><div class="fgrid">'
           + f('文件类别', '提单') + f('文件名称', '提单_SHAJEA2608001.pdf') + f('所属业务对象', f'应收 {last4("RCV-2026-000588")} · 示例应收代币 A')
           + f('提供企业或机构', '企业甲（演示）· 原发行企业') + f('提供时间', '2026-08-05（UTC+08:00）') + fm('文件哈希', '0x3f61a9d0c27e84b51f6d3a02e9c8b7f45d1a6e30c9b28f7d4e15a0c6b3f9b7d2')
           + '</div></aside>')
pages_ = ''.join('<div class="v-page">' + ('<h3>BILL OF LADING（演示）</h3>' if i == 0 else '')
                 + ''.join(f'<i class="{c}"></i>' for c in ['', 'm', '', 's', '', 'm', '', '', 's', 'm', '', 's'])
                 + f'<span class="pno">第 {i + 1} / 2 页</span></div>' for i in range(2))
S.append(screen('file-view-bl', '代币详情 · 文件预览与下载', '底层资产业务文件 · 提单原文预览 · 可下载原件',
                '<div class="viewer" role="dialog" aria-modal="true" aria-label="文件预览" tabindex="-1"><div class="v-bar">' + ic('i-file')
                + f'<div class="v-title"><b>提单_SHAJEA2608001.pdf</b><span>示例应收代币 A · 底层资产业务文件</span></div>'
                + f'<button class="pill" type="button">{ic("i-download")}下载</button><a class="pill v-close" href="#/token-funder">关闭</a></div>'
                + f'<div class="v-body"><div class="v-doc" aria-label="文件原文（演示）">{pages_}</div>{bl_side}</div></div>',
                wallet=WALLET, wallet_panel='token-wallet', bg='token-funder', close='token-funder'))

# ======================= 从代币详情连接钱包、当前钱包（复制公共框架画面） =======================
FRAME = (SHARED / '公共框架.html').read_text(encoding='utf-8')
LINKS = {'home': 'token', 'home-funder': 'token-funder', 'home-revert': 'token-revert', 'connect': 'token-connect',
         'connect-wallet': 'token-connect-wallet', 'connect-verify': 'token-connect-verify', 'connect-ok': 'token-connect-ok',
         'connect-cancel': 'token', 'wallet': 'token-wallet', 'wallet-stale': 'token-wallet-stale'}

def clone(src, group):
    m = re.search(r'(<div class="screen" data-screen="%s"[^>]*>)(.*?)</div><!--/screen-->' % re.escape(src), FRAME, re.S)
    tag_, body = m.group(1), m.group(2)
    tag_ = re.sub(r'data-(screen|bg|close|wallet-panel)="([^"]+)"', lambda x: f'data-{x.group(1)}="{LINKS.get(x.group(2), x.group(2))}"', tag_)
    tag_ = tag_.replace('data-nav="home"', 'data-nav="tokens"')
    tag_ = re.sub(r'data-group="[^"]*"', f'data-group="{group}"', tag_)
    body = re.sub(r'href="#/([^"]+)"', lambda x: f'href="#/{LINKS.get(x.group(1), x.group(1))}"', body)
    return tag_ + body + '</div><!--/screen-->'

for s in ('connect', 'connect-wallet', 'connect-verify', 'connect-ok'):
    S.append(clone(s, '代币详情 · 连接钱包'))
for s in ('wallet', 'wallet-stale'):
    S.append(clone(s, '代币详情 · 当前钱包'))

OUT.write_text('\n'.join(S) + '\n', encoding='utf-8')
print(f'{OUT.name}：{sum(x.count(chr(60) + "div class=" + chr(34) + "screen" + chr(34)) for x in S)} 屏')
