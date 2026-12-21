import math,json,os,subprocess,time,sys,numpy as np
from PIL import Image
from skimage import measure,morphology
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
name,lon0,lat0,lon1,lat1=sys.argv[1],*map(float,sys.argv[2:6]); z=15
def tx(lon): return (lon+180)/360*2**z
def ty(lat): return (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z
X0,X1,Y0,Y1=int(tx(lon0)),int(tx(lon1)),int(ty(lat1)),int(ty(lat0))
os.makedirs('t15',exist_ok=True)
for x in range(X0,X1+1):
  for y in range(Y0,Y1+1):
    f=f't15/{z}_{x}_{y}.png'
    if not os.path.exists(f) or os.path.getsize(f)<300:
        subprocess.run(['curl','-s','-m','30','-A','oc-map-prototype/0.1','-o',f,f'https://tile.openstreetmap.org/{z}/{x}/{y}.png']); time.sleep(0.6)
im=Image.new('RGB',((X1-X0+1)*256,(Y1-Y0+1)*256))
for x in range(X0,X1+1):
  for y in range(Y0,Y1+1): im.paste(Image.open(f't15/{z}_{x}_{y}.png').convert('RGB'),((x-X0)*256,(y-Y0)*256))
a=np.array(im).astype(int)
water=(abs(a[...,0]-170)<7)&(abs(a[...,1]-211)<7)&(abs(a[...,2]-223)<7)
water=morphology.binary_closing(water,morphology.disk(1))
water=morphology.remove_small_objects(water,30); water=morphology.remove_small_holes(water,25)
pad=np.pad(water,2,constant_values=False)
def ll(px,py):
    px-=2;py-=2;n=2**z; gx=X0+px/256; gy=Y0+py/256
    return gx/n*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*gy/n))))
polys=[]
for c in measure.find_contours(pad.astype(float),0.5):
    if len(c)<12: continue
    p=Polygon([ll(x,y) for y,x in c]).buffer(0)
    if p.area>2e-8: polys.append(p)
print(len(polys))
# polygons are rings of water AND holes; combine with evenodd via symmetric difference ordering by area
polys.sort(key=lambda p:-p.area)
res=None
for p in polys:
    res=p if res is None else res.symmetric_difference(p)
clip=box(lon0,lat0,lon1,lat1)
res=res.intersection(clip).simplify(0.00003)
geoms=list(res.geoms) if hasattr(res,'geoms') else [res]
out=[]
for g in geoms:
    if g.geom_type!='Polygon' or g.area<1e-8: continue
    rs=[[ [round(x,5),round(y,5)] for x,y in g.exterior.coords]]+[[[round(x,5),round(y,5)] for x,y in i.coords] for i in g.interiors if Polygon(i).area>1e-8]
    out.append(rs)
json.dump(out,open(f'water_{name}.json','w'),separators=(',',':'))
print(name,len(out),os.path.getsize(f'water_{name}.json')//1024,'KB')
