"""把仓库内的原型源文件内联成一份可独立评审的单文件 HTML。

用法（在 lending-platform/页面原型/ 下执行）：
  python3 _shared/export.py --source <模块>/<原型>.html --output <仓库外路径>.html
  仅导出当前运营端模块：在上面的命令后加 --admin-scope module。
  模块评审件保留共享壳层；跨模块入口提示回到仓库原型访问。

源文件（模块 HTML 与 _shared/ 下的 CSS/JS）始终是唯一维护源；生成件不放回仓库，
避免出现第二份可编辑的公共代码。公共层更新后重新执行导出即可。

本脚本只处理本仓库采用的普通 stylesheet link / script src 写法，不是通用打包器，
也不收录任何远程资源。
"""
from pathlib import Path
import argparse
import re
import json
import base64


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--admin-scope", choices=("all", "module"), default="all",
                        help="Operations review scope: all destinations (default), or only the source module")
    parser.add_argument("--entry-route", help="Offline customer review entry, e.g. /marketplace; explicit hash links still win")
    parser.add_argument("--market-tone", choices=("dark", "blue"),
                        help="Optional marketplace review palette; all variants share the same source")
    parser.add_argument("--market-type", choices=("refined",),
                        help="Opt-in typography review using locally embedded font subsets")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent,
                        help="原型根目录，默认为 _shared/ 的上一级（页面原型/）")
    args = parser.parse_args()
    if args.entry_route and not re.fullmatch(r"/[A-Za-z0-9_/?=&%.,:+-]*", args.entry_route):
        parser.error("entry-route must be a local customer hash route")
    if args.entry_route and args.entry_route.startswith('//'):
        parser.error("entry-route must be a local customer hash route")

    root = args.root.resolve()
    source, output = args.source.resolve(), args.output.resolve()
    if not source.is_relative_to(root) or source.suffix != ".html":
        parser.error("source must be an HTML file under the prototype root")
    if output.is_relative_to(root):
        parser.error("export outside the prototype tree to keep generated copies out of source")
    def inline_fonts(content, stylesheet):
        def embed(match):
            font = (stylesheet.parent / match.group(1)).resolve()
            if not font.is_relative_to(root):
                raise ValueError("Font outside prototype root")
            mime = {'.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png'}[font.suffix]
            return 'url("data:' + mime + ';base64,' + base64.b64encode(font.read_bytes()).decode('ascii') + '")'
        return re.sub(r'url\("([^"\n]+\.(?:woff2|jpg|png))"\)', embed, content)

    def standalone(source):
        html = source.read_text(encoding="utf-8")

        def inline(match, tag):
            resource = (source.parent / match.group(1)).resolve()
            if not resource.is_relative_to(root):
                raise ValueError("Only local prototype resources may be inlined: %s" % resource)
            content = resource.read_text(encoding="utf-8")
            if tag == 'style':
                content = inline_fonts(content, resource)
            if resource.name == 'portal-entry.js':
                resources = json.loads(re.search(r'const resources = (\{.*?\});', content, re.S).group(1))
                chunks = []
                for kind, wrapper in [('styles', 'style'), ('scripts', 'script')]:
                    for filename in resources[kind]:
                        dependency = (resource.parent / filename).resolve()
                        if not dependency.is_relative_to(root):
                            raise ValueError('Portal dependency outside prototype root')
                        body = dependency.read_text(encoding='utf-8')
                        if kind == 'styles':
                            body = inline_fonts(body, dependency)
                        body = re.sub(r'</' + wrapper, lambda m: '<\\/' + m[0][2:], body, flags=re.I)
                        chunks.append('<%s>\n%s\n</%s>' % (wrapper, body, wrapper))
                return '\n'.join(chunks)
            content = re.sub(r"</" + tag, lambda m: "<\\/" + m[0][2:], content, flags=re.I)
            return "<%s>\n%s\n</%s>" % (tag, content, tag)

        # 按需加载的大脚本（如首页三维动画）在源文件里用惰性占位声明，导出时才内联执行。
        html = re.sub(r'<script type="text/plain" data-export-inline="([^"]+)"></script>', lambda m: inline(m, "script"), html)
        html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: inline(m, "style"), html)
        html = re.sub(r'<script src="([^"]+)"></script>', lambda m: inline(m, "script"), html)
        if re.search(r'<(?:script\b[^>]*\bsrc=|link\b[^>]*\bhref=)', html, re.I):
            raise ValueError("Unresolved script or stylesheet dependency")
        return html

    html = standalone(source)
    if args.entry_route:
        if 'data-admin-module=' in html:
            parser.error("entry-route is only supported by customer prototypes")
        # Review entry only: leave the source router, role and deep links intact.
        route = json.dumps('#' + args.entry_route)
        bootstrap = '<script>if(!location.hash)history.replaceState(null,"",' + route + ');</script>'
        html = html.replace('<head>', '<head>' + bootstrap, 1)
    if 'data-admin-module=' in html and args.admin_scope == 'module':
        # Review boundary only. Source navigation remains the full system contract.
        # Out-of-module destinations give an explicit message instead of a broken
        # file link; no unrelated documents, business scripts or fixtures are bundled.
        adapter = '''<script>window.AdminPrototypeBundle={open:function(){
          window.CF.toast(window.CF.L(
            "This review contains only this module. Open the repository prototype for other modules.",
            "本评审件仅包含当前模块；跨模块页面请从仓库原型打开。"));
        }};</script>'''
        html = re.sub(r'(<head\b[^>]*>)', lambda m: m[1] + adapter, html, count=1, flags=re.I)
    elif 'data-admin-module=' in html:
        # Source files keep normal relative links. Offline delivery includes every
        # destination from the same menu contract, with no copied business runtime.
        menu = (root / '_shared/admin-menu.js').read_text(encoding='utf-8')
        entries = json.loads(re.search(r'const entries = (\[.*?\]);', menu, re.S).group(1))
        documents = {}
        for entry in entries:
            filename = entry['file']
            if filename not in documents:
                document = standalone(root / '运营端' / filename)
                bootstrap = '<script>window.AdminPrototypeBundle.install();</script>'
                documents[filename] = document.replace('<head>', '<head>' + bootstrap, 1)
        payload = json.dumps({'documents': documents, 'initial': str(source.relative_to(root / '运营端')),
                              'entries': entries}, ensure_ascii=False).replace('<', '\\u003c')
        runtime = (root / '_shared/admin-bundle.js').read_text(encoding='utf-8')
        html = '<!doctype html><html><head><meta charset="utf-8"><title>Harbour Credit</title></head><body><script>\n' + runtime.replace('window.__ADMIN_BUNDLE_PAYLOAD__', payload) + '\n</script></body></html>'

    if args.market_tone:
        html = re.sub(r'(<html\b[^>]*)(>)',
                      lambda m: m.group(1) + ' data-market-tone="' + args.market_tone + '"' + m.group(2),
                      html, count=1, flags=re.I)
    if args.market_type:
        html = re.sub(r'(<html\b[^>]*)(>)',
                      lambda m: m.group(1) + ' data-market-type="' + args.market_type + '"' + m.group(2),
                      html, count=1, flags=re.I)
    if 'data:font/woff2;base64,' in html:
        licenses = '\n\n'.join(p.read_text(encoding='utf-8')
                               for p in sorted((root / '_shared/fonts').glob('*-OFL.txt')))
        html += '\n<script type="text/plain" id="embedded-font-licenses">\n' + licenses.replace('</script', '<\\/script') + '\n</script>\n'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html, encoding="utf-8")
    print("Exported %s (%d bytes)" % (output, output.stat().st_size))


if __name__ == "__main__":
    main()
