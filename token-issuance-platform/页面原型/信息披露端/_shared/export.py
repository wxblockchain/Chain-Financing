"""把信息披露端的源页面导出为单文件离线件（内联 disclosure.css、disclosure.js 与字体），用于评审附件。

用法：python3 export.py <源页面.html> <输出.html>
示例：python3 _shared/export.py _shared/参考页面.html /tmp/信息披露-参考页面.html
源页面须各以一处 <link rel="stylesheet" href="…/disclosure.css"> 和 <script src="…/disclosure.js"></script> 引用共用层；
模块页面之间的链接（../P?-*/页面.html#/画面）在单个模块的离线件中不可用；评审附件用 python3 _shared/build.py <输出.html> 导出全站单文件。
"""
import base64, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent


def inline(src: pathlib.Path) -> str:
    html = src.read_text(encoding='utf-8')
    css = (HERE / 'disclosure.css').read_text(encoding='utf-8')

    def font(m):
        data = base64.b64encode((HERE / 'fonts' / m.group(1)).read_bytes()).decode()
        return f'url(data:font/woff2;base64,{data})'

    css = re.sub(r'url\("fonts/([^"]+\.woff2)"\)( format\("woff2"\))?', font, css)
    out, n = re.subn(r'<link rel="stylesheet" href="[^"]*disclosure\.css">', lambda _: f'<style>{css}</style>', html)
    if n != 1:
        sys.exit(f'{src}: 需要且只能有 1 处 disclosure.css 引用，实际 {n} 处')
    js = (HERE / 'disclosure.js').read_text(encoding='utf-8').replace('</script', '<\\/script')
    out, n = re.subn(r'<script src="[^"]*disclosure\.js"></script>', lambda _: f'<script>{js}</script>', out)
    if n != 1:
        sys.exit(f'{src}: 需要且只能有 1 处 disclosure.js 引用，实际 {n} 处')
    if 'fonts/' in out.split('</style>')[0]:
        sys.exit('仍有未内联的字体引用')
    return out


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    pathlib.Path(sys.argv[2]).write_text(inline(pathlib.Path(sys.argv[1])), encoding='utf-8')
