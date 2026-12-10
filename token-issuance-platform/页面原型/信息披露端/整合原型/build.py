"""信息披露端整合原型构建：把 src/ 下的框架、页面与片段拼成 index.html，可选再导出单文件离线件。

用法（在本目录执行）：
  python3 build.py                     生成 index.html（引用 ../_shared/disclosure.css、disclosure.js）
  python3 build.py <输出.html>         同时用 ../_shared/export.py 导出单文件离线件（内联样式、脚本、字体）

源文件约定（阶段 2、3 只新增或修改自己的页面文件，不改框架）：
  src/frame.html          页头、页脚、全局 SVG 定义；<!--@screens--> 处放全部画面，<!--@catalogue--> 处生成画面目录
  src/site.css, site.js   整合原型共用样式与交互，构建时内联
  src/pages/*.html        按文件名顺序拼接；每个画面以 <div class="screen" …> 开始、以 </div><!--/screen--> 结束
  src/parts/*.html        可复用片段，用 <!--@include parts/xxx.html--> 引用（可嵌套）
  src/gen/*.py            页面生成器（阶段 2 起）：构建前按文件名顺序先运行，生成对应的 src/pages/*.html（如企业页的图表与明细表）
画面属性：
  data-screen  画面 ID（地址 index.html#/ID），全站唯一
  data-nav     所属主导航 home | issuers | tokens
  data-group   画面目录分组（页面），data-title 目录中的名称（状态 / 身份 / 步骤）
  data-wallet  已连接画面写缩略地址；data-wallet-panel 点页头地址打开的面板画面；data-connect 未连接时点按钮打开的画面
  data-bg      弹层画面的背景画面 ID：构建时把该画面内容复制到弹层之后，作为不可操作的背景
  data-close   弹层关闭（×、Esc、点面板外）后回到的画面
构建会检查：画面 ID 重复、DOM id 重复、#/ 链接指向不存在的画面。
"""
import html, pathlib, re, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / 'src'
SCREEN_RE = re.compile(r'(<div class="screen"[^>]*>)(.*?)</div><!--/screen-->', re.S)


def read(rel):
    return (SRC / rel).read_text(encoding='utf-8')


def includes(text, depth=0):
    if depth > 8:
        sys.exit('片段嵌套过深')
    return re.sub(r'<!--@include ([^ ]+?)-->', lambda m: includes(read(m.group(1)), depth + 1), text)


def attr(tag, name):
    m = re.search(r'\s%s="([^"]*)"' % re.escape(name), tag)
    return m.group(1) if m else None


def build():
    for g in sorted((SRC / 'gen').glob('*.py')):
        subprocess.run([sys.executable, str(g)], check=True)
    pages = sorted((SRC / 'pages').glob('*.html'))
    body = '\n'.join(includes(p.read_text(encoding='utf-8')) for p in pages)
    screens = SCREEN_RE.findall(body)
    opened = body.count('<div class="screen"')
    if opened != len(screens):
        sys.exit(f'画面起止不匹配：{opened} 个开始，{len(screens)} 个以 <!--/screen--> 结束')
    inner = {}
    for tag, content in screens:
        sid = attr(tag, 'data-screen')
        if sid in inner:
            sys.exit(f'画面 ID 重复：{sid}')
        inner[sid] = content

    def strip_ids(t):
        t = re.sub(r'\s(id|aria-labelledby|aria-describedby)="[^"]*"', '', t)
        return t

    out = []
    for tag, content in screens:
        bg = attr(tag, 'data-bg')
        if bg:
            if bg not in inner:
                sys.exit(f'{attr(tag, "data-screen")}：背景画面 {bg} 不存在')
            content = content + f'<div class="bg" inert aria-hidden="true">{strip_ids(inner[bg])}</div>'
        out.append(f'{tag}{content}</div>')

    # 画面目录：按 data-group 首次出现的顺序分组
    groups = {}
    for tag, _ in screens:
        groups.setdefault(attr(tag, 'data-group') or '其他', []).append(tag)
    cat = ['<details id="catalogue"><summary>画面目录 · 演示数据</summary><div>']
    for g, tags in groups.items():
        cat.append(f'<h4>{html.escape(g)}</h4>')
        for t in tags:
            cat.append(f'<a href="#/{attr(t, "data-screen")}">{html.escape(attr(t, "data-title") or attr(t, "data-screen"))}</a>')
    cat.append('</div></details>')

    frame = read('frame.html')
    frame = re.sub(r'<!--@style ([^ ]+?)-->', lambda m: '<style>\n' + (HERE / m.group(1)).read_text(encoding='utf-8') + '</style>', frame)
    frame = re.sub(r'<!--@script ([^ ]+?)-->', lambda m: '<script>\n' + (HERE / m.group(1)).read_text(encoding='utf-8') + '</script>', frame)
    doc = frame.replace('<!--@screens-->', '\n'.join(out)).replace('<!--@catalogue-->', '\n'.join(cat))

    # 检查
    ids = re.findall(r'\sid="([^"]+)"', doc)
    dup = sorted({i for i in ids if ids.count(i) > 1})
    if dup:
        sys.exit(f'DOM id 重复：{dup}')
    bad = sorted({h for h in re.findall(r'href="#/([^"]+)"', doc) if h not in inner})
    if bad:
        sys.exit(f'链接指向不存在的画面：{bad}')
    for tag, _ in screens:
        for a in ('data-close', 'data-wallet-panel', 'data-connect'):
            v = attr(tag, a)
            if v and v not in inner:
                sys.exit(f'{attr(tag, "data-screen")}：{a}={v} 不存在')

    (HERE / 'index.html').write_text(doc, encoding='utf-8')
    print(f'index.html：{len(screens)} 屏，{len(groups)} 组')


if __name__ == '__main__':
    build()
    if len(sys.argv) > 1:
        subprocess.run([sys.executable, str(HERE.parent / '_shared' / 'export.py'), str(HERE / 'index.html'), sys.argv[1]], check=True)
        print(f'单文件：{sys.argv[1]}')
