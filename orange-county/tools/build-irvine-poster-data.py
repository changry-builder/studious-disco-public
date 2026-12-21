import json,glob,re,os
j=json.load(open('ovp/streets.json'))
def short(n):
    n=re.sub(r'^(East|West|North|South) ','',n)
    n=n.replace('Boulevard','Blvd').replace('Parkway','Pkwy').replace('Avenue','Ave').replace('Drive','Dr').replace('Road','Rd').replace('Street','St')
    return n
x0,x1,y0,y1=-117.90,-117.62,33.57,33.80
by={}
for e in j['elements']:
    t=e['tags']; g=[[round(p['lon'],5),round(p['lat'],5)] for p in e.get('geometry',[])]
    if len(g)<2: continue
    if not any(x0<=a<=x1 and y0<=b<=y1 for a,b in g): continue
    k=short(t['name']); d=by.setdefault(k,{'name':k,'hw':t['highway'],'lines':[]}); d['lines'].append(g)
    if t['highway']=='primary': d['hw']='primary'
streets=[v for v in by.values() if v['name'] not in('Pacific Coast Hwy',)]
out={'streets':streets}
ct=json.load(open('contours.json')); out['contours']=ct
# trails / schools / water if fetched
tr={}
for f in sorted(glob.glob('ovp/trails_*.json')):
    for e in json.load(open(f))['elements']:
        g=[[round(p['lon'],5),round(p['lat'],5)] for p in e.get('geometry',[])]
        if len(g)<2: continue
        tr.setdefault(e['tags']['name'],[]).append(g)
if tr: out['trails']=[{'name':k,'lines':v} for k,v in tr.items()]
sc=[];seen=set()
for f in sorted(glob.glob('ovp/schools_*.json')):
    for e in json.load(open(f))['elements']:
        t=e['tags']; c=e.get('center') or e; n=t['name']
        if n in seen: continue
        low=n.lower()
        kind='college' if t.get('amenity') in('college','university') else ('high' if 'high' in low else None)
        if not kind: continue
        seen.add(n); sc.append({'name':n.replace(' High School',' High').replace('University of California, Irvine','UC Irvine'),'kind':kind,'ll':[round(c['lon'],5),round(c['lat'],5)]})
if not sc:
    sc=[{'name':n,'kind':k,'ll':[lo,la]} for n,k,la,lo in [('Irvine High','high',33.7036,-117.7807),('University High','high',33.6528,-117.8236),('Woodbridge High','high',33.679,-117.8069),('Northwood High','high',33.7324,-117.7511),('Portola High','high',33.6729,-117.7129),('Beckman High','high',33.7173,-117.7816),('Irvine Valley College','college',33.6746,-117.7791),('Concordia University','college',33.6539,-117.8109),('Tustin High','high',33.7376,-117.8172),('Foothill High','high',33.7672,-117.7987)]]
if sc: out['schools']=sc
w=[]
for f in ['ovp/water_poly.json']:
    if os.path.exists(f):
        for e in json.load(open(f))['elements']:
            if e['type']=='way' and e.get('geometry') and len(e['geometry'])>3: w.append([[round(p['lon'],5),round(p['lat'],5)] for p in e['geometry']])
if w: out['water']=w
open('/home/user/studious-disco-public/orange-county/irvine-data.js','w').write('// Irvine poster data: OpenStreetMap (ODbL) streets/trails/schools, contours derived from AWS terrain tiles\nwindow.OC_IRV='+json.dumps(out,separators=(',',':'))+';\n')
print({k:len(v) for k,v in out.items()}, os.path.getsize('/home/user/studious-disco-public/orange-county/irvine-data.js')//1024,'KB')
