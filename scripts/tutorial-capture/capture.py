import sys, json, io, os; sys.path.insert(0,'/tmp/cap')
from common import *
from PIL import Image
from playwright.sync_api import sync_playwright
OUT='/home/claude/stark-dropship/public/painel/tut'; os.makedirs(OUT,exist_ok=True)
def L(sel): return sel
def clk(pg,sel,n=0):
    pg.locator(sel).nth(n).click(timeout=4000)
def search(pg,q='garrafa térmica'):
    pg.locator('input[name=q]').first.fill(q); pg.keyboard.press('Enter'); pg.wait_for_timeout(1600)
# (lesson, step, hash, pre, target, do)
S=[
 ('inicio',0,'inicio',None,'.sd-k >> nth=0',None),
 ('inicio',1,'inicio',None,'#dpb',lambda pg:(clk(pg,'#dpb'),pg.wait_for_timeout(500),clk(pg,'#dpp [data-k="7d"]'))),
 ('inicio',2,'inicio',None,'.sd-list a >> nth=1',lambda pg:clk(pg,'.sd-list a',1)),
 ('fornecedores',0,'fornecedores',None,'input[name=q] >> nth=0',lambda pg:search(pg)),
 ('fornecedores',1,'fornecedores',lambda pg:search(pg),'#fbtn',lambda pg:clk(pg,'#fbtn')),
 ('fornecedores',2,'fornecedores',lambda pg:search(pg),'.pm-calc >> nth=1',None),
 ('fornecedores',3,'fornecedores',lambda pg:search(pg),'[data-import] >> nth=1',lambda pg:clk(pg,'[data-import]',1)),
 ('produtos',0,'produtos',None,'.mp-r2 >> nth=0',None),
 ('produtos',1,'produtos',None,'.mp-ib >> nth=1',lambda pg:clk(pg,'.mp-ib',1)),
 ('produtos',2,'produtos',None,'button.btn:has-text("Publicar") >> nth=0',lambda pg:clk(pg,'button.btn:has-text("Publicar")',0)),
 ('monitor',0,'monitor',None,'button.btn:has-text("Consultar agora") >> nth=0',None),
 ('monitor',1,'monitor',None,'label.m >> nth=0',lambda pg:clk(pg,'label.m',0)),
 ('monitor',2,'monitor',None,'button.btn:has-text("Consultar agora") >> nth=0',lambda pg:clk(pg,'button.btn:has-text("Consultar agora")',0)),
 ('pedidos',0,'pedidos',None,'.rs-sum',None),
 ('pedidos',1,'pedidos',None,'summary >> nth=0',lambda pg:clk(pg,'summary',0)),
 ('pedidos',2,'pedidos',None,'button.btn:has-text("Comprar do fornecedor") >> nth=0',None),
 ('atendimento',0,'atendimento',None,'.at-q >> nth=0',None),
 ('atendimento',1,'atendimento',None,'.at-c textarea >> nth=0',None),
 ('atendimento',2,'atendimento',None,'button.btn:has-text("Enviar resposta") >> nth=0',lambda pg:clk(pg,'button.btn:has-text("Enviar resposta")',0)),
 ('avaliacoes',0,'avaliacoes',None,'.lc >> nth=0',None),
 ('avaliacoes',1,'avaliacoes',None,'.lc >> nth=1',None),
 ('meus',0,'meus',None,'#sp-new',lambda pg:clk(pg,'#sp-new')),
 ('meus',1,'meus',None,'button:has-text("Descobrir") >> nth=0',lambda pg:clk(pg,'button:has-text("Descobrir")',0)),
 ('meus',2,'meus',lambda pg:clk(pg,'button:has-text("Descobrir")',0),'input[placeholder*="nicho"] >> nth=0',None),
 ('integracoes',0,'integracoes',None,'.ip-row >> nth=0',None),
 ('integracoes',1,'integracoes',None,'.ip-row >> nth=0',lambda pg:clk(pg,'.ip-row',0)),
 ('integracoes',2,'integracoes',None,'.ip-fc >> nth=0',None),
 ('indique',0,'indique',None,'#igc',lambda pg:clk(pg,'#igc')),
 ('indique',1,'indique',None,'a.ix-b >> nth=0',None),
 ('indique',2,'indique',None,'#igw',None),
 ('planos',0,'planos',None,'button:has-text("Anual") >> nth=0',lambda pg:clk(pg,'button:has-text("Anual")',0)),
 ('planos',1,'planos',None,'button.btn:has-text("Seu plano atual") >> nth=0',None),
 ('conta',0,'conta',None,'button.btn:has-text("Editar") >> nth=0',None),
 ('conta',1,'conta',None,'button.btn:has-text("Alterar senha") >> nth=0',None),
]
HIDE="#wa,.wa-fab,#toast:not(.on){display:none!important}"
man={}
def shot(pg,path,vw,vh):
    png=pg.screenshot(); im=Image.open(io.BytesIO(png)).convert('RGB'); im.save(path,'WEBP',quality=80,method=6)
with sync_playwright() as p:
    b=p.chromium.launch()
    for mode,(vw,vh) in [('d',(1280,720)),('m',(390,560))]:
        ctx=b.new_context(viewport={'width':vw,'height':vh},user_agent=UA,device_scale_factor=1,has_touch=(mode=='m'),is_mobile=(mode=='m')); install(ctx)
        ctx.add_init_script("localStorage.setItem('stark-th',JSON.stringify({mode:'light'}));localStorage.setItem('stark-tour-v1:demo@stark.test','1');localStorage.setItem('stark-sc','0');")
        for (les,i,h,pre,tg,do) in S:
            if os.environ.get('ONLY') and les not in os.environ['ONLY'].split(','): continue
            pg=ctx.new_page(); pg.add_style_tag(content=HIDE) if False else None
            pg.goto('http://localhost:8787/painel/#'+h); pg.wait_for_timeout(1800)
            pg.add_style_tag(content=HIDE)
            try:
                if pre: pre(pg); pg.wait_for_timeout(1500)
                pg.wait_for_timeout(400)
                el=pg.locator(tg).first
                
                try: el.scroll_into_view_if_needed(timeout=2000)
                except Exception: pass
                pg.wait_for_timeout(300)
                bb=el.bounding_box()
                key=f'{les}-{i}-{mode}'
                shot(pg,f'{OUT}/{key}.webp',vw,vh)
                ent={'rect':[round(bb['x']/vw*100,2),round(bb['y']/vh*100,2),round(bb['width']/vw*100,2),round(bb['height']/vh*100,2)]} if bb else {}
                if do:
                    do(pg); pg.wait_for_timeout(1500)
                    shot(pg,f'{OUT}/{key}a.webp',vw,vh); ent['after']=True
                man.setdefault(les,{}).setdefault(str(i),{})[mode]=ent
                print('ok',key,ent.get('rect'),ent.get('after'))
            except Exception as e:
                print('FAIL',les,i,mode,str(e)[:120])
            pg.close()
        ctx.close()
    mp=f'{OUT}/manifest.json'
    old=json.load(open(mp)) if os.path.exists(mp) else {}
    for k,v in man.items(): old[k]=v
    json.dump(old,open(mp,'w'),separators=(',',':'))
