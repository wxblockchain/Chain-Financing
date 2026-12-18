"""信息披露端构建：把共用框架、公共框架与三个页面模块的源文件拼成各模块页面，可选再导出全站单文件离线件。

用法（在 信息披露端/ 目录执行）：
  python3 _shared/build.py                生成 P1-首页/首页.html、P2-企业信息/企业信息.html、P3-代币详情/代币详情.html
  python3 _shared/build.py <输出.html>    同时导出全站单文件离线件（三页全部画面在同一文件内互通，内联样式、脚本、字体）
  python3 _shared/build.py --strict       有缺译文时报错退出
  python3 _shared/build.py --only P1-首页 <输出.html>
                                          只导出一个模块页面的单文件离线件（评审本模块用）：画面目录列本模块画面，
                                          指向其他模块页面的入口（含目录里的页面入口）点击后提示“不在本离线件中”，不跳转

目录约定（与 PRD/信息披露端/ 的模块目录同名）：
  _shared/frame.html        页头、页脚、全局 SVG 定义；<!--@screens--> 放画面，<!--@catalogue--> 生成画面目录，<!--@module--> 写页面名
  _shared/site.css, site.js 三页共用样式与交互，构建时内联
  _shared/公共框架.html     连接钱包、当前钱包、文件预览与下载（公共规则）；按画面的 data-nav 归入首页或代币详情
  _shared/parts/*.html      跨模块共用片段（发行企业卡）
  _shared/演示身份.json     画面目录（评审工具）的演示身份、同页面各身份画面、页面快捷入口与主流程；构建时校验画面 ID 并写入各页面
  P?-*/src/生成.py          页面生成器（首页、企业信息、代币详情）：构建前先运行，写出同目录 画面.html
  P?-*/src/画面.html        该模块全部画面；每个画面以 <div class="screen" …> 开始、以 </div><!--/screen--> 结束
  P?-*/src/parts/*.html     该模块片段；<!--@include parts/xxx.html--> 先在本模块 src/ 下找，找不到再到 _shared/ 下找
画面属性：
  data-screen  画面 ID（地址 模块页面.html#/ID），全站唯一
  data-nav     所属主导航 home | issuers | tokens，同时决定画面归入哪个模块
  data-group   画面目录分组（页面），data-title 目录中的名称（状态 / 身份 / 步骤）
  data-wallet  已连接画面写缩略地址；data-wallet-panel 点页头地址打开的面板画面；data-connect 未连接时点按钮打开的画面
  data-bg      弹层画面的背景画面 ID：构建时把该画面内容复制到弹层之后，作为不可操作的背景
  data-close   弹层关闭（×、Esc、点面板外）后回到的画面
源文件里一律写 href="#/画面ID"；目标在其他模块时，构建改写为 ../模块/页面.html#/画面ID。
中英文界面（DISC-08-F04，默认语言跟随浏览器，切换结果保存在当前浏览器；见 site.js）：
  源文字写中文。构建为每个画面生成英文版（画面 ID 不变，按 _shared/译文.json 与各模块 src/译文.json 翻译文字与 aria-label、title、alt、placeholder）
  和中文版（画面 ID 前加 zh/，链接与 data-bg 等同步加前缀）。页头“中文／English”在两版之间切换，停留在同一画面与位置。
  元素写 data-en="英文 HTML" 时，英文版整段替换该元素内容（同一中文在不同位置译法不同时用），中文版去掉该属性。
  译文.json：{"exact": {"中文": "English"}, "patterns": [["正则", "替换"]]}；来源原值（企业名、代币名、网络名、文件名）写成与原文相同。
  缺译文的文字在英文版中保留中文，构建结束时按模块列出数量。
画面目录（评审工具，默认收起）：由 site.js 按 window.DISC_DEMO 渲染，参照面客端——演示身份切换、页面快捷入口、主流程下一屏、
  本页画面（按 data-group 分组）；身份跨页面保持（地址参数 ?who=），从目录选画面后目录保持展开。链接按当前语言指向英文或 zh/ 画面。
构建会检查：画面 ID 重复、DOM id 重复、链接或 data-close 等指向不存在的画面、弹层背景与关闭目标跨模块。
"""
import html, json, pathlib, re, subprocess, sys

SHARED = pathlib.Path(__file__).resolve().parent
ROOT = SHARED.parent
# (目录, 页面名, 负责的主导航)
MODULES = [('P1-首页', '首页', 'home'), ('P2-企业信息', '企业信息', 'issuers'), ('P3-代币详情', '代币详情', 'tokens')]
NAV_TO_MOD = {nav: d for d, _, nav in MODULES}
FILE = {d: f'{d}/{name}.html' for d, name, _ in MODULES}
TITLE_EN = {'首页': 'Home', '企业信息': 'Issuers', '代币详情': 'Tokens', '全站': 'All pages'}
SCREEN_RE = re.compile(r'(<div class="screen"[^>]*>)(.*?)</div><!--/screen-->', re.S)


def includes(text, base, depth=0):
    if depth > 8:
        sys.exit('片段嵌套过深')

    def one(m):
        rel = m.group(1)
        for d in (base, SHARED):
            p = d / rel
            if p.exists():
                return includes(p.read_text(encoding='utf-8'), base, depth + 1)
        sys.exit(f'找不到片段：{rel}（{base} 或 _shared/）')
    return re.sub(r'<!--@include ([^ ]+?)-->', one, text)


CJK = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
SCREEN_ATTRS = ('data-bg', 'data-close', 'data-wallet-panel', 'data-connect')


def load_dict():
    exact, patterns = {}, []
    for p in [SHARED / '译文.json'] + [ROOT / d / 'src' / '译文.json' for d, _, _ in MODULES]:
        if p.exists():
            d = json.loads(p.read_text(encoding='utf-8'))
            exact.update(d.get('exact', {}))
            patterns += [(re.compile(a), b) for a, b in d.get('patterns', [])]
    return exact, patterns


def make_tr(exact, patterns, missing):
    def one(text, mod):
        core = ' '.join(text.split())
        if not CJK.search(core):
            return text
        lead, trail = text[:len(text) - len(text.lstrip())], text[len(text.rstrip()):]
        if core in exact:
            return lead + exact[core] + trail
        for rx, rep in patterns:
            if rx.fullmatch(core):
                return lead + rx.sub(rep, core) + trail
        missing.setdefault(mod, set()).add(core)
        return text

    def tr(content, mod):
        # data-en：整段英文覆盖（同一中文在不同位置译法不同时用），先于逐段翻译
        content = re.sub(r'<(\w+)([^>]*?)\sdata-en="([^"]*)"([^>]*)>(.*?)</\1>',
                         lambda m: f'<{m.group(1)}{m.group(2)}{m.group(4)}>{html.unescape(m.group(3))}</{m.group(1)}>', content, flags=re.S)
        content = re.sub(r'>([^<>]+)<', lambda m: '>' + one(m.group(1), mod) + '<', content)
        return re.sub(r'\s(aria-label|title|alt|placeholder)="([^"]*)"', lambda m: f' {m.group(1)}="{html.escape(one(html.unescape(m.group(2)), mod), quote=True)}"', content)
    return tr


def zh_copy(tag, content):
    tag = re.sub(r'data-screen="([^"]+)"', r'data-screen="zh/\1"', tag)
    for a in SCREEN_ATTRS:
        tag = re.sub(r'(%s)="([^"]+)"' % a, r'\1="zh/\2"', tag)
    tag = tag.replace('<div class="screen"', '<div class="screen" lang="zh-CN"', 1)
    content = re.sub(r'\sdata-en="[^"]*"', '', content)
    return tag, re.sub(r'href="#/([^"]+)"', r'href="#/zh/\1"', content)


def bilingual(screens, owner):
    """英文版（原 ID）+ 中文版（zh/ID）。返回新的 screens、inner、owner 与缺译文。"""
    exact, patterns = load_dict()
    missing = {}
    tr = make_tr(exact, patterns, missing)
    en, zh, inner, own = [], [], {}, {}
    for tag, content in screens:
        sid = attr(tag, 'data-screen')
        mod = owner[sid]
        te, ce = tag, tr(content, mod)
        tz, cz = zh_copy(tag, content)
        en.append((te, ce)); zh.append((tz, cz))
        inner[sid], own[sid] = ce, mod
        inner['zh/' + sid], own['zh/' + sid] = cz, mod
    order = {d: i for i, (d, _, _) in enumerate(MODULES)}
    allsc = sorted(en, key=lambda s: order[own[attr(s[0], 'data-screen')]]) + sorted(zh, key=lambda s: order[own[attr(s[0], 'data-screen')]])
    return allsc, inner, own, missing


def attr(tag, name):
    m = re.search(r'\s%s="([^"]*)"' % re.escape(name), tag)
    return m.group(1) if m else None


def collect():
    for d, _, _ in MODULES:
        g = ROOT / d / 'src' / '生成.py'
        if g.exists():
            subprocess.run([sys.executable, str(g)], check=True)
    sources = [(ROOT / d / 'src' / '画面.html', ROOT / d / 'src') for d, _, _ in MODULES]
    sources.append((SHARED / '公共框架.html', SHARED))
    body = '\n'.join(includes(p.read_text(encoding='utf-8'), base) for p, base in sources)
    screens = SCREEN_RE.findall(body)
    opened = body.count('<div class="screen"')
    if opened != len(screens):
        sys.exit(f'画面起止不匹配：{opened} 个开始，{len(screens)} 个以 <!--/screen--> 结束')
    inner, owner = {}, {}
    for tag, content in screens:
        sid, nav = attr(tag, 'data-screen'), attr(tag, 'data-nav')
        if sid in inner:
            sys.exit(f'画面 ID 重复：{sid}')
        if nav not in NAV_TO_MOD:
            sys.exit(f'{sid}：data-nav="{nav}" 不属于任何模块')
        inner[sid], owner[sid] = content, NAV_TO_MOD[nav]
    # 按模块排列（模块内保持源文件顺序：模块画面在前，公共框架画面在后）
    order = {d: i for i, (d, _, _) in enumerate(MODULES)}
    screens.sort(key=lambda s: order[owner[attr(s[0], 'data-screen')]])
    return screens, inner, owner


def load_demo():
    return json.loads((SHARED / '演示身份.json').read_text(encoding='utf-8'))


def screen_who(sid, tags, demo, depth=0):
    """画面所属的演示身份：同页面各身份画面表中的身份；否则按页头地址打开的面板推断；已连接但无法推断的为资金方；未连接为 None（与身份无关）。"""
    for v in demo['variants'].values():
        for w, s in v.items():
            if s == sid:
                return w
    for m in demo['panels'].values():
        for w, s in m.items():
            if s == sid:
                return w
    t = tags[sid]
    panel = attr(t, 'data-wallet-panel')
    if panel and panel != sid and depth < 2:
        w = screen_who(panel, tags, demo, depth + 1)
        if w:
            return w
    if attr(t, 'data-wallet') and panel != sid:
        return 'funder'
    return None


def demo_data(screens, owner, mod):
    demo = load_demo()
    tags = {attr(t, 'data-screen'): t for t, _ in screens}
    ids = [i for i in tags if not i.startswith('zh/')]
    used = [s for v in demo['variants'].values() for s in v.values()] + [s for m in demo['panels'].values() for s in m.values()] \
        + [p[1] for p in demo['pages']] + demo['flow']
    bad = sorted({s for s in used if s not in tags})
    if bad:
        sys.exit(f'演示身份.json 引用了不存在的画面：{bad}')
    wallet = next((attr(tags[s], 'data-wallet') for s in ids if attr(tags[s], 'data-wallet')), '')
    return {
        'mod': mod, 'wallet': wallet,
        'identities': demo['identities'], 'variants': demo['variants'], 'panels': demo['panels'],
        'pages': demo['pages'], 'flow': demo['flow'],
        # [画面 ID, 目录名称, 分组, 模块, 身份]
        'screens': [[i, attr(tags[i], 'data-title') or i, attr(tags[i], 'data-group') or '其他', owner[i], screen_who(i, tags, demo)] for i in ids],
    }


def strip_ids(t):
    return re.sub(r'\s(id|aria-labelledby|aria-describedby)="[^"]*"', '', t)


def render(title, screens, inner, owner, mod=None):
    """mod 为 None 时生成全站单文件（链接不改写）。"""
    def href(sid):
        if mod is None or owner[sid] == mod:
            return f'#/{sid}'
        return f'../{FILE[owner[sid]]}#/{sid}'

    def relink(t):
        def one(m):
            sid = m.group(1)
            if sid not in inner:
                sys.exit(f'{title}：链接指向不存在的画面：{sid}')
            return f'href="{href(sid)}"'
        return re.sub(r'href="#/([^"]+)"', one, t)

    out = []
    for tag, content in screens:
        sid = attr(tag, 'data-screen')
        if mod is not None and owner[sid] != mod:
            continue
        for a in ('data-bg', 'data-close', 'data-wallet-panel', 'data-connect'):
            v = attr(tag, a)
            if v and v not in inner:
                sys.exit(f'{sid}：{a}={v} 不存在')
            if v and a in ('data-bg', 'data-close', 'data-wallet-panel') and owner[v] != owner[sid]:
                sys.exit(f'{sid}：{a}={v} 在其他模块，弹层与背景、关闭目标须在同一模块')
        bg = attr(tag, 'data-bg')
        if bg:
            content = content + f'<div class="bg" inert aria-hidden="true">{strip_ids(inner[bg])}</div>'
        out.append(f'{tag}{relink(content)}</div>')

    # 画面目录：容器由构建写出，内容由 site.js 按 DISC_DEMO 渲染（演示身份、页面入口、主流程、本页画面）
    cat = ['<details id="catalogue"><summary>画面目录 · 演示数据</summary><div class="cat"></div></details>']

    # 页头钱包按钮、画面目录等脚本跳转用：本页没有的画面在哪个页面
    routes = {} if mod is None else {sid: f'../{FILE[o]}' for sid, o in owner.items() if o != mod}
    demo = demo_data(screens, owner, mod)

    frame = (SHARED / 'frame.html').read_text(encoding='utf-8')
    # 首页单独加载主视觉，首页与企业信息共用通用波纹。全站离线件各内联一次。
    has_home = mod is None or mod == NAV_TO_MOD['home']
    frame = frame.replace('<!--@home-style-->', '\n<!--@style home.css-->' if has_home else '')
    frame = frame.replace('<!--@home-art-->', (SHARED / 'parts/home-art.svg').read_text(encoding='utf-8') if has_home else '')
    has_issuers = has_home or mod == NAV_TO_MOD['issuers']
    frame = frame.replace('<!--@issuer-art-->', (SHARED / 'parts/issuer-art.svg').read_text(encoding='utf-8') if has_issuers else '')
    frame = re.sub(r'<!--@style ([^ ]+?)-->', lambda m: '<style>\n' + (SHARED / m.group(1)).read_text(encoding='utf-8') + '</style>', frame)
    frame = re.sub(r'<!--@script ([^ ]+?)-->', lambda m: f'<script>window.DISC_ROUTES={json.dumps(routes, ensure_ascii=False)};\nwindow.DISC_DEMO={json.dumps(demo, ensure_ascii=False)};</script>\n<script>\n'
                   + (SHARED / m.group(1)).read_text(encoding='utf-8') + '</script>', frame)
    frame = relink(frame.replace('<!--@module-->', html.escape(TITLE_EN.get(title, title))))
    doc = frame.replace('<!--@screens-->', '\n'.join(out)).replace('<!--@catalogue-->', '\n'.join(cat))

    ids = re.findall(r'\sid="([^"]+)"', doc)
    dup = sorted({i for i in ids if ids.count(i) > 1})
    if dup:
        sys.exit(f'{title}：DOM id 重复：{dup}')
    return doc, len(out), len({attr(t, "data-group") for t, _ in screens if mod is None or owner[attr(t, "data-screen")] == mod})


def build():
    screens, inner, owner = collect()
    screens, inner, owner, missing = bilingual(screens, owner)
    for d, name, _ in MODULES:
        doc, n, g = render(name, screens, inner, owner, d)
        # 模块页面在 P?-*/ 下，与 _shared/ 同级，共用层引用写作 ../_shared/
        (ROOT / FILE[d]).write_text(doc, encoding='utf-8')
        print(f'{FILE[d]}：{n} 屏（中英文各 {n // 2}），{g} 组')
    for d, _, _ in MODULES:
        m = sorted(missing.get(d, ()))
        if m:
            print(f'{d}：英文版缺译文 {len(m)} 处，保留中文，例如：' + '；'.join(m[:5]))
    if '--strict' in sys.argv:
        bad = [d for d in sys.argv if d.startswith('P') and missing.get(d)]
        if bad:
            sys.exit(f'缺译文：{bad}')
    return screens, inner, owner


OUT_NAMES = {'P2-企业信息': ('企业信息', 'Issuers'), 'P3-代币详情': ('代币详情', 'Tokens')}
OUT_JS = """<style>.out-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:60;max-width:560px;padding:12px 18px;border-radius:12px;background:var(--wave-ink);color:var(--wave-card);font-size:14px;line-height:1.5;box-shadow:var(--wave-card-shadow)}.out-toast[hidden]{display:none}</style>
<div class="out-toast" role="status" hidden></div>
<script>/* 单模块离线件：指向其他模块页面的入口不跳转，只提示 */
(function () {
  var N = __N__, t = document.querySelector('.out-toast'), h;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a) return;
    var m = a.getAttribute('href').match(/^\\.\\.\\/(P[^/]+)\\/[^#]+#/); if (!m) return;
    e.preventDefault(); e.stopPropagation();
    var n = N[m[1]] || [m[1], m[1]], zh = document.documentElement.dataset.lang === 'zh';
    t.textContent = zh ? '该入口进入「' + n[0] + '」页面，不在本模块离线件中，请在对应模块的原型中查看。'
                       : 'This opens the ' + n[1] + ' page, which is not included in this module file.';
    t.hidden = false; clearTimeout(h); h = setTimeout(function () { t.hidden = true; }, 2600);
  }, true);
})();
</script>
"""


def export_only(mod, out):
    """单模块离线件：内联该模块页面；画面目录本来只列本页画面；跨模块入口（含目录里的页面入口）改为提示。"""
    src = ROOT / FILE[mod]
    out.write_text(src.read_text(encoding='utf-8'), encoding='utf-8')
    subprocess.run([sys.executable, str(SHARED / 'export.py'), str(out), str(out)], check=True)
    doc = out.read_text(encoding='utf-8')
    doc = doc.replace('</body>', OUT_JS.replace('__N__', json.dumps(OUT_NAMES, ensure_ascii=False)) + '</body>', 1)
    out.write_text(doc, encoding='utf-8')
    return len(re.findall(r'<div class="screen"', doc))


if __name__ == '__main__':
    screens, inner, owner = build()
    args = [a for a in sys.argv[1:] if a.endswith('.html')]
    if '--only' in sys.argv and args:
        mod = sys.argv[sys.argv.index('--only') + 1]
        n = export_only(mod, pathlib.Path(args[0]).resolve())
        print(f'{mod} 单模块离线件：{args[0]}（{n} 屏）')
    elif args:
        out = pathlib.Path(args[0]).resolve()
        doc, n, _ = render('全站', screens, inner, owner)
        out.write_text(doc, encoding='utf-8')
        subprocess.run([sys.executable, str(SHARED / 'export.py'), str(out), str(out)], check=True)
        print(f'全站单文件：{out}（{n} 屏）')
