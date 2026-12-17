"""Build the six Platform models in Blender 4.3+. Run blender -b -t 2 -P studies.py -- 0 2"""
import bpy as B, sys, math, random, os
from math import sin, cos, pi, radians, sqrt
from mathutils import Vector, Matrix
from pathlib import Path
dest=Path(__file__).resolve().parent
scene=B.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.getenv('SAMPLES',18))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=3
scene.render.resolution_x=1440
scene.render.resolution_y=920
scene.render.resolution_percentage=int(os.getenv('SIZE',100))
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.18,.244,.33,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.65
def mat(n,color,metal=.65,rough=.32,emit=0):
 m=B.data.materials.new(n);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF').inputs
 p['Base Color'].default_value=(*color,1)
 p['Metallic'].default_value=metal;p['Roughness'].default_value=rough
 if emit:p['Emission Color'].default_value=(*color,1);p['Emission Strength'].default_value=emit
 return m
metal=mat('Titanium',(.29,.345,.41),.88,.23)
steel=mat('Alloy',(.625,.695,.79),.93,.21)
edge=mat('Brushed',(.39,.46,.57),.77,.34)
graphite=mat('Graphite',(.062,.082,.116),.77,.29)
body=mat('Anodised',(.028,.037,.056),.62,.32)
pcb=mat('Solder mask',(.018,.065,.085),.45,.34)
black=mat('Ceramic',(.014,.017,.023),.34,.37)
void=mat('Recess',(.001,.002,.005),.16,.65)
silicon=mat('Silicon',(.032,.043,.095),.78,.17)
gold=mat('Gold',(.96,.5,.125),.88,.265)
copper=mat('Copper',(.76,.219,.055),.89,.27)
amber=mat('Hot rail',(1,.166,.012),.47,.28,3)
hot=mat('LED',(1,.394,.061),.27,.22,7)
red=mat('Red indicator',(1,.018,.04),.45,.31,2)
white=mat('Silk screen',(.82,.835,.88),.32,.35)
trace=mat('Trace',(.16,.235,.254),.7,.33)
die=mat('Die',(.089,.121,.18),.77,.23)
def mesh(v,f,m,b=0):
 a,faces=chunks.setdefault((m,b),([],[]));n=len(a)
 a.extend(v);faces.extend([tuple(n+i for i in p) for p in f])
def extrude(coords,z,h,m,b=0,front=False):
 n=len(coords)
 v=[(x,y,z+k) if not front else (x,-z-k,y) for k in [-h/2,h/2] for x,y in coords]
 f=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh(v,f,m,b)
def box(x,y,z,w,d,h,m,b=0,clip=0):
 a=x-w/2;c=x+w/2;l=y-d/2;t=y+d/2;k=clip
 coords=[(a,l),(c,l),(c,t),(a,t)] if k==0 else [(a+k,l),(c-k,l),(c,l+k),(c,t-k),(c-k,t),(a+k,t),(a,t-k),(a,l+k)]
 extrude(coords,z,h,m,b)
def cyl(x,y,z,r,h,m,b=0,axis='z',n=32):
 v=[]
 for q in [-h/2,h/2]:
  for i in range(n):
   a=r*cos(i*2*pi/n);s=r*sin(i*2*pi/n)
   v.append((x+a,y+s,z+q) if axis=='z' else (x+a,y-q,z+s) if axis=='y' else (x+q,y+a,z+s))
 mesh(v,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m,b)
def label(txt,x,y,z,size,m=white,front=False):
 data=B.data.curves.new('Label','FONT');data.body=txt;data.size=size;data.align_x='CENTER';data.align_y='CENTER'
 data.font=font;data.materials.append(m)
 ob=B.data.objects.new(txt,data);scene.collection.objects.link(ob);ob.location=(x,y,z)
 if front:ob.rotation_euler[0]=pi/2
font=B.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
def tracepath(coords,z,m=trace,r=.52):
 for a,t in zip(coords,coords[1:]):
  x,y=a;u,v=t;ang=math.atan2(v-y,u-x)
  dx=sin(ang)*r;dy=cos(ang)*r
  extrude([(x+dx,y-dy),(u+dx,v-dy),(u-dx,v+dy),(x-dx,y+dy)],z,.23,m)
def bolt(x,y,z,front=False,r=4):
 for i,(sz,m) in enumerate([(1.2,void),(1,steel),(.54,body)]):
  cyl(x,y-i*.48 if front else y,z if front else z+i*.48,r*sz,1,m,.11,'y' if front else 'z',6 if i==2 else 24)
def cap(x,y,z,w=8):
 box(x,y,z,w,w*.54,2.6,black,.55)
 for i in [-1,1]:box(x+i*w*.41,y,z,w*.24,w*.56,2.9,edge,.25)
def laser(x,y,z,w):
 for i in range(15):
  box(x-w/2+i*w/15,y,z,random.uniform(.45,1.9),7,.1,edge)
def cpu():
 for i in range(38):
  for j in range(4):
   for x,y in [(-157+i*8.45,-166+j*10),(166-j*10,-157+i*8.45)]:
    cyl(x,y,-16,2.25,37,gold,.65,n=10);cyl(x,y,-2,3.3,4,copper,n=10)
 for z,w,h,m,b,k in [(2,352,6,body,1.8,11),(6,354,3,metal,1,11),(10,354,6,pcb,1,10),(14,351,2,gold,.6,8),(16,350,4,pcb,.7,9),(22,293,8,body,1,16),(27,295,3,amber,1,16),(33,302,10,edge,2.5,17),(38,287,3,steel,1,17),(40,275,4,body,1,14),(42,260,3,copper,.8,8),(45,255,5,silicon,1.2,7)]:
  box(0,0,z,w,w,h,m,b,k)
 for sign in [-1,1]:
  for i in range(61):
   x=-145+i*4.8
   box(x,sign*160,18.2,.8,26,.3,gold if i%7==0 else trace)
   box(sign*160,x,18.2,26,.8,.3,gold if i%7==1 else trace)
   if i%2==0:
    for a,t in [(x,sign*159),(sign*160,x)]:cap(a,t,20.2,6)
  for sign2 in [-1,1]:bolt(sign*159,sign2*159,18.7,r=5)
 for i in range(4):
  for j in range(3):
   x=(i-1.5)*57;y=(j-1)*64
   box(x,y,48,53,58,1,gold,.35)
   box(x,y,49,52,57,2,die,.6)
   box(x,y,50,49,53,1,graphite,.3)
   for k in range(7):
    box(x-20+k*6.55,y+5,50.7,5.1,35,.5,silicon if k%2 else metal)
    for l in range(4):box(x-20+k*6.55,y-8+l*9,51,4.5,1,.4,black)
   for k in range(3):box(x,y-22+3*k,50.8,44,1,.5,copper)
 for sign in [-1,1]:
  for i in range(6):box(sign*(113+2*i),0,48,.56,204,.4,metal)
  for i in range(42):box(i*5.4-110,sign*97,47.8,3.7,6,.45,metal if i%4 else copper)
  box(0,sign*112,48,215,16,.6,graphite)
  for x in [-76,76]:laser(x,sign*112,48.4,40)
 label('AIOS     /     CPU',0,-112,48.5,13)
 for i in range(34):box(-72+i*4.4,112,48.5,2,7,.4,metal)
def build(i,beta,tilt,target,span=720):
 global chunks
 chunks={};random.seed(38)
 B.ops.object.select_all(action='SELECT');B.ops.object.delete(use_global=False)
 B.ops.object.camera_add()
 cam=B.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=span;cam.data.clip_end=4000
 b,e=radians(beta),radians(tilt)
 cam.rotation_euler=(pi/2-e,0,b);cam.location=Vector(target)+Vector((sin(b)*cos(e),-cos(b)*cos(e),sin(e)))*1300
 def light(pos,w,h,p,color):
  B.ops.object.light_add(type='AREA',location=pos)
  l=B.context.object;l.data.shape='RECTANGLE';l.data.size=w;l.data.size_y=h;l.data.energy=p*1e5;l.data.color=color
  l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
 light((-350,-280,590),650,150,49,(.91,.96,1))
 light((490,170,420),200,540,43,(.57,.72,1))
 light((-150,430,240),570,64,45,(1,.46,.22))
 light((60,-410,-120),470,54,16,(1,.51,.25))
 light((270,-560,180),180,350,17,(.71,.82,1))
 models[i]()
 for (m,bevel),(v,f) in chunks.items():
  data=B.data.meshes.new(m.name);data.from_pydata(v,[],f);data.materials.append(m);data.update()
  ob=B.data.objects.new(m.name,data);scene.collection.objects.link(ob)
  if bevel:
   mod=ob.modifiers.new('Milled edge','BEVEL');mod.width=bevel;mod.segments=3;mod.harden_normals=True
   normal=ob.modifiers.new('Flat faces','WEIGHTED_NORMAL')
 scene.render.filepath=str(dest/(str(i)+'.png'))
 B.ops.render.render(write_still=True)
def ram():
 for y,z in [(94,64),(0,0)]:
  def plate(x,dep,h,w,d,t,m,b=0):box(x,y+dep,z+h,w,d,t,m,b)
  plate(0,0,6,568,6,128,pcb,1)
  for x,w in [(-130,298),(159,240)]:
   plate(x,0,-67,w,6,20,pcb,1)
   for j in range(int(w//4)):
    plate(x-w/2+j*4+2,-3.3,-66,3.16,.65,19,gold,.21)
  for s in [-1,1]:
   plate(0,0,70,560,12,6,metal,1)
   for j in range(15):
    plate(s*(240-j*16),-4,55,12,2.4,7,black,.6)
   for i in range(8):
    x=s*(242+i*4)
    plate(x,-3,0,.9,.5,107,trace)
   bolt(272*s,y-4,z+50,True,3)
   plate(280*s,-3,-36,6,2,8,gold)
  for i in range(8):
   x=(i-3.5)*62
   for j in range(11):
    a=x+j*4-20
    plate(a,-3,-42,.78,.5,28,gold if j%4==1 else trace)
   for sign in [-1,1]:
    for j in range(9):plate(x+sign*25,-6,j*7-26,6,2,3.3,metal,.3)
   plate(x,-7,1,51,9,74,body,2)
   plate(x,-12,1,46,1.7,69,black,.8)
   label('DRAM',x,y-13,z+24,8,edge,True)
   cyl(x-17,y-13,z-24,2,.5,metal,axis='y')
   for j in range(3):
    plate(x-7+j*8,-4,-46,6,2.8,5,steel,.45)
   plate(x,-4,54,34,4,6,metal,1)
   plate(x,-6,54,26,2,6,black,.5)
  plate(0,-5,64,542,3,2,amber,.3)
  label('DDR',-261,y-5,z+13,10,white,True)
  for j in range(8):plate(260,-4,j*5-27,10,3,2,gold)
def ssd():
 for z,h,m in [(-4,3,graphite),(-1,4,pcb),(1,.6,trace),(2,2,pcb)]:
  box(-12,0,z,538,159,h,m,.4,6)
 for y,d in [(17,106),(-57,26)]:
  box(267,y,-1,36,d,8,pcb,.5)
  for i in range(int(d/4)):box(270,y-d/2+2+i*4,3.2,30,3.15,1,gold,.25)
 cyl(-261,0,3.5,18,1,gold)
 cyl(-261,0,4,11,1,void)
 cyl(-261,0,5,9,1,body)
 bolt(-261,0,6,r=8)
 for j in range(14):
  y=j*7-44
  tracepath([(-239,y),(-207,y),(-190,y+17),(144,y+17),(161,y),(244,y)],3.25,trace,.65)
 for s in [-1,1]:
  for i in range(6):tracepath([(-218,s*(58+i*3)),(-68,s*(58+i*3)),(-55,s*(45+i*3)),(170,s*(45+i*3)),(190,s*(25+i*3)),(254,s*(25+i*3))],3.2,copper if i==1 else trace)
  for j in range(16):cap(-211+j*19,s*61,5,12)
 for x in [-161,-39]:
  box(x,0,10,111,103,14,black,2.4,4);box(x,0,17,106,98,1.8,body,.7,4)
  label('NAND',x,9,18,20,edge);laser(x,-12,18,50)
  cyl(x-42,39,18,3,1,metal)
 for i in range(18):
  for s in [-1,1]:
   box(91+s*51,i*5-42,6,9,2.4,3,metal,.2)
   box(91+i*5-42,s*51,6,2.4,9,3,metal,.2)
 box(91,0,11,100,100,13,graphite,2,3)
 box(91,0,18,94,94,3,metal,1,4)
 box(91,0,20,84,84,1.6,body,.6,4)
 label('NVMe',91,0,21,26)
 for y in [-23,23]:
  for x in [170,220]:
   box(x,y,7,29,31,7,black,1)
   for j in range(6):box(x-11+j*4,y,11,2,28,3,graphite,.55)
  for j in range(6):cap(196,y+j*6-16,6)
 for j in range(12):cap(151+j*8,-58,6,6)
 label('M.2',-250,-51,4,17)
def switch():
 box(0,0,0,472,238,101,body,6,8)
 box(0,0,-47,473,240,10,metal,2,8)
 box(0,0,48,475,241,8,metal,2,7)
 box(0,0,53,464,230,5,graphite,2,6)
 for s in [-1,1]:
  for j in range(3):
   for k in range(21):box(s*236,k*9-93,j*21-21,2,5,15,void,.7)
  for x in [-220,220]:bolt(x,s*98,56,r=4)
 for k in range(-10,11):
  for i in [0,1]:box(k*15,91-i*9,56,11,5,1.5,void,.6)
 box(0,-5,56,378,146,2,metal,.55,9)
 box(0,-5,57,371,140,2,pcb,.5,6)
 for s in [-1,1]:
  for i in range(6):
   x=s*(78+i*18)
   box(x,42,60,12,27,5,black,1)
   for j in range(5):box(x-5+j*2.5,42,63,1,22,1,metal)
  for i in range(8):
   y=-37+i*9
   tracepath([(s*50,y),(s*(85+4*i),y),(s*(120+4*i),y-35)],58.4,trace,.6)
 box(0,-1,62,104,94,8,black,2)
 box(0,-1,67,96,86,3,metal,1,6)
 box(0,-1,69,88,78,2,body,.6,5)
 label('SWITCH',0,-1,70.2,17)
 for j in range(8):
  x=(j-3.5)*51
  box(x,-120,-3,49,10,45,steel,1.75)
  box(x,-125,-3,43,2,39,black,.9)
  box(x,-127,-7,38,2,25,void)
  box(x,-127,7,22,2,11,void)
  for k in range(8):
   box(x-13.3+k*3.8,-128,-14,1.9,1,10,gold)
  for s in [-1,1]:box(x+s*18,-127,12,5.6,2,3.7,hot if s>0 and j in [1,3,5,6] else amber if s<0 else body,.5)
  label(str(j+1).zfill(2),x,-119.5,32,11,white,True)
  box(x,-121,-33,36,3,2,graphite)
 for x in [-220,220]:
  for z in [-30,30]:bolt(x,-120,z,True)
def fan(x,y,z,r,front=False):
 def drum(d,size,h,m,b=.5):
  cyl(x,y-d if front else y,z if front else z+d,r*size,h,m,b,'y' if front else 'z',80)
 def blade(points,d,h,m):
  vs=[(x+u*r,(z if front else y)+v*r) for u,v in points]
  extrude(vs,(-y if front else z)+d,h,m,.65,front)
 drum(0,1.03,4,edge);drum(2,1,3,body);drum(3,.965,3,void)
 for j in range(11):
  t=j*2*pi/11+.04
  pts=[(.24,t),(.5,t+.11),(.76,t+.38),(.936,t+.61),(.935,t+.81),(.885,t+.891),(.56,t+.59),(.3,t+.42)]
  blade([(a*cos(b),a*sin(b)) for a,b in pts],6,4,graphite)
  rim=[pts[0],pts[1],pts[2],pts[3],(.926,t+.655),(.74,t+.45),(.5,t+.19),(.24,t+.06)]
  blade([(a*cos(b),a*sin(b)) for a,b in rim],8.2,1,metal)
 drum(9,.334,11,body);drum(15,.283,2,steel);drum(16,.245,3,graphite)
 label('AIOS',x,y-17.6 if front else y,z if front else z+17.6,r*.172,white,front)
def psu():
 box(0,0,0,354,277,157,body,5,9)
 box(0,0,79,353,277,5,graphite,1.8,8)
 box(0,0,-76,354,277,7,graphite,1.8,8)
 fan(0,0,83,118)
 for j in range(1,9):
  B.ops.mesh.primitive_torus_add(major_radius=28+11.3*j,minor_radius=1.47,major_segments=72,minor_segments=8,location=(0,0,102))
  B.context.object.data.materials.append(metal if j!=8 else steel)
 for x in [-145,145]:
  for y in [-113,113]:bolt(x,y,82,r=5)
 for j in range(9):
  for k in range(15):cyl(177,-108+k*15+(j%2)*6,-53+j*13.5,6.5,2,void,axis='x',n=6)
 for x in [-159,159]:
  for z in [-58,58]:bolt(x,-139,z,True)
 box(0,-140,34,278,5,60,metal,1.6)
 box(0,-143,34,272,4,54,void,1.4)
 label('POWER   /   LIMIT',0,-146,50,13,white,True)
 for j in range(24):box(-115+j*10,-146,26,7,1,20,graphite,.5)
 for x in [-99,-30,39]:
  box(x,-141,-31,62,8,46,graphite,2)
  for k in range(4):
   for i in [-1,1]:
    dx=x+(k-1.5)*13
    box(dx,-146,-31+i*9,11,4,15,void,.8)
    cyl(dx,-148,-31+i*9,2,1,gold,axis='y')
 box(105,-142,-30,46,9,49,metal,2)
 box(105,-150,-30,37,11,43,black,2)
 label('I',105,-156,-20,16,white,True);label('O',105,-156,-39,12,white,True)
def gpu():
 # PCB, edge fingers, cooling fins and I/O bracket
 box(0,21,0,530,9,212,pcb,2)
 for x,w in [(-187,40),(-50,215)]:
  box(x,21,-128,w,7,50,pcb,.8)
  for j in range(int(w/4)):box(x-w/2+2+j*4,17,-141,3,1,21,gold,.3)
 box(0,13,2,534,6,214,metal,1.3)
 for j in range(128):box(-254+j*4,0,0,1.6,30,211,metal,.42)
 box(0,-16,0,532,12,224,body,3)
 box(0,-23,4,519,7,215,graphite,2)
 for s in [-1,1]:
  for i in range(3):cyl(s*265,-1,-61+62*i,9,35,copper,1,'y')
  fan(128*s,-28,9,93,True)
  for side in [-1,1]:
   points=[(s*x,side*z) for x,z in [(7,78),(19,60),(62,102),(195,102),(234,64),(264,64),(264,99),(245,115),(26,115)]]
   if side*s<0:points.reverse()
   extrude(points,33,16,metal,2,True)
   bolt(s*238,-42,side*96,True,4)
  for j in range(6):box(s*247,-31,-38+j*14,22,7,5,void,1)
  box(s*150,-43,108,154,2,3,amber,.56)
  for j in range(8):box(s*(59+j*21),6,110,14,15,2,black,.5)
 box(-273,0,0,9,78,266,steel,2)
 box(-277,31,133,26,17,4,metal,.6)
 box(0,-42,0,26,7,74,body,1)
 box(0,-32,-95,357,16,33,void,2)
 for i in range(6):box(0,-40,-107+i*4.6,346,1,1,graphite)
 for j in range(-3,4):box(j*4,-41,0,1.6,3,53,steel)
 label('GPU',0,-47,1,13,white,True)
poses=[(38,35,(0,0,10)),(24,21,(0,42,30)),(29,49,(0,0,8)),(24,28,(0,0,0)),(31,30,(0,0,0)),(22,21,(0,0,-10))]
models=[cpu,ram,ssd,switch,psu,gpu]
for i in sys.argv[sys.argv.index('--')+1:]:build(int(i),*poses[int(i)])
