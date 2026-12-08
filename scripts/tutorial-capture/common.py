import json, time
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
def cookie():
    for l in open('/tmp/cj'):
        if 'sd_acct' in l:
            p=l.strip().split('\t'); return p[-1]
now=int(time.time()*1000); H=3600*1000; D=24*H
ORD=[
 dict(id='o1',at=now-2*H,amount=69.9,title='Garrafa Térmica Inox 1L',qty=1,cost=34.9,fee=8.4,picture='/shots/products/bottle.jpg',status='paid',ship={'cidade':'Curitiba','estado':'PR'},track=None),
 dict(id='o2',at=now-5*H,amount=94.9,title='Fone de Ouvido Bluetooth Sem Fio',qty=1,cost=52,fee=11.4,picture='/shots/products/headphones.jpg',status='forwarded',supplier_tracking='BR123456789BR',ship={'cidade':'São Paulo','estado':'SP'},track={'ml_status':'handling','code':'BR123456789BR','history':[{'status':'pending','at':now-5*H},{'status':'handling','at':now-3*H}]}),
 dict(id='o3',at=now-1*D-3*H,amount=219.9,title='Câmera de Ação 4K à Prova d\'Água',qty=1,cost=119,fee=26.4,picture='/shots/products/camera.jpg',status='forwarded',supplier_tracking='BR987654321BR',ship={'cidade':'Belo Horizonte','estado':'MG'},track={'ml_status':'shipped','code':'BR987654321BR','eta':now+2*D,'history':[{'status':'pending','at':now-D-3*H},{'status':'handling','at':now-D},{'status':'shipped','at':now-10*H}]}),
 dict(id='o4',at=now-2*D,amount=69.9,title='Garrafa Térmica Inox 1L',qty=2,cost=34.9,fee=8.4,picture='/shots/products/bottle.jpg',status='delivered',supplier_tracking='BR555',ship={'cidade':'Recife','estado':'PE'},track={'ml_status':'delivered','code':'BR555','history':[]}),
 dict(id='o5',at=now-3*D,amount=94.9,title='Fone de Ouvido Bluetooth Sem Fio',qty=1,cost=52,fee=11.4,picture='/shots/products/headphones.jpg',status='delivered',supplier_tracking='BR556',ship={'cidade':'Porto Alegre','estado':'RS'},track={'ml_status':'delivered','code':'BR556','history':[]}),
 dict(id='o6',at=now-4*D,amount=219.9,title='Câmera de Ação 4K à Prova d\'Água',qty=1,cost=119,fee=26.4,picture='/shots/products/camera.jpg',status='delivered',supplier_tracking='BR557',ship={'cidade':'Salvador','estado':'BA'},track={'ml_status':'delivered','code':'BR557','history':[]}),
 dict(id='o7',at=now-5*D,amount=69.9,title='Garrafa Térmica Inox 1L',qty=1,cost=34.9,fee=8.4,picture='/shots/products/bottle.jpg',status='delivered',supplier_tracking='BR558',ship={'cidade':'Curitiba','estado':'PR'},track={'ml_status':'delivered','code':'BR558','history':[]}),
]
QS=[dict(id='q1',text='Tem em outras cores?',item_id='MLB900',item={'title':'Garrafa Térmica Inox 1L','thumbnail':'/shots/products/bottle.jpg'},date_created=now-20*60*1000),
    dict(id='q2',text='Qual o prazo de entrega para Curitiba?',item_id='MLB900',item={'title':'Garrafa Térmica Inox 1L','thumbnail':'/shots/products/bottle.jpg'},date_created=now-95*60*1000),
    dict(id='q3',text='A garrafa mantém gelado por quanto tempo?',item_id='MLB900',item={'title':'Garrafa Térmica Inox 1L','thumbnail':'/shots/products/bottle.jpg'},date_created=now-4*H)]
RV=[dict(product='Garrafa Térmica Inox 1L',stars=5,text='Chegou rápido e bem embalada. Mantém gelada o dia todo!'),dict(product='Fone de Ouvido Bluetooth Sem Fio',stars=5,text='Som ótimo e a bateria dura bastante.'),dict(product='Câmera de Ação 4K à Prova d\'Água',stars=4,text='Boa qualidade de imagem, veio com todos os acessórios.')]
SUPL=[dict(seller_id=str(100+i),nickname=n,level=l,positive=pz,score=sc,completed=sc*40) for i,(n,l,pz,sc) in enumerate([('FORNECEDOR CASA PLUS','platinum',.985,92),('MEGA UTILIDADES','gold',.97,81),('TOP IMPORTS BR','gold',.96,76)],1)]
ITEMS=[dict(id='MLB%d'%i,title=t,price=p,thumbnail='/shots/products/'+im+'.jpg',sold_quantity=sq,permalink='https://produto.mercadolivre.com.br/MLB-'+str(i),seller={'id':100+(i%3)+1}) for i,(t,p,im,sq) in enumerate([('Garrafa Térmica Inox 1L',34.9,'bottle',1200),('Fone de Ouvido Bluetooth Sem Fio',52,'headphones',860),('Câmera de Ação 4K à Prova d\'Água',119,'camera',430),('Garrafa Térmica 500ml Tampa Rosca',27.9,'bottle',980),('Fone Bluetooth Esportivo',44.9,'headphones',720),('Câmera Esportiva Full HD',89,'camera',310)],1)]
def install(ctx):
    ctx.add_cookies([{'name':'sd_acct','value':cookie(),'url':'http://localhost:8787'}])
    def mock(route):
        u=route.request.url; p=u.split('localhost:8787')[1].split('?')[0]
        d=None
        if p=='/api/orders': d={'items':ORD}
        elif p=='/api/questions': d={'items':QS}
        elif p=='/api/reviews': d={'items':RV}
        elif p=='/api/suppliers': d={'items':ITEMS,'suppliers':SUPL}
        elif p=='/api/questions/draft': d={'reply':'Olá! Temos nas cores preto e branco. Posso ajudar em algo mais?','source':'ai'}
        elif p=='/api/questions/answer': d={'ok':True}
        elif p=='/api/publish': d={'ok':True,'item_id':'MLB900'}
        elif p=='/api/dashboard': d={'connected':True}
        elif p=='/api/orders/nearest': d={'items':[],'suggestions':[]}
        if d is None: return route.continue_()
        route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
    ctx.route('**/api/**',mock)
