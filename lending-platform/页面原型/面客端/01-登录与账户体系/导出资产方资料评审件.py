"""生成本模块离线评审件，不打包其他业务模块；共享层只内联，不修改。
python3 导出资产方资料评审件.py --output <原型目录外的 HTML 路径>
"""
from pathlib import Path
import argparse
import re

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args()
output=args.output.resolve()
if output.is_relative_to(ROOT):
    parser.error('生成件须放在页面原型目录外，源文件是唯一维护源。')
# Use the same local-font inlining policy as the canonical exporter.
import base64
styles=['_shared/tokens.css','_shared/base.css','_shared/market.css','面客端/01-登录与账户体系/登录与账户体系.css']
scripts=['_shared/registry.portal.js','_shared/shell.js','_shared/market.js','面客端/01-登录与账户体系/登录与账户体系.js']
chunks=[]
for filename in styles+scripts:
    path=ROOT/filename
    body=path.read_text(encoding='utf-8')
    kind='style' if path.suffix=='.css' else 'script'
    if kind=='style':
        def font(m):
            source=(path.parent/m[1]).resolve()
            if not source.is_relative_to(ROOT): raise ValueError('字体不在原型根目录')
            return 'url("data:font/woff2;base64,'+base64.b64encode(source.read_bytes()).decode('ascii')+'")'
        body=re.sub(r'url\("([^"\n]+\.woff2)"\)',font,body)
    body=re.sub('</'+kind,lambda m:'<\\/'+m[0][2:],body,flags=re.I)
    chunks.append('<'+kind+'>\n'+body+'\n</'+kind+'>')
html=(HERE/'登录与账户体系.html').read_text(encoding='utf-8')
bootstrap='''<script>
window.LoginReviewOnly=true;
if(!location.hash)location.hash='#/login';
document.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#/"]');
  if(a&&!/^#\\/(login|auth|account|demo\\/login)(?:[/?]|$)/.test(a.getAttribute('href'))){
    e.preventDefault();e.stopImmediatePropagation();
    window.CF.toast(window.CF.L('Open the complete repository prototype to continue to this page.','请从完整仓库原型打开此页面。'));
  }
},true);
</script>'''
html=html.replace('<head>','<head>'+bootstrap,1)
html=html.replace('<script src="../../_shared/portal-entry.js"></script>','\n'.join(chunks))
licenses='\n\n'.join(p.read_text(encoding='utf-8') for p in sorted((ROOT/'_shared/fonts').glob('*-OFL.txt')))
html+='\n<script type="text/plain" id="embedded-font-licenses">'+licenses.replace('</script','<\\/script')+'</script>'
assert not re.search(r'<(?:script\b[^>]*\bsrc=|link\b[^>]*\bhref=)',html,re.I)
output.parent.mkdir(parents=True,exist_ok=True)
output.write_text(html,encoding='utf-8')
print(f'Exported {output.name}: {output.stat().st_size} bytes')
