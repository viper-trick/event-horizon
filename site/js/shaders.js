// GLSL sources for the graphics-card renderer.

export const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

// Star field, painted once into a cube map. One program per kind (0 Milky Way, 1 nebula, 2 galaxies, 3 star cluster, 4 almost empty):
// a single program that chooses while running made Intel graphics hang.
export const SKY = kind => `#version 300 es
#define KIND ${kind}
precision highp float;precision highp int;
uniform int uFace;uniform float uN,uAlt;out vec4 o;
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
#if KIND==2
// Distant galaxies: tilted, softly wound smudges, one per cell at most
vec3 galaxies(vec3 d,float S,float keep,float size){vec3 p=d*S,c=vec3(0);ivec3 b=ivec3(floor(p-.5));
 for(int k=0;k<8;k++){ivec3 q=b+ivec3(k&1,(k>>1)&1,k>>2);vec3 r=hf(q+331),e=hf(q+1777),g=hf(q+4211);vec3 s=vec3(q)+r;float l=length(s);
  if(abs(l-S)>.5||e.x>keep)continue;vec3 n=s/l,v=n-d,a=normalize(cross(n,e-.5)),w=cross(n,a);float z=size*(.35+e.y*e.y*1.3);
  vec2 x=vec2(dot(v,a),dot(v,w)/(.22+.75*g.x))/z;float rr=length(x);if(rr>4.)continue;
  float arm=.5+.5*cos(2.*atan(x.y,x.x)+5.5*log(rr+.12)*(g.z>.5?1.:-1.)),disk=exp(-rr*1.9)*mix(1.,arm*1.7,g.y*smoothstep(.15,.6,rr));
  c+=(mix(vec3(.5,.62,1.),vec3(1.,.78,.52),g.y)*disk*.42+vec3(1.,.86,.66)*exp(-rr*rr*16.)*.9)*(.3+e.z);}
 return c;}
#endif
void main(){vec2 u=gl_FragCoord.xy/uN*2.-1.;vec3 d;
 if(uFace==0)d=vec3(1,-u.y,-u.x);else if(uFace==1)d=vec3(-1,-u.y,u.x);else if(uFace==2)d=vec3(u.x,1,u.y);
 else if(uFace==3)d=vec3(u.x,-1,-u.y);else if(uFace==4)d=vec3(u.x,-u.y,1);else d=vec3(-u.x,-u.y,-1);
 d=normalize(d);float px=2./uN;
 d+=uAlt*vec3(3.7,-2.9,5.3);vec3 e0=normalize(d-uAlt*vec3(3.7,-2.9,5.3));vec3 ax=normalize(mix(vec3(.45,.8,-.35),vec3(-.7,.5,.4),uAlt));float y=dot(e0,ax);
 float n=fbm(d*3.+2.),m=fbm(d*7.+n*2.),band=exp(-y*y*14.)*(.35+1.1*n),dust=smoothstep(.42,.7,m)*exp(-y*y*60.);
 vec3 c=band*band*mix(vec3(.022,.021,.03),vec3(.095,.07,.056),n)*(1.-.88*dust);
 c+=pow(max(fbm(d*2.3+11.)-.46,0.),1.6)*mix(vec3(.26,.055,.11),vec3(.05,.42,.34),uAlt)*exp(-y*y*mix(5.,1.5,uAlt));
 c+=pow(max(fbm(d*2.-5.)-.48,0.),1.6)*mix(vec3(.05,.17,.26),vec3(.5,.2,.42),uAlt);
 d=e0*mix(1.,-1.,uAlt);

#if KIND==2
 c=c*.18+galaxies(d,6.,.45,.042)+galaxies(d,13.,.8,.02)*.8+galaxies(d,29.,.85,.0085)*.7+stars(d,26.,.12,px*1.2);
#elif KIND==3
 float k=exp(-pow(acos(clamp(dot(d,normalize(vec3(-.86,.12,-.5))),-1.,1.)),2.)*2.2);c=c*.25+vec3(.05,.035,.02)*k*k+stars(d,26.,.6,px*1.5)*1.7+stars(d,60.,.4+.6*k,px*1.1)*(.6+1.5*k)+stars(d,150.,.3+.7*k,px)*(.35+1.2*k);
#elif KIND==4
 c=stars(d,26.,.16,px*1.4)*2.6+stars(d,70.,.1,px*1.1)*1.4;
#else
 c+=stars(d,26.,.32,px*1.25)*1.5+stars(d,70.,.22+.5*band,px)*.7+stars(d,150.,.25+.7*band,px*.9)*.35;
#endif
 o=vec4(sqrt(clamp(c/4.,0.,1.)),1);}`;

// Shared by every scene: colour of glowing gas, noise, and the look of a disk.
// uBody: centre and radius. uBodyC: colour and kind (0 planet, 1 star, 2 glowing gas without a surface, 3 a large cloud of it).
const COMMON = `#version 300 es
precision highp float;precision highp int;precision highp samplerCube;
#define MAXB 28
#define RO uRO
uniform vec2 uRes,uJit;uniform vec3 uCam,uF,uR,uU;uniform float uTan,uT,uK,uTemp,uGain,uH,uDop,uDisk,uGrid,uJet,uRI,uPicOn,uPicAsp,uRO,uWild,uGuide,uStars;uniform vec4 uTint;uniform vec3 uMark;
uniform int uSteps,uNB;uniform vec4 uBody[MAXB],uBodyC[MAXB],uSpot[8];uniform vec3 uPicF,uPicR,uPicU;
uniform samplerCube uSky;uniform sampler2D uNoise,uPic;out vec4 o;
const float PI=3.14159265;
vec3 planck(float T){vec3 l=vec3(.62,.54,.455);vec3 b=1./(l*l*l*l*l*(exp(min(14388./(l*T),60.))-1.));return b/max(b.x,max(b.y,b.z));}
float nz(vec2 p){return textureLod(uNoise,p,0.).x;}
float streak(float r,float a){float u=a/6.2831853;return nz(vec2(u*2.,r*.11))*.42+nz(vec2(u*4.+.3,r*.31))*.28+nz(vec2(u*9.,r*.83))*.17+nz(vec2(u*20.,r*2.1))*.09+nz(vec2(u*31.+.6,r*4.7))*.04;}
// r: radius, a: angle, w: orbital speed, g: colour and brightness shift, ri: inner edge
vec4 gas(float r,float a,float w,float g,float ri){
 float P=70.,t1=mod(uT,P),t2=mod(uT+P*.5,P),k=abs(t1/P*2.-1.);
 float n=mix(streak(r,a-w*(t1-35.)),streak(r+3.7,a-w*(t2-35.)),k);
 n=smoothstep(.51-.23/uWild,.51+.23/uWild,n);
 // Heat by radius, peaking just outside the inner edge at 1. Reaching closer in also keeps the outer gas glowing.
 float x=ri/r,m=6.*mix(.42,1.,min(ri/3.,1.)),fl=pow(x,m*.5)*max(1.-sqrt(x),0.)*(m+1.)*pow((m+1.)/m,m);
 float T=uTemp*pow(fl+1e-4,.25)*g;
 float edge=smoothstep(ri,ri*1.117,r)*(1.-smoothstep(RO*.55,RO,r+n*2.-1.));
 float br=pow(fl,.62)*g*g*g*(.06+1.75*n*n);
 vec3 c=planck(max(T,900.))*br*1.25;c=mix(c,dot(c,vec3(.35,.45,.2))*1.2*uTint.rgb*mix(vec3(1),c/max(max(c.r,max(c.g,c.b)),1e-5),.35),uTint.a);
 for(int i=0;i<8;i++){vec4 s=uSpot[i];float age=uT-s.z;if(s.x<.1||age<0.)continue;
  float rb=r+age*.012,d=a-w*age-s.y;d=mod(d+PI,2.*PI)-PI;
  // s.w: what landed here, 10 * kind + size (kind 1 blue giant, 2 ice)
  float kd=floor(s.w*.1),sz=max(s.w-10.*kd,.2);
  float A=(rb-s.x)/(.55*sz),B=s.x*d/(.75*sz);vec3 hc=kd<.5?planck(uTemp*2.2*g):kd<1.5?vec3(.35,.6,1.6):vec3(.3,1.25,1.05);
  c+=hc*g*g*g*exp(-A*A-B*B)*7.*exp(-age/38.)*smoothstep(ri,ri*1.1,r);}
 // A ring on the gas where the visitor points
 if(uMark.z>0.){float d=mod(a-uMark.y+PI,2.*PI)-PI,q=length(vec2(r-uMark.x,uMark.x*d));c+=vec3(.5,1.1,1.5)*uMark.z*smoothstep(.09,.0,abs(q-.42))*1.6;}
 return vec4(c*edge*uDisk,edge*clamp(.35+.75*n,0.,.96)*min(uDisk*1.5,1.));}
// Thin circles in the plane of the disk: the light ring, the last stable orbit, and one line every 5 radii
vec3 guides(float r){float w=.018*(1.+r*.25);
 return uGuide*(vec3(.25,.75,1.6)*smoothstep(w,0.,abs(r-1.5*uK))+vec3(1.7,.6,.15)*smoothstep(w*1.4,0.,abs(r-uRI))+vec3(.5)*smoothstep(w,0.,abs(mod(r+2.5,5.)-2.5))*step(4.,r)*step(r,30.5))*1.6;}
vec3 surface(int j,vec3 h,vec3 dir){
 vec3 N=(h-uBody[j].xyz)/uBody[j].w,c=uBodyC[j].rgb;
 if(uBodyC[j].w>.5){float mu=max(-dot(N,dir),0.);float gr=nz(N.xy*.7+uT*.0007)*.5+nz(N.zy*1.9)*.5;return c*(.4+.6*mu)*(.7+.6*gr);}
 float day=max(dot(N,-normalize(uBody[j].xyz)),0.),band=nz(vec2(.2+N.x*.05,N.y*.33+.02*nz(N.xz)));
 vec3 alb=mix(c,c.bgr*.75+.1,smoothstep(.35,.7,band));float rim=pow(1.-max(-dot(N,dir),0.),3.);
 return alb*(day*1.3+.015)+vec3(.25,.45,.9)*rim*day*.8;}
float gline(float x,float w){x=abs(fract(x-.5)-.5);return 1.-smoothstep(w*.4,w,x);}
// The distant sky in direction v, or the visitor's own picture wrapped around it. E: energy of the light far away.
vec3 heavens(vec3 v,float E){
 v=normalize(v);vec3 k;
 if(uPicOn>0.){vec2 u=vec2(atan(dot(v,uPicR),dot(v,uPicF)),asin(clamp(dot(v,uPicU),-1.,1.)))/vec2(uPicAsp,1.)*.86;
  k=textureGrad(uPic,vec2(.5+u.x,.5-u.y),vec2(.0008,0),vec2(0,.0008)).rgb;k=k*k*1.15;k/=max(1.35-k,.3);
 }else{k=texture(uSky,v).rgb;k=k*k*4.;}
 k*=uStars;vec3 c=k*min(1./(E*E*E),300.)*mix(vec3(1),vec3(.8,.92,1.25),clamp(1./E-1.,0.,1.))*(1.-.6*uGrid);
 if(uGrid>0.){float la=asin(clamp(v.y,-1.,1.))*3.8197186,lo=atan(v.z,v.x)*3.8197186,cl=sqrt(max(1.-v.y*v.y,1e-3));
  float ln=max(gline(la,.035),gline(lo,.035/cl)*step(.2,cl));c+=uGrid*ln*(v.y>0.?vec3(.1,.55,.75):vec3(.8,.32,.08))*.8;}
 return c;}
float dither(){return fract(52.9829189*fract(dot(gl_FragCoord.xy+uJit*61.,vec2(.06711056,.00583715))));}
// Solid and glowing bodies crossed by the step p -> p+sg. Returns where the nearest surface is hit (2 = none).
float meet(vec3 p,vec3 sg,inout vec3 col,float tr,out int bi){
 float tb=2.;bi=0;if(uNB<1)return tb;float A=dot(sg,sg);
 for(int j=0;j<MAXB;j++){if(j>=uNB)break;
  vec3 m=p-uBody[j].xyz;float R=uBody[j].w,b=dot(m,sg),c=dot(m,m),kind=uBodyC[j].w;
  if(kind<1.5){float D=b*b-A*(c-R*R);if(D>0.&&c>R*R){float t=(-b-sqrt(D))/A;if(t>=0.&&t<=1.&&t<tb){tb=t;bi=j;}}}
  if(kind>2.5){vec3 z=m+sg*.5;col+=tr*uBodyC[j].rgb*exp(-dot(z,z)/(R*R))*sqrt(A)/(R*1.7725);continue;}
  if(kind>.5){float t=-b/A;if(t>=0.&&t<1.){float d2=max(c-b*b/A,0.)/(R*R);
   col+=tr*uBodyC[j].rgb*(kind>1.5?exp(-d2):(d2>1.?.16*exp(-(sqrt(d2)-1.)*2.6):0.));}}}
 return tb;}
void jets(vec3 p,vec3 sg,float dth,inout vec3 col,float tr){
 vec2 e=sg.xz;float t=clamp(-dot(p.xz,e)/max(dot(e,e),1e-6),0.,1.);vec3 m=p+sg*t;float hh=abs(m.y),wj=.22+.085*hh;
 if(hh>.9&&hh<34.&&dot(m.xz,m.xz)<wj*wj*9.){float ln=length(sg)*.25;for(int j=0;j<4;j++){
  vec3 z=p+sg*((float(j)+dth)*.25);float y=abs(z.y),w=.22+.085*y,q2=dot(z.xz,z.xz)/(w*w),an=atan(z.z,z.x)/6.2831853;
  float knots=nz(vec2(an+y*.03,y*.045-uT*.011))*1.3+.1,fil=nz(vec2(an*2.-y*.05,y*.14-uT*.03)),core=exp(-q2*3.5);
  col+=tr*uJet*ln*(mix(vec3(.22,.3,1.),vec3(.75,.85,1.),core)*(exp(-q2)*knots*knots*(.25+.9*fil)+core*(.25+.5*knots)))*smoothstep(1.,2.6,y)*exp(-y*.13)*.3/w;}}}
`;

// Fast path for a hole that does not spin: Schwarzschild null geodesics (r_s = 1), seen by someone hovering
export const HOLE = COMMON + `void main(){
 vec2 s=((gl_FragCoord.xy+uJit)*2.-uRes)/uRes.y*uTan;vec3 d=normalize(uF+uR*s.x+uU*s.y);
 vec3 p=uCam;float r=length(p),f0=max(1.-uK/r,1e-4),E=sqrt(f0);vec3 n=p/r;float nr=dot(d,n);
 // local direction of a hovering observer -> coordinate velocity
 vec3 v=d-n*nr+n*nr*E,L=cross(p,v);float h2=dot(L,L)*1.5*uK,far=max(r*1.05,42.);
 vec3 col=vec3(0);float tr=1.,dth=dither();bool esc=false;vec3 a=-h2*p/(r*r*r*r*r);
 for(int i=0;i<340;i++){
  if(i>=uSteps||r<1.)break;if(r>far&&dot(p,v)>0.){esc=true;break;}
  float dt=uH*r/length(v);v+=a*dt*.5;vec3 q=p+v*dt;float rq=length(q);a=-h2*q/(rq*rq*rq*rq*rq);v+=a*dt*.5;
  vec3 sg=q-p;int bi;float tb=meet(p,sg,col,tr,bi);
  if(uJet>0.)jets(p,sg,dth,col,tr);
  if(p.y*q.y<0.&&uDisk+uGuide>0.){float t=p.y/(p.y-q.y);if(t<tb){vec3 c=mix(p,q,t);float rc=length(c);if(uGuide>0.)col+=tr*guides(rc);
   if(rc>uRI&&rc<RO){float w=sqrt(.5/(rc*rc*rc)),g=sqrt(max(1.-1.5*uK/rc,.02))/mix(1.,max(1.-w*L.y/E,.08),uDop)/E;
    vec4 k=gas(rc,atan(c.z,c.x),w,g,uRI);col+=tr*k.rgb;tr*=1.-k.a;if(tr<.02)break;}}}
  if(tb<1.5){col+=tr*surface(bi,p+sg*tb,normalize(sg));tr=0.;break;}
  p=q;r=rq;
 }
 if(esc)col+=tr*heavens(v,E);
 o=vec4(min(col*uGain,vec3(40)),1);}`;

// Spinning hole, and falling through the horizon of any hole. Kerr metric in Kerr-Schild coordinates,
// which stay smooth at the horizon. The light ray is followed back in time with its covariant momentum k.
// uE*: the observer's own axes with lowered index (xyz space, w time). uA: spin length. See relativity.js.
export const KERR = COMMON + `uniform vec4 uE0,uEF,uER,uEU;uniform float uA,uRH;uniform vec2 uShift;float drift;
float field(vec3 p,vec3 k,float kt,out vec3 v,out vec3 dk,out float r){
 float a2=uA*uA,R2=dot(p,p)-a2,Q=sqrt(R2*R2+4.*a2*p.y*p.y),r2=max(.5*(R2+Q),1e-7);r=sqrt(r2);
 float D=r2*r2+a2*p.y*p.y,f=uK*r*r2/D,A=r2+a2;
 vec3 l=vec3((r*p.x+uA*p.z)/A,p.y/r,(r*p.z-uA*p.x)/A);float S=dot(l,k)-kt;
 v=k-f*S*l;
 // How far k has slipped from being a light ray. Near the horizon the numbers blow up; such rays are captured.
 drift=abs(dot(k,k)-kt*kt-f*S*S)/(dot(k,k)+kt*kt);
 vec3 ay=vec3(0,a2*p.y,0),gr=(p*r2+ay)/(r*max(Q,1e-6)),gf=uK*(3.*r2*gr*D-r*r2*(4.*r*r2*gr+2.*ay))/(D*D);
 float B=p.x*k.x+p.z*k.z,N=r*B+uA*(p.z*k.x-p.x*k.z);
 vec3 gl=gr*(B/A-2.*r*N/(A*A)-p.y*k.y/r2)+vec3((r*k.x-uA*k.z)/A,k.y/r,(r*k.z+uA*k.x)/A);
 dk=S*(.5*S*gf+f*gl);return S;}
void main(){
 vec2 s=((gl_FragCoord.xy+uJit)*2.-uRes)/uRes.y*uTan;vec3 d=normalize(vec3(1.,s)+vec3(0,uShift));
 vec4 k4=uE0-uEF*d.x-uER*d.y-uEU*d.z;vec3 k=k4.xyz,p=uCam;float kt=k4.w,E=-kt;
 vec3 col=vec3(0),v,dk;float tr=1.,dth=dither(),r,S=field(p,k,kt,v,dk,r),far=max(r*1.05,42.);bool esc=false,outside=r>uRH;float calm=60.*(abs(kt)+.03)*max(1.,uK/r);
 for(int i=0;i<200;i++){
  // Traced back in time, light seen from outside never comes from within the horizon
  if(i>=uSteps||(outside&&r<uRH*1.03)||abs(S)>calm||!(drift<.015))break;if(r>far&&dot(p,v)<0.){esc=true;break;}
  // Short steps around the horizon, where captured rays blow up and must not leap back out
  float h=-uH*r/length(v)*clamp(abs(r-uRH)/(.6*uRH)+.08,.16,1.);vec3 v2,k2,v3,k3,v4,k4_;float q_;
  field(p+v*h*.5,k+dk*h*.5,kt,v2,k2,q_);field(p+v2*h*.5,k+k2*h*.5,kt,v3,k3,q_);field(p+v3*h,k+k3*h,kt,v4,k4_,q_);
  vec3 q=p+(v+2.*v2+2.*v3+v4)*h/6.;k+=(dk+2.*k2+2.*k3+k4_)*h/6.;
  vec3 sg=q-p,vo=v;int bi;float tb=meet(p,sg,col,tr,bi);
  if(uJet>0.)jets(p,sg,dth,col,tr);
  if(p.y*q.y<0.&&uDisk+uGuide>0.){float t=p.y/(p.y-q.y);if(t<tb){
   // curved step: correct the straight chord with the direction at its start
   vec3 c=p+sg*t+(vo*h-sg)*t*(1.-t);float rc=sqrt(max(dot(c.xz,c.xz)-uA*uA,.01));if(uGuide>0.)col+=tr*guides(rc);
   if(rc>uRI&&rc<RO){float M=.5,w=sqrt(M)/(pow(rc,1.5)+uA*sqrt(M)),f=uK/rc,AA=rc*rc+uA*uA;
    vec3 xi=vec3(-c.z,0,c.x);float lx=-uA*dot(c.xz,c.xz)/AA,ut=1./sqrt(max(1.-w*w*dot(xi,xi)-f*(1.+w*lx)*(1.+w*lx),.004));
    float g=1./max((E-uDop*w*dot(xi,k))*ut,.03);
    vec4 m=gas(rc,atan(c.z,c.x),w,min(g,6.),uRI);col+=tr*m.rgb;tr*=1.-m.a;if(tr<.02)break;}}}
  if(tb<1.5){col+=tr*surface(bi,p+sg*tb,normalize(sg));tr=0.;break;}
  p=q;S=field(p,k,kt,v,dk,r);
 }
 if(esc&&E>0.)col+=tr*heavens(-k,E);
 o=vec4(min(col*uGain,vec3(40)),1);}`;

// A wormhole: a tunnel of width uW between two skies. l is the distance along the tunnel, negative on the far side.
// Shape of the throat after James, von Tunzelmann, Franklin and Thorne (2015).
export const WORM = COMMON + `uniform float uL,uW,uLen,uSoft;uniform vec4 uAxF,uAxR,uAxU;uniform vec2 uShift;uniform samplerCube uSky2;uniform vec4 uPlanet;uniform vec3 uSun;
float rad(float l,out float dr){float x=(abs(l)-uLen)*2./(PI*uSoft);if(x<=0.){dr=0.;return uW;}
 dr=atan(x)*2./PI*sign(l);return uW+uSoft*(x*atan(x)-.5*log(1.+x*x));}
float fb(vec2 p){return nz(p)*.5+nz(p*2.3+.31)*.27+nz(p*5.1+.77)*.15+nz(p*11.3)*.08;}
vec3 ring(float r,float R){float u=(r/R-1.35)/1.05;if(u<0.||u>1.)return vec3(0);float n=nz(vec2(.37,u*.9))*.6+nz(vec2(.11,u*3.7))*.4;
 return vec3(smoothstep(0.,.05,u)*smoothstep(1.,.93,u)*smoothstep(.2,.62,n)*(u>.62&&u<.68?.08:1.),n,u);}
// The far side: a ringed giant, its sun and a second sky
vec3 beyond(vec3 p,vec3 d){
 vec3 k=texture(uSky2,d).rgb;vec3 col=k*k*4.;float tr=1.;
 float sd=max(dot(d,uSun),0.);col+=vec3(1.,.86,.66)*(smoothstep(.99955,.9998,sd)*30.+pow(sd,900.)*1.6+pow(sd,40.)*.12);
 vec3 m=p-uPlanet.xyz,N0=normalize(vec3(.28,1.,-.22));float R=uPlanet.w,b=dot(m,d),D=b*b-dot(m,m)+R*R,tp=D>0.?-b-sqrt(D):-1.;
 vec3 pl=vec3(0);bool hit=tp>0.;
 if(hit){vec3 h=p+d*tp,N=(h-uPlanet.xyz)/R;float la=dot(N,N0),lo=atan(dot(N,cross(N0,vec3(0,0,1))),dot(N,cross(N0,vec3(1,0,0))));
  float warp=fb(vec2(lo*.16+uT*.0006,la*.7))-.5,y=la+warp*.13,bands=fb(vec2(.13+lo*.012,y*.55)),fine=fb(vec2(lo*.24+uT*.0011,y*2.6));
  vec3 a=mix(vec3(.16,.34,.42),vec3(.86,.8,.68),smoothstep(.3,.66,bands));a=mix(a,vec3(.75,.42,.28),smoothstep(.52,.72,fine)*.55);
  float mu=dot(N,uSun),day=smoothstep(-.08,.35,mu)*max(mu+.06,0.);
  // shadow of the rings on the clouds
  float ts=-dot(h-uPlanet.xyz,N0)/dot(uSun,N0);if(ts>0.)day*=1.-.75*ring(length(h+uSun*ts-uPlanet.xyz),R).x;
  float rim=pow(1.-max(-dot(N,d),0.),3.5);pl=a*day*1.15+vec3(.3,.65,1.)*rim*(smoothstep(-.25,.5,mu))*.9;}
 float tr1=-dot(m,N0)/dot(d,N0);
 if(tr1>0.&&(!hit||tr1<tp)){vec3 h=p+d*tr1-uPlanet.xyz;vec3 q=ring(length(h),R);float bb=dot(h,uSun),sh=bb<0.&&dot(h,h)-bb*bb<R*R?.04:1.;
  vec3 rc=mix(vec3(.6,.5,.4),vec3(.95,.9,.82),q.y)*sh*.75;if(hit)pl=mix(pl,rc,q.x*.92);else{col=mix(col,rc,q.x*.92);}}
 if(hit)col=pl;
 return col;}
void main(){
 vec2 s=((gl_FragCoord.xy+uJit)*2.-uRes)/uRes.y*uTan+uShift;vec4 d=normalize(vec4(uAxF+uAxR*s.x+uAxU*s.y));
 // d.w points along the tunnel, d.xyz sideways. The path stays in one plane: only l and the angle a change.
 vec3 n=normalize(uCam);float dr,r=rad(uL,dr),side=length(d.xyz);vec3 t=side>1e-5?d.xyz/side:vec3(1,0,0);t=normalize(t-n*dot(t,n));
 float l=uL,p=d.w,b=side*r,a=0.,far=max(abs(uL)+2.,14.);bool out_=false;
 for(int i=0;i<260;i++){if(i>=uSteps)break;if(abs(l)>far&&l*p>0.){out_=true;break;}
  float h=uH*(abs(l)*.8+uW*.8);float r2=r*r;p+=.5*h*b*b*dr/(r2*r);l+=p*h;float rn=rad(l,dr);a+=h*b*.5*(1./r2+1./(rn*rn));r=rn;p+=.5*h*b*b*dr/(r*r*r);}
 vec3 N=n*cos(a)+t*sin(a),Tt=t*cos(a)-n*sin(a);float sg=l<0.?-1.:1.;vec3 dir=normalize(N*p*sg+Tt*b/r);
 vec3 col=out_?(l>0.?heavens(dir,1.):beyond(N*r,dir)):vec3(0);
 o=vec4(min(col*uGain,vec3(40)),1);}`;

// Two holes closing in on each other. The bending of light is the sum of both pulls: an approximation, not full relativity.
// uPair: position (x, z) of hole 1, its size, and the size of hole 2 opposite it. uMerge: clock, moment of impact, wave strength.
export const PAIR = COMMON + `uniform vec4 uPair;uniform vec4 uMerge;
void wave(float t,out float amp,out float ph){float T=uMerge.y,x=1.-t/T;
 if(x>.0009){amp=.16*pow(x,-.25)*smoothstep(-6.,2.,t);ph=-60.*pow(x,.625);}else{float e=t-T;amp=.93*exp(-e*1.5);ph=-60.*pow(.0009,.625)+e*26.;}}
vec4 mini(vec3 c,float rs,float lim){float r=length(c)/rs,lm=lim/rs;if(r<2.6||r>lm)return vec4(0);
 float a=atan(c.z,c.x),w=1.1*pow(r,-1.5),t=uT*2.2,n=smoothstep(.25,.75,nz(vec2(a/6.2831853*2.,r*.21-t*.004))*.5+nz(vec2((a-w*mod(t,40.))/6.2831853*3.,r*.6))*.5);
 vec3 vel=normalize(vec3(-c.z,0,c.x));float g=1./(1.-.42*pow(r/3.,-.5)*dot(vel,normalize(uCam-c))*uDop)*sqrt(1.-1./r);
 float e=smoothstep(2.6,3.2,r)*(1.-smoothstep(lm*.62,lm,r)),f=pow(3./r,2.2);
 return vec4(planck(uTemp*pow(f,.3)*g*2.3)*f*g*g*g*(.12+1.5*n*n)*1.5*e,e*clamp(.4+.6*n,0.,.95))*uDisk;}
void main(){
 vec2 s=((gl_FragCoord.xy+uJit)*2.-uRes)/uRes.y*uTan;vec3 v=normalize(uF+uR*s.x+uU*s.y),p=uCam;
 vec3 c1=vec3(uPair.x,0,uPair.y),c2=-c1;float r1=uPair.z,r2=uPair.w,sep=length(c1)*2.;
 vec3 L1=cross(p-c1,v),L2=cross(p-c2,v);vec3 col=vec3(0);float tr=1.,far=max(length(p)*1.05,40.);bool esc=false;
 for(int i=0;i<320;i++){if(i>=uSteps)break;vec3 a=p-c1,b=p-c2;float da=length(a),db=length(b);
  if(da<r1||(r2>0.&&db<r2))break;if(dot(p,p)>far*far&&dot(p,v)>0.){esc=true;break;}
  float h=uH*min(da,r2>0.?db:da);h=max(h,.012);
  vec3 q=p+v*h*.5;a=q-c1;b=q-c2;da=length(a);db=length(b);vec3 la=cross(a,v),lb=cross(b,v);
  v-=h*1.5*(r1*dot(la,la)*a/pow(da,5.)+(r2>0.?r2*dot(lb,lb)*b/pow(db,5.):vec3(0)));v=normalize(v);
  vec3 e=q+v*h*.5;
  if(p.y*e.y<0.){vec3 c=mix(p,e,p.y/(p.y-e.y));vec4 k=mini(c-c1,r1,sep*.4);col+=tr*k.rgb;tr*=1.-k.a;
   if(r2>0.){k=mini(c-c2,r2,sep*.4);col+=tr*k.rgb;tr*=1.-k.a;}
   float rc=length(c);if(rc>uRI&&rc<RO){float w=sqrt(.5/(rc*rc*rc));vec3 vel=vec3(-c.z,0,c.x)/rc;float g=sqrt(max(1.-1.5/rc,.02))/max(1.-w*rc*dot(vel,-v)*uDop,.1);
    k=gas(rc,atan(c.z,c.x),w,g,uRI);col+=tr*k.rgb;tr*=1.-k.a;}
   if(tr<.02)break;}
  p=e;}
 if(esc){
  // Ripples of space travel outward and shake the picture of the sky (hugely exaggerated)
  vec3 C=-normalize(uCam),u=v-C*dot(v,C);float ang=acos(clamp(dot(v,C),-1.,1.));vec3 e=u/max(length(u),1e-4);
  vec3 X=normalize(cross(C,vec3(0,1,0)));float az=atan(dot(e,cross(X,C)),dot(e,X)),amp,ph;wave(uMerge.x-ang*3.2,amp,ph);
  float wv=sin(2.*ph-2.*az)*amp*uMerge.z*smoothstep(.05,.35,ang);
  vec3 sk=heavens(v+e*wv*.075,1.);col+=tr*(sk*(1.+1.4*max(wv,0.))+vec3(.05,.1,.2)*wv*wv*.35);}
 o=vec4(min(col*uGain,vec3(40)),1);}`;

export const DOWN = `#version 300 es
precision highp float;uniform sampler2D uA;uniform vec2 uPx;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy*uPx;vec2 h=uPx*.5;o=(texture(uA,u+h*vec2(1,1))+texture(uA,u+h*vec2(-1,1))+texture(uA,u+h*vec2(1,-1))+texture(uA,u+h*vec2(-1,-1)))*.25;}`;

export const UP = `#version 300 es
precision highp float;uniform sampler2D uA;uniform vec2 uPx,uS;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy*uPx;vec4 c=vec4(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uA,u+vec2(x,y)*uS)*float((2-abs(x))*(2-abs(y)));o=c/16.;}`;

// Last step: glow, lens, and the way of seeing. uLook: 0 natural, 1 telescope, 2 infrared, 3 X-ray, 4 dots, 5 silver film, 6 contours
export const OUT = `#version 300 es
precision highp float;uniform sampler2D uA,uGlow,uBlur;uniform vec2 uRes;uniform float uFade,uBloom,uFlare,uGrain,uClock;uniform int uLook;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 ramp(float x,vec3 a,vec3 b,vec3 c,vec3 d){x=clamp(x,0.,1.)*3.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):mix(c,d,x-2.);}
vec3 aces(vec3 c){return c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);}
vec3 picture(vec2 u){vec2 q=u-.5;vec3 c;
 if(uFlare>0.){vec2 e=q*dot(q,q)*.022*uFlare*min(uFlare*1.2,1.);c=vec3(texture(uA,u-e).r,texture(uA,u).g,texture(uA,u+e).b);}else c=texture(uA,u).rgb;
 c+=texture(uGlow,u).rgb*uBloom;
 if(uFlare>0.){vec3 s=vec3(0);for(int i=-14;i<=14;i++){if(i==0)continue;float x=float(i)*.022;s+=max(texture(uBlur,u+vec2(x,0)).rgb*.25-.9,0.)*exp(-abs(float(i))*.2);}c+=s*vec3(.28,.5,1.)*.16*uFlare*smoothstep(0.,1.1,uFlare);
  vec3 g=max(texture(uBlur,.5-q*1.6).rgb*.25-1.1,0.);c+=g*vec3(.5,.25,.7)*.12*uFlare*smoothstep(.8,.2,length(q));}
 return c;}
void main(){vec2 u=gl_FragCoord.xy/uRes,q=u-.5;vec3 c;
 if(uLook==1){vec3 b=vec3(0);for(int i=0;i<12;i++){float a=float(i)*2.4,r=sqrt(float(i)+.5)*.0085;b+=texture(uBlur,u+vec2(cos(a)*uRes.y/uRes.x,sin(a))*r).rgb;}
  float l=dot(b/12.,vec3(.3,.5,.2))*.2;l=l/(l+.55);c=ramp(l*1.25,vec3(.015,.0,.0),vec3(.5,.07,.0),vec3(1.,.52,.08),vec3(1.,.95,.72));}
 else{c=aces(picture(u));float l=pow(clamp(dot(c,vec3(.3,.55,.15)),0.,1.),.4545);
  if(uLook==2)c=l<.62?ramp(l/.62,vec3(.02,.0,.09),vec3(.33,.02,.5),vec3(.85,.12,.38),vec3(1.,.45,.12)):mix(vec3(1.,.45,.12),vec3(1.,.98,.75),(l-.62)/.38);
  else if(uLook==3)c=ramp(l*l*1.15,vec3(.0,.004,.02),vec3(.02,.14,.5),vec3(.25,.72,1.),vec3(1.));
  else if(uLook==4){float n=uRes.y/3.6/max(uRes.y/900.,1.);vec2 g=gl_FragCoord.xy*n/uRes.y,id=floor(g);float d=0.;
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=id+vec2(x,y),p=k+.5+(vec2(h1(k),h1(k+57.))-.5)*.75;vec3 z=aces(texture(uA,p/n*uRes.y/uRes).rgb);
    float v=pow(clamp(dot(z,vec3(.3,.55,.15)),0.,1.),.62);d=max(d,step(h1(k+13.),v*1.3-.07)*smoothstep(.52,.3,length(g-p)));}
   c=mix(vec3(.02),vec3(.95,.94,.9),d);}
  else if(uLook==5){l=smoothstep(.02,.98,l);c=mix(vec3(.012,.012,.016),vec3(1.,.985,.95),l*l*(1.6-.6*l));}
  else if(uLook==6){vec3 z=aces(texture(uGlow,u).rgb*.2);l=pow(clamp(dot(z,vec3(.3,.55,.15)),0.,1.),.4545);float e=l*12.,w=fwidth(e)*1.1+.02,k=1.-smoothstep(0.,w,abs(fract(e+.5)-.5));vec2 g=abs(fract(gl_FragCoord.xy/uRes.y*14.)-.5);
   float gl=smoothstep(.485,.5,max(g.x,g.y))*.10;c=vec3(.012,.05,.13)+vec3(.02,.09,.2)*floor(e)/11.*2.+(vec3(.35,.8,1.)*k*smoothstep(.04,.12,l)+gl)*.9;}
  else c=pow(clamp(c,0.,1.),vec3(1./2.2));}
 c*=1.-dot(q,q)*(uLook==5?.9:.4);c*=uFade;
 if(uGrain>0.)c+=(h1(gl_FragCoord.xy+fract(uClock)*917.)-.5)*uGrain*.16*(.35+c)*(1.-.5*c);
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(c+(n-.5)/255.,1);}`;
