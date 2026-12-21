import math,json,glob,numpy as np
from PIL import Image
from skimage import measure, morphology
from shapely.geometry import shape, Polygon
from shapely.ops import unary_union
z=12; X0,X1,Y0,Y1=703,712,1638,1645
im=Image.new('RGB',((X1-X0+1)*256,(Y1-Y0+1)*256))
for x in range(X0,X1+1):
  for y in range(Y0,Y1+1): im.paste(Image.open(f'tiles/{z}_{x}_{y}.png').convert('RGB'),((x-X0)*256,(y-Y0)*256))
a=np.array(im).astype(int)
water=(abs(a[...,0]-170)<6)&(abs(a[...,1]-211)<6)&(abs(a[...,2]-223)<6)
water=morphology.remove_small_objects(water,60)
land=morphology.remove_small_holes(morphology.remove_small_objects(~water,400),300)
land[0,:]=True; land[:,-1]=True
pad=np.pad(land,2,constant_values=False)
def px2ll(px,py):
    px-=2;py-=2;n=2**z; gx=X0+px/256; gy=Y0+py/256
    return gx/n*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*gy/n))))
polys=[Polygon([px2ll(x,y) for y,x in c]).buffer(0) for c in measure.find_contours(pad.astype(float),0.5) if len(c)>20]
from shapely.geometry import box
landpoly=unary_union([box(-118.3,33.80,-117.3,34.1)]+[p for p in polys if p.area>1e-5]).simplify(0.0003)
print('land',landpoly.area)
out={}
for f in sorted(glob.glob('bnd/*.json')):
    cid=f.split('/')[-1][:-5]
    g=shape(json.load(open(f))).buffer(0)
    c=g.intersection(landpoly).simplify(0.00025).buffer(0)
    if c.geom_type=='MultiPolygon': c=max(c.geoms,key=lambda p:p.area)
    out[cid]=c
    print(cid,round(g.area*1e4,1),round(c.area*1e4,1))
json.dump({k:[[round(x,5),round(y,5)] for x,y in v.exterior.coords] for k,v in out.items()},open('clipped.json','w'))

# ---- export for the site ----
from shapely.ops import polylabel
cj=json.load(open('county.json'))[0]['geojson']
county=shape(cj).buffer(0)
cl=county.intersection(landpoly).simplify(0.0003).buffer(0)
if cl.geom_type=='MultiPolygon': cl=max(cl.geoms,key=lambda p:p.area)
coast=cl.boundary.difference(county.boundary.buffer(0.004)).simplify(0.0012)
lines=[list(g.coords) for g in (coast.geoms if hasattr(coast,'geoms') else [coast]) if g.length>0.01]
def rings(p,tol=1.5e-4):
    p=p.simplify(tol).buffer(0)
    rs=[list(p.exterior.coords)]+[list(i.coords) for i in p.interiors if Polygon(i).area>2e-6]
    return [[[round(x,4),round(y,4)] for x,y in r] for r in rs]
shapes={'county':rings(cl),'coast':[[[round(x,4),round(y,4)] for x,y in l] for l in lines],'cities':{}}
for cid,c in out.items():
    full=shape(json.load(open(f'bnd/{cid}.json'))).buffer(0).intersection(landpoly).buffer(0)
    if full.geom_type=='MultiPolygon': full=max(full.geoms,key=lambda p:p.area)
    lp=polylabel(full,tolerance=0.0005)
    shapes['cities'][cid]={'rings':rings(full),'label':[round(lp.x,4),round(lp.y,4)]}
js='// Real city boundaries from OpenStreetMap (ODbL), clipped to the shoreline. Generated; see README.\nwindow.OC_SHAPES='+json.dumps(shapes,separators=(',',':'))+';\n'
open('/home/user/studious-disco-public/orange-county/shapes.js','w').write(js)
print(len(js),'bytes; coast lines',len(lines),'county pts',len(shapes['county'][0]))
