"""首页（WS-758）页面生成器：写出 P1-首页/src/画面.html 与 parts/ 下的主视觉、代币区片段，由 _shared/build.py 拼装为 P1-首页/首页.html。

源文字为中文；英文界面由 _shared/build.py 按 _shared/译文.json 与本目录 译文.json 生成（默认英文，地址前缀 zh/ 为中文）。
依据 PRD v2.2：P1-首页（DISC-09）、C-公共规则（DISC-05、DISC-08）。页面数据均为演示数据。

画面（data-screen）：
  home / home-funder / home-limited / home-revert       公众、资金方、已连接未匹配、资格暂时无法确认回到公开内容
  home-empty / home-partial / home-stale / home-fail     空、不完整、数据未更新（保留旧值）、读取失败
发行企业卡共用 ../../_shared/parts/issuer-cards.html；缺口版本在 parts/home-issuers-gap.html。
"""
import pathlib

SRC = pathlib.Path(__file__).resolve().parent
PARTS = SRC / 'parts'
TZ8 = '（UTC+08:00）'
NOW, OLD = '2026-12-10 09:00', '2026-12-09 09:00'
ADDR = '0x8A…3F21'
NET_A, NET_B = '示例 EVM 网络', '示例网络 B'

# 首页代币：当前有效、未全部销毁，按成功铸造时间由近到远，最多 6 枚（与 P3 代币列表的演示代币一致）
# (后缀, 原发行企业, 网络, 未销毁数量, 代币价值 USD（未销毁数量 × 当前有效单位价值，最多 6 位小数）, 销毁情况, 代币标准, 资产槽位, 链上代币 ID, 成功铸造时间)
TOKENS = [
    ('F', '企业丙（演示）', NET_A, '1,200,000.000000', '1,200,000.00', '未销毁', 'ERC-3525', 'C', '301', '2026-12-02 10:15'),
    ('E', '企业乙（演示）', NET_A, '450,000.000000', '450,000.00', '未销毁', 'ERC-3525', 'B', '202', '2026-11-18 16:40'),
    ('D', '企业甲（演示）', NET_A, '300,000.000000', '300,000.00', '未销毁', 'ERC-3525', 'A', '103', '2026-10-21 09:30'),
    ('A', '企业甲（演示）', NET_A, '800,000.000001', '800,000.000001', '部分销毁', 'ERC-3525', 'A', '101', '2026-09-15 14:20'),
    ('C', '企业乙（演示）', NET_B, '650,000.000000', '650,000.00', '部分销毁', 'ERC-1155', None, '7', '2026-08-21 16:40'),
    ('K', '企业乙（演示）', NET_A, '380,000.000000', '380,000.00', '未销毁', 'ERC-3525', 'B', '204', '2026-07-12 11:05'),
]
CHAIN_ID = '31337'


def ic(name):
    return f'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'


LOCK, ALERT, FILE = ic('i-lock'), ic('i-alert'), ic('i-file')
STALE = '<span class="flag stale">未更新</span>'
PART = '<span class="flag part">不完整</span>'


# ---------------- 主视觉：页面唯一的“最近成功取得”时间 + 两张代币卡片（取首页第一枚代币） ----------------
def hero(time=NOW, chips=True, stale=False):
    t = TOKENS[0]
    chip = ''
    if chips:
        flag = STALE if stale else ''
        chip = (f'<div class="chip c1">未销毁数量<b>{t[3]} DEMO-{t[0]}</b><span class="chip-tags"><span class="tag ok">有效</span>{flag}</span></div>'
                f'<div class="chip c2"><svg class="net-i" viewBox="0 0 24 24"><use href="#net"/></svg><div>{t[2]} · 链 ID<b>{CHAIN_ID}</b></div></div>')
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
    <div class="hero-visual" aria-hidden="true">
      <svg class="coin-sm a" viewBox="0 0 200 200"><use href="#coin"/></svg>
      <svg class="coin-main" viewBox="0 0 200 200"><use href="#coin"/></svg>
      <svg class="coin-sm b" viewBox="0 0 200 200"><use href="#coin"/></svg>
      <div class="ground"></div>
      {chip}
    </div>
  </div>
</section>
'''


# ---------------- 平台概览：发行类、融资类两行；只有融资类标截至月份 ----------------
def stat(label, val, unit='', sub='', flag='', amt=False):
    cls = ' class="amt"' if amt else ''
    u = f'<small>{unit}</small>' if unit else ''
    s = f'<span class="sub">{sub}</span>' if sub else ''
    return f'<div class="stat"><span>{label}{flag}</span><b{cls}>{val}{u}</b>{s}</div>'


def row(name, head, cells, c5=False):
    # 发行行：累计发行价值最多 6 位小数，末列加宽（c4w），避免长数值溢出
    return (f'<div class="ov-row"><div class="ov-h"><b>{name}</b>{head}</div>'
            f'<div class="ov-cells{" c5" if c5 else " c4w"}">{"".join(cells)}</div></div>')


def ov(*rows):
    return '<div class="ov"><div class="wrap"><div class="ov-card">' + ''.join(rows) + '</div></div></div>'


ASOF = '<span>截至 <em>2026-11</em>（UTC）</span>'
ISS = [stat('发行企业数', '3', '家'), stat('代币数', '12', '笔', '含已失效、已全部销毁'), stat('未销毁代币笔数', '10', '笔'),
       stat('累计发行价值', '9,850,000.000001', 'USD', amt=True)]
FIN3 = [stat('已成立项目数', '5', '个'), stat('已发布需求数', '7', '个'), stat('成功融资笔数', '8', '笔')]
FUND = [stat('累计成功融资本金', '3,650,000.00', 'USDT', amt=True),
        '<div class="stat"><span>累计实际放款金额</span><div class="multi"><b>2,450,000.00<small>USDT</small></b><b>1,180,000.00<small>USDC</small></b></div></div>']


def lock_cell(btn):
    return (f'<div class="stat lock-cell"><div><span>累计成功融资本金 · 累计实际放款金额</span><b class="locked">{LOCK}权限不足</b></div>{btn}</div>')


LC_PUB = lock_cell('<a class="pill" href="#/connect">连接钱包</a>')


# ---------------- 代币区：最多 6 枚，代币列表字段 + 代币符号与标准、资产槽位与链上代币 ID、成功铸造时间 ----------------
def tcard(t, stale=False):
    s, iss, net, qty, val, burn, std, slot, tid, minted = t
    flag = f' {STALE}' if stale else ''
    slot_row = (f'<div><span>资产槽位 · 链上代币 ID</span><b>{slot} · {tid}</b></div>' if slot
                else f'<div><span>链上代币 ID</span><b>{tid}</b></div>')
    burn_cls = 'info' if burn == '部分销毁' else 'neutral'
    return f'''<article class="tcard">
  <div class="t-top">
    <span class="t-ico" aria-hidden="true"><svg class="t-icon" viewBox="0 0 200 200"><use href="#coin"/></svg></span>
    <div class="t-id"><a class="t-name" href="#/token">示例应收代币 {s}</a><a class="t-iss" href="#/issuer">{iss}</a></div>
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
    head = ('<div class="sec-head"><div><span class="idx">02 · TOKENS</span><h2>代币</h2>'
            '<p>当前有效、尚未全部销毁的最新 6 枚代币，按成功铸造时间由近到远排列。</p></div>'
            '<a class="link" href="#/tokens">查看全部代币 →</a></div>')
    return (f'<section class="block home-tokens"><div class="wrap">\n{head}\n<div class="tokens">'
            + ''.join(tcard(t, stale) for t in TOKENS) + '</div>\n</div></section>\n')


def state_sec(idx, title, box, link=''):
    return (f'<section class="block home-tokens"><div class="wrap">\n<div class="sec-head"><div><span class="idx">{idx}</span>'
            f'<h2>{title}</h2></div>{link}</div>\n{box}\n</div></section>')


def screen(sid, title, body, attrs=''):
    return f'<div class="screen" data-screen="{sid}" data-nav="home" data-group="首页" data-title="{title}"{attrs}>\n{body}\n</div><!--/screen-->\n'


ISSUERS = '<!--@include parts/home-issuers.html-->'
TOKENS_INC = '<!--@include parts/home-tokens.html-->'


def trace(foot=''):
    return '<!--@include parts/home-trace-a.html-->\n' + foot + '\n<!--@include parts/home-trace-z.html-->'


FOOT_PUB = '<!--@include parts/trace-foot-public.html-->'
W = f' data-wallet="{ADDR}"'

(PARTS / 'home-hero.html').write_text(hero(), encoding='utf-8')
(PARTS / 'home-tokens.html').write_text(tokens_sec(), encoding='utf-8')
(PARTS / 'home-tokens-stale.html').write_text(tokens_sec(stale=True), encoding='utf-8')

out = ['<!-- 首页（DISC-09）：平台统计、发行企业展示、代币展示、追溯说明。由 生成.py 写出，勿手改。 -->\n']
HERO = '<!--@include parts/home-hero.html-->'
out.append(screen('home', '默认 · 公众', HERO + ov(row('发行', '', ISS), row('融资', ASOF, FIN3 + [LC_PUB], True)) + ISSUERS + TOKENS_INC + trace(FOOT_PUB)))
out.append(screen('home-funder', '已连接 · 可查看全部', HERO + ov(row('发行', '', ISS), row('融资', ASOF, FIN3 + FUND, True)) + ISSUERS + TOKENS_INC + trace(),
                  W + ' data-wallet-panel="wallet"'))
lc_lim = lock_cell('<a class="pill" href="#/wallet-nomatch">查看当前身份</a>')
out.append(screen('home-limited', '已连接 · 未匹配到账户，仅公开内容',
                  HERO + ov(row('发行', '', ISS), row('融资', ASOF, FIN3 + [lc_lim], True)) + ISSUERS + TOKENS_INC
                  + trace('<!--@include parts/trace-foot-limited.html-->'), W + ' data-wallet-panel="wallet-nomatch"'))
rev = (f'<div class="wrap revert-wrap"><div class="revert" role="status">{ALERT}<span><b>当前资格暂时无法确认，现在仅显示公开内容。</b>'
       f'身份资料本次同步未成功，最近成功取得 {OLD}{TZ8}。</span><a class="pill" href="#/wallet-stale">查看当前身份</a></div></div>')
lc_rev = lock_cell('<a class="pill" href="#/wallet-stale">查看当前身份</a>')
out.append(screen('home-revert', '资格暂时无法确认 · 回到公开内容',
                  f'<div class="has-note">{rev}{HERO}</div>' + ov(row('发行', '', ISS), row('融资', ASOF, FIN3 + [lc_rev], True)) + ISSUERS + TOKENS_INC
                  + trace('      <div class="trace-foot">当前资格暂时无法确认，仅显示公开内容。<a class="pill" href="#/wallet-stale">查看当前身份</a></div>'),
                  W + ' data-wallet-panel="wallet-stale"'))

# 空：没有发行企业和代币；融资统计尚未形成；主视觉不放代币卡片
ISS0 = [stat('发行企业数', '0', '家'), stat('代币数', '0', '笔', '含已失效、已全部销毁'), stat('未销毁代币笔数', '0', '笔'), stat('累计发行价值', '0.00', 'USD', amt=True)]
pend = lambda l: f'<div class="stat"><span>{l}</span><b class="pending">尚未形成</b></div>'
FIN0 = [pend('已成立项目数'), pend('已发布需求数'), pend('成功融资笔数'), LC_PUB]
empty_i = state_sec('01 · ISSUERS', '发行企业', f'<div class="state-box empty">{FILE}<div><b>当前没有可展示的发行企业</b></div></div>')
empty_t = state_sec('02 · TOKENS', '代币', f'<div class="state-box empty">{FILE}<div><b>当前没有可展示的代币</b><p>可在代币列表中查看全部代币。</p></div>'
                    '<div class="acts"><a class="pill" href="#/tokens">进入代币列表</a></div></div>', '<a class="link" href="#/tokens">查看全部代币 →</a>')
out.append(screen('home-empty', '空 · 尚无发行企业与代币', hero(chips=False)
                  + ov(row('发行', '', ISS0), row('融资', '<span>借贷服务平台尚未提供月度统计</span>', FIN0, True)) + empty_i + empty_t + trace(FOOT_PUB)))

# 不完整：一枚代币缺初始单位价值；企业丙 2026-08 无数据
ISSP = [stat('发行企业数', '3', '家'), stat('代币数', '12', '笔', '含已失效、已全部销毁'), stat('未销毁代币笔数', '10', '笔'),
        stat('累计发行价值', '9,350,000.000001', 'USD', sub='1 笔代币缺少初始单位价值，未计入', flag=PART, amt=True)]
asof_p = f'{PART}<span>企业丙 2026-08 无数据，未计入 · 截至 <em>2026-11</em>（UTC）</span>'
out.append(screen('home-partial', '数据不完整 · 缺月份与缺初始单位价值',
                  HERO + ov(row('发行', '', ISSP), row('融资', asof_p, FIN3 + [LC_PUB], True)) + '<!--@include parts/home-issuers-gap.html-->' + TOKENS_INC + trace(FOOT_PUB)))

# 数据未更新：代币发行数据同步未成功，保留旧值、标“未更新”；整页时间回到旧取得时间
stale_note = ('<div class="wrap revert-wrap"><div class="stale"><b>数据未更新</b><span>代币发行数据本次同步未成功，标有“未更新”的内容为上次取得的结果。</span>'
              '<button class="pill" type="button">重新读取</button></div></div>')
out.append(screen('home-stale', '数据未更新 · 发行数据保留旧值',
                  f'<div class="has-note">{stale_note}{hero(time=OLD, stale=True)}</div>'
                  + ov(row('发行', STALE, ISS), row('融资', ASOF, FIN3 + [LC_PUB], True)) + ISSUERS + '<!--@include parts/home-tokens-stale.html-->' + trace(FOOT_PUB)))

# 读取失败：融资统计、代币展示暂时无法取得（不参与整页时间）；主视觉不放代币卡片
fin_fail = (f'<div class="ov-row"><div class="ov-h"><b>融资</b></div><div class="ov-fail">{ALERT}<span>融资统计暂时无法取得。</span>'
            '<button class="pill" type="button">重新读取</button></div></div>')
fail_t = state_sec('02 · TOKENS', '代币', f'<div class="state-box">{ALERT}<div><b>代币暂时无法取得</b><p>本次读取未成功，可重新读取。</p></div>'
                   '<div class="acts"><button class="pill solid" type="button">重新读取</button></div></div>', '<a class="link" href="#/tokens">查看全部代币 →</a>')
out.append(screen('home-fail', '读取失败 · 融资统计与代币暂时无法取得',
                  hero(chips=False) + ov(row('发行', '', ISS), fin_fail) + ISSUERS + fail_t + trace(FOOT_PUB)))

(SRC / '画面.html').write_text(''.join(out), encoding='utf-8')
