"""从维护源生成单文件模块评审件；共享层和关联项目阅读沿用仓库版本。

python3 导出评审.py --output <原型目录外>/我的控制台.html
生成件使用明确的演示身份，不建立真实会话，不回写源文件。
"""
from pathlib import Path
import argparse
import subprocess
import sys


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    module=Path(__file__).resolve().parent
    root=module.parent.parent
    output=args.output.resolve()
    subprocess.run([sys.executable,str(root/'_shared/export.py'),'--source',str(module/'我的控制台.html'),
                    '--output',str(output),'--entry-route','/console'],check=True)
    html=output.read_text(encoding='utf-8')
    marker='/* Compose existing customer modules without replacing their business views. */'
    assert html.count(marker)==1
    # Delivery setup only: English baseline, labelled demo entities, directory
    # closed, no copied editable implementation, no unrelated page directory.
    setup="""
/* Console review delivery setup; generated from the module source exporter. */
CF.S.role='asset'; CF.S.lang='en'; CF.S.demo=false;
CF.S.party={asset:'entity-demo-a',fund:'fund-a'};
CF.review.prepareIdentity?.('asset');
Object.entries(CF.review.pages).forEach(([id,c])=>{
  if(!id.startsWith('P-MC-'))c.visible=()=>false;
});
window.addEventListener('click',function(e){
  const a=e.target.closest('a[href]'); if(!a)return;
  const h=a.getAttribute('href');
  if(h?.startsWith('#/')&&!/^#\\/console(?:[/?]|$)/.test(h)&&!/^#\\/project\\//.test(h)){
    e.preventDefault(); e.stopImmediatePropagation();
    CF.toast(CF.L('Open the full prototype to view this page.','请从完整原型打开该页面。'));
  }
},true);
"""
    output.write_text(html.replace(marker,setup+'\n'+marker),encoding='utf-8')
    print('Generated module review:',output.name)


if __name__=='__main__':
    main()
