// GLSL sources for the graphics-card renderer.

export const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

// Star field, painted once into a cube map
export const SKY = `#version 300 es
precision highp float;precision highp int;
uniform int uFace;uniform float uN;out vec4 o;
uvec3 h3(ivec3 q){uvec3 v=uvec3(q+4096)*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 hf(ivec3 q){return vec3(h3(q)&0xffffffu)/16777215.;}
float ns(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.-2.*f);float s=0.;
 for(int k=0;k<8;k++){ivec3 c=ivec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,vec3(c));s+=hf(i+c).x*w.x*w.y*w.z;}return s;}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 stars(vec3 d,float S,float keep,float px){vec3 p=d*S,c=vec3(0);ivec3 b=ivec3(floor(p-.5));
 for(int k=0;k<8;k++){ivec3 q=b+ivec3(k&1,(k>>1)&1,k>>2);vec3 r=hf(q);vec3 s=vec3(q)+r;float l=length(s);
  if(abs(l-S)>.5)continue;vec3 e=hf(q+977);if(e.x>keep)continue;
  float a=length(s/l-d)/px;float m=pow(e.y,7.)*5.+.12;
  c+=m*exp(-a*a*1.4)*mix(vec3(1.,.72,.48),vec3(.62,.78,1.),smoothstep(.15,.85,e.z));}
 return c;}
void main(){vec2 u=gl_FragCoord.xy/uN*2.-1.;vec3 d;
 if(uFace==0)d=vec3(1,-u.y,-u.x);else if(uFace==1)d=vec3(-1,-u.y,u.x);else if(uFace==2)d=vec3(u.x,1,u.y);
 else if(uFace==3)d=vec3(u.x,-1,-u.y);else if(uFace==4)d=vec3(u.x,-u.y,1);else d=vec3(-u.x,-u.y,-1);
 d=normalize(d);float px=2./uN;
 vec3 ax=normalize(vec3(.45,.8,-.35));float y=dot(d,ax);
 float n=fbm(d*3.+2.),m=fbm(d*7.+n*2.),band=exp(-y*y*14.)*(.35+1.1*n),dust=smoothstep(.42,.7,m)*exp(-y*y*60.);
 vec3 c=band*band*mix(vec3(.022,.021,.03),vec3(.095,.07,.056),n)*(1.-.88*dust);
 c+=pow(max(fbm(d*2.3+11.)-.46,0.),1.6)*vec3(.26,.055,.11)*exp(-y*y*5.);
 c+=pow(max(fbm(d*2.-5.)-.48,0.),1.6)*vec3(.05,.17,.26);
 c+=stars(d,26.,.32,px*1.25)*1.5+stars(d,70.,.22+.5*band,px)*.7+stars(d,150.,.25+.7*band,px*.9)*.35;
 o=vec4(sqrt(clamp(c/4.,0.,1.)),1);}`;

// The black hole: every pixel's ray is integrated along a Schwarzschild null geodesic (r_s = 1).
// uBody: centre and radius. uBodyC: colour and kind (0 planet, 1 star, 2 glowing gas without a surface).
export const HOLE = `#version 300 es
precision highp float;precision highp int;precision highp samplerCube;
#define MAXB 12
uniform vec2 uRes,uJit;uniform vec3 uCam,uF,uR,uU;uniform float uTan,uT,uK,uTemp,uGain,uH,uDop,uDisk,uGrid,uJet;
uniform int uSteps,uNB;uniform vec4 uBody[MAXB],uBodyC[MAXB];
uniform vec4 uSpot[8];uniform samplerCube uSky;uniform sampler2D uNoise;out vec4 o;
const float RI=3.,RO=13.5;
vec3 planck(float T){vec3 l=vec3(.62,.54,.455);vec3 b=1./(l*l*l*l*l*(exp(min(14388./(l*T),60.))-1.));return b/max(b.x,max(b.y,b.z));}
float nz(vec2 p){return textureLod(uNoise,p,0.).x;}
float streak(float r,float a){float u=a/6.2831853;return nz(vec2(u*2.,r*.11))*.42+nz(vec2(u*4.+.3,r*.31))*.28+nz(vec2(u*9.,r*.83))*.17+nz(vec2(u*20.,r*2.1))*.09+nz(vec2(u*31.+.6,r*4.7))*.04;}
vec4 disk(vec3 q,float r,float Ly,float E){
 float a=atan(q.z,q.x),w=sqrt(.5/(r*r*r)),P=70.;
 float t1=mod(uT,P),t2=mod(uT+P*.5,P),k=abs(t1/P*2.-1.);
 float n=mix(streak(r,a-w*(t1-35.)),streak(r+3.7,a-w*(t2-35.)),k);
 n=smoothstep(.28,.74,n);
 float x=RI/r,fl=x*x*x*max(1.-sqrt(x),0.)/.0567;
 // g: colour and brightness shift from gravity and from the gas moving towards or away from us
 float g=sqrt(max(1.-1.5*uK/r,.02))/mix(1.,max(1.-w*Ly/E,.08),uDop)/E;
 float T=uTemp*pow(fl+1e-4,.25)*g;
 float edge=smoothstep(RI,RI+.35,r)*(1.-smoothstep(RO*.55,RO,r+n*2.-1.));
 float br=pow(fl,.62)*g*g*g*(.06+1.75*n*n);
 vec3 c=planck(max(T,900.))*br*1.25;
 for(int i=0;i<8;i++){vec4 s=uSpot[i];float age=uT-s.z;if(s.x<.1||age<0.)continue;
  float rb=r+age*.012,d=a-w*age-s.y;d=mod(d+3.14159265,6.2831853)-3.14159265;
  float A=(rb-s.x)/.55,B=s.x*d/.75;c+=planck(uTemp*2.2*g)*g*g*g*exp(-A*A-B*B)*7.*exp(-age/38.)*smoothstep(RI,RI+.3,r);}
 return vec4(c*edge*uDisk,edge*clamp(.35+.75*n,0.,.96)*min(uDisk*1.5,1.));}
vec3 surface(int j,vec3 h,vec3 dir){
 vec3 N=(h-uBody[j].xyz)/uBody[j].w,c=uBodyC[j].rgb;
 if(uBodyC[j].w>.5){float mu=max(-dot(N,dir),0.);float gr=nz(N.xy*.7+uT*.0007)*.5+nz(N.zy*1.9)*.5;return c*(.4+.6*mu)*(.7+.6*gr);}
 float day=max(dot(N,-normalize(uBody[j].xyz)),0.),band=nz(vec2(.2+N.x*.05,N.y*.33+.02*nz(N.xz)));
 vec3 alb=mix(c,c.bgr*.75+.1,smoothstep(.35,.7,band));float rim=pow(1.-max(-dot(N,dir),0.),3.);
 return alb*(day*1.3+.015)+vec3(.25,.45,.9)*rim*day*.8;}
float gline(float x,float w){x=abs(fract(x-.5)-.5);return 1.-smoothstep(w*.4,w,x);}
void main(){
 vec2 s=((gl_FragCoord.xy+uJit)*2.-uRes)/uRes.y*uTan;vec3 d=normalize(uF+uR*s.x+uU*s.y);
 vec3 p=uCam;float r=length(p),f0=max(1.-uK/r,1e-4),E=sqrt(f0);vec3 n=p/r;float nr=dot(d,n);
 // local direction of a hovering observer -> coordinate velocity
 vec3 v=d-n*nr+n*nr*E,L=cross(p,v);float h2=dot(L,L)*1.5*uK,far=max(r*1.05,42.);
 vec3 col=vec3(0);float tr=1.;bool esc=false;vec3 a=-h2*p/(r*r*r*r*r);
 float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJit*61.,vec2(.06711056,.00583715))));
 for(int i=0;i<340;i++){
  if(i>=uSteps||r<1.)break;if(r>far&&dot(p,v)>0.){esc=true;break;}
  float dt=uH*r/length(v);v+=a*dt*.5;vec3 q=p+v*dt;float rq=length(q);a=-h2*q/(rq*rq*rq*rq*rq);v+=a*dt*.5;
  vec3 sg=q-p;float tb=2.;int bi=0;
  if(uNB>0){float A=dot(sg,sg);for(int j=0;j<MAXB;j++){if(j>=uNB)break;
   vec3 m=p-uBody[j].xyz;float R=uBody[j].w,b=dot(m,sg),c=dot(m,m),kind=uBodyC[j].w;
   if(kind<1.5){float D=b*b-A*(c-R*R);if(D>0.&&c>R*R){float t=(-b-sqrt(D))/A;if(t>=0.&&t<=1.&&t<tb){tb=t;bi=j;}}}
   if(kind>.5){float t=-b/A;if(t>=0.&&t<1.){float d2=max(c-b*b/A,0.)/(R*R);
    col+=tr*uBodyC[j].rgb*(kind>1.5?exp(-d2):(d2>1.?.16*exp(-(sqrt(d2)-1.)*2.6):0.));}}}}
  if(uJet>0.){vec2 e=sg.xz;float t=clamp(-dot(p.xz,e)/max(dot(e,e),1e-6),0.,1.);vec3 m=p+sg*t;float hh=abs(m.y),wj=.22+.085*hh;
   if(hh>.9&&hh<34.&&dot(m.xz,m.xz)<wj*wj*9.){float ln=length(sg)*.25;for(int j=0;j<4;j++){
    vec3 z=p+sg*((float(j)+dither)*.25);float y=abs(z.y),w=.22+.085*y,q2=dot(z.xz,z.xz)/(w*w);
    float knots=nz(vec2(atan(z.z,z.x)/6.2831853+y*.03,y*.045-uT*.011))*1.3+.1,core=exp(-q2*3.5);
    col+=tr*uJet*ln*(mix(vec3(.22,.3,1.),vec3(.75,.85,1.),core)*(exp(-q2)*knots*knots*.6+core*.5))*smoothstep(1.,2.6,y)*exp(-y*.13)*.3/w;}}}
  if(p.y*q.y<0.&&uDisk>0.){float t=p.y/(p.y-q.y);if(t<tb){vec3 c=mix(p,q,t);float rc=length(c);
   if(rc>RI&&rc<RO){vec4 k=disk(c,rc,L.y,E);col+=tr*k.rgb;tr*=1.-k.a;if(tr<.02)break;}}}
  if(tb<1.5){col+=tr*surface(bi,p+sg*tb,normalize(sg));tr=0.;break;}
  p=q;r=rq;
 }
 vec3 k=texture(uSky,v).rgb;k=k*k*4.;
 if(esc){
  col+=tr*k*min(1./(E*E*E),300.)*mix(vec3(1),vec3(.8,.92,1.25),clamp(1./E-1.,0.,1.))*(1.-.6*uGrid);
  if(uGrid>0.){vec3 u=normalize(v);float la=asin(clamp(u.y,-1.,1.))*3.8197186,lo=atan(u.z,u.x)*3.8197186,cl=sqrt(max(1.-u.y*u.y,1e-3));
   float ln=max(gline(la,.035),gline(lo,.035/cl)*step(.2,cl));col+=tr*uGrid*ln*(u.y>0.?vec3(.1,.55,.75):vec3(.8,.32,.08))*.8;}
 }
 o=vec4(min(col*uGain,vec3(40)),1);}`;

export const DOWN = `#version 300 es
precision highp float;uniform sampler2D uA;uniform vec2 uPx;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy*uPx;vec2 h=uPx*.5;o=(texture(uA,u+h*vec2(1,1))+texture(uA,u+h*vec2(-1,1))+texture(uA,u+h*vec2(1,-1))+texture(uA,u+h*vec2(-1,-1)))*.25;}`;

export const UP = `#version 300 es
precision highp float;uniform sampler2D uA;uniform vec2 uPx,uS;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy*uPx;vec4 c=vec4(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uA,u+vec2(x,y)*uS)*float((2-abs(x))*(2-abs(y)));o=c/16.;}`;

export const OUT = `#version 300 es
precision highp float;uniform sampler2D uA,uGlow;uniform vec2 uRes;uniform float uFade,uBloom;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uA,u).rgb+texture(uGlow,u).rgb*uBloom;
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);vec2 q=u-.5;c*=1.-dot(q,q)*.55;
 c=pow(clamp(c,0.,1.),vec3(1./2.2))*uFade;
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(c+(n-.5)/255.,1);}`;
