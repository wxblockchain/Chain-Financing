"""首页（WS-758）页面生成器：写出 P1-首页/src/画面.html 与 parts/ 下的主视觉、代币区片段，由 _shared/build.py 拼装为 P1-首页/首页.html。

源文字为中文；英文界面由 _shared/build.py 按 _shared/译文.json 与本目录 译文.json 生成（默认英文，地址前缀 zh/ 为中文）。
依据 PRD v2.3（c288c88a）：P1-首页（DISC-09）、C-公共规则（DISC-05、DISC-08）。页面数据均为演示数据。
首页内容对公众与资金方相同：没有融资统计、页面内连接钱包按钮、权限说明与排序说明（PRD 首页 1.2 设计约束）。

画面（data-screen）：
  home / home-funder / home-limited / home-revert       公众；已连接的资金方、未获得阅读范围、暂时无法确认可查看的内容（首页内容相同，页头钱包面板不同）
  home-empty / home-partial / home-stale / home-fail     空、不完整、数据未更新（保留旧值）、读取失败
发行企业卡取自 ../../_shared/parts/issuer-cards.html，首页改为整卡可点击（whole_card：去掉箭头，卡片覆盖一个进入企业页的链接，
“查看 N 枚代币”在覆盖层之上单独进入代币列表），写出 parts/home-issuers.html；缺口版本 parts/home-issuers-gap.html 同样处理。
"""
import pathlib
import re

SRC = pathlib.Path(__file__).resolve().parent
SHARED = SRC.parent.parent / '_shared'
PARTS = SRC / 'parts'
TZ8 = '（UTC+08:00）'
NOW, OLD = '2026-12-10 09:00', '2026-12-09 09:00'
ADDR = '0x8A…3F21'
NET_A, NET_B = '示例 EVM 网络', '示例网络 B'

# 首页代币：当前有效、未全部销毁，按成功铸造时间由近到远，最多 6 枚（与 P3 代币列表的演示代币一致）
# (后缀, 原发行企业, 网络, 未销毁数量, 代币价值 USD（未销毁数量 × 当前有效单位价值，最多 6 位小数）, 销毁情况, 代币标准, 资产槽位, 链上代币 ID, 成功铸造时间)
# 主视觉数量卡展示第一枚代币的成功铸造数量（全部发行数量，含已销毁部分）；F 未发生销毁，与代币详情一致
TOKENS = [
    ('F', '企业丙（演示）', NET_A, '1,200,000.000000', '1,200,000.00', '未销毁', 'ERC-3525', 'C', '301', '2026-12-02 10:15'),
    ('E', '企业乙（演示）', NET_A, '450,000.000000', '450,000.00', '未销毁', 'ERC-3525', 'B', '202', '2026-11-18 16:40'),
    ('D', '企业甲（演示）', NET_A, '300,000.000000', '300,000.00', '未销毁', 'ERC-3525', 'A', '103', '2026-10-21 09:30'),
    ('A', '企业甲（演示）', NET_A, '800,000.000001', '800,000.000001', '部分销毁', 'ERC-3525', 'A', '101', '2026-09-15 14:20'),
    ('C', '企业乙（演示）', NET_B, '650,000.000000', '650,000.00', '部分销毁', 'ERC-1155', None, '7', '2026-08-21 16:40'),
    ('K', '企业乙（演示）', NET_A, '380,000.000000', '380,000.00', '未销毁', 'ERC-3525', 'B', '204', '2026-07-12 11:05'),
]
CHAIN_ID = '31337'
MINTED_F = '1,200,000.000000'


def ic(name):
    return f'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'


LOCK, ALERT, FILE = ic('i-lock'), ic('i-alert'), ic('i-file')
STALE = '<span class="flag stale">未更新</span>'
PART = '<span class="flag part">不完整</span>'


# ---------------- 主视觉：页面唯一的“最近成功取得”时间 + 区块链网络构图（v2.6） ----------------
# 中央代币（取首页第一枚代币）上方是其网络圆形图标（只显示图标，不显示链 ID；网络名称放在无障碍名称与悬停提示里），
# 周围三个节点为平台统计：发行企业数、代币数、累计发行价值（原主视觉下方的“发行”统计卡已删除；未销毁代币笔数按 PRD 由设计决定，本版不展示）。
def hnode(cls, label, val, unit, sub='', flag='', amt=False):
    s = f'<span class="hn-sub">{sub}</span>' if sub else ''
    b = '<b class="amt">' if amt else '<b>'
    return (f'<div class="hnode {cls}"><svg class="hn-coin" viewBox="0 0 200 200" aria-hidden="true"><use href="#coin"/></svg>'
            f'<div class="hn-t"><span class="hn-l">{label}{flag}</span>{b}{val}<small>{unit}</small></b>{s}</div></div>')


def hero(time=NOW, chips=True, stale=False, iss='3', tok='12', val='9,850,000.000001', val_sub='', val_flag=''):
    t = TOKENS[0]
    flag = STALE if stale else ''
    stats = (hnode('n1', '发行企业数', iss, '家', flag=flag)
             + hnode('n2', '代币数', tok, '笔', '含已失效、已全部销毁', flag=flag)
             + hnode('n3', '累计发行价值', val, 'USD', val_sub, flag + val_flag, amt=True))
    token = ''
    if chips:
        token = (f'<span class="hnet" role="img" aria-label="网络 · {t[2]}" title="{t[2]}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#net"/></svg></span>'
                 f'<div class="chip c1"><span class="hn-l">成功铸造数量{flag}</span><b>{MINTED_F} DEMO-{t[0]}</b></div>')
    to_chip = '<line x1="50" y1="48" x2="82" y2="91"/>' if chips else ''
    links = ('<line x1="50" y1="9" x2="50" y2="48"/><line x1="50" y1="9" x2="18" y2="22"/><line x1="50" y1="9" x2="80" y2="22"/>'
             if chips else '')
    sync = ''
    if time:
        dot = 'dot warn' if stale else 'dot'
        sync = f'<div class="sync"><span class="{dot}"></span>数据定时同步 · 最近成功取得 <b>{time}</b>{TZ8}</div>'
    return f'''<section class="hero" aria-label="信息披露">
  <div class="hero-bg" aria-hidden="true">
    <svg viewBox="0 0 1180 1180">
      <rect width="1180" height="1180" fill="url(#blocks)" mask="url(#m-fade)"/>
      <circle cx="590" cy="590" r="300" fill="url(#halo)"/>
      <g class="orbit-spin" fill="none" stroke="var(--wave-brand)">
        <circle cx="590" cy="590" r="250" stroke-opacity=".22" stroke-width="10" stroke-dasharray="1.5 6"/>
        <circle cx="590" cy="590" r="330" stroke-opacity=".14" stroke-width="1.2"/>
        <circle cx="590" cy="590" r="420" stroke-opacity=".10" stroke-width="18" stroke-dasharray="1.2 9"/>
        <circle cx="590" cy="590" r="500" stroke-opacity=".10" stroke-width="1" stroke-dasharray="6 8"/>
        <circle cx="590" cy="590" r="570" stroke-opacity=".07" stroke-width="1.2"/>
        <circle cx="920" cy="590" r="5" fill="var(--wave-brand)" fill-opacity=".5" stroke="none"/>
        <circle cx="380" cy="300" r="4" fill="var(--wave-brand)" fill-opacity=".4" stroke="none"/>
        <circle cx="300" cy="905" r="6" fill="var(--wave-sky)" stroke="none"/>
      </g>
    </svg>
  </div>
  <div class="wrap">
    <div>
      <span class="eyebrow"><i></i>INFORMATION DISCLOSURE</span>
      <h1 data-en="Every &lt;em&gt;token&lt;/em&gt;,&lt;br&gt;traceable to &lt;em&gt;real assets&lt;/em&gt;">每一枚<em>代币</em>，<br>都能追溯到<em>真实资产</em></h1>
      <p class="lead">先看哪些企业发行了代币，再查阅每枚代币的发行、链上身份、有效性与销毁情况，并追溯发行文件、底层资产与融资项目。</p>
      <div class="hero-actions">
        <a class="pill solid lg" href="#/issuers">查看发行企业</a>
        <a class="pill lg" href="#/tokens">浏览代币</a>
      </div>
      {sync}
    </div>
    <div class="hero-visual hnet-v" role="group" aria-label="平台统计">
      <svg class="hn-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {links}<line x1="50" y1="48" x2="18" y2="22"/><line x1="50" y1="48" x2="80" y2="22"/><line x1="50" y1="48" x2="28" y2="77"/>{to_chip}
      </svg>
      <svg class="coin-main" viewBox="0 0 200 200" aria-hidden="true"><use href="#coin"/></svg>
      <div class="ground" aria-hidden="true"></div>
      {token}{stats}
    </div>
  </div>
</section>
'''


# ---------------- 代币区：最多 6 枚，代币列表字段 + 代币符号与标准、资产槽位与链上代币 ID、成功铸造时间 ----------------
def tcard(t, stale=False):
    s, iss, net, qty, val, burn, std, slot, tid, minted = t
    flag = f' {STALE}' if stale else ''
    slot_row = (f'<div><span>资产槽位 · 链上代币 ID</span><b>{slot} · {tid}</b></div>' if slot
                else f'<div><span>链上代币 ID</span><b>{tid}</b></div>')
    burn_cls = 'info' if burn == '部分销毁' else 'neutral'
    # 整卡进入代币详情（DISC-09-F03），原发行企业名称单独进入企业页，叠在整卡链接之上（与代币列表卡片相同）
    return f'''<article class="tcard">
  <a class="tc-cover" href="#/token" aria-label="查看 示例应收代币 {s} 详情"></a>
  <div class="t-top">
    <span class="t-ico" aria-hidden="true"><svg class="t-icon" viewBox="0 0 200 200"><use href="#coin"/></svg></span>
    <div class="t-id"><span class="t-name">示例应收代币 {s}</span><a class="t-iss" href="#/issuer">{iss}</a></div>
    <span class="t-net"><svg class="net-i" viewBox="0 0 24 24" aria-hidden="true"><use href="#net"/></svg>{net}</span>
  </div>
  <div class="t-metrics">
    <div><span>未销毁数量{flag}</span><b>{qty}<small>DEMO-{s}</small></b></div>
    <div><span>代币价值{flag}</span><b>{val}<small>USD</small></b></div>
  </div>
  <div class="t-rows">
    <div><span>代币符号 · 代币标准</span><b>DEMO-{s} · {std}</b></div>
    {slot_row}
    <div><span>成功铸造时间</span><b>{minted}{TZ8}</b></div>
  </div>
  <div class="t-tags"><span class="tag ok">有效</span><span class="tag {burn_cls}">{burn}</span></div>
</article>'''


def tokens_sec(stale=False):
    head = ('<div class="sec-head"><div><span class="idx">02 · TOKENS</span><h2>代币</h2></div>'
            '<a class="link" href="#/tokens">查看全部代币 →</a></div>')
    return (f'<section class="block home-tokens"><div class="wrap">\n{head}\n<div class="tokens whole">'
            + ''.join(tcard(t, stale) for t in TOKENS) + '</div>\n</div></section>\n')


def state_sec(idx, title, box, link=''):
    return (f'<section class="block home-tokens"><div class="wrap">\n<div class="sec-head"><div><span class="idx">{idx}</span>'
            f'<h2>{title}</h2></div>{link}</div>\n{box}\n</div></section>')


def screen(sid, title, body, attrs=''):
    return f'<div class="screen" data-screen="{sid}" data-nav="home" data-group="首页" data-title="{title}"{attrs}>\n{body}\n</div><!--/screen-->\n'


ISSUERS = '<!--@include parts/home-issuers.html-->'
TOKENS_INC = '<!--@include parts/home-tokens.html-->'
TRACE = '<!--@include parts/home-trace-a.html-->\n<!--@include parts/home-trace-z.html-->'
W = f' data-wallet="{ADDR}"'
# 首页发行企业展示数量 N = 6（H-08，设计决定）：按企业最近一次成功铸造时间由近到远取前 6 家（3 列 × 2 行，与代币区最多 6 枚一致），
# 不足 6 家全部展示；其余经“全部企业 →”在发行企业列表阅读。演示只有 3 家，不新增样本。
ISSUER_HEAD = ('<section class="block"><div class="wrap">\n<div class="sec-head"><div><span class="idx">01 · ISSUERS</span><h2>发行企业</h2></div>'
               '<a class="link" href="#/issuers">全部企业 →</a></div>\n')


def whole_card(cards):
    """发行企业卡整卡进入企业页：去掉箭头；企业名改为文字，卡片首个子元素为覆盖整卡的链接。重复运行结果不变。"""
    def one(m):
        body = m.group(1)
        body = re.sub(r'\s*<a class="ec-go" href="[^"]*" aria-label="[^"]*">→</a>', '', body)
        n = re.search(r'<(?:a|span) class="ec-name"(?: href="([^"]*)")?>([^<]+)</(?:a|span)>', body)
        body = body.replace(n.group(0), f'<span class="ec-name">{n.group(2)}</span>')
        body = re.sub(r'^\s*<a class="ec-cover"[^>]*></a>', '', body)
        return f'<article class="ecard">\n  <a class="ec-cover" href="#/issuer" aria-label="进入{n.group(2)}"></a>{body}</article>'
    return re.sub(r'<article class="ecard">(.*?)</article>', one, cards, flags=re.S)


(PARTS / 'home-hero.html').write_text(hero(), encoding='utf-8')
(PARTS / 'home-tokens.html').write_text(tokens_sec(), encoding='utf-8')
(PARTS / 'home-tokens-stale.html').write_text(tokens_sec(stale=True), encoding='utf-8')
(PARTS / 'home-issuers.html').write_text(
    ISSUER_HEAD + '<div class="issuers whole">' + whole_card((SHARED / 'parts/issuer-cards.html').read_text(encoding='utf-8')) + '</div>\n</div></section>\n',
    encoding='utf-8')
gap = (PARTS / 'home-issuers-gap.html').read_text(encoding='utf-8')
gap = ISSUER_HEAD + '<div class="issuers whole">' + whole_card(gap[gap.index('<article'):gap.rindex('</article>') + 10]) + '</div>\n</div></section>\n'
(PARTS / 'home-issuers-gap.html').write_text(gap, encoding='utf-8')

out = ['<!-- 首页（DISC-09）：主视觉（区块链网络构图 + 平台统计）、发行企业展示、代币展示、追溯说明。由 生成.py 写出，勿手改。 -->\n']
HERO = '<!--@include parts/home-hero.html-->'
BODY = HERO + ISSUERS + TOKENS_INC + TRACE
out.append(screen('home', '默认 · 公众', BODY))
# 已连接：首页内容与公众相同，只有页头显示钱包地址、钱包面板不同
out.append(screen('home-funder', '已连接 · 资金方（首页内容与公众相同）', BODY, W + ' data-wallet-panel="wallet"'))
out.append(screen('home-limited', '已连接 · 未获得阅读范围（首页内容不变）', BODY, W + ' data-wallet-panel="wallet-nomatch"'))
out.append(screen('home-revert', '已连接 · 暂时无法确认可查看的内容（首页内容不变）', BODY, W + ' data-wallet-panel="wallet-stale"'))

# 空：没有发行企业和代币；主视觉不放代币卡片
empty_i = state_sec('01 · ISSUERS', '发行企业', f'<div class="state-box empty">{FILE}<div><b>当前没有可展示的发行企业</b></div></div>')
empty_t = state_sec('02 · TOKENS', '代币', f'<div class="state-box empty">{FILE}<div><b>当前没有可展示的代币</b><p>可在代币列表中查看全部代币。</p></div>'
                    '<div class="acts"><a class="pill" href="#/tokens">进入代币列表</a></div></div>', '<a class="link" href="#/tokens">查看全部代币 →</a>')
out.append(screen('home-empty', '空 · 尚无发行企业与代币', hero(chips=False, iss='0', tok='0', val='0') + empty_i + empty_t + TRACE))

# 不完整：一枚代币缺初始单位价值；发行企业卡上企业丙 2026-08 无数据（卡片字段按发行企业列表定义）
out.append(screen('home-partial', '数据不完整 · 缺初始单位价值与企业缺月',
                  hero(val='9,350,000.000001', val_sub='1 笔代币缺少初始单位价值，未计入', val_flag=PART) + '<!--@include parts/home-issuers-gap.html-->' + TOKENS_INC + TRACE))

# 数据未更新：代币发行数据同步未成功，保留旧值、标“未更新”；整页时间回到旧取得时间
stale_note = ('<div class="wrap revert-wrap"><div class="stale"><b>数据未更新</b><span>代币发行数据本次同步未成功，标有“未更新”的内容为上次取得的结果。</span>'
              '<button class="pill" type="button">重新读取</button></div></div>')
out.append(screen('home-stale', '数据未更新 · 发行数据保留旧值',
                  f'<div class="has-note">{stale_note}{hero(time=OLD, stale=True)}</div>'
                  + ISSUERS + '<!--@include parts/home-tokens-stale.html-->' + TRACE))

# 读取失败：代币展示暂时无法取得（不参与整页时间）；主视觉不放代币卡片
fail_t = state_sec('02 · TOKENS', '代币', f'<div class="state-box">{ALERT}<div><b>代币暂时无法取得</b><p>本次读取未成功，可重新读取。</p></div>'
                   '<div class="acts"><button class="pill solid" type="button">重新读取</button></div></div>', '<a class="link" href="#/tokens">查看全部代币 →</a>')
out.append(screen('home-fail', '读取失败 · 代币暂时无法取得', hero(chips=False) + ISSUERS + fail_t + TRACE))

(SRC / '画面.html').write_text(''.join(out), encoding='utf-8')
