import json,re
from shapely.geometry import shape,Polygon,MultiPolygon
from shapely.ops import polylabel
p='/home/user/studious-disco-public/orange-county/shapes.js'
txt=open(p).read(); i=txt.index('window.OC_SHAPES=')+len('window.OC_SHAPES=')
S=json.loads(txt[i:].rstrip().rstrip(';'))
irv=Polygon(S['cities']['irvine']['rings'][0],S['cities']['irvine']['rings'][1:]).buffer(0)
V=json.load(open('nom/villages.json'))
use=['Woodbridge','Northwood','Turtle Rock','University Park','Westpark','Walnut','Oak Creek','Quail Hill','Orchard Hills','Portola Springs','Stonegate','Cypress Village','Rancho San Joaquin','Woodbury','Northpark','Shady Canyon','Turtle Ridge','Eastwood','Irvine Business Complex','Laguna Altura','Los Olivos','El Camino Real','Irvine Spectrum','Altair','Lambert Ranch']
out=[]
for n in use:
    cands=[x for x in V[n] if x['gj']['type'] in('Polygon','MultiPolygon') and x['name']==n and x['cat'] in('boundary','place')]
    if not cands: print('skip',n); continue
    g=shape(cands[0]['gj']).buffer(0)
    if g.area<=0: continue
    inter=g.intersection(irv)
    frac=inter.area/g.area
    if frac<0.5: print('outside',n,round(frac,2)); continue
    if inter.geom_type=='MultiPolygon': inter=max(inter.geoms,key=lambda a:a.area)
    if inter.geom_type!='Polygon': continue
    inter=inter.simplify(0.00015)
    lp=polylabel(inter,tolerance=0.0004)
    out.append({'id':re.sub(r'[^a-z]+','-',n.lower()).strip('-'),'name':n,'rings':[[[round(a,4),round(b,4)] for a,b in inter.exterior.coords]],'label':[round(lp.x,4),round(lp.y,4)],'area':inter.area})
    print(n,round(frac,2),round(inter.area*1e4,1))
out.sort(key=lambda v:-v['area'])
for v in out: v.pop('area')
S['villages']=out
open(p,'w').write('// Generated from OpenStreetMap data (ODbL): city boundaries, parks, highways and Irvine villages.\nwindow.OC_SHAPES='+json.dumps(S,separators=(',',':'))+';\n')
print(len(out))
