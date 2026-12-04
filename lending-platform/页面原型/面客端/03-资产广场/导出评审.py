"""从本模块和现有共享源生成仅资产广场的离线评审件。生成件须放仓库外。"""
from pathlib import Path
import argparse, base64, re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
module = Path(__file__).resolve().parent
root = module.parent.parent
output = args.output.resolve()
if output.is_relative_to(root):
    parser.error('请把生成件输出到原型源码目录之外')
shared = root / '_shared'
styles = [shared/'tokens.css', shared/'base.css', module/'资产广场.css', shared/'market.css']
scripts = [shared/'registry.portal.js', shared/'shell.js', shared/'asset-icons.js', shared/'market.js', module/'演示数据.js']
chunks=[]
for file in styles:
    body=file.read_text()
    def font(m):
        path=file.parent / m[1]
        return 'url("data:font/woff2;base64,' + base64.b64encode(path.read_bytes()).decode() + '")'
    body=re.sub(r'url\("([^"\n]+\.woff2)"\)', font, body)
    chunks.append('<style>\n'+body+'\n</style>')
for file in scripts:
    chunks.append('<script>\n'+file.read_text().replace('</script','<\\/script')+'\n</script>')
# 评审件适配只限制交付范围；不维护第二套页面或共享运行时。
chunks.append('''<script>
CF.AM.moduleReview=true;
CF.S.demo=false;
try { localStorage.removeItem(CF.REVIEW_OPEN); } catch(e) {}
document.body.classList.add('portal-business');
document.addEventListener('click',function(e){
  var a=e.target.closest('a[href]'), b=e.target.closest('[data-act]');
  if(a && /^#\\//.test(a.getAttribute('href')) && !/^#\\/assets(?:[/?]|$)/.test(a.getAttribute('href')) || b && ['go','login','signup'].indexOf(b.dataset.act)>=0 && !/^\\/assets(?:[/?]|$)/.test(b.dataset.v||'')) {
    e.preventDefault();e.stopImmediatePropagation();
    CF.toast(CF.L('Open this destination in the full platform prototype.','请在完整平台原型中打开该入口。'));
  }
},true);
</script>''')
chunks.append('<script>\n'+(module/'资产广场.js').read_text().replace('</script','<\\/script')+'\n</script>')
html=(module/'资产广场.html').read_text().replace('<script src="../../_shared/portal-entry.js"></script>','\n'.join(chunks))
licenses='\n\n'.join(p.read_text() for p in sorted((shared/'fonts').glob('*-OFL.txt')))
html+='\n<script type="text/plain" id="embedded-font-licenses">'+licenses+'</script>\n'
output.parent.mkdir(parents=True,exist_ok=True)
output.write_text(html,encoding='utf-8')
print('Exported',output.name,output.stat().st_size,'bytes')
