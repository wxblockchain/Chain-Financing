"""阶段 2（WS-759）企业信息页面生成器：写出 P2-企业信息/src/画面.html（由 _shared/build.py 拼装为 P2-企业信息/企业信息.html）。

企业页的图表是按演示数据计算出的 SVG，手写容易与明细表对不上，所以统一由本脚本从同一份演示数据生成：
图表、指标块、完整月度统计表取同一组数，改数只改下方 DATA 区。_shared/build.py 会先运行各模块 src/生成.py 再拼装。

画面（data-screen）：
  issuers / issuers-empty / issuers-fail                       发行企业列表
  issuer / issuer-funder / issuer-revert / issuer-stale / issuer-fail / issuer-empty / issuer-missing / issuer-nonissuer   企业页
  issuer-connect* / issuer-wallet / issuer-wallet-stale         从企业页连接钱包、当前钱包（由 _shared/公共框架.html 的同名画面复制，背景换成企业页）
  fin-detail / fin-detail-public / fin-detail-revert            企业融资月度统计 · 完整月度统计表
  ops-detail / ops-detail-public / detail-fail                  企业经营月度统计 · 完整月度统计表、明细读取失败
页面数据均为演示数据。规则、校验与异常分支以 PRD v2.0 P2-企业信息 为准。
"""
import pathlib, re

SRC = pathlib.Path(__file__).resolve().parent            # 本模块 src/
SHARED = SRC.parent.parent / '_shared'
OUT = SRC / '画面.html'

# ======================= DATA（演示数据） =======================
GAP, PEND, NA = 'gap', 'pend', 'na'   # 来源没有该月数据 / 尚未形成 / 不适用

FIN_M = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']   # UTC 自然月，覆盖范围
FIN = {
    'proj':   [1, 0, 0, 1, 0, 0],          # 已成立项目数
    'dem':    [1, 0, 1, 0, 1, 0],          # 已发布需求数
    'loan':   [1, 0, 0, 1, 0, 1],          # 成功融资笔数（与首页发行企业卡一致）
    'prin':   [300000, 0, 0, 650000, 0, 800000],            # 成功融资本金 USDT
    'disb':   {'USDT': [300000, 0, 0, 0, 0, 800000], 'USDC': [0, 0, 0, 649870.5, 0, 0]},  # 实际放款金额，按结算币种
    'rp':     [0, 60000, 120000, 180000, 150000, 200000],   # 已还本金
    'ri':     [0, 2100, 4200, 6300, 5250, 7000],            # 已还利息
    'out':    [300000, 240000, 120000, 590000, 440000, 1040000],  # 月末未偿本金
    'od':     [(0, 0), (0, 0), (0, 0), (0, 0), (1, 90000), (0, 0)],  # 月末当前逾期（笔，未偿本金）
    'clr':    [0, 0, 0, 1, 0, 0],          # 当月结清
    'gen':    ['2026-07-01 10:00', '2026-08-01 10:00', '2026-09-01 10:00', '2026-10-01 10:00', '2026-11-01 10:00', '2026-12-01 10:00'],
    'fix':    {4: '2026-11-20 11:00'},     # 2026-10 来源重新提供
}

OPS_M = ['2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']  # 单据日期所属自然月
OPS_GAP = 3   # 2026-07 来源没有该月数据
def _g(v):  # 在缺口月份插入 GAP
    return v[:OPS_GAP] + [GAP] + v[OPS_GAP:]
OPS = {  # (来源单据类型, 币种) → 各统计项；采购发票来源从未提供
    ('合同', 'USD'): dict(sc=_g([2, 3, 2, 3, 2, 4, 3]), sa=_g([380000, 420000, 350000, 510000, 300000, 560000, 470000]),
                         ic=_g([2, 2, 2, 3, 2, 3, 3]), ia=_g([350000, 400000, 330000, 480000, 290000, 520000, 450000]),
                         rc=_g([300000, 360000, 410000, 390000, 420000, 300000, 520000]),
                         pc=_g([1, 2, 2, 2, 1, 3, 2]), pa=_g([260000, 310000, 240000, 330000, 190000, 400000, 350000]),
                         pp=_g([200000, 280000, 260000, 300000, 210000, 330000, 360000])),
    ('合同', 'CNY'): dict(sc=_g([0, 1, 0, 0, 1, 0, 1]), sa=_g([0, 850000, 0, 0, 620000, 0, 900000]),
                         ic=_g([0, 1, 0, 0, 1, 0, 1]), ia=_g([0, 850000, 0, 0, 620000, 0, 900000]),
                         rc=_g([0, 0, 850000, 0, 0, 620000, 0]),
                         pc=_g([0] * 7), pa=_g([0] * 7), pp=_g([0] * 7)),
    ('订单', 'USD'): dict(sc=_g([1, 0, 1, 2, 1, 0, 1]), sa=_g([45000, 0, 38000, 82000, 41000, 0, 52000]),
                         ic=[NA] * 8, ia=[NA] * 8,
                         rc=_g([45000, 0, 38000, 0, 82000, 41000, 0]),
                         pc=_g([0] * 7), pa=_g([0] * 7), pp=_g([0] * 7)),
}
CUST = {'合同': (_g([4, 5, 4, 6, 4, 6, 5]), _g([2, 3, 3, 3, 2, 4, 3])),   # (客户数, 供应商数)，按 月份 × 来源单据类型
        '订单': (_g([1, 0, 1, 2, 1, 0, 1]), _g([0, 0, 0, 0, 0, 0, 0]))}
OPS_GEN = ['2026-05-02 09:00', '2026-06-02 09:00', '2026-07-02 09:00', None, '2026-09-02 09:00', '2026-10-02 09:00', '2026-11-02 09:00', '2026-12-02 09:00']

WALLET = '0x8A…3F21'
SYNC_OK = '2026-12-10 09:00'
SYNC_OLD = '2026-12-09 09:00'
TZ8 = '（UTC+08:00）'

# ======================= 小工具 =======================
def money(v):
    if v == 0:
        return '0.00'
    s = f'{v:,.2f}'
    return s

def ic(name, cls='ic'):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'

LOCK = f'<b class="locked">{ic("i-lock")}权限不足</b>'

def lock_panel(what, href='#/issuer-connect', btn='连接钱包'):
    return (f'<div class="lock-panel">{ic("i-lock", "ic lk")}<div><b>权限不足</b><p>{what}</p></div>'
            f'<a class="pill solid" href="{href}">{btn}</a></div>')

def state_box(title, text, acts='', empty=False):
    cls = 'state-box empty' if empty else 'state-box'
    icon = ic('i-file') if empty else ic('i-alert')
    p = f'<p>{text}</p>' if text else ''
    a = f'<div class="acts">{acts}</div>' if acts else ''
    return f'<div class="{cls}">{icon}<div><b>{title}</b>{p}</div>{a}</div>'

def screen(sid, group, title, body, nav='issuers', **attrs):
    extra = ''.join(f' data-{k.replace("_", "-")}="{v}"' for k, v in attrs.items())
    return (f'<div class="screen" data-screen="{sid}" data-nav="{nav}" data-group="{group}" data-title="{title}"{extra}>\n'
            f'{body}\n</div><!--/screen-->')

def crumbs(*items):
    out = ['<a href="#/home">首页</a>']
    for label, href in items[:-1]:
        out.append(f'<i>/</i><a href="#/{href}">{label}</a>')
    out.append(f'<i>/</i><span aria-current="page">{items[-1][0]}</span>')
    return '<nav class="crumbs" aria-label="位置">' + ''.join(out) + '</nav>'

def short(m):
    return m[5:] + '月'

# ======================= 图表 =======================
def nice_max(v):
    if v <= 0:
        return 4, 1
    import math
    raw = v / 4
    k = 10 ** math.floor(math.log10(raw))
    for f in (1, 2, 2.5, 5, 10):
        if f * k >= raw:
            step = f * k
            break
    return step * 4, step

def tick(v):
    if v >= 1e6:
        s = f'{v / 1e6:g}M'
    elif v >= 1e3:
        s = f'{v / 1e3:g}K'
    else:
        s = f'{v:g}'
    return s

def bar_chart(months, series, aria, unit, fmt=money, w=720, h=250):
    """series: [(名称, s1|s2, 值列表)]；值为数、0、GAP、PEND。"""
    L, R, T, B = 64, 12, 16, 30
    base = h - B
    vals = [v for _, _, vs in series for v in vs if isinstance(v, (int, float))]
    top, step = nice_max(max(vals) if vals else 0)
    sy = lambda v: base - (v / top) * (base - T)
    o = [f'<svg class="chart" viewBox="0 0 {w} {h}" role="img" aria-label="{aria}">']
    for i in range(5):
        v = step * i
        y = sy(v)
        o.append(f'<line x1="{L}" x2="{w - R}" y1="{y:.1f}" y2="{y:.1f}" class="grid"/><text x="{L - 8}" y="{y + 4:.1f}" class="ax" text-anchor="end">{tick(v)}</text>')
    n = len(months)
    gw = (w - L - R) / n
    bw, gap = 16, 2
    total = len(series) * bw + (len(series) - 1) * gap
    for i, m in enumerate(months):
        gx = L + gw * i
        cx = gx + gw / 2
        states = {vs[i] for _, _, vs in series if not isinstance(vs[i], (int, float))}
        if GAP in states or PEND in states:
            st = GAP if GAP in states else PEND
            cls, txt = ('gapbox', '无数据') if st == GAP else ('pendbox', '尚未形成')
            tip = f'{m} · 来源没有该月数据' if st == GAP else f'{m} · 尚未形成'
            o.append(f'<rect x="{gx + 8:.1f}" y="{T}" width="{gw - 16:.1f}" height="{base - T}" rx="6" class="{cls}"><title>{tip}</title></rect>'
                     f'<text x="{cx:.1f}" y="{(T + base) / 2 + 4:.1f}" class="gapt" text-anchor="middle">{txt}</text>')
        else:
            x0 = cx - total / 2
            for j, (name, cls, vs) in enumerate(series):
                v = vs[i]
                x = x0 + j * (bw + gap)
                if v == 0:
                    o.append(f'<rect x="{x:.1f}" y="{base - 2}" width="{bw}" height="2" class="zero"><title>{m} · {name} 0 {unit}</title></rect>')
                else:
                    y = sy(v)
                    r = 4
                    o.append(f'<path d="M{x:.1f},{base}V{y + r:.1f}Q{x:.1f},{y:.1f} {x + r:.1f},{y:.1f}H{x + bw - r:.1f}Q{x + bw:.1f},{y:.1f} {x + bw:.1f},{y + r:.1f}V{base}Z" class="{cls}"><title>{m} · {name} {fmt(v)} {unit}</title></path>')
        o.append(f'<text x="{cx:.1f}" y="{h - 8}" class="ax" text-anchor="middle">{short(m)}</text>')
    o.append(f'<line x1="{L}" x2="{w - R}" y1="{base}" y2="{base}" class="base"/></svg>')
    return ''.join(o)

def line_chart(months, series, aria, unit, w=440, h=300):
    L, R, T, B = 34, 16, 14, 30
    base = h - B
    vals = [v for _, _, vs in series for v in vs if isinstance(v, (int, float))]
    top, step = nice_max(max(vals) if vals else 0)
    top, step = max(top, 4), max(step, 1)
    sy = lambda v: base - (v / top) * (base - T)
    n = len(months)
    gx = lambda i: L + (w - L - R) * (i + .5) / n
    o = [f'<svg class="chart" viewBox="0 0 {w} {h}" role="img" aria-label="{aria}">']
    for i in range(5):
        v = step * i
        y = sy(v)
        o.append(f'<line x1="{L}" x2="{w - R}" y1="{y:.1f}" y2="{y:.1f}" class="grid"/><text x="{L - 8}" y="{y + 4:.1f}" class="ax" text-anchor="end">{v:g}</text>')
    cw = (w - L - R) / n
    for i, m in enumerate(months):
        st = {vs[i] for _, _, vs in series if not isinstance(vs[i], (int, float))}
        if st:
            gapst = GAP in st
            o.append(f'<rect x="{gx(i) - cw / 2 + 4:.1f}" y="{T}" width="{cw - 8:.1f}" height="{base - T}" rx="6" class="{"gapbox" if gapst else "pendbox"}"><title>{m} · {"来源没有该月数据" if gapst else "尚未形成"}</title></rect>'
                     f'<text x="{gx(i):.1f}" y="{(T + base) / 2 + 4:.1f}" class="gapt" text-anchor="middle">{"无数据" if gapst else "尚未形成"}</text>')
        o.append(f'<text x="{gx(i):.1f}" y="{h - 8}" class="ax" text-anchor="middle">{short(m)}</text>')
    for name, cls, vs in series:
        seg = []
        segs = []
        for i, v in enumerate(vs):
            if isinstance(v, (int, float)):
                seg.append(f'{gx(i):.1f},{sy(v):.1f}')
            else:
                if seg:
                    segs.append(seg)
                seg = []
        if seg:
            segs.append(seg)
        for s in segs:
            if len(s) > 1:
                o.append(f'<polyline points="{" ".join(s)}" class="ln {cls}"/>')
        for i, v in enumerate(vs):
            if isinstance(v, (int, float)):
                o.append(f'<circle cx="{gx(i):.1f}" cy="{sy(v):.1f}" r="4.5" class="dot {cls}"><title>{months[i]} · {name} {v} {unit}</title></circle>')
    o.append(f'<line x1="{L}" x2="{w - R}" y1="{base}" y2="{base}" class="base"/></svg>')
    return ''.join(o)

def mini_counts(months, items):
    """月度业务计数：每项一行，不相加。items: [(名称, 值列表)]"""
    out = ['<div class="mcs">']
    for name, vs in items:
        mx = max([v for v in vs if isinstance(v, (int, float))] + [1])
        cols = []
        for m, v in zip(months, vs):
            if v == 0:
                cols.append(f'<div class="mc-col"><i style="height:2px" class="z" title="{m} · {name} 0"></i><em></em><span>{m[5:]}</span></div>')
            else:
                cols.append(f'<div class="mc-col"><i style="height:{max(8, round(60 * v / mx))}px" title="{m} · {name} {v}"></i><em>{v}</em><span>{m[5:]}</span></div>')
        out.append(f'<div class="mc"><div class="mc-h"><span>{name}</span><b>{sum(vs)}</b></div><div class="mc-bars">{"".join(cols)}</div></div>')
    out.append('</div>')
    return ''.join(out)

def legend(*items):
    return '<div class="legend">' + ''.join(f'<span><i class="sw {c}"></i>{n}</span>' for n, c in items) + '</div>'

# ======================= 企业页片段 =======================
FIN_RANGE = f'{FIN_M[0]} — {FIN_M[-1]}'
OPS_RANGE = f'{OPS_M[0]} — {OPS_M[-1]}'

def hero(funder=True, stale_fin=False, name='企业甲（演示）', av='甲', eyebrow='ISSUER · 原发行企业', fields=None, kpis=None):
    if fields is None:
        fields = [('英文名称', 'Enterprise A (Demo) Limited'), ('注册国家或地区', '中国香港'),
                  ('州／省', '<span class="src-none">来源未提供</span>'), ('注册地址', '香港中环示例道 1 号示例大厦 18 楼（演示）')]
        if funder:
            fields.append(('企业登记号码', '<span class="mask">HK-•••••821</span>'))
    f = ''.join(f'<div><span>{k}</span><b>{v}</b></div>' for k, v in fields)
    if kpis is None:
        old = f'<span class="flag stale">未更新</span> ' if stale_fin else ''
        k = [f'<div class="hk"><span>成功发行笔数</span><b>5<small>笔</small></b><em>全部已有记录 · 含已失效、已全部销毁</em></div>',
             f'<div class="hk"><span>成功融资笔数</span><b>{sum(FIN["loan"])}<small>笔</small></b><em>{old}{FIN_RANGE}{"" if stale_fin else "（UTC）"}</em></div>']
        if funder:
            k += [f'<div class="hk"><span>成功融资本金</span><b>{money(sum(FIN["prin"]))}<small>USDT</small></b><em>{old}{FIN_RANGE}{"" if stale_fin else "（UTC）"}</em></div>',
                  f'<div class="hk"><span>月末未偿本金 · {FIN_M[-1]}</span><b>{money(FIN["out"][-1])}<small>USDT</small></b><em>{old}月末当前逾期 {FIN["od"][-1][0]} 笔</em></div>']
        else:
            k += [f'<div class="hk"><span>成功融资本金</span>{LOCK.replace("<b class=", "<b class=", 1)}<em>{FIN_RANGE}（UTC）</em></div>',
                  f'<div class="hk"><span>月末未偿本金 · {FIN_M[-1]}</span>{LOCK}<em>连接钱包后查看</em></div>']
        kpis = ''.join(k)
    return (f'<section class="ihero"><div class="ih-top"><div class="ih-id"><span class="i-avatar xl inv" aria-hidden="true">{av}</span>'
            f'<div><span class="eyebrow-d">{eyebrow}</span><h1>{name}</h1></div></div></div>'
            f'<div class="ih-f">{f}</div><div class="hkpis">{kpis}</div></section>')

def sec_head(idx, title, meta, link=''):
    return (f'<div class="sec-t"><div><span class="idx">{idx}</span><h2>{title}</h2><p class="sec-meta">{meta}</p></div>{link}</div>')

def fin_section(funder=True, stale=False, href_detail='#/fin-detail', lock_href='#/issuer-connect', lock_btn='连接钱包'):
    meta = f'按 UTC 自然月 · 覆盖 {FIN_RANGE} · 生成 {FIN["gen"][-1]}{TZ8}'
    if stale:
        meta = f'按 UTC 自然月 · 覆盖 {FIN_RANGE} · <span class="flag stale">未更新</span> 最近成功取得 {SYNC_OLD}{TZ8}'
    link = f'<a class="link" href="{href_detail}">查看全部明细 →</a>'
    period = f'<div class="pbar"><span>统计月份</span><button class="fchip" type="button" aria-current="true">{FIN_RANGE}（UTC）▾</button></div>'
    counts = (f'<div class="panel"><div class="chart-h"><b>月度业务计数</b><span class="unit">笔 · 各项分别统计，不相加</span></div>'
              + mini_counts(FIN_M, [('已成立项目数', FIN['proj']), ('已发布需求数', FIN['dem']), ('成功融资笔数', FIN['loan'])]) + '</div>')
    if funder:
        od_n, od_a = FIN['od'][-1]
        disb = ''.join(f'<b>{money(sum(v))}<small>{c}</small></b>' for c, v in FIN['disb'].items())
        tiles = (f'<p class="cap">期间小计 {FIN_RANGE}（UTC）· 月末值取 {FIN_M[-1]}</p><div class="ctiles c4">'
                 f'<div class="kv"><span>成功融资本金</span><b>{money(sum(FIN["prin"]))}<small>USDT</small></b></div>'
                 f'<div class="kv"><span>已还本金</span><b>{money(sum(FIN["rp"]))}<small>USDT</small></b></div>'
                 f'<div class="kv"><span>已还利息</span><b>{money(sum(FIN["ri"]))}<small>USDT</small></b></div>'
                 f'<div class="kv"><span>当月结清</span><b>{sum(FIN["clr"])} 笔</b></div>'
                 f'<div class="kv"><span>月末未偿本金</span><b>{money(FIN["out"][-1])}<small>USDT</small></b></div>'
                 f'<div class="kv"><span>月末当前逾期</span><b>{od_n} 笔<small>{money(od_a)} USDT</small></b></div>'
                 f'<div class="kv multi span2"><span>实际放款金额 · 按结算币种</span><div>{disb}</div></div></div>')
        chart = (f'<div class="chart-box"><div class="chart-h"><b>月度成功融资本金与已还本金</b>'
                 + legend(('成功融资本金', 's1'), ('已还本金', 's2')) + '<span class="unit">USDT</span></div>'
                 + bar_chart(FIN_M, [('成功融资本金', 's1', FIN['prin']), ('已还本金', 's2', FIN['rp'])], '成功融资本金与已还本金，按月，单位 USDT', 'USDT') + '</div>')
        left = f'<div class="panel">{tiles}{chart}</div>'
    else:
        left = '<div class="panel">' + lock_panel('成功融资本金、实际放款金额、已还本金与利息、月末未偿本金、月末当前逾期、当月结清', lock_href, lock_btn) + '</div>'
    return (f'<section class="sec" id="">{sec_head("01 · FINANCING", "企业融资月度统计", meta, link)}{period}'
            f'<div class="g2">{left}{counts}</div></section>').replace(' id=""', '')

def ops_section(funder=True, fail=False, lock_href='#/issuer-connect', lock_btn='连接钱包'):
    meta = f'本企业与直接交易方 · 按单据日期所属自然月（UTC+08:00）· 原币，不折算 · 覆盖 {OPS_RANGE}'
    link = '<a class="link" href="#/ops-detail{}">查看全部明细 →</a>'.format('' if funder else '-public')
    if fail:
        return (f'<section class="sec">{sec_head("02 · OPERATIONS", "企业经营月度统计", "本企业与直接交易方 · 原币，不折算")}'
                + state_box('经营统计暂时无法取得', '本次读取未成功，可重新读取。', '<button class="pill solid" type="button">重新读取</button>') + '</section>')
    chips = ('<div class="pbar"><span>统计月份</span><button class="fchip" type="button" aria-current="true">'
             f'{OPS_RANGE} ▾</button><span class="pbar-sep"></span><span>来源单据类型</span>'
             '<button class="fchip" type="button" aria-pressed="true">合同</button><button class="fchip" type="button" aria-pressed="false">订单</button>')
    if funder:
        chips += '<span class="pbar-sep"></span><span>币种</span><button class="fchip" type="button" aria-pressed="true">USD</button><button class="fchip" type="button" aria-pressed="false">CNY</button>'
    chips += '</div>'
    d = OPS[('合同', 'USD')]
    last = -1
    lm = OPS_M[last][5:] + '月'
    cust = (f'<div class="panel"><div class="chart-h"><b>月度客户数与供应商数</b>' + legend(('客户数', 's1'), ('供应商数', 's2'))
            + '<span class="unit">家 · 合同 · 按月，不跨月相加</span></div>'
            + line_chart(OPS_M, [('客户数', 's1', CUST['合同'][0]), ('供应商数', 's2', CUST['合同'][1])], '客户数与供应商数，合同，按月', '家')
            + f'<p class="note">2026-07 来源没有该月数据。</p></div>')
    if funder:
        tiles = (f'<div class="ops-grp"><h3>销售与回款 <small>{OPS_M[last]} · 合同 · USD</small></h3><div class="ctiles c3">'
                 f'<div class="kv"><span>销售</span><b>{d["sc"][last]} 笔<small>{money(d["sa"][last])} USD</small></b></div>'
                 f'<div class="kv"><span>销售发票</span><b>{d["ic"][last]} 张<small>{money(d["ia"][last])} USD</small></b></div>'
                 f'<div class="kv"><span>销售回款</span><b>{money(d["rc"][last])}<small>USD</small></b></div></div></div>'
                 f'<div class="ops-grp"><h3>采购与支付 <small>{OPS_M[last]} · 合同 · USD</small></h3><div class="ctiles c3">'
                 f'<div class="kv"><span>采购</span><b>{d["pc"][last]} 笔<small>{money(d["pa"][last])} USD</small></b></div>'
                 f'<div class="kv"><span>采购发票</span><b class="src-none">来源未提供</b></div>'
                 f'<div class="kv"><span>采购付款</span><b>{money(d["pp"][last])}<small>USD</small></b></div></div></div>')
        chart = (f'<div class="chart-box"><div class="chart-h"><b>月度销售与采购金额</b>' + legend(('销售', 's1'), ('采购', 's2'))
                 + '<span class="unit">USD · 合同 · 原币</span></div>'
                 + bar_chart(OPS_M, [('销售', 's1', d['sa']), ('采购', 's2', d['pa'])], '销售与采购金额，合同，按月，单位 USD', 'USD') + '</div>')
        left = f'<div class="panel">{tiles}<p class="note">所选月份含无数据月份（2026-07），不形成期间合计；上方为最近月份的值。</p>{chart}</div>'
    else:
        left = '<div class="panel">' + lock_panel('销售、采购的笔数与金额，发票张数与金额，回款与付款金额', lock_href, lock_btn) + '</div>'
    return (f'<section class="sec">{sec_head("02 · OPERATIONS", "企业经营月度统计", meta, link)}{chips}'
            f'<div class="g2">{left}{cust}</div></section>')

def token_section(funder=True, nonissuer=False, lock_href='#/issuer-connect', lock_btn='连接钱包'):
    if nonissuer:
        tok = ('<div class="panel"><div class="chart-h"><b>企业代币统计</b></div>'
               + state_box('本端没有该企业的成功发行记录', '', empty=True) + '</div>')
        link = ''
    else:
        link = '<a class="link" href="#/tokens-issuer">查看该企业代币（5）→</a>'
        tok = ('<div class="panel"><div class="chart-h"><b>企业代币统计</b><span class="unit">业务时点 2026-11-30 23:59:59（UTC）</span></div>'
               '<div class="ctiles c2"><div class="kv"><span>成功发行笔数</span><b>5 笔<small>全部已有记录，自 2025-09-12 起</small></b></div>'
               '<div class="kv"><span>时点未销毁代币笔数</span><b>4 笔<small>已全部销毁 1 笔不计</small></b></div></div>'
               '<div class="unit-blk"><div class="ub-h"><b>可比单位 A</b><span>单位价值 1.00 USD</span></div>'
               '<div class="ctiles c2 flat"><div class="kv"><span>成功铸造数量</span><b>2,030,000.000001</b></div>'
               '<div class="kv"><span>成功销毁数量</span><b>280,000.000000</b></div>'
               '<div class="kv"><span>时点未销毁数量</span><b>1,750,000.000001</b></div>'
               '<div class="kv"><span>同口径代币价值</span><b>1,750,000.00<small>USD</small></b></div></div>'
               '<div class="segbar" role="img" aria-label="可比单位 A：时点未销毁 1,750,000.000001，成功销毁 280,000.000000">'
               '<i class="s1" style="flex:1750000"><title>时点未销毁 1,750,000.000001</title></i><i class="s2" style="flex:280000"><title>成功销毁 280,000.000000</title></i></div>'
               + legend(('时点未销毁', 's1'), ('成功销毁', 's2')) + '</div></div>')
    if funder:
        rows = [('已计入有效质押', 4), ('已质押但不计入有效质押', 1), ('质押上链处理中', 0), ('解押处理中', 0), ('已解押退回', 1), ('已释放待提取', 0)]
        mx = max(n for _, n in rows)
        pl = ''.join(f'<div class="pl-r"><span>{n}</span><i><b style="width:{round(100 * c / mx)}%"></b></i><em>{c} 条</em></div>' for n, c in rows)
        pledge = ('<div class="panel"><div class="chart-h"><b>质押摘要</b><span class="unit">本企业项目中的质押记录 · 按当前去向</span></div>'
                  f'<div class="pl">{pl}</div>'
                  '<div class="ctiles c2 flat"><div class="kv"><span>质押代币笔数</span><b>3 笔</b></div>'
                  '<div class="kv"><span>质押价值 · 计价时点 2026-11-30</span><b>1,180,000.00<small>USD</small></b></div></div>'
                  '<p class="note">1 条记录缺少价值，未计入质押价值。具体质押记录在各代币详情中查看。</p></div>')
    else:
        pledge = ('<div class="panel"><div class="chart-h"><b>质押摘要</b></div>'
                  + lock_panel('本企业项目中质押记录的去向、数量与价值', lock_href, lock_btn) + '</div>')
    if nonissuer and not funder:
        pledge = ('<div class="panel"><div class="chart-h"><b>质押摘要</b></div>'
                  + lock_panel('本企业项目中质押记录的去向、数量与价值', lock_href, lock_btn) + '</div>')
    return (f'<section class="sec">{sec_head("03 · TOKENS & PLEDGE", "代币与质押", "统计归原发行企业，代币转让不改变归属" if not nonissuer else "本企业作为实际融资企业的项目", link)}'
            f'<div class="g2 even">{tok}{pledge}</div></section>')

def page(body, crumb_items, top=''):
    return f'{top}<div class="wrap page">{crumbs(*crumb_items)}{body}</div>'

ISSUER_CRUMB = [('发行企业', 'issuers'), ('企业甲（演示）', '')]

# ======================= 发行企业列表 =======================
S = []
S.append('<!-- 企业信息（DISC-06）：阶段 2（WS-759）。本文件由 src/生成.py 生成，请改生成器，勿手改。 -->')
list_head = '<div class="page-head"><div><h1>发行企业</h1><p>共 3 家 · 按最近一次成功铸造时间由近到远排列</p></div></div>'
S.append(screen('issuers', '发行企业列表', '默认（公众与已连接相同）',
                page(list_head + '<div class="issuers"><!--@include parts/issuer-cards.html--></div>', [('发行企业', '')])))
S.append(screen('issuers-empty', '发行企业列表', '空 · 尚无已披露的发行企业',
                page('<div class="page-head"><div><h1>发行企业</h1></div></div>'
                     + state_box('当前没有已披露的发行企业', '', '<a class="pill" href="#/home">返回首页</a>', empty=True), [('发行企业', '')])))
S.append(screen('issuers-fail', '发行企业列表', '读取失败（代表性异常）',
                page('<div class="page-head"><div><h1>发行企业</h1></div></div>'
                     + state_box('发行企业暂时无法取得', '本次读取未成功，可重新读取。', '<button class="pill solid" type="button">重新读取</button>'), [('发行企业', '')])))

# ======================= 企业页 =======================
def issuer_body(funder, **kw):
    return (hero(funder=funder, stale_fin=kw.get('stale', False))
            + fin_section(funder, stale=kw.get('stale', False), href_detail='#/fin-detail' if funder else '#/fin-detail-public',
                          lock_href=kw.get('lock_href', '#/issuer-connect'), lock_btn=kw.get('lock_btn', '连接钱包'))
            + ops_section(funder, fail=kw.get('fail', False), lock_href=kw.get('lock_href', '#/issuer-connect'), lock_btn=kw.get('lock_btn', '连接钱包'))
            + token_section(funder, lock_href=kw.get('lock_href', '#/issuer-connect'), lock_btn=kw.get('lock_btn', '连接钱包')))

S.append(screen('issuer', '企业页', '默认 · 公众', page(issuer_body(False), ISSUER_CRUMB), connect='issuer-connect'))
S.append(screen('issuer-funder', '企业页', '已连接 · 可查看全部', page(issuer_body(True), ISSUER_CRUMB),
                wallet=WALLET, wallet_panel='issuer-wallet'))
revert = (f'<div class="revert" role="status">{ic("i-alert")}<span><b>当前资格暂时无法确认，现在仅显示公开内容。</b>'
          f'身份资料本次同步未成功，最近成功取得 {SYNC_OLD}{TZ8}。</span><a class="pill" href="#/issuer-wallet-stale">查看当前身份</a></div>')
S.append(screen('issuer-revert', '企业页', '资格暂时无法确认 · 回到公开内容',
                page(revert + issuer_body(False, lock_href='#/issuer-wallet-stale', lock_btn='查看当前身份'), ISSUER_CRUMB),
                wallet=WALLET, wallet_panel='issuer-wallet-stale'))
stale = (f'<div class="stale"><b>数据未更新</b><span>企业融资月度统计本次同步未成功，以下融资数据为最近一次成功取得的结果：{SYNC_OLD}{TZ8}。</span>'
         '<button class="pill" type="button">重新读取</button></div>')
S.append(screen('issuer-stale', '企业页', '数据未更新 · 融资统计保留旧值', page(stale + issuer_body(True, stale=True), ISSUER_CRUMB),
                wallet=WALLET, wallet_panel='issuer-wallet'))
S.append(screen('issuer-fail', '企业页', '读取失败 · 经营统计暂时无法取得（代表性异常）', page(issuer_body(True, fail=True), ISSUER_CRUMB),
                wallet=WALLET, wallet_panel='issuer-wallet'))
S.append(screen('issuer-empty', '企业页', '空 · 企业暂无可读披露内容',
                page('<div class="page-head"><div><h1>企业乙（演示）</h1></div></div>'
                     + state_box('该企业当前没有可读的披露内容', '', '<a class="pill" href="#/issuers">返回发行企业列表</a>', empty=True),
                     [('发行企业', 'issuers'), ('企业乙（演示）', '')])))
S.append(screen('issuer-missing', '企业页', '企业不可读（不存在或未纳入披露）',
                page(state_box('无法阅读该企业', '该企业不存在或未纳入披露。', '<a class="pill" href="#/issuers">返回发行企业列表</a>'),
                     [('发行企业', 'issuers'), ('企业', '')])))

# 从代币详情质押分区进入的实际融资企业（本端无成功发行记录），定位到融资统计
nd_fields = [('英文名称', 'Enterprise D Trading Co. <span class="src">运营维护</span><br>Enterprise D Trading Company Ltd. <span class="src">企业填写</span>'),
             ('注册国家或地区', '新加坡'), ('州／省', '<span class="src-none">来源未提供</span>'), ('注册地址', '新加坡示例路 8 号（演示）')]
nd_kpis = ('<div class="hk"><span>成功发行笔数</span><b>0<small>笔</small></b><em>本端没有该企业的成功发行记录</em></div>'
           '<div class="hk"><span>成功融资笔数</span><b>2<small>笔</small></b><em>2026-06 — 2026-11（UTC）</em></div>'
           f'<div class="hk"><span>成功融资本金</span>{LOCK}<em>2026-06 — 2026-11（UTC）</em></div>'
           f'<div class="hk"><span>月末未偿本金 · 2026-11</span>{LOCK}<em>连接钱包后查看</em></div>')
nd_counts = ('<div class="panel"><div class="chart-h"><b>月度业务计数</b><span class="unit">笔 · 各项分别统计，不相加</span></div>'
             + mini_counts(FIN_M, [('已成立项目数', [0, 1, 0, 0, 0, 0]), ('已发布需求数', [1, 0, 0, 1, 0, 0]), ('成功融资笔数', [0, 1, 0, 0, 1, 0])]) + '</div>')
nd_meta = f'按 UTC 自然月 · 覆盖 {FIN_RANGE} · 生成 {FIN["gen"][-1]}{TZ8}'
nd_link = '<a class="link" href="#/fin-detail-public">查看全部明细 →</a>'
nd_fin = (f'<section class="sec">{sec_head("01 · FINANCING", "企业融资月度统计", nd_meta, nd_link)}'
          f'<div class="pbar"><span>统计月份</span><button class="fchip" type="button" aria-current="true">{FIN_RANGE}（UTC）▾</button></div>'
          '<div class="g2"><div class="panel">' + lock_panel('成功融资本金、实际放款金额、已还本金与利息、月末未偿本金、月末当前逾期、当月结清') + f'</div>{nd_counts}</div></section>')
nd_ops = (f'<section class="sec">{sec_head("02 · OPERATIONS", "企业经营月度统计", "本企业与直接交易方 · 原币，不折算")}'
          + state_box('暂无经营统计结果', '', empty=True) + '</section>')
S.append(screen('issuer-nonissuer', '企业页', '从代币详情进入的实际融资企业 · 无发行记录 · 公众',
                page('<a class="back" href="#/token">← 返回 示例应收代币 A</a>'
                     + hero(funder=False, name='企业丁（演示）', av='丁', eyebrow='ENTERPRISE · 实际融资企业', fields=nd_fields, kpis=nd_kpis)
                     + nd_fin + nd_ops + token_section(False, nonissuer=True),
                     [('代币', 'tokens'), ('示例应收代币 A', 'token'), ('企业丁（演示）', '')]), connect='issuer-connect'))

# 阶段 3（WS-760）：资金方从代币详情质押分区“查看 企业丁 企业融资月度统计”进入，同一企业的资金方画面
ND = {'loan': [0, 1, 0, 0, 1, 0], 'prin': [0, 450000, 0, 0, 500000, 0], 'rp': [0, 0, 0, 90000, 90000, 90000],
      'ri': [0, 0, 0, 3150, 3150, 3150], 'out': [0, 450000, 450000, 360000, 770000, 680000], 'clr': [0] * 6,
      'disb': {'USDT': [0, 450000, 0, 0, 500000, 0]}}
nd_kpis_f = ('<div class="hk"><span>成功发行笔数</span><b>0<small>笔</small></b><em>本端没有该企业的成功发行记录</em></div>'
             f'<div class="hk"><span>成功融资笔数</span><b>{sum(ND["loan"])}<small>笔</small></b><em>{FIN_RANGE}（UTC）</em></div>'
             f'<div class="hk"><span>成功融资本金</span><b>{money(sum(ND["prin"]))}<small>USDT</small></b><em>{FIN_RANGE}（UTC）</em></div>'
             f'<div class="hk"><span>月末未偿本金 · {FIN_M[-1]}</span><b>{money(ND["out"][-1])}<small>USDT</small></b><em>月末当前逾期 0 笔</em></div>')
nd_tiles = (f'<p class="cap">期间小计 {FIN_RANGE}（UTC）· 月末值取 {FIN_M[-1]}</p><div class="ctiles c4">'
            f'<div class="kv"><span>成功融资本金</span><b>{money(sum(ND["prin"]))}<small>USDT</small></b></div>'
            f'<div class="kv"><span>已还本金</span><b>{money(sum(ND["rp"]))}<small>USDT</small></b></div>'
            f'<div class="kv"><span>已还利息</span><b>{money(sum(ND["ri"]))}<small>USDT</small></b></div>'
            f'<div class="kv"><span>当月结清</span><b>0 笔</b></div>'
            f'<div class="kv"><span>月末未偿本金</span><b>{money(ND["out"][-1])}<small>USDT</small></b></div>'
            f'<div class="kv"><span>月末当前逾期</span><b>0 笔<small>0.00 USDT</small></b></div>'
            f'<div class="kv multi span2"><span>实际放款金额 · 按结算币种</span><div><b>{money(sum(ND["disb"]["USDT"]))}<small>USDT</small></b></div></div></div>')
nd_chart = ('<div class="chart-box"><div class="chart-h"><b>月度成功融资本金与已还本金</b>' + legend(('成功融资本金', 's1'), ('已还本金', 's2'))
            + '<span class="unit">USDT</span></div>'
            + bar_chart(FIN_M, [('成功融资本金', 's1', ND['prin']), ('已还本金', 's2', ND['rp'])], '企业丁成功融资本金与已还本金，按月，单位 USDT', 'USDT') + '</div>')
nd_fin_f = (f'<section class="sec">{sec_head("01 · FINANCING", "企业融资月度统计", nd_meta, nd_link.replace("fin-detail-public", "fin-detail"))}'
            f'<div class="pbar"><span>统计月份</span><button class="fchip" type="button" aria-current="true">{FIN_RANGE}（UTC）▾</button></div>'
            f'<div class="g2"><div class="panel">{nd_tiles}{nd_chart}</div>{nd_counts}</div></section>')
nd_pledge = ('<section class="sec">' + sec_head('03 · TOKENS &amp; PLEDGE', '代币与质押', '本企业作为实际融资企业的项目')
             + '<div class="g2 even"><div class="panel"><div class="chart-h"><b>企业代币统计</b></div>'
             + state_box('本端没有该企业的成功发行记录', '', empty=True) + '</div>'
             + '<div class="panel"><div class="chart-h"><b>质押摘要</b><span class="unit">本企业项目中的质押记录 · 按当前去向</span></div>'
             + '<div class="pl"><div class="pl-r"><span>已计入有效质押</span><i><b style="width:100%"></b></i><em>3 条</em></div>'
             + '<div class="pl-r"><span>质押上链处理中</span><i><b style="width:34%"></b></i><em>1 条</em></div></div>'
             + '<div class="ctiles c2 flat"><div class="kv"><span>质押代币笔数</span><b>3 笔</b></div>'
             + '<div class="kv"><span>质押价值 · 计价时点 2026-11-30</span><b>1,240,000.00<small>USD</small></b></div></div>'
             + '<p class="note">具体质押记录在各代币详情中查看。</p></div></div></section>')
S.append(screen('issuer-nonissuer-funder', '企业页', '从代币详情进入的实际融资企业 · 无发行记录 · 已连接',
                page('<a class="back" href="#/token-funder">← 返回 示例应收代币 A</a>'
                     + hero(funder=True, name='企业丁（演示）', av='丁', eyebrow='ENTERPRISE · 实际融资企业',
                            fields=nd_fields + [('企业登记号码', '<span class="mask">SG-•••••417</span>')], kpis=nd_kpis_f)
                     + nd_fin_f + nd_ops + nd_pledge,
                     [('代币', 'tokens'), ('示例应收代币 A', 'token-funder'), ('企业丁（演示）', '')]),
                wallet=WALLET, wallet_panel='issuer-wallet'))

# ======================= 完整月度统计表 =======================
def fin_table(funder):
    hdr1 = '<tr><th rowspan="2" class="stick">月份（UTC）</th><th colspan="3" class="grp">计数 · 笔</th>'
    hdr2 = '<tr><th>已成立项目数</th><th>已发布需求数</th><th>成功融资笔数</th>'
    if funder:
        hdr1 += '<th colspan="7" class="grp">记账 · USDT</th><th colspan="2" class="grp">实际放款金额 · 按结算币种</th>'
        hdr2 += ('<th>成功融资本金</th><th>已还本金</th><th>已还利息</th><th>月末未偿本金</th><th>月末当前逾期 · 笔</th><th>月末当前逾期 · 未偿本金</th><th>当月结清 · 笔</th>'
                 '<th>USDT</th><th>USDC</th>')
    hdr1 += '<th rowspan="2">生成时间（UTC+08:00）</th></tr>'
    hdr2 += '</tr>'
    rows = []
    ncol = 4 + (9 if funder else 0) + 1
    for i, m in enumerate(FIN_M):
        c = f'<td>{FIN["proj"][i]}</td><td>{FIN["dem"][i]}</td><td>{FIN["loan"][i]}</td>'
        if funder:
            n, a = FIN['od'][i]
            c += (f'<td>{money(FIN["prin"][i])}</td><td>{money(FIN["rp"][i])}</td><td>{money(FIN["ri"][i])}</td><td>{money(FIN["out"][i])}</td>'
                  f'<td>{n}</td><td>{money(a)}</td><td>{FIN["clr"][i]}</td>'
                  f'<td>{money(FIN["disb"]["USDT"][i])}</td><td>{money(FIN["disb"]["USDC"][i])}</td>')
        g = FIN['gen'][i]
        gen = f'{g}<span class="fix">更正 {FIN["fix"][i]}</span>' if i in FIN['fix'] else g
        rows.append(f'<tr><th class="stick">{m}</th>{c}<td class="t-gen">{gen}</td></tr>')
    rows.reverse()
    rows.insert(0, f'<tr class="pend"><th class="stick">2026-12</th><td colspan="{ncol - 1}">尚未形成</td></tr>')
    # 期间合计：覆盖范围内各月均有结果
    c = f'<td>{sum(FIN["proj"])}</td><td>{sum(FIN["dem"])}</td><td>{sum(FIN["loan"])}</td>'
    if funder:
        c += (f'<td>{money(sum(FIN["prin"]))}</td><td>{money(sum(FIN["rp"]))}</td><td>{money(sum(FIN["ri"]))}</td>'
              f'<td><span class="eom">期末</span>{money(FIN["out"][-1])}</td><td><span class="eom">期末</span>{FIN["od"][-1][0]}</td><td><span class="eom">期末</span>{money(FIN["od"][-1][1])}</td>'
              f'<td>{sum(FIN["clr"])}</td><td>{money(sum(FIN["disb"]["USDT"]))}</td><td>{money(sum(FIN["disb"]["USDC"]))}</td>')
    foot = f'<tfoot><tr><th class="stick">合计 {FIN_M[0][2:]} — {FIN_M[-1][2:]}</th>{c}<td></td></tr></tfoot>'
    return f'<div class="tbl-wrap" tabindex="0" role="region" aria-label="企业融资月度统计完整表"><table class="mtable"><thead>{hdr1}{hdr2}</thead><tbody>{"".join(rows)}</tbody>{foot}</table></div>'

def ops_table(funder):
    if funder:
        hdr1 = ('<tr><th rowspan="2" class="stick">月份</th><th rowspan="2">来源单据类型</th><th rowspan="2">币种</th>'
                '<th colspan="5" class="grp">销售与回款</th><th colspan="3" class="grp">采购与支付</th><th colspan="2" class="grp">往来方 · 家</th><th rowspan="2">生成时间（UTC+08:00）</th></tr>')
        hdr2 = ('<tr><th>销售 · 笔</th><th>销售 · 金额</th><th>销售发票 · 张</th><th>销售发票 · 金额</th><th>销售回款</th>'
                '<th>采购 · 笔</th><th>采购 · 金额</th><th>采购付款</th><th>客户数</th><th>供应商数</th></tr>')
        ncol = 14
    else:
        hdr1 = '<tr><th class="stick">月份</th><th>来源单据类型</th><th>客户数 · 家</th><th>供应商数 · 家</th><th>生成时间（UTC+08:00）</th></tr>'
        hdr2 = ''
        ncol = 5
    rows = [f'<tr class="pend mstart"><th class="stick">2026-12</th><td colspan="{ncol - 1}">尚未形成</td></tr>']
    keys = list(OPS.keys())
    for i in reversed(range(len(OPS_M))):
        m = OPS_M[i]
        if i == OPS_GAP:
            rows.append(f'<tr class="gap mstart"><th class="stick">{m}</th><td colspan="{ncol - 1}">来源没有该月数据</td></tr>')
            continue
        if not funder:
            for j, t in enumerate(('合同', '订单')):
                th = f'<th class="stick" rowspan="2">{m}</th>' if j == 0 else ''
                gen = f'<td class="t-gen" rowspan="2">{OPS_GEN[i]}</td>' if j == 0 else ''
                rows.append(f'<tr class="{"mstart" if j == 0 else ""}">{th}<td class="l">{t}</td><td>{CUST[t][0][i]}</td><td>{CUST[t][1][i]}</td>{gen}</tr>')
            continue
        for j, (t, cur) in enumerate(keys):
            d = OPS[(t, cur)]
            th = f'<th class="stick" rowspan="{len(keys)}">{m}</th>' if j == 0 else ''
            def val(v, f=money):
                return '<span class="na-t">不适用</span>' if v == NA else f(v)
            c = (f'<td class="l">{t}</td><td class="l">{cur}</td><td>{val(d["sc"][i], str)}</td><td>{val(d["sa"][i])}</td><td>{val(d["ic"][i], str)}</td><td>{val(d["ia"][i])}</td><td>{money(d["rc"][i])}</td>'
                 f'<td>{d["pc"][i]}</td><td>{money(d["pa"][i])}</td><td>{money(d["pp"][i])}</td>')
            # 客户数、供应商数按 月份 × 来源单据类型，不按币种拆分
            if (t, cur) == ('合同', 'USD'):
                c += f'<td rowspan="2">{CUST["合同"][0][i]}</td><td rowspan="2">{CUST["合同"][1][i]}</td>'
            elif t == '订单':
                c += f'<td>{CUST["订单"][0][i]}</td><td>{CUST["订单"][1][i]}</td>'
            gen = f'<td class="t-gen" rowspan="{len(keys)}">{OPS_GEN[i]}</td>' if j == 0 else ''
            rows.append(f'<tr class="{"mstart" if j == 0 else ""}">{th}{c}{gen}</tr>')
    return f'<div class="tbl-wrap" tabindex="0" role="region" aria-label="企业经营月度统计完整表"><table class="mtable"><thead>{hdr1}{hdr2}</thead><tbody>{"".join(rows)}</tbody></table></div>'

def detail_page(kind, funder, back, top='', note=''):
    if kind == 'fin':
        title = '企业融资月度统计 · 全部明细'
        meta = (f'<span>企业甲（演示）</span><span>覆盖 {FIN_RANGE}</span><span>按 UTC 自然月</span><span>本金以 USDT 记账，实际放款按结算币种</span>')
        table = fin_table(funder)
        foot = '2026-10 的结果已由来源重新提供，显示更正后的值。'
        crumb = '融资统计全部明细'
    else:
        title = '企业经营月度统计 · 全部明细'
        meta = (f'<span>企业甲（演示）</span><span>覆盖 {OPS_RANGE}</span><span>按单据日期所属自然月（UTC+08:00）</span><span>原币，不折算</span>')
        table = ops_table(funder)
        foot = '采购发票来源未提供任何月份的结果，表中不列。覆盖范围内含无数据月份，不形成合计。' if funder else '覆盖范围内含无数据月份，不形成合计。'
        crumb = '经营统计全部明细'
    lockbar = ''
    if not funder:
        what = '金额与履约项' if kind == 'fin' else '销售、采购的笔数与金额，发票，回款与付款'
        lockbar = (f'<div class="lock-bar">{ic("i-lock", "ic lk")}<span><b>{what}</b>：权限不足</span>'
                   f'<a class="pill solid" href="{note or "#/issuer-connect"}">{"查看当前身份" if note else "连接钱包"}</a></div>')
    body = (f'<a class="back" href="#/{back}">← 返回 企业甲（演示）</a>'
            f'<div class="page-head"><div><h1>{title}</h1><p class="d-meta">{meta}</p></div></div>'
            f'{lockbar}<div class="panel tbl-panel">{table}<p class="note">{foot}</p></div>')
    return top + f'<div class="wrap page">{crumbs(("发行企业", "issuers"), ("企业甲（演示）", back), (crumb, ""))}{body}</div>'

S.append(screen('fin-detail', '企业融资月度统计 · 全部明细', '已连接 · 可查看全部', detail_page('fin', True, 'issuer-funder'),
                wallet=WALLET, wallet_panel='issuer-wallet'))
S.append(screen('fin-detail-public', '企业融资月度统计 · 全部明细', '公众 · 只含公开计数', detail_page('fin', False, 'issuer'), connect='issuer-connect'))
S.append(screen('fin-detail-revert', '企业融资月度统计 · 全部明细', '阅读中资格暂时无法确认 · 受限项停止展示',
                detail_page('fin', False, 'issuer-revert', top=f'<div class="wrap revert-wrap">{revert}</div>', note='#/issuer-wallet-stale'),
                wallet=WALLET, wallet_panel='issuer-wallet-stale'))
S.append(screen('ops-detail', '企业经营月度统计 · 全部明细', '已连接 · 可查看全部', detail_page('ops', True, 'issuer-funder'),
                wallet=WALLET, wallet_panel='issuer-wallet'))
S.append(screen('ops-detail-public', '企业经营月度统计 · 全部明细', '公众 · 只含客户数与供应商数', detail_page('ops', False, 'issuer'), connect='issuer-connect'))
S.append(screen('detail-fail', '企业经营月度统计 · 全部明细', '明细读取失败（代表性异常）',
                f'<div class="wrap page">{crumbs(("发行企业", "issuers"), ("企业甲（演示）", "issuer-funder"), ("经营统计全部明细", ""))}'
                '<a class="back" href="#/issuer-funder">← 返回 企业甲（演示）</a><div class="page-head"><div><h1>企业经营月度统计 · 全部明细</h1></div></div>'
                + state_box('明细暂时无法取得', '本次读取未成功，可重新读取或返回企业页。',
                            '<a class="pill" href="#/issuer-funder">返回企业页</a><button class="pill solid" type="button">重新读取</button>') + '</div>',
                wallet=WALLET, wallet_panel='issuer-wallet'))

# ======================= 从企业页连接钱包、当前钱包（复制公共框架画面） =======================
FRAME = (SHARED / '公共框架.html').read_text(encoding='utf-8')
LINKS = {'home': 'issuer', 'home-funder': 'issuer-funder', 'home-revert': 'issuer-revert', 'connect': 'issuer-connect',
         'connect-wallet': 'issuer-connect-wallet', 'connect-verify': 'issuer-connect-verify', 'connect-ok': 'issuer-connect-ok',
         'connect-cancel': 'issuer', 'wallet': 'issuer-wallet', 'wallet-stale': 'issuer-wallet-stale'}

def clone(src, group):
    m = re.search(r'(<div class="screen" data-screen="%s"[^>]*>)(.*?)</div><!--/screen-->' % re.escape(src), FRAME, re.S)
    tag, body = m.group(1), m.group(2)
    tag = re.sub(r'data-(screen|bg|close|wallet-panel)="([^"]+)"', lambda x: f'data-{x.group(1)}="{LINKS.get(x.group(2), x.group(2))}"', tag)
    tag = tag.replace('data-nav="home"', 'data-nav="issuers"')
    tag = re.sub(r'data-group="[^"]*"', f'data-group="{group}"', tag)
    body = re.sub(r'href="#/([^"]+)"', lambda x: f'href="#/{LINKS.get(x.group(1), x.group(1))}"', body)
    return tag + body + '</div><!--/screen-->'

for s in ('connect', 'connect-wallet', 'connect-verify', 'connect-ok'):
    S.append(clone(s, '企业页 · 连接钱包'))
for s in ('wallet', 'wallet-stale'):
    S.append(clone(s, '企业页 · 当前钱包'))

OUT.write_text('\n'.join(S) + '\n', encoding='utf-8')
print(f'{OUT.name}：{sum(x.count(chr(60) + "div class=" + chr(34) + "screen" + chr(34)) for x in S)} 屏')
