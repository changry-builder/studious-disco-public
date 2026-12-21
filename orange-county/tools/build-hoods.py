# Adds per-city neighborhoods (OSM via Nominatim, ODbL) to shapes.js; Irvine's villages move under hoods.irvine
import json,re,sys
from shapely.geometry import shape,Polygon
from shapely.ops import polylabel
root=sys.argv[1]; src=sys.argv[2]
p=root+'/shapes.js'
txt=open(p).read(); i=txt.index('window.OC_SHAPES=')+len('window.OC_SHAPES=')
S=json.loads(txt[i:].rstrip().rstrip(';'))
H=json.load(open(src))
use={'newport-beach':['Balboa Peninsula','Balboa Island','Newport Coast','Lido Isle','Newport Heights','Newport Center'],
'santa-ana':['French Park','Lacy'],'costa-mesa':['Mesa Verde'],'dana-point':['Monarch Beach','Capistrano Beach'],
'lake-forest':['Foothill Ranch','Portola Hills','Baker Ranch'],'brea':['Olinda'],'anaheim':['Platinum Triangle'],'san-clemente':['Talega']}
nice={'Platinum Triangle':'Platinum Triangle'}
hoods=S.get('hoods',{})
if 'villages' in S: hoods['irvine']=S.pop('villages')
for cid,names in use.items():
    c=S['cities'][cid]; city=Polygon(c['rings'][0],c['rings'][1:]).buffer(0); out=[]
    for n in names:
        cs=[x for x in H.get(cid,[]) if x['q']==n and x['gj']['type'] in('Polygon','MultiPolygon')]
        if not cs: print('skip',n); continue
        g=shape(cs[0]['gj']).buffer(0); inter=g.intersection(city)
        if g.area<=0 or inter.area/g.area<0.4: print('outside',n); continue
        if inter.geom_type!='Polygon':
            polys=[a for a in getattr(inter,'geoms',[]) if a.geom_type=='Polygon']
            if not polys: continue
            inter=max(polys,key=lambda a:a.area)
        inter=inter.simplify(0.00012); lp=polylabel(inter,tolerance=0.0004)
        out.append({'id':re.sub(r'[^a-z]+','-',n.lower()).strip('-'),'name':n,'rings':[[[round(a,4),round(b,4)] for a,b in inter.exterior.coords]],'label':[round(lp.x,4),round(lp.y,4)]})
        print(cid,n,round(inter.area*1e4,2))
    hoods[cid]=out
S['hoods']=hoods
open(p,'w').write('// Generated from OpenStreetMap data (ODbL): city boundaries, parks, highways and neighborhoods.\nwindow.OC_SHAPES='+json.dumps(S,separators=(',',':'))+';\n')
