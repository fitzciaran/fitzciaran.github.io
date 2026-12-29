"""Rebuild from the site root with Blender 5.3:
blender -b -t 4 --python-exit-code 1 -P race/tools/bake.py
Append e.g. -- sea works to update just those images. Atlas cell order and
projection match race/relief.mjs. Only the WebP files are needed at runtime.
"""
import bpy
import sys
import random
from math import sin, cos, tau, radians
from pathlib import Path

output = Path(__file__).resolve().parents[2] / "images"
targets = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 8
scene.cycles.max_bounces = 1
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 85
scene.view_settings.view_transform = "Standard"
scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (.19,.26,.48)
bpy.ops.object.camera_add(location=(0,0,1800))
scene.camera = bpy.context.object
scene.camera.data.type = "ORTHO"
scene.camera.data.clip_end = 3000
for angle, energy, color in [((36,42,0),3.7,(.88,.96,1)), ((-52,-62,0),3,(.38,.55,1))]:
    bpy.ops.object.light_add(type="SUN", rotation=tuple(map(radians,angle)))
    sun = bpy.context.object.data
    sun.angle, sun.energy, sun.color = .12, energy, color

materials = []
def paint(rgb, glow=0, metal=.28):
    mat = bpy.data.materials.new(str(rgb))
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF").inputs
    shader["Base Color"].default_value = (*rgb,1)
    shader["Metallic"].default_value = metal
    shader["Roughness"].default_value = .38
    shader["Emission Color"].default_value = (*rgb,1)
    shader["Emission Strength"].default_value = glow
    materials.append(mat)
    return len(materials)-1

ink = paint((.009,.017,.043))
blue = paint((.038,.093,.19))
steel = paint((.17,.29,.45))
pearl = paint((.54,.69,.78))
brass = paint((.72,.24,.055))
aqua = paint((.09,.79,1),1.2)
gold = paint((1,.37,.075),1.4)
pink = paint((1,.083,.32),1)
verts, faces, slots = [], [], []
origin = (0,0)
shear = (0,0)

def add(points, polygons, material):
    first = len(verts)
    verts.extend((x+origin[0]+z*shear[0], y+origin[1]+z*shear[1], z) for x,y,z in points)
    for poly in polygons:
        faces.append(tuple(first+i for i in poly))
        slots.append(material)

def loft(rows, mat, caps=True):
    n = len(rows[0])
    polys = []
    for j in range(len(rows)-1):
        for i in range(n):
            a,b = j*n+i,j*n+(i+1)%n
            polys.append((a,b,b+n,a+n))
    if caps:
        polys.extend([range(n-1,-1,-1), range(n*(len(rows)-1),n*len(rows))])
    add(sum(rows,[]),polys,mat)

def box(x,y,z,w,h,d,m,a=0,b=0):
    def row(k,l,t):
        return [(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),t)
                for u,v in [(-k,-l),(k,-l),(k,l),(-k,l)]]
    rows = [row(w/2,h/2,z),row(w/2,h/2,z+d-b)]
    if b:
        rows.append(row(w/2-b,h/2-b,z+d))
    loft(rows,m)

def lathe(x,y,z,profile,m,n=64,aspect=1):
    loft([[(x+r*cos(tau*i/n), y+r*sin(tau*i/n)*aspect,z+t) for i in range(n)]
          for r,t in profile],m,False)

def bake(name,size,res,field=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    if field is not None:
        attr = mesh.attributes.new("fault","FLOAT","POINT")
        attr.data.foreach_set("value",field)
    for mat in materials:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index",slots)
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    scene.camera.data.ortho_scale = size
    scene.render.resolution_x = scene.render.resolution_y = res
    scene.render.filepath = str(output / f"race-{name}.webp")
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(mesh)
    verts.clear()
    faces.clear()
    slots.clear()

if not targets or "city" in targets:
    # Oblique projection, with neighbouring blocks casting shadows across the wrap.
    shear = (-.24,.52)
    glass = paint((.014,.043,.115))
    box(0,0,-4,1800,1800,4,ink)
    for i in range(-7,7):
        for j in range(-7,7):
            rng = random.Random((i%8)*8+j%8)
            origin = (i*96+48,j*96+48)
            w,h = rng.randrange(40,78),rng.randrange(40,78)
            z = rng.randrange(12,155)
            lamp = rng.choice([aqua,aqua,gold,pink])
            box(0,0,0,88,88,6,blue,b=2)
            box(0,0,6,w,h,z-6,glass,b=3)
            for k in range(10,z-5,8):
                box(0,0,k,w+1,h+1,2,blue)
                for x in range(6,w-5,7):
                    if rng.random()<.24:
                        box(x-w/2,-h/2,k+3,4,1,3,lamp)
            box(0,0,z,w+2,h+2,5,blue,b=2)
            box(-5,3,z+5,w*.56,h*.66,9,glass,b=2)
            for k in range(4):
                box(-5,k*5-6,z+14,w*.39,3,2,blue)
            if z>75:
                box(0,-h/2,z,w*.76,2,2,lamp)
                box(w*.36,8,z+4,3,3,25,steel)
                box(w*.36,8,z+29,3,3,4,pink)
    bake("city",768,896)
    shear = origin = (0,0)

def cell(index):
    global origin
    origin = (256*(index%4-1.5),256*(1.5-index//4))

def wheel(r,w,z,m):
    lathe(0,0,z,[(r,0),(r,5),(r-2,7),(r-w+2,7),(r-w,4),(r-w,0)],m)

def bolts(count,r,z,w,h,m):
    for i in range(count):
        a = tau*i/count
        box(r*cos(a),r*sin(a),z,w,h,4,m,a,1)

def prism(points,z,d,m):
    loft([[(x,y,z+t) for x,y in points] for t in (0,d)],m)

if not targets or "works" in targets:
    cell(0)  # Impeller blades twist towards their tips.
    for i in range(10):
        a = i*tau/10
        blade = [(12,0,3),(79,12,0),(73,49,6),(15,6,9)]
        for t,m in [(1,steel),(.32,aqua)]:
            add([(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z+2*(1-t))
                 for x,y,z in [(x,y*t,z) for x,y,z in blade]],[(0,1,2),(0,2,3)],m)
    lathe(0,0,0,[(29,0),(24,14),(17,18),(0,20)],ink)
    wheel(21,6,13,aqua)
    cell(1)
    wheel(117,31,0,ink)
    wheel(113,21,6,steel)
    bolts(24,103,13,16,19,blue)
    bolts(12,104,17,6,15,pearl)
    wheel(93,6,9,aqua)
    cell(2)
    box(0,-95,0,159,30,12,steel,b=5)
    box(0,-83,9,119,15,6,ink,b=2)
    box(0,3,10,26,202,15,steel,b=5)
    box(0,6,25,8,194,3,aqua)
    for i in range(5):
        r = 63-5*i
        lathe(0,59-i*31,30+i*20,[(r-8,0),(r,5),(r,12),(r-6,16),(r-15,13),(r-15,2)],brass,64,.32)
        lathe(0,59-i*31,30+i*20,[(r-6,16),(r-9,16)],gold,64,.32)
    cell(3)
    wheel(103,39,0,blue)
    wheel(73,7,6,aqua)
    wheel(99,5,6,brass)
    bolts(32,84,8,11,7,steel)
    bolts(8,93,13,56,28,steel)
    bolts(8,98,17,31,18,ink)
    bolts(8,109,21,6,14,gold)
    cell(4)
    box(0,0,0,228,14,9,steel,b=3)
    for sign in (-1,1):
        for i in range(3):
            x = sign*(43+i*31)
            box(x,0,9,30,109,6,steel,b=2)
            for y in range(-48,49,12):
                box(x,y,15,25,10,2,blue)
            box(x,0,17,1,105,1,aqua)
    box(0,0,10,47,146,24,pearl,b=12)
    for y in (-51,51):
        box(0,y,34,32,14,5,blue,b=2)
    wheel(31,29,34,ink)
    wheel(24,7,41,aqua)
    cell(5)
    prism([(-104,-39),(47,-39),(117,0),(47,39),(-104,39),(-92,0)],0,7,steel)
    box(-19,0,7,143,69,6,ink,b=2)
    for i in range(4):
        x = i*22-42
        box(x,0,13,21,55,6,brass if i%2 else blue,b=2)
        for y in range(-22,23,6):
            box(x,y,19,17,2,1,steel)
    box(-71,0,13,27,54,10,pearl,b=4)
    box(-66,0,23,5,43,3,aqua)
    for y in [-31,31]:
        box(-103,y,9,9,13,5,gold)
    cell(6)
    prism([(-43,-99),(43,-99),(19,46),(-19,46)],0,6,brass)
    for x in [-15,15]:
        box(x,-30,6,7,125,5,ink,b=2)
    box(0,-35,12,68,24,7,pearl,b=3)
    box(0,-100,9,102,19,9,blue,b=4)
    box(0,65,6,54,43,9,aqua,b=4)
    for y in [40,89]:
        box(0,y,15,91,14,8,steel,b=3)
    prism([(-45,94),(45,94),(0,118)],14,4,brass)
    cell(7)
    box(0,0,0,226,113,30,brass,b=8)
    for x in range(-96,97,16):
        box(x,0,30,8,96,6,brass,b=3)
    for x in [-90,90]:
        for y in [-48,48]:
            box(x,y,36,22,10,4,steel,b=1)
    # Planet bands, basalt, ice and volcanic peak.
    cell(8)
    first = len(verts)
    for i in range(40):
        a,b = (i-20)*tau/80,(i-19)*tau/80
        lathe(0,0,0,[(112*cos(t),112*sin(t)) for t in (a,b)],
              [steel,steel,blue,steel,pearl,steel,blue,blue,steel][i%9],96)
    for i in range(first,len(verts)):
        x,y,z = verts[i]
        y -= origin[1]
        verts[i] = x,origin[1]+.28*y-.96*z,.96*y+.28*z
    rng = random.Random(37)
    for index in (9,10,11):
        cell(index)
        groups = [(-27,-17,76),(73,52,40),(-62,91,20),(87,-49,21)] if index==9 else [(0,0,103)]
        for x,y,r in groups:
            n = 11 if index!=10 else 7
            rings = []
            for j,(scale,z) in enumerate([(1,0),(.91,.28),(.47,.59),(.26,.65),(0,.48)]):
                if index==10 and j>1:
                    scale,z = [(0.62,.35),(.34,.38),(0,.43)][j-2]
                ring = []
                for i in range(n):
                    a = tau*i/n+j*.19
                    radius = r*scale*rng.uniform(.78,1.1)
                    ring.append((x+radius*cos(a),y+radius*sin(a)*.78+z*r*.26,r*(z+rng.random()*.17)))
                if rings:
                    m = [blue,steel,pearl,steel] if index==10 else [ink,blue,ink,gold if index==11 else steel]
                    for i in range(n):
                        add([rings[-1][i-1],rings[-1][i],ring[i],ring[i-1]],[(0,1,2),(0,2,3)],m[j-1])
                rings.append(ring)
    cell(12)
    box(0,0,0,218,108,38,ink,b=17)
    box(17,0,39,182,91,17,steel,b=12)
    for x in range(-52,22,24):
        box(x,0,56,14,71,7,ink,b=3)
    box(-91,0,38,26,88,9,brass,b=4)
    cell(13)
    for radius,z,m in [(111,0,pearl),(101,4,ink),(88,7,blue)]:
        lathe(0,0,z,[(radius,0),(radius*.82,15),(radius*.51,30),(0,38)],m,12,.44)
    prism([(-60,12),(61,9),(-30,29)],47,1,aqua)
    cell(14)
    box(0,0,0,232,91,20,steel,b=8)
    box(0,0,20,208,65,9,ink,b=4)
    for i in range(-4,5):
        box(i*21,0,29,11,54,5,blue,-.25,2)
    cell(15)
    wheel(115,110,0,ink)
    wheel(109,12,7,steel)
    bolts(36,84,8,21,9,blue)
    wheel(67,7,9,brass)
    bolts(12,50,12,20,11,steel)
    bake("works",1024,1024)
    origin = (0,0)

# Interpolate the signed fault field on each triangle before lighting it.
# A material per triangle would produce staircase edges at this resolution.
lava = paint((.02,.04,.08))
tree = materials[lava].node_tree
attr = tree.nodes.new("ShaderNodeAttribute")
attr.attribute_name = "fault"
absolute = tree.nodes.new("ShaderNodeMath")
absolute.operation = "ABSOLUTE"
tree.links.new(attr.outputs["Fac"],absolute.inputs[0])
ramp = tree.nodes.new("ShaderNodeValToRGB")
tree.links.new(absolute.outputs[0],ramp.inputs[0])
stops = ramp.color_ramp.elements
stops[0].color = (1,.74,.18,1)
stops[1].color = (0,0,0,1)
stops[1].position = .19
stops.new(.035).color = (1,.22,.025,1)
stops.new(.075).color = (.32,.022,.005,1)
stops.new(.12).color = (.06,.004,.002,1)
shader = tree.nodes.get("Principled BSDF")
tree.links.new(ramp.outputs[0],shader.inputs["Emission Color"])
shader.inputs["Emission Strength"].default_value = 1.65

# Integer Fourier modes keep both height and slope periodic. Extend the mesh
# beyond the camera for shadows and keep the triangle pattern periodic too.
for name in ("sea","rift","frost","lunar"):
    if targets and name not in targets:
        continue
    rng = random.Random(83)
    water = name=="sea"
    n = 192 if water else 128
    modes = [(rng.randint(1,k),rng.choice((-1,1))*rng.randint(1,k)*(4 if water else 1),
              rng.random()*tau,1/k**.96) for k in (3,5,8,13,22,39) for _ in range(4)]
    points, heights = [], []
    margin = n//4
    side = n+2*margin+1
    for i in range(-margin,n+margin+1):
        for j in range(-margin,n+margin+1):
            u = i+.32*sin(37*tau*(i+3*j)/n)
            row = j+.32*cos(23*tau*(3*i-j)/n)
            x,y = (u/n-.5)*768,(row/n-.5)*768
            v = sum(sin(tau*(u*a+row*b)/n+c)*weight for a,b,c,weight in modes)
            if name=="rift":
                z = 84*abs(v)**.66
            elif water:
                z = v*9
            elif name=="frost":
                z = 38*round(v*2)/2 + 7*v
            else:
                z = v*65
                for cx,cy,r in [(0,48,117),(-188,-263,66),(302,-108,49),(-234,273,104),(218,205,81)]:
                    u = (((x-cx+384)%768-384)**2+((y-cy+384)%768-384)**2)**.5/r
                    z += r*max(0,min(.48*(1.17-u),u-.77)) - r*.27*max(0,1-u*u)
            points.append((x,y,z))
            heights.append(v)
    verts.extend(points)
    for i in range(side-1):
        for j in range(side-1):
            k = i*side+j
            for tri in [(k,k+side,k+1),(k+1,k+side,k+side+1)]:
                faces.append(tri)
                mid = sorted(heights[t] for t in tri)[1]
                if name=="rift":
                    m = lava
                elif water:
                    m = steel if mid>.91 else blue if mid>-.38 else ink
                elif name=="frost":
                    m = pearl if mid>.41 else steel if mid>-.15 else blue if mid>-.43 else ink
                else:
                    m = steel
                slots.append(m)
    bake(name,768,768,heights if name=="rift" else None)

if not targets or "matrix" in targets:
    box(0,0,-8,1200,1200,8,ink)
    for i in range(-4,4):
        for j in range(-4,4):
            origin = (i*128+64,j*128+64)
            box(0,0,0,124,124,7,blue,b=3)
            box(0,0,7,110,110,5,ink,b=2)
            for k in range(4):
                box(-43+k*6,0,12,2,91,2,steel if k else aqua)
                box(14,44-k*6,12,61,2,2,steel)
                box(12+k*7,-35,12,4,14,2,brass)
            box(12,0,12,55,43,9,blue,b=3)
            box(12,0,21,39,29,4,steel,b=1)
    bake("matrix",768,768)

if not targets or "hulls" in targets:
    # Keel stations (x, half-beam, crown height) and the outboard chine on
    # one side of each airframe, indexed in the order used in hulls.mjs.
    frames = [
        ([(-14,4,2),(-9,6,5),(3,6,6),(22,.1,.3)], [(-9,6),(3,6),(-12,16)]),
        ([(-10,4,2),(-6,7,5),(4,7,5),(13,4,3),(18,.1,.3)], [(-16,6),(2,6),(12,14),(-13,11)]),
        ([(-15,3,3),(-10,8,6),(8,8,6),(17,5,3)], [(-16,9),(-10,6),(8,7),(6,13),(-11,13)]),
        ([(-16,4,2),(-8,7,4),(0,5,6),(23,.1,.3)], [(-10,16),(-8,6),(0,4),(-3,13)]),
        ([(-12,3,2),(-9,9,6),(8,9,6),(12,6,5),(18,.1,1)], [(-17,7),(12,6),(15,12),(6,14),(-10,14)]),
        ([(-12,.1,1),(-7,8,4),(0,7,6),(22,.1,.3)], [(-19,12),(-12,0),(7,6),(-7,15),(-3,8)]),
    ]
    for i,(stations,wing) in enumerate(frames):
        origin = ((i%3-1)*48,(.5-i//3)*48)
        for side in (-1,1):
            for (x,w,h),(u,v,k) in zip(stations,stations[1:]):
                for a,b,m in [(0,.45,pearl),(.45,.84,steel),(.84,1,ink)]:
                    strip = [(p,side*t*r,z*(1-t*t)) for p,r,z,t in
                             [(x,w,h,a),(u,v,k,a),(u,v,k,b),(x,w,h,b)]]
                    add(strip,[(0,1,2),(0,2,3)] if side==1 else [(2,1,0),(3,2,0)],m)
            tip = (sum(x for x,y in wing)/len(wing),side*sum(y for x,y in wing)/len(wing),3)
            for j,(x,y) in enumerate(wing):
                u,v = wing[j-1]
                add([(u,v*side,0),(x,y*side,0),tip],[(0,1,2) if side==1 else (2,1,0)],steel if j%2 else blue)
        for x in (-10,-8):
            box(x,0,6,1,5,1,ink)
    scene.render.resolution_percentage = 100
    scene.render.pixel_aspect_x = scene.render.pixel_aspect_y = 1
    bake("hulls",144,576)

if not targets or "traffic" in targets:
    # Moving props use separate pivots. The gondola hangs from its top pin,
    # while the train, cargo tug and hydrofoil travel nose-first along +X.
    def prop(i):
        global origin
        origin = ((i%3-1)*256,(1-i//3)*256)

    prop(0)
    box(0,0,0,232,80,22,blue,b=10)
    box(0,0,22,216,70,19,pearl,b=12)
    box(0,0,41,175,40,9,steel,b=4)
    for side in (-1,1):
        for x in range(-80,90,25):
            box(x,side*27,36,19,9,6,aqua,b=2)
        box(side*99,0,36,12,53,7,ink,b=3)
        box(side*110,0,23,5,35,3,gold)
    for x in (-53,53):
        box(x,0,50,48,31,5,blue,b=2)
        for k in range(-2,3):
            box(x+k*8,0,55,4,25,2,steel)

    prop(1)
    prism([(-102,-39),(37,-39),(88,-21),(117,0),(88,21),(37,39),(-102,39)],0,7,pearl)
    box(-18,0,7,154,65,13,blue,b=6)
    box(-6,0,20,116,54,10,pearl,b=5)
    box(33,0,30,18,48,5,aqua,b=2)
    for sign in (-1,1):
        box(-27,sign*34,16,96,10,6,brass,b=2)
        box(-97,sign*22,12,34,17,9,ink,b=3)
        box(-9,sign*13,30,52,15,7,steel,b=3)

    prop(2)
    coral = paint((1,.082,.018),.65)
    for j in range(10):
        y = (j-4.5)*15
        w = 151-abs(y)**2*.012
        box(0,y,0,w,18,23,coral if j%2 else gold,b=6)
    for sign in (-1,1):
        box(0,sign*78,4,108,16,18,brass,b=6)
        box(0,sign*87,4,79,6,6,gold)
    box(0,-103,2,10,30,5,gold)
    prism([(-20,-8),(0,-36),(20,-8),(0,20)],26,3,pearl)

    prop(3)
    wheel(101,39,0,brass)
    bolts(18,103,2,35,23,brass)
    bolts(6,42,1,69,18,steel)
    wheel(91,5,7,gold)
    wheel(38,25,5,brass)
    bolts(12,75,10,7,7,ink)

    prop(4)
    lathe(0,0,0,[(108,0),(108,10),(101,18),(0,18)],brass,32)
    wheel(102,10,18,gold)
    bolts(32,84,19,7,6,pearl)
    prism([((72 if i%2==0 else 31)*cos((i+2.5)*tau/10),
            (72 if i%2==0 else 31)*sin((i+2.5)*tau/10)) for i in range(10)],18,6,gold)

    prop(5)
    box(-6,0,0,182,91,16,steel,b=7)
    for sign in (-1,1):
        box(-32,sign*59,0,168,39,18,blue,b=8)
        box(-109,sign*59,18,11,30,7,pink,b=3)
        box(15,sign*59,18,50,27,6,pearl,b=3)
    box(76,0,16,58,99,19,pearl,b=8)
    box(90,0,35,17,70,6,aqua,b=2)
    for x in (-69,-30,9):
        box(x,0,16,34,80,16,brass,b=4)
        for y in range(-30,36,10):
            box(x,y,32,28,4,3,steel)

    prop(6)
    wheel(105,55,0,ink)
    wheel(98,36,6,brass)
    bolts(8,80,13,30,30,pearl)
    wheel(55,50,5,blue)
    wheel(33,29,12,gold)

    prop(7)
    box(0,76,0,13,82,9,steel)
    box(0,104,9,60,15,6,brass)
    box(0,-21,0,187,154,28,brass,b=21)
    box(0,-4,28,168,80,9,ink,b=4)
    for x in (-54,0,54):
        box(x,-3,37,44,65,7,steel,b=3)
        box(x,17,44,36,10,3,aqua)
    box(0,-68,28,128,9,7,gold)

    prop(8)
    for x,y,a in [(-42,-15,.57),(45,-4,-.36),(0,10,.12)]:
        def tip(u,v,z):
            return (x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z)
        points = [tip(0,105,4),tip(-34,44,8),tip(-18,-87,9),tip(14,-79,8),
                  tip(31,35,6),tip(-3,34,57),tip(1,-69,28)]
        for face,m in [((0,1,5),pearl),((1,2,6,5),steel),((5,6,3,4),blue),((4,0,5),aqua)]:
            add(points,[face],m)
    bake("traffic",768,576)
