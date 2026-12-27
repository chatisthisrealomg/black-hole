// GLSL programs for the live black hole. The light-path equations match lightStep() in kerr.js.

export const VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

export const TRACE = `#version 300 es
precision highp float; precision highp sampler3D;
out vec4 outColor;
uniform vec2 uFull;                // picture size in pixels
uniform float uTan;                // tan(half the horizontal field of view)
uniform vec2 uShift;               // moves the hole in the picture without changing perspective
uniform vec3 uPos;                 // viewer, Kerr-Schild
uniform vec4 uT,uF,uR,uU;          // viewer's axes, lowered
uniform float uSide;               // +1 hovering viewer (time-reversed trace), -1 falling viewer
uniform float uA;                  // spin used by the trace
uniform float uSpin;               // true spin
uniform float uTime,uBright,uOuter,uHeat,uBeam,uIsco,uHorizon,uExposure,uSky,uGas;
uniform int uSteps;
uniform float uStep;
uniform sampler3D uNoise;

const float PI=3.14159265;

// ---------- light paths: Hamilton's equations, H = 1/2 g^{mn} p_m p_n = 0 ----------
float rOf(vec3 x){ float a2=uA*uA,b=dot(x,x)-a2; return sqrt(.5*(b+sqrt(b*b+4.*a2*x.z*x.z))); }

void field(vec3 x, vec3 p, float E, out vec3 dx, out vec3 dp){
  float a=uA,a2=a*a,b=dot(x,x)-a2;
  float r2=.5*(b+sqrt(b*b+4.*a2*x.z*x.z)), r=sqrt(r2), B=r2+a2, D=r2*r2+a2*x.z*x.z;
  float f=2.*r2*r/D;
  vec3 l=vec3((r*x.x+a*x.y)/B,(r*x.y-a*x.x)/B,x.z/r);
  float A=dot(x.xy,p.xy), C=x.y*p.x-x.x*p.y, N=r*A+a*C, L=E+N/B+x.z*p.z/r;
  vec3 gr=vec3(r2*x.xy,(r2+a2)*x.z)/(r*(2.*r2-b));
  vec3 df=(6.*r2/D-8.*r2*r2*r2/(D*D))*gr; df.z-=4.*r2*r*a2*x.z/(D*D);
  vec3 dl=vec3((r*p.x-a*p.y)/B,(r*p.y+a*p.x)/B,p.z/r)+gr*(A/B-2.*r*N/(B*B)-x.z*p.z/r2);
  dx=p-f*L*l; dp=.5*L*L*df+f*L*dl;
}

// ---------- sky ----------
float hash(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
vec3 hash3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }

vec3 stars(vec3 d, vec3 jx, vec3 jy, float K, float rare){
  vec3 q=d*K, c=floor(q), h=hash3(c);
  float s=hash(c+7.7); if(s<rare) return vec3(0);
  vec3 sd=normalize(c+.25+.5*h)-d;
  float a=dot(jx,jx),b=dot(jx,jy),e=dot(jy,jy),u=dot(jx,sd),v=dot(jy,sd),D=max(a*e-b*b,1e-16);
  vec2 off=vec2(e*u-b*v,a*v-b*u)/D;                    // offset in pixels
  float px0=2.*uTan/uFull.x, dim=min(1.4,px0*px0/sqrt(D)), size=max(.75,uFull.x/1900.);
  float mag=pow((s-rare)/(1.-rare),7.)*3.2+.05;
  return mix(vec3(1.,.78,.58),vec3(.68,.8,1.),h.x)*mag*dim*exp(-dot(off,off)/(size*size));
}
vec3 sky(vec3 d, vec3 jx, vec3 jy){
  vec3 c=stars(d,jx,jy,30.,.80)*1.5+stars(d.yzx,jx.yzx,jy.yzx,70.,.86)*.5;
  vec3 n=normalize(vec3(.30,-.14,.94));              // the Milky Way's pole
  float lat=dot(d,n);
  vec3 q=d*1.7;
  float big=texture(uNoise,q*.5).r, fine=texture(uNoise,q*2.1+.3).g;
  float core=pow(max(dot(d,normalize(vec3(-.05,.985,.13))),0.),14.);
  float band=exp(-lat*lat/.022)*(.05+1.15*core);
  float lane=smoothstep(.42,.66,big*.65+fine*.35+.22*exp(-lat*lat/.0025)-.05);
  c+=vec3(.105,.092,.080)*band*(.35+1.1*fine)*(1.-.85*lane);
  return c*uSky;
}

// ---------- gas ----------
vec3 heatColor(float t){                              // black-body tint, compressed into visible colours
  vec3 c=mix(vec3(1.,.215,.008),vec3(1.,.300,.040),smoothstep(.15,.8,t));
  c=mix(c,vec3(1.,.47,.36),smoothstep(.7,1.6,t));
  return mix(c,vec3(.60,.76,1.3),smoothstep(1.8,3.2,t));
}
float thick(float r){ return .043*r*(.6+.4*smoothstep(2.,9.,r)); }

// Density and brightness texture. Gas nearer the hole orbits faster, so blobs are drawn out into streaks.
// Two copies of the pattern fade in and out in turn, so it never winds up into mush.
float gas(vec3 x, float r, float t, out float shade){
  float zz=x.z/thick(r), lr=log(r), rp=uHorizon, rm=2.-rp;
  float ph=atan(x.y,x.x)-atan(uA,r);
  if(abs(uA)>.001) ph-=uA/max(rp-rm,.02)*log(max(abs(r-rp),.02)/max(abs(r-rm),.02));
  float om=1./(pow(r,1.5)+uSpin), T=60., inner=1.-smoothstep(4.,13.,r), d=0., s=0., W=0.;
  for(int i=0;i<2;i++){
    float k=t/T+.5*float(i), fr=fract(k), w=1.-abs(2.*fr-1.), id=floor(k)*.37+.5*float(i);
    float p=(ph-om*(fr-.35)*T)/(2.*PI)+id*.61;
    float big=texture(uNoise,vec3(lr*.95+id,p*3.,zz*.05+id)).r;
    float mid=texture(uNoise,vec3(lr*2.2,p*7.,zz*.14+id)).a;
    float fin=texture(uNoise,vec3(lr*5.5+id,p*17.,zz*.32)).g;
    float st=texture(uNoise,vec3(lr*1.5+id,p,zz*.02+.2)).b;
    float s2=texture(uNoise,vec3(lr*4.6,p*2.,zz*.03+id)).g;
    float rag=big*.42+mid*.36+fin*.22, str=st*.62+s2*.38;
    d+=w*mix(rag,str*.8+rag*.2,inner); s+=w*mix(mid*.45+fin*.55,str,inner); W+=w*w;
  }
  float n=sqrt(W); d=.5+(d-.5)/n; s=.5+(s-.5)/n;      // keep contrast steady through the crossfade
  shade=smoothstep(.26,.74,s);
  float fall=smoothstep(mix(uHorizon,uIsco,.22),uIsco*.96,r), out_=smoothstep(uOuter*.45,uOuter,r);
  float edge=zz*zz*.62+(.52-d)*mix(5.2,1.3,inner)+out_*out_*3.4;
  float body=1.-smoothstep(-.6,1.5,edge);
  return body*fall*(.12+1.6*smoothstep(.34,.72,d));
}

// Gas colour as the viewer sees it: E and Lz along the ray give the exact shift g.
vec3 glow(float r, float E, float Lz, float shade, out float g){
  float re=max(r,uIsco*.80), om=1./(pow(re,1.5)+uSpin), w=1.-uSpin*om;
  float ut=1./sqrt(max(1.-2./re*w*w-(re*re+uSpin*uSpin)*om*om,.02));
  g=min(1./max(ut*(E-om*Lz),.05),3.2);
  if(r<uIsco) g*=mix(.35,1.,smoothstep(uHorizon,uIsco,r));
  float gg=pow(g,uBeam), t=pow(uIsco/max(r,uIsco*.85),.50);
  float I=pow(t,2.6)*pow(gg,6.6)*mix(.09,2.3,shade*shade);
  return heatColor(t*pow(g,1.1*uBeam)*uHeat*(.75+.45*shade)*1.5)*I*uBright*6.2;
}

void main(){
  vec2 px=gl_FragCoord.xy;
  vec2 s=(px*2.-uFull)/uFull.x*uTan+uShift;
  vec3 n=vec3(1.,s)/sqrt(1.+dot(s,s));
  vec4 k=uSide*uT+n.x*uF+n.y*uR+n.z*uU;
  vec3 x=uPos,p=k.yzw; float E=-k.x;
  float Et=uSide*E, Lz=-(x.x*p.y-x.y*p.x);          // conserved along the ray
  float dith=fract(52.9829189*fract(dot(floor(px),vec2(.06711056,.00583715))));

  vec3 col=vec3(0); float seen=1., t=uTime, r=rOf(x); int fate=0;
  float r0=r, rEsc=max(36.,r0*1.03), p0=length(p);
  vec3 k1x,k1p,k2x,k2p,k3x,k3p,k4x,k4p;
  field(x,p,E,k1x,k1p);
  for(int i=0;i<uSteps;i++){
    float v=length(k1x);
    float H=thick(r), away=max(abs(x.z)-2.7*H,0.);
    float h=uStep*(r-.35*uHorizon)*(1.+.9*smoothstep(8.,30.,r));
    if(r<uOuter*1.04 && uGas>.5) h=min(h,max(.72*away*v/(abs(k1x.z)+.05*v),uStep*3.4*H));
    else if(uGas>.5) h=min(h,max(r-uOuter,.5)*.9);
    if(i==0) h*=.7+.3*dith;
    v=max(v,.3*length(p)); h/=v;                      // light hovering at the horizon barely moves: keep its steps small
    field(x+.5*h*k1x,p+.5*h*k1p,E,k2x,k2p);
    vec3 xo=x;
    if(r>14.){ x+=h*k2x; p+=h*k2p; }
    else{
      field(x+.5*h*k2x,p+.5*h*k2p,E,k3x,k3p);
      field(x+h*k3x,p+h*k3p,E,k4x,k4p);
      x+=h/6.*(k1x+2.*k2x+2.*k3x+k4x); p+=h/6.*(k1p+2.*k2p+2.*k3p+k4p);
    }
    r=rOf(x); t-=h*v;
    // Falling viewer: light that seems to come from the horizon itself would have to be infinitely old, so it is dark
    if(uSide<0. && (length(p)>14.*p0 || r<.12 || (r0>uHorizon && r<uHorizon+min(.012,.3*(r0-uHorizon))))){fate=1;break;}
    if(uGas>.5 && r<uOuter && r>uHorizon*1.02){
      vec3 m=.5*(xo+x); float rm=rOf(m);
      if(abs(m.z)<3.2*thick(rm)){
        float sh,g; float d=gas(m,rm,t,sh);
        if(d>.001){
          vec3 c=glow(rm,Et,Lz,sh,g);
          float a=1.-exp(-d*h*v*2.6/(.22+.10*rm));
          col+=seen*a*c; seen*=1.-a;
          if(seen<.012){fate=3;break;}
        }
      }
    }
    if(r<uHorizon*(uSide>0.?1.0015:1.0) && uSide>0.){fate=1;break;}
    field(x,p,E,k1x,k1p);
    if(r>rEsc && dot(x,k1x)>0.){fate=2;break;}
  }
  if(fate==0 && dot(x,k1x)>0. && (uSide>0.||r>3.*uHorizon)) fate=2;                  // out of steps: decide by direction
  vec3 d=normalize(k1x);
  vec3 jx=dFdx(d), jy=dFdy(d);
  if(fate==2){
    float gs=uSide<0.?clamp(1./max(Et,.05),.2,3.):1.;
    vec3 c=uSky<0.?vec3(1.):sky(d,jx,jy);   // uSky<0: white sky, for measuring the shadow
    col+=seen*c*pow(gs,2.);
  }
  outColor=vec4(min(col*uExposure,vec3(60.)),fate==1?0.:1.);
}`;

export const BLUR = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uMode;
void main(){
  vec2 uv=gl_FragCoord.xy*uTexel; vec2 t=1./vec2(textureSize(uTex,0)); vec3 c=vec3(0);
  if(uMode<1.5){ // shrink
    c+=texture(uTex,uv).rgb*4.; c+=texture(uTex,uv+t).rgb+texture(uTex,uv-t).rgb+texture(uTex,uv+vec2(t.x,-t.y)).rgb+texture(uTex,uv-vec2(t.x,-t.y)).rgb; c/=8.;
    if(uMode<.5){ float m=max(c.r,max(c.g,c.b)); c*=smoothstep(.55,2.2,m); c=min(c,vec3(8.)); }
  } else { // grow
    c+=(texture(uTex,uv+vec2(-t.x,0)).rgb+texture(uTex,uv+vec2(t.x,0)).rgb+texture(uTex,uv+vec2(0,t.y)).rgb+texture(uTex,uv-vec2(0,t.y)).rgb)*2.;
    c+=texture(uTex,uv+t).rgb+texture(uTex,uv-t).rgb+texture(uTex,uv+vec2(t.x,-t.y)).rgb+texture(uTex,uv-vec2(t.x,-t.y)).rgb; c/=12.;
  }
  o=vec4(c,1.);
}`;

export const FINAL = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uTex,uBloom; uniform vec2 uRes; uniform float uGlow,uGrain,uFade;
// AgX tone curve (after Troy Sobotka; polynomial fit by Benjamin Wrensch), the look Blender used for the film
vec3 agx(vec3 v){
  const mat3 M=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  v=M*v; v=clamp(log2(max(v,1e-10)),-12.47393,4.026069); v=(v+12.47393)/16.5;
  vec3 x2=v*v,x4=x2*x2;
  return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
}
vec3 agxOut(vec3 v){
  const mat3 M=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  return M*v;
}
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec3 c=texture(uTex,uv).rgb+texture(uBloom,uv).rgb*uGlow;
  c=agx(c); float l=dot(c,vec3(.2126,.7152,.0722));
  c=pow(max(c,0.),vec3(1.5)); l=pow(max(l,0.),1.5); c=l+(c-l)*mix(1.24,.90,clamp(l*1.3,0.,1.));   // medium-high contrast
  c=agxOut(c); c=max(c-.010,0.);
  c+=(h(gl_FragCoord.xy)-.5)*uGrain;
  o=vec4(clamp(c,0.,1.)*uFade,1.);
}`;
