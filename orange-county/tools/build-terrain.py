import math,sys,os,subprocess,json,numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
from concurrent.futures import ThreadPoolExecutor
name,lon0,lat0,lon1,lat1,z,W=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]),int(sys.argv[6]),int(sys.argv[7])
def mx(lon): return (lon+180)/360*2**z
def my(lat): return (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z
x0,x1=int(mx(lon0)),int(mx(lon1)); y0,y1=int(my(lat1)),int(my(lat0))
tiles={}
def get(t):
    x,y=t; f=f'dem/{z}_{x}_{y}.png'
    if not os.path.exists(f) or os.path.getsize(f)<500:
        for i in range(4):
            subprocess.run(['curl','-s','-m','40','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'])
            if os.path.getsize(f)>500: break
    return t,np.array(Image.open(f).convert('RGB'),dtype=np.float64)
with ThreadPoolExecutor(6) as ex:
    for t,a in ex.map(get,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]): tiles[t]=a
H=(y1-y0+1)*256; Wd=(x1-x0+1)*256
E=np.zeros((H,Wd))
for (x,y),a in tiles.items():
    E[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
# output grid in our projection (lon linear, lat linear)
COS=math.cos(math.radians(33.7)); K=1500
wu=(lon1-lon0)*COS*K; hu=(lat1-lat0)*K; Hh=int(W*hu/wu)
lons=np.linspace(lon0,lon1,W); lats=np.linspace(lat1,lat0,Hh)
px=np.array([(mx(l)-x0)*256 for l in lons]); py=np.array([(my(l)-y0)*256 for l in lats])
XX,YY=np.meshgrid(px,py)
El=map_coordinates(E,[YY,XX],order=1)
El=gaussian_filter(El,1.2)
# hillshade: pixel size in metres
dx=(lon1-lon0)*111320*math.cos(math.radians(33.7))/W; dy=(lat1-lat0)*110574/Hh
gy,gx=np.gradient(El,dy,dx)
ze=float(sys.argv[8]) if len(sys.argv)>8 else 2.0
slope=np.arctan(ze*np.hypot(gx,gy)); aspect=np.arctan2(-gx,gy)  # gy: d/d(row) increases southward
az=math.radians(315); alt=math.radians(40)
# row index grows south, so flip gy sign for northing
gyn=-gy
aspect=np.arctan2(gx,gyn)
hs=np.sin(alt)*np.cos(slope)+np.cos(alt)*np.sin(slope)*np.cos(az-aspect+math.pi)
hs=np.clip(hs,0,1)
np.save(f'{name}_elev.npy',El.astype(np.float32))
t=(hs-0.62)*2.2           # relative to flat
a=np.clip(np.abs(t),0,1)*0.55
rgba=np.zeros((Hh,W,4),dtype=np.uint8)
dark=t<0
rgba[...,0]=np.where(dark,30,255); rgba[...,1]=np.where(dark,25,250); rgba[...,2]=np.where(dark,50,235)
rgba[...,3]=(a*255).astype(np.uint8)
Image.fromarray(rgba,'RGBA').save(f'{name}_hill.png',optimize=True)
meta=dict(lon0=lon0,lat0=lat0,lon1=lon1,lat1=lat1,W=W,H=Hh,x=(lon0-(-118.14))*COS*K,y=(33.97-lat1)*K,w=wu,h=hu)
json.dump(meta,open(f'{name}_meta.json','w')); print(meta, El.min(),El.max())
