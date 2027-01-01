"""Draws the outfit of a roleplay character as real 3D objects (Blender, `pip install bpy pillow numpy`): hat, fur coat with jacket and chains, and a
piece of fur for the sleeves. Same units, light and rules (no green!) as make_character_props.py.
  python scripts/make_character_outfit.py OUT_DIR body | fur
  python scripts/make_character_outfit.py OUT_DIR hat 0/4        every view of the hat, here part 0 of 4 (run the parts at the same time)
  python scripts/make_character_outfit.py OUT_DIR hat 12 0       one view: yaw 12, pitch 0
  python scripts/make_character_outfit.py OUT_DIR pack DEST_DIR  makes hat.webp, coat.webp and fur.webp
Keep the sizes the same as in site/assets/characters/aura-seth/art.json. The page (core/character-wear.js) cuts the coat to the streamer's own clothes."""
import sys, math, os, pathlib
import numpy as np
import make_character_props as P
YAWS, PITCHES = list(range(-36, 37, 9)), [p / 2 for p in range(-36, 37, 9)]      # a hat is wide: small steps, or its brim looks double
Q = float(os.environ.get('QUICK', 1))                              # QUICK=.3 = fewer hairs and a smaller picture, for a quick look
rng=np.random.default_rng(7)
def smooth(k):return k*k*(3-2*k)
def lerpk(z,keys):
    zs=[k[0] for k in keys];vs=[k[1] for k in keys];return float(np.interp(z,zs,vs))
def mesh(bpy,s,name,v,f,mat,parent=None,sub=0):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(map(float,x)) for x in v],[],f);m.materials.append(mat)
    for p in m.polygons:p.use_smooth=True
    o=bpy.data.objects.new(name,m);s.collection.objects.link(o);o.parent=parent
    if sub:
        q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    return o
def grid(fn,nu,nv,closed=False):
    v=[fn(i/(nu if closed else nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)];f=[]
    for j in range(nv-1):
        for i in range(nu if closed else nu-1):
            a=j*nu+i;b=j*nu+(i+1)%nu;f.append((a,b,b+nu,a+nu))
    return v,f
def fur(bpy,s,pts,nrm,down,length,radius,mat,parent=None,clump=.5,steps=6):
    """pts,nrm,down: n x 3. Every strand leaves along the normal and bends down"""
    n=len(pts);h=bpy.data.hair_curves.new('fur');h.add_curves([steps]*n)
    L=length*(.65+.6*rng.random(n))[:,None]
    lock=np.floor(pts*6);key=(lock@np.array([12.9898,78.233,37.719]));jit=np.stack([np.sin(key*43.1),np.sin(key*17.7+1),np.sin(key*29.3+2)],1)*.35
    d0=nrm*.75+down*.55+jit*clump+rng.normal(0,.13,(n,3));d1=nrm*.05+down*1.1+jit*clump+rng.normal(0,.10,(n,3))
    pos=np.zeros((n,steps,3));pos[:,0]=pts;cur=pts.copy()
    for k in range(1,steps):
        t=k/(steps-1);d=d0*(1-t)+d1*t;d/=np.linalg.norm(d,axis=1)[:,None];cur=cur+d*L/(steps-1);pos[:,k]=cur
    h.attributes['position'].data.foreach_set('vector',pos.astype('f').ravel())
    r=np.tile(np.linspace(1,.12,steps),(n,1))*radius;a=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',r.astype('f').ravel())
    h.materials.append(mat);o=bpy.data.objects.new('fur',h);s.collection.objects.link(o);o.parent=parent;return o
def furmat(bpy,root,tip):
    m=bpy.data.materials.new('fur');m.use_nodes=True;nt=m.node_tree;p=nt.nodes['Principled BSDF'];i=nt.nodes.new('ShaderNodeHairInfo');r=nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color=(*root,1);r.color_ramp.elements[1].color=(*tip,1);r.color_ramp.elements[0].position=.25
    nt.links.new(i.outputs['Intercept'],r.inputs[0]);nt.links.new(r.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.38;p.inputs['Specular IOR Level'].default_value=.6
    return m
BODY=dict(w=9.0,h=6.6,px=1500);BZ=-4.1     # the picture's middle is 4.1 under the eyes
HAT=dict(w=5.6,h=3.4,px=704);HZ=1.15
def shift(s,z):
    s.camera.location.z=z
    for o in s.objects:
        if o.type=='LIGHT':o.location.z+=z
def body(out):
    bpy,s=P.scene(BODY);s.cycles.samples=round(48*Q**.5);s.render.resolution_percentage=100 if Q==1 else 50;shift(s,BZ)
    gold=P.material(bpy,'gold',(.93,.56,.15),1,.2);velvet=P.material(bpy,'velvet',(.020,.003,.007),0,.8);velvet.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.35;velvet.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value=(.55,.12,.2,1)
    dark=P.material(bpy,'dark',(.01,.008,.007),0,.9)
    W=[(-9,3.9),(-6.2,3.72),(-4.4,3.45),(-3.45,3.05),(-2.95,2.5),(-2.6,1.75),(-2.35,1.15),(-2.1,.95),(-1.6,.88)]
    D=[(-9,1.7),(-4.4,1.55),(-3.2,1.25),(-2.6,.95),(-2.1,.85),(-1.6,.80)]
    def skin(a,z,g=0):   # a: angle, 0 = front
        w=lerpk(z,W)+g;d=lerpk(z,D)+g;e=.86
        x=math.copysign(abs(math.sin(a))**e,math.sin(a))*w;y=.45-math.copysign(abs(math.cos(a))**e,math.cos(a))*d
        return np.array([x,y,z])
    zs=np.linspace(-8.2,-1.72,60)
    v,f=grid(lambda u,t:skin((u-.5)*math.pi*1.1,-8.2+6.48*t,-.02),80,70);mesh(bpy,s,'jacket',v,f,velvet)
    # collar edge and the front line, gold piping and buttons
    P.tube(bpy,s,[tuple(skin(a,-1.74,.02)) for a in np.linspace(-1.9,1.9,24)],.035,gold)
    P.tube(bpy,s,[tuple(skin(a,-2.16,.03)) for a in np.linspace(-1.9,1.9,24)],.022,gold)
    P.tube(bpy,s,[tuple(skin(0,z,.03)) for z in np.linspace(-1.74,-8,40)],.02,gold)
    for z in np.arange(-2.75,-8,-.62):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.115,location=skin(.0,z,.06));o=bpy.context.object;o.scale=(1,.55,1);o.data.materials.append(gold)
        for p in o.data.polygons:p.use_smooth=True
    # embroidery: gold scrolls left and right of the buttons and on the collar
    def scroll(cx,cz,r,sgn):
        return [(cx+sgn*(r*(1-k/26))*math.cos(k*.42),cz+(r*(1-k/26))*math.sin(k*.42)) for k in range(24)]
    def onto(x,z,g=.035):
        lo,hi=-1.5,1.5
        for _ in range(30):
            m=(lo+hi)/2
            if skin(m,z,g)[0]<x:lo=m
            else:hi=m
        return tuple(skin(lo,z,g))
    for z in np.arange(-3.0,-8,-.52):
        for sg in(-1,1):
            P.tube(bpy,s,[onto(a,b) for a,b in scroll(sg*.40,z,.20,sg)],.016,gold)
            P.tube(bpy,s,[onto(a,b) for a,b in scroll(sg*.66,z-.25,.13,-sg)],.013,gold)
    for x in np.linspace(-.72,.72,7):
        if abs(x)>.1:P.tube(bpy,s,[onto(a,b) for a,b in scroll(x,-1.95,.10,1 if x>0 else -1)],.012,gold)
    # coat: covers shoulders and arms, open in front
    def edge(z):return lerpk(z,[(-9,1.55),(-5,1.25),(-3.4,1.0),(-2.5,.92),(-2.1,.95)])   # half opening in x
    def coat(a,z,g):return skin(a,z,g)
    v,f=[],[]
    nu,nv=60,70
    for sg in(-1,1):
        base=len(v)
        for j in range(nv):
            z=-8.4+(-2.25+8.4)*j/(nv-1)
            lo,hi=0,1.57
            for _ in range(25):
                m=(lo+hi)/2
                if coat(m,z,.28)[0]<edge(z):lo=m
                else:hi=m
            for i in range(nu):
                a=lo+(2.3-lo)*i/(nu-1);v.append(coat(a,z,.28)*np.array([sg,1,1]))
        for j in range(nv-1):
            for i in range(nu-1):
                q=base+j*nu+i;f.append((q,q+1,q+nu+1,q+nu))
    mesh(bpy,s,'coat',v,f,dark)
    V=np.array(v)
    def sample(n,collar):
        fa=np.array(f);A,B,C,E=(V[fa[:,k]] for k in range(4));ar=np.linalg.norm(np.cross(B-A,E-A),axis=1)
        cen=(A+C)/2
        if collar:ar=ar*(np.abs(cen[:,0])<np.array([edge(z) for z in cen[:,2]])+.95)
        ar=ar*(cen[:,1]<1.2)
        k=rng.choice(len(fa),n,p=ar/ar.sum());u,w=rng.random((2,n,1))
        p=A[k]*(1-u)*(1-w)+B[k]*u*(1-w)+C[k]*u*w+E[k]*(1-u)*w;c=np.stack([np.zeros(n),np.full(n,.45),p[:,2]-.25],1);nn=p-c;nn/=np.linalg.norm(nn,axis=1)[:,None]
        return p,nn
    fm=furmat(bpy,(.012,.007,.005),(.16,.085,.045));fc=furmat(bpy,(.02,.012,.008),(.30,.17,.09))
    n=int(Q*150000)
    p,nn=sample(n,False);dn=np.tile([0,0,-1.],(n,1));dn[:,0]+=np.sign(p[:,0])*.35;fur(bpy,s,p,nn,dn,.42,.0075,fm)
    n=int(Q*90000);p,nn=sample(n,True);dn=np.tile([0,-.1,-.8],(n,1));dn[:,0]+=np.sign(p[:,0])*.9;fur(bpy,s,p+nn*.12,nn,dn,.62,.008,fc)
    # two heavy chains that lie on the jacket
    def chainline(top,low,half):
        pts=[]
        for t in np.linspace(-1,1,1501):
            x=half*math.sin(t*math.pi/2);z=top+(low-top)*math.cos(t*math.pi/2)**1.25;pts.append(onto(x,z,.10))
        return pts
    links(bpy,s,chainline(-2.2,-4.05,.98),gold,1.25)
    links(bpy,s,chainline(-2.2,-5.2,1.12),gold,1.0)
    s.render.filepath=str(out/'body.png');bpy.ops.render.render(write_still=True)
def hat(out,views):
    bpy,s=P.scene(HAT);shift(s,HZ);root=bpy.data.objects.new('r',None);s.collection.objects.link(root);tilt=bpy.data.objects.new('t',None);s.collection.objects.link(tilt);tilt.parent=root
    felt=P.material(bpy,'felt',(.007,.005,.006),0,.62);b=felt.node_tree.nodes['Principled BSDF'];b.inputs['Sheen Weight'].default_value=.12;b.inputs['Sheen Tint'].default_value=(.7,.6,.6,1)
    gold=P.material(bpy,'gold',(.93,.56,.15),1,.22);band=P.material(bpy,'band',(.80,.47,.12),1,.38)
    cy,z0=1.25,.78
    def crown(u,t):
        a=u*2*math.pi;r=1.47-.14*t-.10*t*t;r*=(1 if t<.86 else math.sqrt(max(0,1-((t-.86)/.14)**2))*.98+.02)
        x=r*math.sin(a)*(1-.10*t);y=cy-r*1.14*math.cos(a);h=1.62
        z=z0+h*min(t,.86)/.86+(0 if t<.86 else .16*math.sin((t-.86)/.14*math.pi/2))
        front=max(0,math.cos(a));k=smooth(max(0,min(1,(t-.35)/.6)))
        pinch=k*.24*math.exp(-((abs(math.sin(a))-.55)/.28)**2)*(front>0);y+=pinch*.8;x*=1-pinch*.55
        if t>.8:z-=.34*math.exp(-(x/.33)**2)*k*(1 if y<cy+.9 else .5)   # the crease on top
        return(x,y,z+.10*front*k)
    v,f=grid(crown,96,48,True);mesh(bpy,s,'crown',v,f,felt,tilt,1)
    def brim(u,t,top=0):
        a=u*2*math.pi;R=1.44+t*(1.02+.10*math.cos(a));x=R*math.sin(a);y=cy-R*1.10*math.cos(a);z=z0+top+t*t*(.34*abs(math.sin(a))**2-.20*max(0,math.cos(a))+.10*max(0,-math.cos(a)))
        return(x,y,z)
    for top in(.02,-.03):
        v,f=grid(lambda u,t:brim(u,t,top),96,14,True);mesh(bpy,s,'brim',v,f,felt,tilt,1)
    P.tube(bpy,s,[brim(u,1,-.005) for u in np.linspace(0,1,64,endpoint=False)],.035,gold,True,tilt)
    def bn(u,t):
        x,y,z=crown(u,.02+t*.21);k=1.022;return(x*k,cy+(y-cy)*k,z)
    v,f=grid(bn,96,8,True);mesh(bpy,s,'band',v,f,band,tilt)
    for t in(0,1):P.tube(bpy,s,[bn(u,t) for u in np.linspace(0,1,64,endpoint=False)],.022,gold,True,tilt)
    tilt.rotation_euler=(math.radians(-3),math.radians(4),0)
    P.holdout(bpy,s,(0,1.42,.1),(1.30,1.5,1.75),root)
    for yaw,pitch in views:
        root.rotation_euler=(math.radians(pitch),0,math.radians(yaw));s.render.filepath=str(out/f'hat_{yaw}_{pitch:g}.png');bpy.ops.render.render(write_still=True)
def links(bpy,s,pts,mat,k):
    from mathutils import Vector,Matrix
    V=[Vector(p) for p in pts];L=[0]
    for a,b in zip(V,V[1:]):L.append(L[-1]+(b-a).length)
    n=round(L[-1]/(.118*k));step=L[-1]/n;j=0
    c=[(.118*k*math.copysign(abs(math.cos(a))**.8,math.cos(a)),.078*k*math.copysign(abs(math.sin(a))**.8,math.sin(a)),.018*k*math.sin(2*a)) for a in [2*math.pi*i/24 for i in range(24)]]
    proto=P.tube(bpy,s,c,.034*k,mat,True)
    for i in range(n+1):
        while j<len(V)-2 and L[j+1]<i*step:j+=1
        o=proto if i==0 else bpy.data.objects.new('link',proto.data)
        if i:s.collection.objects.link(o)
        T=(V[min(len(V)-1,j+8)]-V[max(0,j-8)]).normalized();out_=Vector((V[j].x*.5,-1,.15)).normalized();N=(out_-T*out_.dot(T)).normalized();B=T.cross(N)
        o.matrix_world=Matrix.Translation(V[j])@Matrix((T,B,N)).transposed().to_4x4()@Matrix.Rotation(math.radians(33),4,'X')


FUR=dict(w=3.0,h=3.0,px=512)
def furpiece(out):
    """flat fur, for the sleeves: the page repeats it mirrored"""
    bpy,s=P.scene(FUR);s.cycles.samples=40
    n=int(Q*70000);p=np.stack([rng.uniform(-1.9,1.9,n),np.zeros(n),rng.uniform(-1.7,2.1,n)],1);nn=np.tile([0,-1.,0],(n,1));dn=np.tile([.25,0,-1.],(n,1))
    v=[(-3,.02,-3),(3,.02,-3),(3,.02,3),(-3,.02,3)];mesh(bpy,s,'base',v,[(0,1,2,3)],P.material(bpy,'dark',(.01,.008,.007),0,.9))
    fur(bpy,s,p,nn,dn,.42,.0075,furmat(bpy,(.012,.007,.005),(.16,.085,.045)));s.render.filepath=str(out/'fur.png');bpy.ops.render.render(write_still=True)


def pack(out,dest):
    from PIL import Image
    dest=pathlib.Path(dest);w=HAT['px'];h=round(w*HAT['h']/HAT['w']);im=Image.new('RGBA',(w*len(YAWS),h*len(PITCHES)))
    for r,p in enumerate(PITCHES):
        for c,y in enumerate(YAWS):im.paste(Image.open(out/f'hat_{y}_{p:g}.png'),(c*w,r*h))
    im.save(dest/'hat.webp',quality=82,alpha_quality=90,method=6);Image.open(out/'body.png').save(dest/'coat.webp',quality=88,alpha_quality=92,method=6);Image.open(out/'fur.png').convert('RGB').save(dest/'fur.webp',quality=88,method=6)
    print(w,h,im.size,[(f.name,f.stat().st_size//1024) for f in dest.glob('*.webp')])


if __name__=='__main__':
    out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True);what,rest=sys.argv[2],sys.argv[3:]
    if what=='body':body(out)
    elif what=='fur':furpiece(out)
    elif what=='pack':pack(out,rest[0])
    elif len(rest)==2:hat(out,[(int(rest[0]),float(rest[1]))])
    else:
        i,n=map(int,(rest or ['0/1'])[0].split('/'));hat(out,[(y,p) for y in YAWS for p in PITCHES][i::n])
