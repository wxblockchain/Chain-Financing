"""把模块原型源文件内联成一份可双击打开的单文件评审件。

用法（在 asset-trust-platform/页面原型/ 下执行）：
  python3 _shared/export.py --source 企业端/M1-企业登录与首次入驻/企业登录与首次入驻.html --output <仓库外路径>.html

基线：代币发行平台 _shared/export.py（组件规范 v1.96），逻辑不变。

源文件（模块 HTML 与 _shared/ 下的 CSS/JS）是唯一维护源；生成件不放回仓库。
只处理本目录采用的 <link rel="stylesheet" href> 与 <script src> 相对路径写法，不收录远程资源。
带 data-local-only 的脚本仅用于仓库联看，导出时排除，并明确设置单模块模式。
"""
from pathlib import Path
import argparse
import base64
import re

MIME = {".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml"}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--source", type=Path, required=True)
    ap.add_argument("--output", type=Path, required=True)
    args = ap.parse_args()

    src = args.source.resolve()
    html = src.read_text(encoding="utf-8")
    html = re.sub(r'<script\b(?=[^>]*\bdata-local-only\b)[^>]*>\s*</script>',
                  '<script>window.TP=window.TP||{};TP.previewMode="module";</script>', html)

    def read(rel):
        if re.match(r"^[a-z]+:|^//", rel):
            raise SystemExit(f"拒绝远程资源：{rel}")
        return (src.parent / rel).resolve().read_text(encoding="utf-8")

    def read_css(rel):
        # 样式表内的 url()（如 wave/ 的本地字体）按样式表自身位置解析，转为 data URI，附件不依赖目录结构。
        css_path = (src.parent / rel).resolve()
        def inline(m):
            ref = m.group(2)
            if re.match(r"^(data:|#)", ref):
                return m.group(0)
            if re.match(r"^[a-z]+:|^//", ref):
                raise SystemExit(f"拒绝远程资源：{ref}")
            asset = (css_path.parent / ref).resolve()
            mime = MIME.get(asset.suffix.lower())
            if not mime:
                raise SystemExit(f"导出失败：不支持内联的资源类型：{ref}")
            return f'url("data:{mime};base64,{base64.b64encode(asset.read_bytes()).decode()}")'
        return re.sub(r'url\((["\']?)([^"\')]+)\1\)', inline, css_path.read_text(encoding="utf-8"))

    # 兼容属性顺序不同或自闭合写法的样式表引用（如 <link href="…" rel="stylesheet"/>）。
    html = re.sub(r'<link\b(?=[^>]*\brel="stylesheet")[^>]*\bhref="([^"]+)"[^>]*>',
                  lambda m: "<style>\n" + read_css(m.group(1)) + "</style>", html)
    html = re.sub(r'<script src="([^"]+)"></script>',
                  lambda m: "<script>\n" + read(m.group(1)).replace("</script", "<\\/script") + "</script>", html)
    # 生成件必须自包含：仍有外部样式表或脚本引用时直接失败，不输出打不开样式的附件。
    left = re.findall(r'<link\b[^>]*\brel="stylesheet"[^>]*>|<script\b[^>]*\bsrc="[^"]+"[^>]*>', html)
    if left:
        raise SystemExit("导出失败：仍有未内联的外部引用：" + "；".join(left))
    args.output.write_text(html, encoding="utf-8")
    print(f"已导出 {args.output}（{len(html.encode('utf-8')) // 1024} KB）")


if __name__ == "__main__":
    main()
