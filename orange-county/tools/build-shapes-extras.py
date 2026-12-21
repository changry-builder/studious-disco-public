exec(open('land.py').read())
from shapely.geometry import LineString, MultiLineString, shape as shp, Point
from shapely.ops import linemerge, polylabel
# ---------- highways ----------
hw=json.load(open('hw.json'))['elements']
by={}
for w in hw:
    ref=w['tags'].get('ref','').replace('CA ','SR-').replace('I ','I-')
    by.setdefault(ref,[]).append(LineString([(p['lon'],p['lat']) for p in w['geometry']]))
cbuf=cl.buffer(0.004)
highways={}
for ref,ls in by.items():
    m=linemerge(ls).intersection(cbuf)
    parts=list(m.geoms) if hasattr(m,'geoms') else [m]
    parts=[p.simplify(0.0004) for p in parts if p.geom_type=='LineString' and p.length>0.01]
    if parts: highways[ref]=[[[round(x,4),round(y,4)] for x,y in p.coords] for p in parts]
print({k:len(v) for k,v in highways.items()})
shapes['highways']=highways
# ---------- parks ----------
P=json.load(open('nom/parks.json'))
keep={'Cleveland National Forest':('forest',1),'Chino Hills State Park':('state park',1),'Crystal Cove State Park':('state park',1),'Irvine Regional Park':('regional park',1),'Peters Canyon Regional Park':('regional park',1),'Laguna Coast Wilderness Park':('wilderness park',1),'Aliso and Wood Canyons Wilderness Park':('wilderness park',1),'Caspers Wilderness Park':('wilderness park',1),"O'Neill Regional Park":('regional park',1),'Santiago Oaks Regional Park':('regional park',0),'Mason Regional Park':('regional park',0),'Craig Regional Park':('regional park',0),'Yorba Regional Park':('regional park',0),'Bolsa Chica Ecological Reserve':('ecological reserve',1),'Huntington Central Park':('city park',0),'Doheny State Beach':('state beach',0),'San Clemente State Beach':('state beach',0),'Mile Square Park':('regional park',1),'Whiting Ranch Wilderness Park':('wilderness park',0),'Talbert Regional Park':('regional park',0),'Carbon Canyon Regional Park':('regional park',0),'Orange County Great Park':('regional park',1),'Laguna Niguel Regional Park':('regional park',0),'Fullerton Arboretum':('botanic garden',0),'Rossmoor Park':('city park',0)}
import re
parks=[]
for key,(kind,major) in keep.items():
    if key not in P: continue
    g=shp(P[key]['geojson']).buffer(0).intersection(cl)
    if g.is_empty: continue
    if g.geom_type=='MultiPolygon': 
        gs=[x for x in g.geoms if x.area>2e-6]
    else: gs=[g]
    if not gs: continue
    big=max(gs,key=lambda p:p.area)
    lab=polylabel(big,tolerance=0.0005)
    rings=[]
    for x in gs:
        x=x.simplify(0.0002)
        if x.is_empty or x.geom_type!='Polygon': continue
        rings.append([[round(a,4),round(b,4)] for a,b in x.exterior.coords])
    pid=re.sub(r'[^a-z]+','-',P[key]['name'].lower()).strip('-')
    parks.append({'id':pid,'name':P[key]['name'].replace('Ronald W. ',''),'kind':kind,'major':major,'rings':rings,'label':[round(lab.x,4),round(lab.y,4)]})
    print(pid,kind,len(rings),round(sum(Polygon(r).area for r in rings)*1e4,1))
shapes['parks']=parks
js='// Generated from OpenStreetMap data (ODbL): city boundaries, parks and highways.\nwindow.OC_SHAPES='+json.dumps(shapes,separators=(',',':'))+';\n'
open('/home/user/studious-disco-public/orange-county/shapes.js','w').write(js); print(len(js))
# ---------- places for libraries & malls ----------
cityPoly={cid:Polygon(s['rings'][0]) for cid,s in shapes['cities'].items()}
def city_of(lon,lat):
    pt=Point(lon,lat)
    for cid,pl in cityPoly.items():
        if pl.contains(pt): return cid
    return min(cityPoly,key=lambda c:cityPoly[c].distance(pt))
L=json.load(open('nom/libs.json'))
pick={'brea':'Brea Library','la-habra':'La Habra Branch Library','fullerton':'Fullerton Public Library','placentia':'Placentia Library','yorba-linda':'Yorba Linda Public Library','buena-park':'Buena Park Library District','la-palma':'La Palma Branch Library','villa-park':'Villa Park Public Library','santa-ana':'Santa Ana Public Library','tustin':'Tustin Library','garden-grove':'Garden Grove Regional Library','stanton':'Stanton Branch Orange County Public Library','irvine':'Heritage Park Regional Library','cypress':'Cypress Branch Library','los-alamitos':'Los Alamitos-Rossmoor Branch Orange County Public Library','seal-beach':'Mary Wilson Branch Orange County Public Library','westminster':'Westminster Branch Orange County Public Library','fountain-valley':'Fountain Valley Branch Library','huntington-beach':'Central Library','costa-mesa':'Costa Mesa Donald Dungan Library','newport-beach':'Newport Beach Public Library','lake-forest':'El Toro Branch Library','aliso-viejo':'Aliso Viejo Library','laguna-hills':'Laguna Hills Technology Library','laguna-woods':'Laguna Woods Branch Library','rancho-santa-margarita':'Rancho Santa Margarita Library','laguna-beach':'Laguna Beach Branch Library','laguna-niguel':'Laguna Niguel Branch Library','dana-point':'Dana Point Branch Library','san-juan-capistrano':'San Juan Capistrano Branch Orange County Public Library','san-clemente':'San Clemente Branch Orange County Public Library'}
libs=[]
for cid,n in pick.items():
    x=next(v for v in L[cid] if v['name']==n); libs.append((x['name'],x['lon'],x['lat']))
libs+= [('Anaheim Public Library',-117.9193,33.8315),('Orange Public Library',-117.8497,33.7883),('Mission Viejo Library',-117.6591,33.5963)]
tier2={'Santa Ana Public Library','Fullerton Public Library','Garden Grove Regional Library','Central Library','Heritage Park Regional Library','Anaheim Public Library','Newport Beach Public Library'}
def short(n):
    n=n.replace(' Orange County Public Library','').replace(' Branch Library',' Library').replace(' Branch','')
    return 'Huntington Beach Central Library' if n=='Central Library' else n
out=[]
for n,lon,lat in libs:
    c=city_of(lon,lat); sn=short(n)
    out.append((re.sub(r'[^a-z]+','-',('lib-'+sn).lower()).strip('-'),sn,c,lon,lat,2 if n in tier2 else 3,'book','library'))
M=json.load(open('nom/malls.json'))
malls=[('The Outlets at Orange',-117.8923,33.7828,2),('Brea Mall',-117.887,33.9157,2),('MainPlace Mall',-117.8699,33.7758,2),('Bella Terra',-117.9946,33.7326,2),('The Shops at Mission Viejo',-117.6691,33.5581,2),('Westminster Mall',-118.0119,33.7471,2),('Anaheim GardenWalk',-117.9124,33.8059,2),('Triangle Square',-117.9184,33.6422,3),('The District at Tustin Legacy',-117.8265,33.6976,2),('Laguna Hills Mall',-117.7066,33.6106,3),('Anaheim Plaza',-117.9394,33.8381,3),('Lake Forest Town Center',-117.7115,33.634,3)]
for n,lon,lat,t in malls:
    c=city_of(lon,lat)
    out.append((re.sub(r'[^a-z]+','-',n.lower()).strip('-'),n,c,lon,lat,t,'bag','mall'))
for o in out: print(o)
json.dump(out,open('extras.json','w'))
