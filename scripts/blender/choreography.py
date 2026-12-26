"""Blender 4.3 • Motion layout. Front projection uses X,Y and depth is Z.
blender -b -t 2 -P scripts/blender/choreography.py -- /tmp/Core.blend
Edit the resulting actions & splines, then export with bake.py.
"""
import bpy
import sys
import math
from pathlib import Path
from mathutils import Vector, Quaternion, Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = 'Core • Choreography'
sc.frame_start, sc.frame_end, sc.render.fps = 0, 500, 25
sc.render.resolution_x, sc.render.resolution_y = 1200, 1100
sc.world=bpy.data.worlds.new('Obsidian')
sc.world.color=(.005,.009,.012)
for label,frame in zip(['01 • Awake','02 • Draw','03 • Unfold','04 • Branch','05 • Weave','06 • Return'],[0,90,190,310,410,500]):
    sc.timeline_markers.new(label,frame=frame)

def group(name):
    col=bpy.data.collections.new(name)
    sc.collection.children.link(col)
    return col
pieces=group('I    •    Seven leaves and the seed')
rails=group('II   •    Guides for the copper threads')
rig=group('III  •    Camera')

def material(name,color,alpha):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*color,alpha)
    return mat
amber=material('Amber proxy',(.8,.33,.13),.44)
gold=material('Heart proxy',(1,.69,.32),1)
thread=material('Guide',(.82,.43,.22),1)
rim=[(.022,1.14),(.93,.55),(.795,-.57),(-.045,-1.12),(-.91,-.52),(-.825,.54)]
vertices=[(x,y,z) for z in (.063,-.063) for x,y in rim]
faces=[]
for n in (0,1):
    p=12+n*3
    vertices += [(x*.72,y*.72+.022,(1-2*n)*.638) for x,y in rim[n::2]]
    faces.append([p,p+1,p+2])
    for i in range(3):
        a,b=p+i,p+(i+1)%3
        d,e,f=(6*n+((2*i+n+h)%6) for h in range(3))
        faces += [[a,d,e],[a,e,b],[b,e,f]]
for i in range(6):
    j=(i+1)%6
    faces.append([i,j,j+6,i+6])
def key(o,frame,pos,rot,size):
    o.location=pos
    o.rotation_euler=rot
    o.scale=size
    for field in ['location','rotation_euler','scale']:
        o.keyframe_insert(data_path=field,frame=frame,group='Spatial score')
def smooth(o):
    for fc in o.animation_data.action.fcurves:
        for pt in fc.keyframe_points:
            pt.interpolation='BEZIER'
            pt.handle_left_type=pt.handle_right_type='AUTO_CLAMPED'
        fc.update()

# The independent phases are in Blender frames, so an input reversal
# evaluates the same wave in reverse. The quintic ramp has zero speed
# and acceleration at both ends. Sine envelopes use the same boundary
# conditions, keeping the six reading poses free of residual oscillation.
def ramp(first,last,f):
    u=max(0.,min(1.,(f-first)/(last-first)))
    return u*u*u*(10.+u*(6.*u-15.))
def glide(first,last,f):
    # Broaden the middle of the velocity curve. The septic correction
    # retains the quintic ramp's zero speed and acceleration at both ends.
    u=max(0.,min(1.,(f-first)/(last-first)))
    return ramp(first,last,f)+7.*(u*(1-u))**3*(1-2*u)
def bell(first,last,f):
    # One continuous rise and descent without time-compressing a sine wave.
    u=max(0.,min(1.,(f-first)/(last-first)))
    return (4.*u*(1.-u))**3
def blend(a,b,t):
    return a+(b-a)*t
def arch(t):
    return math.sin(math.pi*t)
def ring(theta,r):
    return r*math.cos(theta),r*math.sin(theta)

# fan abscissa, fan size, network center, network size
landmarks=[
    (0,.51,0,0,0,.43),
    (-2.29,.49,-2.16,.33,-.36,.18),
    (-1.53,.63,-1.18,1.28,-.15,.135),
    (-.81,.77,-1.18,-.78,.23,.25),
    (.65,.69,-.02,1.52,-.22,.14),
    (1.18,.79,.63,-1.21,.38,.27),
    (1.72,.91,1.29,1.03,.39,.2),
    (2.26,1.02,2.18,.085,-.14,.18),
]
for i,(x,fan,nx,ny,nz,node) in enumerate(landmarks):
    mesh=bpy.data.meshes.new('Cut %02d'%i)
    mesh.from_pydata(vertices,[],faces)
    o=bpy.data.objects.new('Stone.%02d'%i,mesh)
    pieces.objects.link(o)
    o.data.materials.append(amber if i else gold)
    s=1 if x>0 else -1
    direction=1 if ny>0 else -1
    radius=abs(x)/2.29
    lag=round((1-radius)*16)
    home=.74+.045*i if i else .81
    def mark(frame,position,rx,ry,rz,size,thickness=1):
        key(o,frame,position,(rx,ry,rz),(size,size,size*thickness))
    def rest(frame):
        mark(frame,(0,0,0),-.06,-.10+.04*i,-.028+.034*math.cos(i*.53),home)
    rest(0)
    if i==0:
        for fr,ax,ay,az,sz in [(44,-.17,.23,.10,.75),(90,.04,.45,.26,.81),(140,.32,-.51,-.47,.62),(190,.03,-.21,.07,.51),(233,-.19,.53,.29,.45),(275,.12,.02,-.26,.39),(310,.03,-.15,-.04,.43),(364,-.16,.34,.36,.48),(410,-.12,.18,.18,.39),(445,.20,-.41,-.24,.36),(462,-.09,.18,.19,.44),(485,.05,.22,.12,.84)]:
            mark(fr,(0,0,0),ax,ay,az,sz)
    else:
        # Phases travel from the tips of the wings towards the sternum,
        # then left to right along the spine and finally around the rim.
        rank=[7,6,4,2,1,3,5].index(i)
        theta=2*math.pi*rank/7-.08
        socket=(math.atan2(ny,nx)-theta+math.pi)%(2*math.pi)-math.pi+theta
        reach=math.hypot(nx,ny)
        fan_y=1.052+.042*math.cos(i)
        fan_z=-.108+.022*i
        closed=(-.06,-.10+.04*i,-.028+.034*math.cos(i*.53))
        seat=(math.pi*direction+.08, math.pi+.24*direction+.08, math.pi*s+.07*i)
        # A half turn around Y and a final pitch reveal the reverse face.
        # Advance all three Euler periods to avoid a fast unwinding at rest.
        home_rot=(closed[0]+math.pi*direction,math.pi-closed[1],closed[2]+math.pi*s)
        start=(.045*s,.043*direction,.05*s)
        poised=(-.09,.32+.016*i,.075*s)
        for f in range(5,501,5):
            if f<=90:
                t=ramp(0,90,f)
                breath=arch(t)
                phase=.61*i-2.45*t
                pos=tuple(v*t for v in start)
                rx=blend(closed[0],poised[0],t)+breath*(.15*s+.085*math.cos(phase))
                ry=blend(closed[1],poised[1],t)+breath*.20*math.sin(phase)
                rz=blend(closed[2],poised[2],t)+breath*.24*s
                mark(f,pos,rx,ry,rz,home*(1-.056*breath))
            elif f<=190:
                # The two sides open in opposite currents. The leading
                # edges reach their widest spread before the hinge settles.
                t=glide(90+lag,177+lag*.78,f)
                span=bell(90+lag,177+lag*.78,f)
                wave=(1-radius)*3.49+1.70*t
                extension=t+.058*span-.043*math.sin(2*math.pi*t)
                px=blend(start[0],x,extension)
                py=blend(start[1],x*.252,t)+s*span*(.08+.91*math.cos(wave-.53))
                pz=blend(start[2],x*.225,t)+s*span*(.23+.46*math.sin(wave))
                rx=blend(poised[0],.075*s,t)+span*s*.58*math.sin(wave)
                ry=blend(poised[1],fan_y,t)+span*(.21-.29*math.cos(wave+.9))
                rz=blend(poised[2],fan_z,t)+span*s*.49*math.cos(wave+.58)
                size=blend(home,fan,t)-span*.057
                gauge=blend(1,.193,glide(91+lag,161+lag,f))
                mark(f,(px,py,pz),rx,ry,rz,size,gauge)
            elif f<=310:
                # Seven leaves corkscrew along a moving diagonal axis.
                # Their translation and roll have different delays, so the
                # wave passes from girdle to tip instead of stopping midair.
                delay=(i-4)*2
                t=glide(196+delay,303+delay,f)
                pull=glide(209+delay,303+delay,f)
                bow=bell(196+delay,303+delay,f)
                phase=(i-4)*1.03+1.175+2.54*((f-249-delay)/107)
                px=blend(x,nx,pull)-s*bow*(.12+.14*math.cos(phase))
                py=blend(x*.252,ny,pull)+bow*(.94*math.sin(phase)-.21*x)
                pz=blend(x*.225,nz,pull)+bow*(.96*math.cos(phase)-.17*x)
                rx=blend(.075*s,seat[0],t)-.29*direction*bow
                ry=blend(fan_y,seat[1],t)-.15*bow
                rz=blend(fan_z,seat[2],glide(206+delay,304+delay,f))+.15*bow*math.sin(phase)
                sz=blend(fan,node,t)+.087*bow
                mark(f,(px,py,pz),rx,ry,rz,sz,blend(.193,.88,pull))
            elif f<=410:
                # An oblique standing wave climbs the ring. A second,
                # smaller radial wave makes the moving contour breathe.
                t=glide(310,410,f)
                pulse=bell(310,410,f)
                phase=theta*2.-2*math.pi*(f-310)/100
                swing=.61*pulse+.062*t
                a=blend(socket,theta,pulse)+swing+.06*math.cos(phase)*pulse
                r=blend(reach,1.38+.10*math.sin(phase),pulse)
                px,py=ring(a,r)
                pz=blend(nz,.41*math.cos(phase)+.53*math.sin(theta+.45),pulse)
                rx=seat[0]-.08*t+pulse*.46*math.sin(phase)
                ry=blend(seat[1]+.05*t, math.pi+.87+.27*math.cos(phase),pulse)
                petal=(theta+.93+.5*math.pi)%math.pi-.5*math.pi
                rz=blend(seat[2],math.pi*s+petal+.14*math.cos(phase),pulse)+swing*.82
                mark(f,(px,py,pz),rx,ry,rz,blend(node,.57+.045*math.sin(phase),pulse),.88-.56*pulse)
            else:
                # Collapse in polar coordinates. The tips bank into a common
                # spiral before returning one by one to their original cut.
                lag_turn=(rank-3)*1.12
                t=glide(410,495,f)
                arc=bell(410,495,f)
                sweep=glide(421,498+.5*lag_turn,f)
                phase=2*theta+4.4*t
                a=blend(socket+.062,theta,glide(410,470,f))+1.74*sweep
                r=blend(reach,1.54,glide(410,455,f))*(1-glide(431+lag_turn,496+lag_turn,f))
                r*=1.+.035*arc*math.sin(phase)
                px,py=ring(a,r)
                pz=nz*(1-glide(410,459,f))+.32*arc*math.sin(phase+.77)
                peel=glide(410,451+lag_turn,f)
                sink=glide(445+lag_turn,498+lag_turn*.5,f)
                bank=peel*(1-sink)
                angle=(theta+1.37+.5*math.pi)%math.pi-.5*math.pi
                rx=blend(seat[0]-.08,home_rot[0],t)+.21*arc*math.cos(phase)
                ry=blend(blend(seat[1]+.05,home_rot[1],t),math.pi+1.10,bank)
                rz=blend(blend(seat[2]+.062*.82,home_rot[2],t),math.pi*s+angle+1.16*(sweep-.32),bank)
                size=blend(blend(node,.58,peel),home,glide(455+lag_turn,496+lag_turn,f))
                gauge=blend(.88,1,t)-.61*bank
                mark(f,(px,py,pz),rx,ry,rz,size,gauge)
    if not i:
        rest(500)
    smooth(o)


# Animate the material's timing in the same graph as the moving leaves.
loom=bpy.data.objects.new('Weave',None)
rig.objects.link(loom)
loom.empty_display_size=.12
loom.hide_render=True
for prop,keys in {
    'binding': [(0,0),(93,0),(167,1),(457,1),(493,0),(500,0)],
    'perimeter': [(0,0),(320,0),(408,1),(429,1),(470,0),(500,0)],
    'curl': [(0,0),(408,0),(444,.84),(461,1),(486,0),(500,0)],
    'twine': [(0,0),(190,0),(230,.86),(250,1),(270,.8),(308,0),(500,0)],
    'ember': [(0,0),(415,0),(445,.12),(472,.29),(492,1),(500,.81)],
    'transfer': [(0,0),(419,0),(444,.48),(468,1),(500,1)],
}.items():
    for frame,val in keys:
        loom[prop]=float(val)
        loom.keyframe_insert(data_path='["'+prop+'"]',frame=frame,group='Copper')
smooth(loom)
sc.timeline_markers.new('The aperture',frame=450)
sc.timeline_markers.new('The braid',frame=250)
sc.timeline_markers.new('Ember',frame=492)
# Each hand-placed curve describes the centre of one family of threads.
# Uneven spacing and crossings in depth keep the two wings distinct.
paths=[
 [(-.45,-.04,.17),(-.92,.17,.42),(-1.39,.025,.49),(-2.23,-.58,.13),(-3.31,-.1,-.28),(-4.3,.77,-.7)],
 [(-.38,-.16,-.51),(-1.19,.78,-.31),(-2.25,.42,-.49),(-3.05,.68,-.55),(-4.53,1.91,.2)],
 [(-.42,-.28,.18),(-1.1,-.97,.2),(-2.07,-.146,-.6),(-2.74,-.22,-.3),(-4.2,-1.23,.56)],
 [(-.38,-.42,-.13),(-.95,-1.24,-.31),(-2.04,-.60,.31),(-2.8,-1.25,.03),(-3.72,-2.63,-.69)],
 [(-.1,-.67,-.1),(-.42,-1.23,.08),(-1.37,-1.83,.24),(-1.24,-2.68,.37),(-1.97,-3.69,-.56)],
 [(-.44,-.45,.05),(-1.1,-1.14,.43),(-2.01,-1.54,.55),(-2.37,-2.32,.08),(-3.82,-2.34,-.6)],
 [(-.55,-.21,.21),(-1.35,-.84,.01),(-1.84,.016,.25),(-2.53,.33,-.61),(-4.47,-.41,.2)],
 [(.32,.44,.13),(.96,.82,.22),(1.57,1.32,-.19),(2.59,.67,.41),(3.68,1.11,-.23),(4.44,2.13,-.51)],
 [(.55,.17,-.27),(1.1,-.12,-.14),(1.79,.65,.38),(2.49,.18,.07),(3.53,.31,.06),(4.25,.57,-.8)],
 [(.55,.04,.2),(1.04,.48,.28),(1.51,1.14,.47),(2.23,.81,.21),(3.33,1.17,-.19),(3.97,2.61,-.3)],
 [(.32,.44,-.38),(.96,1.11,-.23),(1.91,1.34,.12),(2.43,2.18,-.07),(3.46,3.07,-.32)],
 [(.11,.61,.09),(.32,1.32,.21),(1.15,1.96,.29),(1.27,2.67,-.27),(1.79,3.92,-.52)],
 [(.53,-.16,-.19),(.95,-.39,-.08),(1.83,.05,.13),(2.97,-.22,.42),(4.55,.34,.5)],
 [(.38,.47,.02),(1.08,1.27,.09),(1.81,1.19,.36),(2.25,1.54,.03),(2.85,2.87,-.37)],
]
for k,knots in enumerate(paths):
    cu=bpy.data.curves.new('Guide.%02d'%k,'CURVE')
    cu.dimensions='3D'
    cu.bevel_depth=.003
    cu.resolution_u=18
    spl=cu.splines.new('BEZIER')
    spl.bezier_points.add(len(knots)-1)
    for pt,xyz in zip(spl.bezier_points,knots):
        pt.co=xyz
        pt.handle_left_type=pt.handle_right_type='AUTO'
    o=bpy.data.objects.new(cu.name,cu)
    rails.objects.link(o)
    cu.materials.append(thread)
cam=bpy.data.objects.new('Lens',bpy.data.cameras.new('36°'))
cam.data.sensor_fit='VERTICAL'
cam.data.angle=math.radians(36)
rig.objects.link(cam)
sc.camera=cam
for f,x,y,z,roll in [(0,0,0,7.66,0),(44,-.82,.48,6.86,.079),(90,.15,.13,7.41,-.08),(135,1.35,-.55,7.85,.158),(190,-.25,.24,8.68,.0),(222,-1.41,.84,8.42,-.19),(252,-.69,1.5,7.42,-.28),(287,.91,-.44,8.61,.055),(310,0,0,7.92,0),(366,-.81,-.38,8.3,.082),(410,.02,.08,7.85,-.051),(433,1.,.35,7.85,.126),(458,.28,-.38,6.99,-.119),(483,-.22,.13,7.07,.026),(500,0,0,7.66,0)]:
    axis=Vector((x,y,z)).normalized()
    right=Vector((0,1,0)).cross(axis).normalized()
    rot=Matrix((right,axis.cross(right),axis)).transposed().to_quaternion()
    euler=(rot@Quaternion((0,0,1),roll)).to_euler()
    key(cam,f,(x,y,z),euler,(1.,1.,1.))
    cam['roll']=float(roll)
    cam.keyframe_insert(data_path='["roll"]',frame=f,group='Lens roll')
smooth(cam)
sc.render.engine='BLENDER_WORKBENCH'
sc.display.shading.light='STUDIO'
sc.display.shading.color_type='MATERIAL'
sc.display.shading.show_xray=True
sc.display.shading.xray_alpha=.72
sc.display.shading.show_cavity=True
sc.display.shading.show_object_outline=True
sc.frame_set(250)
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        a.spaces.active.region_3d.view_perspective='CAMERA'
        a.spaces.active.overlay.show_overlays=False
        a.spaces.active.shading.color_type='MATERIAL'
        a.spaces.active.shading.show_xray=True
        a.spaces.active.shading.xray_alpha=.65
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
