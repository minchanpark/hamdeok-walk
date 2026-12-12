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
 vec3 q=p-vec3(1,2,39);
 shade=vec3(q.z/59.,dot(q,vec3(.756,.648,0.))/34.,-dot(q,vec3(-.648,.756,0.))/65.);
 #ifdef SHADOW
 gl_Position=vec4(shade,1.);
 #else
 vec3 v=(p-eye)*basis;
 gl_Position=vec4(v.xy*scale,v.z-.086,v.z);
 n=normal;c=color;kind=int(type);
 #endif
}`;
const grade = `
vec3 grade(vec3 a){
 vec2 uv=gl_FragCoord.xy/res-.5;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 return a*(1.024-.115*dot(uv,uv))+.012*(grain-.5);
}
vec3 air=vec3(.795,.905,.984);
vec3 skyColor(vec3 d){
 vec2 uv=vec2(atan(d.x,d.z)/6.2831853+.331,.966-asin(clamp(d.y,0.,1.))*1.207);
 vec3 s=textureLod(sky,uv,0.).rgb;
 s=pow(s,vec3(1.55,1.14,1.0))*vec3(1.04,1.13,1.18);
 return mix(air,s,smoothstep(-.015,.119,d.y)*.93);
}
`;
const surface = `
in vec3 p,n,c,shade;
flat in int kind;
uniform vec3 eye;
uniform vec2 res;
uniform float seconds;
uniform highp sampler2DShadow shadowMap;
uniform sampler2D field,sky,sand,rock;
out vec4 outColor;
${grade}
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
float shore(float z){return .0018*sq(z-42.)-3.+1.1*sin(z*.095)-9.*exp(-sq((z+6.)/12.))-21.*exp(-sq((z-105.)/22.));}
float wave(vec2 q){
 float t=seconds*1.02;
 return .54*noise(q*vec2(2.7,1.35)+vec2(t,-.47*t))+.24*noise(q*vec2(6.4,3.7)-vec2(t,.63*t))+.15*noise(q*vec2(15.,8.)+t)+.07*noise(q*vec2(34.,19.)-t);
}
float wash(vec2 q){return .5+.71*sin(seconds*.987-q.y*.36+.75*sin(q.y*.48))+.35*sin(seconds*2.04+q.y*.81)+.34*noise(q*2.);}
vec3 water(vec2 q,float depth,vec3 dir,float dist,float vis){
 float t=seconds,rough=wave(q);
 float farFade=1.-smoothstep(23.,154.,dist);float small=1.-smoothstep(18.,92.,dist);
 vec2 grad=vec2(rough-wave(q+vec2(.049,0)),rough-wave(q+vec2(0,.049)));
 grad*=.37+.63*farFade;vec3 N=normalize(vec3(grad.x,1.,grad.y)*vec3(1.19,1.,1.16));
 vec3 R=reflect(dir,N);
 float patches=fbm(q*.119+grad*.75);
 float v=max(0.,depth+1.25*rough-.6+3.*(patches-.5));
 vec3 shallow=vec3(.69,.878,.797);
 vec3 lagoon=mix(vec3(.016,.711,.689),vec3(.08,.883,.806),patches);
 vec3 col=mix(shallow,lagoon,smoothstep(.1,14.,v));
 col=mix(col,vec3(.012,.495,.63),smoothstep(13.,52.,v));
 col=mix(col,vec3(.038,.294,.49),smoothstep(48.,152.,v));
 col*=1.-.48*smoothstep(.62,.81,patches)*smoothstep(4.,12.,depth);
 float ripple=sin(rough*14.+fbm(q*.68)*7.);
 col+=vec3(.105,.109,.079)*max(0.,ripple)*small;
 float bed=texture(sand,(q+grad*.7)*.28).r;
 col+=vec3(.56,.46,.36)*(bed-.56)*exp(-v*.13);
 float F=.035+.62*pow(clamp(1.+dot(N,dir),0.,1.),5.);
 vec3 reflection=skyColor(R);
 float mountain=smoothstep(.6,.95,R.z)*(1.-smoothstep(.025,.136,R.y+rough*.06));
 reflection=mix(reflection,vec3(.12,.311,.242),mountain);
 col=mix(col,reflection,F*(.8-.49*smoothstep(22.,140.,dist)));
 col+=farFade*vec3(.98,.99,.94)*(1.67*pow(max(0.,dot(R,normalize(vec3(-.81,.47,.34)))),262.)+.68*smoothstep(.146,.244,length(grad)));
 float line=depth+wash(q),lace=fbm(q*vec2(4.,3.)+rough*.75);
 float phase=fract((depth+wash(q)*.54+t*.99+.47*sin(q.y*.69)+rough*.42)/6.36);
 float foam=1.-smoothstep(.03,.34+lace*.56,abs(line));
 foam+=smoothstep(.54,.77,lace)*exp(-abs(line)*.52)*1.9;
 foam+=smoothstep(.41,.73,lace)*(1.-smoothstep(.007,.052,abs(phase-.48)))*.93*exp(-depth*.061);
 col=mix(col,vec3(.972,.999,.97),clamp(foam,0.,1.));
 if(depth<.9){
    vec3 base=vec3(.795,.91,.885)+.38*(texture(sand,q*.32).r-.555)+.11*(fbm(q*.96)-.5);
    base=mix(vec3(.74,.73,.706),base,.61);
    base=mix(base,vec3(1.),(1.-smoothstep(.01,.38,abs(line)))*.73);
    col=mix(base,col,smoothstep(-.03,.79,depth));
 }
 return mix(col*(.73+.27*vis),vec3(.407,.649,.807),smoothstep(110.,1020.,dist)*.78);
}
void main(){
 vec3 d=p-eye,N=normalize(n),col=c;
 float dist=length(d);
 vec2 q=p.xz;
 vec3 uv=shade*.5+.5;
 float vis=texture(shadowMap,uv-vec3(0.,0.,.00052));
 vis=mix(vis,1.,smoothstep(.91,.997,max(abs(shade.x),abs(shade.y))));
 vec3 sun=vec3(-.648,.756,0.);
 float lit=max(0.,dot(sun,N));
 vec3 illum=vec3(.512,.585,.672)+vis*lit*vec3(.683,.569,.41);
 float depth=shore(q.y)-q.x;
 if(kind==8){
   col=water(q,depth,d/dist,dist,vis);
 }else{
 if(kind==0){
   vec3 tex=texture(sand,q*.32).rgb;
   float f=fbm(q*.96),g=fbm(q*.17),s=tex.r-.555;
   col=vec3(.959,.882,.759)+s*.58+.087*(f-.5)+.126*(g-.5);
   float wet=1.-smoothstep(.3,2.85,-depth+.34*f);
   col*=mix(vec3(1.),vec3(.765,.808,.827),wet);
   col=mix(col,vec3(.795,.91,.885)+.38*s+.11*(f-.5),.61*(1.-smoothstep(.0,.94,-depth-wash(q))));
   float high=wash(q)+depth;
   if(high>0. && abs(depth)<3.)col=mix(col,vec3(1.),(1.-smoothstep(.01,.38,high))*(.41+.58*f));
   float land=smoothstep(15.,19.,q.x+2.*f)+(1.-smoothstep(4.,12.,q.y+f))*smoothstep(-6.,-.7,q.x+f);
   col=mix(col,vec3(.338,.421,.147)*(.6+f+g*.19),min(1.,land));
 }else if(kind==2){
   vec3 axis=abs(N);vec2 st=axis.y>max(axis.x,axis.z)?q:vec2(axis.x>axis.z?p.z:p.x,p.y);
   float a=texture(rock,st*.47).r;
   float f=fbm(st*9.),t=fbm(st*69.);
   col*=.54+a*1.7+.51*f+.42*(t-.5);
   col+=.116*smoothstep(.61,.8,f+.17*(t-.5));
   col*=.76+.24*smoothstep(.17,.76,p.y);
 }else if(kind==3){
   vec2 st=vec2(p.x*.67,p.z*24.+p.y*3.);
   float f=fbm(st+noise(st*.16)*2.),g=fbm(st*vec2(8.,5.));
   col*=.7+.4*f+.3*g;
   col+=.045*sin(43.*f+15.*g);
 }else if(kind==4){
   float f=fbm(q*.2),g=fbm(q*.61);
   col=mix(vec3(.16,.325,.139),vec3(.63,.711,.24),smoothstep(.25,.65,f+.1*g));
   col=mix(vec3(.226,.251,.21),col,smoothstep(1.5,5.,p.y+g*3.));
   col*=.69+g*.44;
   illum=vec3(.84,.855,.89)+.12*lit;
   col*=1.-.23*smoothstep(14.,24.,p.y+7.*f);
 }else if(kind==5){
   illum=.76*illum+.19; col*=.78+fbm(p.xz*3.+p.y)*.45;
 }else if(kind==6){
   illum=vec3(.49,.55,.61)+vec3(.69,.57,.39)*vis*(.6+.47*abs(N.x));
 }else if(kind==7){
   illum=vec3(.74,.747,.748)+vis*(.232+.17*abs(dot(sun,N)));
 }
 col*=illum;
 col=mix(col,air,1.-exp(-dist*.00148));
 }
 outColor=vec4(grade(col),1.);
}`;

const background = `
out vec2 st;
void main(){
  st=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  gl_Position=vec4(st,.99999,1.);
}`;
const horizon = `
in vec2 st;
uniform sampler2D sky;
uniform mat3 basis;
uniform vec2 scale,res;
uniform float seconds;
out vec4 outColor;
${grade}
void main(){
    vec3 d=normalize(basis*vec3(st/scale,1.));
    vec2 angle=vec2(atan(d.x,d.z),asin(d.y));
    vec3 c=skyColor(d);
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
    outColor=vec4(grade(c),1.);
}`;
