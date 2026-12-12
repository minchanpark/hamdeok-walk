const vertex = `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float bend;
layout(location=4) in float type;
uniform float seconds;
uniform vec3 eye;
uniform mat3 basis;
uniform vec2 scale;
out vec3 p,n,c,shade;
flat out int kind;
void main(){
 p=position;
 if(bend>0.)p+=vec3(.084,-.018,.04)*bend*(sin(seconds*2.5-p.z*.73-p.x)+.32*sin(seconds*5.+p.x*2.));
 vec3 q=p-vec3(2,2,78);
 shade=vec3(dot(q,vec3(.388,0.,.922))/144.,dot(q,vec3(.409,.896,-.172))/83.,-dot(q,vec3(-.826,.443,.348))/168.);
 #ifdef SHADOW
 gl_Position=vec4(shade,1.);
 #else
 vec3 v=(p-eye)*basis;
 gl_Position=vec4(v.xy*scale,v.z-.086,v.z);
 n=normal;c=color;kind=int(type);
 #endif
}`;
const common = `
const vec3 air=vec3(.828,.898,.965);
const vec3 sun=vec3(-.826,.443,.348);
uniform sampler2D paletteMap;
vec3 photo(float row,float u){return textureLod(paletteMap,vec2((.5+31.*clamp(u,0.,1.))/32.,(row+.5)/3.),0.).rgb;}
vec3 skyColor(vec3 d){
 vec2 uv=vec2(atan(d.x,d.z)/6.2831853+.775,.966-asin(clamp(d.y,0.,1.))*.985);
 vec3 s=textureLod(sky,uv,0.).rgb;
 s=pow(s,vec3(1.43,1.17,1.03))*vec3(1.037,1.107,1.13);
 float glow=pow(max(dot(d,sun),0.),8.);
 s=mix(air,s,smoothstep(-.03,.123,d.y)*.94);
 return s+vec3(.21,.178,.115)*glow;
}
float noise(vec2 q){
 vec2 f=fract(q);
 return textureLod(field,(floor(q)+f*f*(3.-2.*f)+.5)/512.,0.).r;
}
float fbm(vec2 p){
 float v=0.,a=.53;
 for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.65,1.19,-1.19,1.65)*p+13.;a*=.5;}
 return v;
}
float sq(float x){return x*x;}
float shore(float z){
 return 15.+9.*sin(z*.027)-41.*smoothstep(-125.,-50.,z)-68.*smoothstep(-58.,-18.,z)+54.*smoothstep(-18.,10.,z)+15.*smoothstep(34.,56.,z)-24.*smoothstep(118.,168.,z)-63.*smoothstep(160.,201.,z)+60.*smoothstep(204.,265.,z)+1.5*sin(z*.101)+.55*sin(z*.214);
}

`;
const surface = `
in vec3 p,n,c,shade;
flat in int kind;
uniform vec3 eye;
uniform vec2 res;
uniform float seconds;
uniform bool mirror;
uniform highp sampler2DShadow shadowMap;
uniform sampler2D field,sky,sand,rock,hill,sandN,stoneN,wood;
out vec4 outColor;
${common}
float visibility(vec3 coord){
 vec3 uv=coord*.5+.5;
 float vis=0.;
 vec2 size=1./vec2(textureSize(shadowMap,0));
 for(int i=0;i<5;i++){
    vec2 off=vec2(cos(float(i)*2.4),sin(float(i)*2.4))*size*sqrt(float(i))*.69;
    vis+=texture(shadowMap,vec3(uv.xy+off,uv.z-.00105));
 }
 return mix(vis*.2,1.,smoothstep(.89,.99,max(abs(coord.x),abs(coord.y))));
}
vec3 stone(vec2 uv,vec3 normal){
 vec3 a=abs(normal);
 vec2 st=a.y>max(a.x,a.z)?uv:vec2(a.x>a.z?p.z:p.x,p.y);
 vec3 albedo=texture(rock,st*.52).rgb;
 float patches=fbm(st*2.6),pores=fbm(st*70.);
 float value=dot(albedo,vec3(.34,.5,.16))+.184*(pores-.5);
 float rough=clamp(value*2.4+patches*.6-.31,0.,1.);
 vec3 col=photo(2.,rough)*(.49+value*1.75+.34*pores);
 col*=.71+.38*smoothstep(.055,.73,p.y);
 return col;
}
void main(){
 if(mirror && p.y<-.024)discard;
 vec3 d=p-eye,N=normalize(n),col=c;
 float dist=length(d);
 vec2 q=p.xz;
 if(kind==4){
   if(c.x>.984)discard;
   vec3 h=texture(hill,c.xy).rgb;
   if(h.b-h.g>.036 && h.b>.38 && c.y<.913)discard;
   if(c.y<.953 && h.b>.55 && h.g>.38 && c.x<.77)discard;
   if(c.x<.032)discard;
   h=pow(h,vec3(.883,.84,.95))*vec3(1.,1.058,.96);
   h+=vec3(.022,.036,.039);h=mix(h,air,.3*smoothstep(.58,.98,c.x));
   outColor=vec4(mix(h,air,.126),1.);return;
 }
 float vis=visibility(shade);
 float depth=shore(q.y)-q.x;
 float sunGloss=0.;
 float wet=0.;
 if(kind==0){
    vec3 grains=texture(sand,q*.23).rgb;
    vec2 bump=texture(sandN,q*.188).rg-.5;
    float f=fbm(q*.81),g=fbm(q*.18);
    float amp=smoothstep(-.3,2.,-depth);
    vec2 m=bump*5.45+vec2(dFdx(f),dFdy(f))*.12;
    N=normalize(N+vec3(m.x,0.,m.y)*amp);
    float detail=fbm(q*6.);
    float intensity=.79+.21*(g-.5)+.27*(f-.5)+.31*(detail-.5);
    N=normalize(N+vec3(noise(q*19.)-.5,0.,noise(q*21.)-.5)*.15*amp);
    col=photo(1.,intensity)*vec3(1.072,1.051,1.012)+1.03*(grains.r-.56)+.052*(f-.5);
    wet=1.-smoothstep(.76,2.72,-depth+.69*f);
    col*=mix(vec3(1.),vec3(.718,.732,.751),wet);
    col=mix(col,vec3(.84,.813,.715)+(grains.r-.56)*.87+.079*(g-.5),1.-smoothstep(-.27,.01,p.y));
    float land=smoothstep(40.,46.,q.x+2.*f)+(1.-smoothstep(4.,12.,q.y+f))*smoothstep(-10.,0.,q.x+f);
    land=max(land,smoothstep(143.,169.,p.z+4.*f)*(1.-smoothstep(226.,248.,p.z))*smoothstep(1.,6.,-depth));
    col=mix(col,vec3(.475,.507,.254)*(.56+f*.5+g*.42),min(1.,land));
    if(p.x>50.)col=mix(col,vec3(.536,.539,.512)*(.81+.29*f),smoothstep(50.,55.,p.x));
 }else if(kind==9){
   if(abs(N.y)<.6){
     vec2 wall=vec2(abs(N.x)>.5?p.z:p.x,p.y-4.);
     vec2 id=floor(wall/vec2(2.85,3.13));
     vec2 uv=fract(wall/vec2(2.85,3.13));
     float frame=smoothstep(.0,.046,min(min(uv.x,.99-uv.x)-.144,min(uv.y,.99-uv.y)-.203));
     vec3 glass=mix(vec3(.095,.15,.183),vec3(.462,.578,.623),noise(id+floor(p.xz)));
     col=mix(col,glass,frame);
     col*=.85+.16*smoothstep(0.,.14,uv.y);
   }
 }else if(kind==10){
    col+=skyColor(reflect(normalize(d),N))*.22+noise(floor(q*2.))*.092;
 }else if(kind==11){
    col*=.62+fbm(q*.059)*.81;
 }else if(kind==12){
    col=vec3(.17,.321,.391);
 }else if(kind==2){
    vec2 st=vec2(q.x+p.y*.52,q.y+p.y*.83);
    vec3 perturb=texture(stoneN,st*.51).rgb*2.-1.;
    vec2 grains=texture(stoneN,st*3.1).rg-.5;
    N=normalize(N+.68*vec3(perturb.x+grains.x,perturb.y+grains.y,perturb.y-perturb.x));
    col=stone(q,normalize(n))*(.58+1.6*c.r);
    sunGloss=.11+.33*(1.-smoothstep(.01,.28,p.y));
 }else if(kind==3){
    vec2 uv=abs(N.y)>.75?vec2(p.z,p.x):vec2(p.x+p.z,p.y);
    float grain=texture(wood,uv*vec2(.41,.32)).r;
    col*=.07+1.81*grain+.17*noise(uv*144.);
    col+=.048*(fbm(uv*vec2(87.,4.))-.5);
    sunGloss=.042;
 }else if(kind==5){
    float v=fbm(p.xz*6.+p.y);if(c.g<.49 && v<.25)discard;
    col=col*vec3(.83,.81,.92)*(.41+v*.83);
 }else if(kind==6){
    col*=vec3(.866,.863,.823);
 }else if(kind==7){
    col*=.85+.086*noise(q*143.);
 }
 float direct=max(0.,dot(N,sun));
 float scatter=clamp(.5+.5*N.y,0.,1.);
 vec3 ambient=mix(vec3(.35,.347,.35),vec3(.606,.687,.789),scatter);
 vec3 illumination=ambient+vec3(1.,.878,.695)*direct*vis;
 if(kind==5||kind==6) illumination+=vec3(.28,.246,.138)*abs(dot(N,sun))*vis;
 if(kind==7)illumination=mix(illumination,vec3(.97,.947,.88),.53);
 col*=illumination;
 vec3 ray=normalize(d);
 float spec=max(0.,dot(reflect(ray,N),sun));
 col+=vis*sunGloss*pow(spec,26.);
 if(kind==0&&p.y>-.22&&wet>.0){
    float fresnel=pow(1.-max(.0,-ray.y),4.);
    col=mix(col,skyColor(reflect(ray,vec3(0.,1.,0.))),fresnel*.58*wet*smoothstep(-.22,.012,p.y));
 }
 float fog=1.-exp(-dist*mix(.00168,.00033,smoothstep(2.,32.,eye.y))-.00000132*dist*dist);
 if(kind==0){
   col*=vec3(1.068,1.064,1.05);
   if(abs(q.y-75.)>180.)col=mix(col,vec3(.295,.381,.244)*(.71+.65*fbm(q*.11)),smoothstep(180.,232.,abs(q.y-75.))*smoothstep(0.,3.,p.y));
 }
 if(kind==9)col*=vec3(.93,.966,.98);

 if(kind==12)fog=.829+.132*smoothstep(735.,1150.,p.x);
 col=mix(col,air,fog);
 col=mix(col,air,smoothstep(770.,1570.,abs(q.y)));
 if(kind==11&&abs(q.y)>560.){
   float farFog=smoothstep(600.,1670.,abs(q.y));
   col=mix(col,mix(vec3(.408,.556,.629),air,farFog),smoothstep(560.,777.,abs(q.y)));
 }

 outColor=vec4(col,1.);
}

`;
const background = `
out vec2 st;
void main(){
  st=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  gl_Position=vec4(st,.99999,1.);
}`;
const horizon = `
in vec2 st;
uniform sampler2D sky,field;
uniform mat3 basis;
uniform vec2 scale,res;
uniform float seconds;
out vec4 outColor;
${common}
void main(){
    vec3 d=normalize(basis*vec3(st/scale,1.));
    vec2 angle=vec2(atan(d.x,d.z),asin(d.y));
    vec3 c=skyColor(d);
    c=mix(c,vec3(.801,.88,.964),smoothstep(.21,.95,d.x)*.35);
    float t=mod(seconds,45.);
    for(int i=0;i<4;i++){
        float j=float(i);
        vec2 q=angle-vec2(-.41-.045*t+j*.061,.119+.051*sin(j*4.63)+.018*sin(t*.77+j));
        if(abs(q.x)<.024&&abs(q.y)<.024){
            q.y+=q.x*(.12+.26*sin(t+j));
            q/=.014-j*.0017;
            float x=abs(q.x), flap=.57*sin(10.*(t+.6*j))*smoothstep(.15,.78,sin(2.7*(t+.6*j)));
            float y=.27*sin(x*3.45)+flap*x;
            float wing=abs(q.y-y)-.071*(1.-x);
            float bird=(1.-smoothstep(.0,.065,min(wing,length(q*vec2(.58,1.))-.084)))*(1.-smoothstep(.84,1.,x));
            c=mix(c,vec3(.216,.228,.246),.86*bird*smoothstep(0.,.45,t)*(1.-smoothstep(40.,45.,t)));
        }
    }
    outColor=vec4(c,1.);
}`;
const composite = `
in vec2 st;
uniform sampler2D colorTex,mirrorTex,waves,field,sky;
uniform highp sampler2D depthTex;
uniform mat3 basis;
uniform vec3 eye;
uniform vec2 res,scale;
uniform float seconds;
out vec4 outColor;
${common}
// Perspective z reconstructed from the same near term as the vertex pass.
float rangeAt(vec2 uv){return .043/max(.00001,1.-textureLod(depthTex,uv,0.).r);}
vec3 sea(vec2 uv,vec3 ray,float plane,vec3 bottom,float sceneZ){
 float t=seconds;
 vec3 d=normalize(ray);
 vec2 q=eye.xz+ray.xz*plane;
 float dist=length(q-eye.xz);
 float zone=shore(q.y)-q.x;
 if(dist>1170.)return mix(vec3(.515,.677,.767),air,max(smoothstep(1150.,2000.,dist),smoothstep(340.,880.,q.x)));
 float strand=1.-smoothstep(5.,14.,zone);
 float phase=zone*.96+t*1.46+.56*sin(q.y*.54)+.19*sin(q.y*1.26+t*.4);
 float swell=.064*sin(phase)+.029*sin(phase*1.91-.75*t)+.023*sin(q.x*2.6+q.y*.64-t*2.03);
 swell*=1.-smoothstep(14.,48.,dist);
 plane-=swell/max(.17,-ray.y);
 q=eye.xz+ray.xz*plane;
 zone=shore(q.y)-q.x;
 zone=mix(zone,max(zone,dist*.57),smoothstep(270.,525.,abs(q.y-83.)));
 float depth=(sceneZ-plane)*(-ray.y);
 float shred=noise(q*vec2(6.,2.)-t*.65);
 depth+=.021*(shred-.5)*strand;
 if(depth<=0.)return bottom;
 float lod=clamp(log2(max(dist,1.)*.135),0.,7.);
 vec3 a=textureLod(waves,q*.062-vec2(t*.064,t*.016),lod).rgb-.5;
 vec3 b=textureLod(waves,q*.157-vec2(t*.075,-t*.033),lod+1.).rgb-.5;
 vec3 e=textureLod(waves,q*.388+vec2(-t*.139,t*.051),lod+1.8).rgb-.5;
 vec2 slope=a.xy*.39+b.xy*.24+e.xy*.151;
 slope.x+=.036*cos(phase)*(1.-smoothstep(22.,72.,dist));
 slope*=.7+.3*smoothstep(.02,.4,depth);
 vec3 N=normalize(vec3(slope.x,1.,slope.y));
 vec3 R=reflect(d,N);
 vec2 move=vec2(dot(basis[0],N),dot(basis[1],N)-basis[1].y);
 vec2 shift=(move+vec2(.0,.004))*clamp(depth*.17,0.,.075)*scale;
 float travel=rangeAt(uv+shift);
 if(travel>plane && travel<sceneZ*1.7+1.5)bottom=textureLod(colorTex,uv+shift,0.).rgb;
 float shelf=fbm(q*.112+slope*1.5);
 float dark=smoothstep(.575,.845,shelf)*smoothstep(3.,9.,zone)*(1.-smoothstep(90.,230.,zone));
 float aerial=smoothstep(6.,48.,eye.y);
 float offshore=mix(zone,max(-q.x-15.,zone*.25),.61*smoothstep(9.,92.,zone)*aerial);
 float D=clamp(.019+sqrt(max(offshore*mix(.0052,.00086,aerial),0.))+.21*(shelf-.49)+.15*dark,0.,1.);
 vec3 base=photo(0.,D);
 // Clear-day scattering and spectral loss in the shallows
 float emerald=smoothstep(.01,.26,D)*(1.-smoothstep(.52,1.,D));
 base*=vec3(.94,1.02,1.047);
 base+=emerald*vec3(-.174,.059,.044);
 base=mix(base,vec3(.12,.332,.48),smoothstep(.57,1.,D)*.86);
 base=mix(base,base*vec3(.93,1.018,.925)+vec3(.037,.042,.032),aerial);
 base*=1.-mix(.36,.2,aerial)*dark;
 base=mix(base,vec3(.659,.862,.776),aerial*.48*(1.-smoothstep(16.,102.,offshore)));
 base+=aerial*(.046*(fbm(q*.035)-.5)+.035*(noise(q*.61)-.5));
 base=mix(base,vec3(.88,.892,.81),aerial*.35*(1.-smoothstep(7.,73.,offshore)));
 float caustic=pow(1.-min(abs(a.z+b.z*.83+e.z*.37),1.),16.);
 float glass=exp(-max(0.,depth)*mix(2.34,.425,aerial));
 vec3 bed=bottom*vec3(.89,.98,.982)+vec3(.204,.22,.171)*caustic;
 base=mix(base,bed,glass*.8);
 vec2 mUv=uv+vec2(-slope.y*.052,slope.x*.173+slope.y*.098)*scale;
 vec3 refl=textureLod(mirrorTex,mUv,0.).rgb;
 float F=.027+.782*pow(1.-clamp(dot(N,-d),0.,1.),5.);
 float horizontal=1.-smoothstep(19.,138.,dist);
 vec3 col=mix(base,refl,F*(.145+.37*horizontal));
 float gleam=pow(max(0.,dot(R,sun)),640.);
 col+=vec3(1.,.964,.866)*(gleam*3.39+.053*pow(max(dot(R,sun),0.),12.))*horizontal;
 float shoreEdge=depth/.034;
 float flecks=fbm(q*4.3+vec2(a.z,b.z)*1.35);
 float lace=smoothstep(.435,.693,flecks);
 float bubbles=fbm(q*vec2(19.,22.)+vec2(b.z,e.z)*3.);
 float close=(1.-smoothstep(.02,.19+.53*lace,shoreEdge))*(.24+.78*lace);
 close+=.42*smoothstep(.52,.74,bubbles)*exp(-shoreEdge*1.25);
 float roll=fract(phase/6.283185+.31+a.z*.036);
 float spume=(1.-smoothstep(.003,.086,abs(roll-.44)))*lace*smoothstep(.21,.86,strand);
 float breaker=fract(.066*offshore+.124*t+.08*sin(q.y*.057)+.14*fbm(q*.067));
 float foam=(close+.89*lace*exp(-1.54*shoreEdge)+spume*.85)*(.42+1.22*bubbles);
 foam+=aerial*(1.-smoothstep(.001,.041,abs(breaker-.5)))*(.52+.59*lace)*exp(-zone*.014);
 col=mix(col,vec3(.952,.987,.976),clamp(foam,0.,1.));
 col=mix(col,vec3(.515,.677,.767),smoothstep(301.,1170.,dist));
 col=mix(col,vec3(.515,.677,.767),smoothstep(450.,960.,abs(q.y)));
 col=mix(col,air,smoothstep(340.,880.,q.x));

 return mix(bottom,col,smoothstep(0.,.021,depth));
}
vec3 film(vec3 c){
 c=max(c,vec3(0.));
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,1.052);
 c=(c-.46)*1.052+.467;
 c=min(c,.875)+.125*(1.-exp(-max(c-.875,0.)*8.));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 return c*(1.02-.055*dot(st,st))+.013*(grain-.5);
}
void main(){
 vec2 uv=st*.5+.5;
 vec3 ray=basis*vec3(st/scale,1.);
 float solidZ=rangeAt(uv);
 vec3 col=textureLod(colorTex,uv,0.).rgb;
 float elev=eye.y+solidZ*ray.y;
 if(ray.y<-.0007 && elev<.127){
   col=sea(uv,ray,-eye.y/ray.y,col,solidZ);
 }else{
   float ao=0.;
   if(solidZ<66.){
     float radius=clamp(.195*res.y/solidZ,1.9,33.);
     for(int i=0;i<9;i++){
       vec2 dir=vec2(cos(float(i)*2.4),sin(float(i)*2.4));
       float neighbor=rangeAt(uv+dir*radius*(float(i)+2.)/11./res);
       float delta=solidZ-neighbor;
       ao+=smoothstep(.02,.19,delta)*(1.-smoothstep(.34,1.23,delta));
     }
   }
   vec2 dx=.58/res;
   vec3 X=textureLod(colorTex,uv+vec2(dx.x,0),0.).rgb+textureLod(colorTex,uv-vec2(dx.x,0),0.).rgb;
   vec3 Y=textureLod(colorTex,uv+vec2(0,dx.y),0.).rgb+textureLod(colorTex,uv-vec2(0,dx.y),0.).rgb;
   col=mix(col,(X+Y)*.25,.56*smoothstep(.13,.18,elev))*(1.-.042*ao*smoothstep(.13,.36,elev));
 }
 outColor=vec4(film(col),1.);
}

`;
