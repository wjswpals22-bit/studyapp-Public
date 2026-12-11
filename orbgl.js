'use strict';
/* 집중 오브 v2 (v0.2.10): WebGL 셰이더로 그리는 오브
   - 빛 3겹(코어/중간/바깥)이 서로 다른 속도로 숨 쉼
   - 유리 굴절·림 라이트·하이라이트, 은은한 그레인
   - 오브마다 고유 내부 움직임, 공부할수록(g) 커지고 밝아지고 입자가 늘어남 */
const OGL_COMMON = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes; uniform vec2 uC; uniform float uR, uT, uG, uS, uN, uSl, uM;
#define PI 3.14159265
float Rpx;
float h21(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 h22(vec2 p){ vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),u.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),u.x),u.y); }
const mat2 MR=mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*vn(p); p=MR*p; a*=.5; } return v; }
float fbm3(vec2 p){ float v=0.,a=.5; for(int i=0;i<3;i++){ v+=a*vn(p); p=MR*p; a*=.5; } return v; }
vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
float br(float per,float ph){ return .5+.5*sin(uT*6.2831853/per+ph); }
vec3 scr(vec3 c,vec3 l,float a){ return 1.-(1.-c)*(1.-clamp(l*a,0.,1.)); }
vec3 sph(vec2 p){ float d=length(p); return vec3(p,sqrt(max(0.,1.-d*d))); }
float cov(float d){ return smoothstep(1.,1.-1.4/Rpx,d); }
/* 유리: 프레넬 림, 부드러운 스펙큘러, 왼쪽 위 초승달 하이라이트, 오른쪽 아래 반사광 */
vec3 glass(vec3 c,vec2 p,vec3 n,vec3 rim,float k){
  float fr=pow(1.-n.z,3.);
  c=mix(c,rim,fr*.6*k);
  vec3 L=normalize(vec3(-.5,-.62,.6)); vec3 rf=reflect(-L,n);
  c+=vec3(1.)*pow(max(rf.z,0.),160.)*.5*k+vec3(1.)*pow(max(rf.z,0.),12.)*.06*k;
  float r=length(p), an=atan(p.y,p.x);
  float arc=smoothstep(.62,.0,abs(an+2.25))*smoothstep(.07,.0,abs(r-.84));
  c=mix(c,vec3(1.),arc*.5*k);
  float dot2=smoothstep(.06,.0,length((p-vec2(-.5,-.46))*vec2(1.,1.)));
  c=mix(c,vec3(1.),dot2*.0);
  float bb=smoothstep(.55,.99,r)*max(0.,dot(normalize(p+1e-4),normalize(vec2(.5,.85))));
  c=scr(c,rim,bb*bb*.45*k);
  return c;
}
/* 얇은 궤도 링 하나 (pass 0 = 뒤쪽 반, 1 = 앞쪽 반) + 링을 따라 도는 작은 빛 */
vec3 ring(vec3 col,vec2 p,float rr,float tilt,float sq,vec3 rc,float a,float per,float pass,bool lightBg){
  vec2 q=rot(p,-tilt); q.y/=sq;
  float f=length(q)-rr; float w=max(fwidth(f),1e-4);
  float ln=1.-smoothstep(.0,w*.9*uS,abs(f));
  float front=step(0.,q.y);
  float m=pass>.5?front:1.-front;
  float fade=.55+.45*smoothstep(-rr,rr,q.x*sign(.5-pass)*-1.);
  float aa=ln*m*a*(pass>.5?1.:.55);
  col=lightBg?mix(col,rc,aa):scr(col,rc,aa);
  float ang=uT*6.2831853/per+1.7;
  vec2 bq=vec2(cos(ang),sin(ang))*rr; float bf=step(0.,bq.y);
  if((pass>.5&&bf>.5)||(pass<.5&&bf<.5)){
    vec2 bp=rot(vec2(bq.x,bq.y*sq),tilt);
    float dd=length(p-bp)*Rpx/uS;
    float g=exp(-dd*dd*.35)+.35*exp(-dd*.45);
    col=lightBg?mix(col,rc,clamp(g*.8,0.,1.)):scr(col,rc*1.2,g);
  }
  return col;
}
/* 반짝이는 먼지 입자: fc = px, cell = css px, dens 0~1, vel = 칸/초 */
float dust(vec2 fc,float cell,float dens,vec2 vel,float seed){
  vec2 q=fc/(cell*uS)+vel*uT; vec2 id=floor(q),f=fract(q);
  vec2 h=h22(id+seed); if(h.x>dens) return 0.;
  vec2 ps=.15+.7*h22(id+seed+7.31);
  ps+=.08*vec2(sin(uT*.7+h.y*20.),cos(uT*.6+h.x*30.));
  float dd=length(f-ps)*cell;
  float tw=.35+.65*pow(.5+.5*sin(uT*(.8+h.y*2.2)+h.x*40.),2.);
  float sz=.45+h.y*.9;
  return (smoothstep(sz+.9,0.,dd)+.25*exp(-dd*.5))*tw;
}
float stars(vec2 fc,float cell,float dens,float seed){
  vec2 q=fc/(cell*uS); vec2 id=floor(q),f=fract(q); vec2 h=h22(id+seed); if(h.x>dens) return 0.;
  vec2 ps=.2+.6*h22(id+seed+3.1); float dd=length(f-ps)*cell;
  float tw=.4+.6*(.5+.5*sin(uT*(.6+h.y*1.8)+h.x*50.));
  return smoothstep(.55+h.y*.7,0.,dd)*tw*(.35+.65*h.y);
}
vec3 scene(vec2 fc,vec2 p,float d);
void main(){
  vec2 fc=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  Rpx=uR*(.68+.32*uG);
  vec2 p=(fc-uC)/Rpx;
  vec3 col=scene(fc,p,length(p));
  col+=(h21(fc*.731+13.)-.5)*.034;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;

const OGL = {};

/* 1. 집중 오브: 따뜻한 빛이 안에서 천천히 섞이는 유리구슬 */
OGL.orb = { bg: '#EFE8DE', bg2: '#F6F1EA', dark: 0, ink: '#1B1A19', sub: '#8C8378', kick: 'DEEP FOCUS', cap: g => `오늘 목표의 ${Math.round(g * 100)}%만큼 빛났어요`, fs: `
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=mix(vec3(.937,.910,.871),vec3(.965,.947,.918),uv.y);
  float gl=.5+.5*uG, b1=br(13.,0.), b2=br(8.,1.3), b3=br(5.,2.1);
  vec3 warm=vec3(.98,.76,.60);
  col=mix(col,warm,clamp(exp(-max(d-.7,0.)*.9)*(.26+.09*b1)*gl,0.,1.));
  col=mix(col,vec3(.99,.84,.70),clamp(exp(-max(d-.95,0.)*3.4)*(.32+.12*b2)*gl,0.,1.));
  float sh=exp(-(p.x*p.x)/.40-pow((p.y-1.17)/.06,2.));
  col*=1.-.12*sh;
  col=mix(col,warm,exp(-(p.x*p.x)/.7-pow((p.y-1.22)/.12,2.))*.3*gl);
  if(d<1.02){
    vec3 n=sph(p);
    vec2 q=rot(p,uSl*.5)*(1.+.3*(1.-n.z))+vec2(uSl*.25,uM*.8);
    float t=uT*2.;
    vec2 w=vec2(fbm3(q*1.0+vec2(0.,t*.05)),fbm3(q*1.0+vec2(5.2,1.3)-vec2(t*.04,0.)));
    float f=fbm3(q*1.3+w*1.6+vec2(t*.025,-t*.02));
    vec3 coral=vec3(.96,.60,.48),peach=vec3(1.,.80,.60),cream=vec3(1.,.98,.92),lav=vec3(.80,.74,.95),rose=vec3(.97,.70,.68);
    vec3 c=mix(coral,peach,smoothstep(.2,.75,f));
    c=mix(c,rose,smoothstep(.45,.85,w.x)*.35);
    c=mix(c,lav,smoothstep(.35,.85,w.y)*smoothstep(-.1,1.1,p.x+p.y)*.65);
    vec2 cp=p-vec2(-.08,-.12)+.08*vec2(sin(t*.21),cos(t*.17));
    float core=exp(-dot(cp,cp)*(2.2-1.0*uG));
    c=mix(c,cream,core*(.62+.22*b3)*(.65+.35*uG));
    c=mix(c,vec3(.92,.52,.46),pow(1.-n.z,2.2)*.28);
    c=mix(c,vec3(1.,.9,.8),pow(1.-n.z,4.)*.35);
    c=glass(c,p,n,vec3(1.,.93,.86),.9);
    col=mix(col,c,cov(d));
  }
  float ds=dust(fc,26.,.05+.22*uG,vec2(0.,-.06),3.)*smoothstep(2.6,1.1,d);
  col=mix(col,vec3(.93,.55,.35),clamp(ds,0.,1.)*.7);
  return col;
}` };

/* 2. 오로라 오브: 어두운 유리 안에 오로라 커튼이 겹겹이 흔들림 */
OGL.aurora = { bg: '#0B1120', bg2: '#141E38', dark: 1, ink: '#EAF4F2', sub: 'rgba(234,244,242,.58)', kick: 'NORTHERN LIGHTS', cap: g => `오로라가 ${Math.round(g * 100)}% 번졌어요`, fs: `
vec3 curtain(vec2 q,float t,float s,float k){
  float y0=.18+.30*(fbm3(vec2(q.x*.7+t*.03*s,s*3.1))-.5)*2.+.08*sin(q.x*2.1+t*.12*s);
  float up=y0-q.y;
  float ray=.55+.45*vn(vec2(q.x*16.+fbm3(vec2(q.x*2.,t*.1))*4.,t*.25+s));
  float a=(smoothstep(-.06,.05,up)*exp(-max(up,0.)*(2.3-.6*uG))*ray+exp(-max(-up,0.)*9.)*smoothstep(.05,-.02,up)*.25)*smoothstep(-.6,.0,up);
  vec3 c=mix(vec3(.50,.98,.76),vec3(.28,.78,.86),smoothstep(.0,.35,up));
  c=mix(c,vec3(.62,.45,.95),smoothstep(.28,.8,up));
  return c*a*k;
}
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=mix(vec3(.043,.067,.125),vec3(.08,.118,.22),uv.y);
  vec2 sq=vec2(uv.x*2.2,uv.y*3.);
  col+=curtain(vec2(sq.x,sq.y*.6-.1),uT*.6,1.,.10+.06*uG)*smoothstep(.5,.0,uv.y)*smoothstep(0.,.08,uv.y);
  col+=vec3(.85,.95,1.)*stars(fc,22.,.16,1.)*.8;
  float gl=.45+.55*uG, b1=br(12.,0.), b2=br(7.,1.), b3=br(4.6,2.);
  col=scr(col,vec3(.30,.85,.72),exp(-max(d-.9,0.)*1.1)*(.16+.06*b1)*gl);
  col=scr(col,vec3(.45,.95,.80),exp(-max(d-1.,0.)*4.)*(.22+.1*b2)*gl);
  if(d<1.02){
    vec3 n=sph(p);
    vec2 q=p*(1.+.35*(1.-n.z))+vec2(uSl*.12,0.);
    vec3 c=mix(vec3(.05,.10,.20),vec3(.02,.05,.10),smoothstep(-1.,1.,p.y));
    c+=vec3(.85,.95,1.)*stars(fc*1.0+vec2(uT*2.,0.),11.,.2,7.)*.5;
    float t=uT;
    float rg=.34-.10*fbm3(vec2(q.x*2.2+1.,1.))-.05*vn(vec2(q.x*7.,2.));
    float hz=.40+uSl*q.x*.6+uM*.5*cos(q.x*2.6);
    vec2 aq=q; float refl=1.;
    if(q.y>hz){ aq=vec2(q.x+.012*sin(q.y*70.+uT*1.6),2.*hz-q.y); refl=.38; }
    vec3 au=curtain(vec2(aq.x*1.2,aq.y+.18),t,1.,.95)+curtain(vec2(aq.x*1.6+3.7,aq.y+.02),t,1.7,.55)+curtain(vec2(aq.x*.9-2.1,aq.y+.40),t,.7,.45);
    c+=au*refl;
    if(q.y>hz) c=mix(c,vec3(.03,.07,.11),.25);
    float rid=smoothstep(rg-1.5/Rpx,rg+1.5/Rpx,q.y)*step(q.y,hz+.004);
    c=mix(c,vec3(.025,.045,.07),rid*.92);
    c+=vec3(.5,1.,.85)*(1.-smoothstep(0.,2./Rpx,abs(q.y-hz)))*.12;
    float core=exp(-dot(p-vec2(0.,.15),p-vec2(0.,.15))*2.2);
    c=scr(c,vec3(.45,1.,.82),core*(.18+.1*b3)*(.5+.5*uG));
    c=glass(c,p,n,vec3(.55,.95,.90),.9);
    col=mix(col,c,cov(d));
  }
  col=scr(col,vec3(.6,1.,.85),dust(fc,24.,.05+.25*uG,vec2(.02,-.05),5.)*smoothstep(2.8,1.,d)*.9);
  return col;
}` };

/* 3. 은하 오브: 유리 안에서 성운이 소용돌이치고 별먼지가 안쪽부터 빠르게 돎 */
OGL.galaxy = { bg: '#0C0A1D', bg2: '#1A1336', dark: 1, ink: '#EEE9FA', sub: 'rgba(238,233,250,.55)', kick: 'GALAXY', cap: g => `은하가 ${Math.round(g * 100)}% 빛나요`, fs: `
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=mix(vec3(.047,.039,.114),vec3(.10,.075,.21),uv.y);
  col+=vec3(.55,.35,.80)*fbm3(uv*vec2(3.,5.)+uT*.01)*.05;
  col+=vec3(.93,.90,1.)*stars(fc,20.,.18,2.)*.85;
  float gl=.45+.55*uG, b1=br(14.,0.), b2=br(8.6,1.), b3=br(5.4,2.);
  col=scr(col,vec3(.62,.45,.95),exp(-max(d-.9,0.)*1.0)*(.17+.06*b1)*gl);
  col=scr(col,vec3(.85,.65,1.),exp(-max(d-1.,0.)*4.2)*(.2+.1*b2)*gl);
  col=ring(col,p,1.26,-.32,.22,vec3(.80,.72,1.),.26,58.,0.,false);
  if(d<1.02){
    vec3 n=sph(p);
    vec2 q=p*(1.+.3*(1.-n.z));
    q=rot(q,.42+uSl*.35)*.82; q.y/=.58;
    float r=length(q);
    float sw=uT*.09/(.25+r);
    vec2 qr=rot(q,sw);
    float an=atan(qr.y,qr.x);
    float arm=.5+.5*cos(2.*an-log(r+.05)*3.2);
    arm=pow(arm,2.2)*smoothstep(1.3,.1,r);
    float neb=fbm(qr*2.4+vec2(3.,1.));
    float dustl=smoothstep(.45,.7,fbm(qr*3.6-4.))*arm;
    vec3 c=vec3(.03,.02,.08);
    c+=mix(vec3(.30,.18,.60),vec3(.95,.45,.75),neb)*arm*(.55+.4*neb)*(.6+.5*uG);
    c+=vec3(.25,.35,.85)*smoothstep(.4,.9,fbm(qr*1.6+9.))*.35*smoothstep(1.2,.3,r);
    c*=1.-dustl*.55;
    vec2 sq=qr*7.5; vec2 id=floor(sq),f=fract(sq); vec2 h=h22(id);
    float st=smoothstep(.09,0.,length(f-.5-.35*(h-.5)))*step(h.x,.25+.35*arm+.2*uG);
    c+=vec3(1.,.95,1.)*st*(.5+.5*sin(uT*1.3+h.y*30.));
    float core=exp(-r*r*(9.-3.*uG));
    c=scr(c,vec3(1.,.93,.85),core*(.75+.2*b3));
    c=scr(c,vec3(.95,.75,1.),exp(-r*2.6)*.25);
    c=glass(c,p,n,vec3(.80,.70,1.),.85);
    col=mix(col,c,cov(d));
  }
  col=ring(col,p,1.26,-.32,.22,vec3(.80,.72,1.),.26,58.,1.,false);
  col=scr(col,vec3(.9,.8,1.),dust(fc,22.,.06+.28*uG,vec2(.0,-.03),9.)*smoothstep(2.8,1.,d)*.9);
  return col;
}` };

/* 4. 유리구슬 오브: 공부한 만큼 물이 차오르고, 물속엔 커스틱 빛과 기포 */
OGL.glass = { grow: 0, live: 1, bg: '#E8F1EE', bg2: '#F6F9F7', dark: 0, ink: '#1F3430', sub: '#7E948E', kick: 'GLASS', cap: g => g >= .995 ? '구슬이 가득 찼어요' : `구슬이 ${Math.round(g * 100)}% 찼어요`, fs: `
uniform vec4 uD[4];
float LV, RX;
vec3 bgc(vec2 uv){ return mix(vec3(.91,.945,.933),vec3(.965,.976,.969),uv.y); }
float caus(vec2 q,float t){
  float c=0.;
  vec2 a=q*3.;
  for(int i=0;i<3;i++){ a=rot(a,1.1)+vec2(t*.15,-t*.11); c+=abs(sin(a.x+sin(a.y*1.3+t*.4))*sin(a.y+sin(a.x*1.1-t*.3))); }
  return pow(1.-c/3.,6.);
}
/* 물 표면 높이(화면 y, 아래가 +): 기울기(uSl) + 가운데 출렁임(uM) + 잔물결 + 물방울 파문 */
float surf(float x){
  float t=uT, xr=x/max(RX,.05);
  float y=LV+uSl*x+uM*cos(PI*clamp(xr,-1.,1.))*.55;
  y+=.009*sin(x*7.+t*1.7)+.006*sin(x*12.3-t*2.4)+.011*(vn(vec2(x*2.6+t*.45,t*.28))-.5);
  for(int i=0;i<4;i++){
    vec4 D=uD[i]; float a=D.y-D.z;
    if(D.w>0.&&a>0.){
      float dx=abs(x-D.x), fr=dx-a*.62;
      y+=D.w*.03*exp(-a*1.3)*exp(-dx*1.4)*sin(dx*17.-a*9.)*smoothstep(.06,-.1,fr);
      y+=D.w*.035*exp(-a*6.)*exp(-dx*dx*60.);
    }
  }
  return y;
}
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=bgc(uv);
  LV=1.-2.*max(uG,.06);
  RX=sqrt(max(0.,1.-LV*LV));
  float sh=exp(-(p.x*p.x)/.45-pow((p.y-1.12)/.06,2.));
  col*=1.-.16*sh;
  float pool=exp(-(p.x*p.x)/.55-pow((p.y-1.18)/.11,2.));
  col=mix(col,vec3(.55,.86,.80),pool*.35*smoothstep(-1.,.2,-LV)*(.6+.4*caus(p*vec2(1.,3.)+vec2(uSl*.6,0.),uT)));
  col=mix(col,vec3(.80,.94,.90),exp(-max(d-1.,0.)*3.)*.25*step(1.,d));
  if(d<1.02){
    vec3 n=sph(p);
    vec2 rq=-p*.55*(1.+.4*(1.-n.z));
    vec3 c=bgc(uv+rq*Rpx/uRes*.6);
    c=mix(c,vec3(.86,.94,.92),.35);
    c*=mix(.94,1.,n.z);
    float x=p.x, sy=surf(x);
    float ex=sqrt(max(0.,1.-pow(x/max(RX,.001),2.)));
    float ry=RX*.13;
    float yfront=sy+ry*ex, yback=sy-ry*ex*.85;
    /* 떨어지는 물방울 + 튀어 오르는 작은 방울 */
    float dropA=0., dropS=0.;
    for(int i=0;i<4;i++){
      vec4 D=uD[i]; if(D.w<=0.) continue;
      float a=D.y, f=D.z;
      if(a<f){
        float k=a/f, sy0=surf(D.x)-ry*.2;
        float y0=-sqrt(max(0.,1.-D.x*D.x))*.86;
        float yy=mix(y0,sy0,k*k);
        vec2 q=(p-vec2(D.x,yy)); q.y/=1.+.9*k;
        float r0=.034+.01*k;
        float dl=length(q);
        dropA=max(dropA,smoothstep(r0,r0-1.6/Rpx,dl));
        dropS=max(dropS,smoothstep(r0*.45,0.,length(q+vec2(r0*.3,r0*.35))));
        if(k<.25) dropA=max(dropA,smoothstep(.03,.0,length(p-vec2(D.x,y0)))*(1.-k*4.)*.6);
      } else {
        float b=a-f;
        if(b<.42){
          float hy=1.05*b-6.*b*b;
          vec2 jp=vec2(D.x,surf(D.x)-hy-ry*.2);
          float jr=.024*(1.-b*1.6);
          dropA=max(dropA,smoothstep(jr,jr-1.6/Rpx,length(p-jp)));
          dropS=max(dropS,smoothstep(jr*.5,0.,length(p-jp+vec2(jr*.3))));
        }
      }
    }
    if(p.y>yback){
      float dep=clamp((p.y-LV)/(1.-LV+.001),0.,1.);
      vec3 wc=mix(vec3(.58,.88,.81),vec3(.16,.56,.52),dep);
      vec2 cq=p*1.1+vec2(uSl*.8+uM*.4,0.);
      float cs=caus(cq,uT);
      wc+=vec3(.75,1.,.95)*cs*.55*(1.-dep*.6);
      float rays=pow(vn(vec2((p.x+p.y*.35-uSl*.5)*9.,uT*.2)),3.)*(1.-dep)*.25;
      wc+=vec3(.8,1.,.95)*rays;
      /* 수면 바로 아래 밝은 띠(전반사) */
      wc=mix(wc,vec3(.86,.98,.94),smoothstep(.06,.0,p.y-yfront)*step(yfront,p.y)*.35);
      if(p.y<yfront){
        float sf=(p.y-yback)/max(yfront-yback,.001);
        float z=(p.y-sy)/max(ry,.001);
        vec3 top=mix(vec3(.82,.965,.93),vec3(.62,.90,.84),sf);
        top+=vec3(1.)*pow(vn(vec2(p.x*7.+uT*.4,sf*3.+uT*.2)),4.)*.32;
        for(int i=0;i<4;i++){
          vec4 D=uD[i]; float a=D.y-D.z;
          if(D.w>0.&&a>0.){
            float dd=length(vec2(p.x-D.x,z*RX*.9));
            float rr=sin(dd*22.-a*10.)*exp(-a*1.2)*smoothstep(a*.6+.06,a*.6-.12,dd)*exp(-dd*1.1);
            top+=vec3(1.)*max(rr,0.)*.45*D.w;
            top-=vec3(.08,.03,.04)*max(-rr,0.)*.6*D.w;
          }
        }
        float gl0=smoothstep(.5,1.,1.-abs(p.x+.25-uSl*.4)*1.6)*smoothstep(1.,.2,sf);
        top=mix(top,vec3(1.),gl0*.25);
        wc=top;
      }
      float edge=1.-smoothstep(0.,2.2/Rpx,abs(p.y-yfront));
      wc=mix(wc,vec3(.96,1.,.985),edge*.75);
      float ed2=1.-smoothstep(0.,1.6/Rpx,abs(p.y-yfront-3.2/Rpx));
      wc=mix(wc,vec3(.20,.50,.46),ed2*.25*step(yfront,p.y));
      for(int i=0;i<10;i++){
        float fi=float(i); vec2 hh=h22(vec2(fi,3.7));
        float sp=.05+.07*hh.y;
        float yy=1.-fract(hh.x*7.+uT*sp)*(1.-LV+.1);
        vec2 bp=vec2((hh.x-.5)*1.3*RX+.03*sin(uT*1.5+fi),yy);
        float br0=(.016+.022*hh.y);
        float bd=length(p-bp);
        float ringb=smoothstep(2./Rpx,0.,abs(bd-br0))*.7+smoothstep(br0*.45,0.,length(p-bp+br0*.35))*.9;
        wc=mix(wc,vec3(1.),ringb*step(surf(bp.x)+.04,yy)*.75);
      }
      float al=smoothstep(yback-1.5/Rpx,yback+1.5/Rpx,p.y);
      c=mix(c,wc,al*.94);
    }
    c=mix(c,vec3(.34,.74,.68),dropA*.9);
    c=mix(c,vec3(.88,1.,.97),dropA*dropS*.9);
    c=glass(c,p,n,vec3(1.),1.);
    c=mix(c,vec3(.12,.20,.19),(1.-smoothstep(0.,2.4/Rpx,1.-d))*.35);
    col=mix(col,c,cov(d));
  }
  col=mix(col,vec3(.25,.72,.66),clamp(dust(fc,30.,.03+.12*uG,vec2(0.,-.05),11.)*smoothstep(2.4,1.1,d),0.,1.)*.55);
  return col;
}` };

/* 5. 불씨 오브: 녹은 용암이 천천히 섞이고, 균열 사이로 빛이 새며 불티가 오름 */
OGL.ember = { bg: '#150F0D', bg2: '#241612', dark: 1, ink: '#F7E7DA', sub: 'rgba(247,231,218,.55)', kick: 'EMBER', cap: g => `불씨가 ${Math.round(g * 100)}% 타올랐어요`, fs: `
vec3 heat(float h){
  vec3 c=mix(vec3(.10,.02,.02),vec3(.55,.10,.05),smoothstep(.0,.3,h));
  c=mix(c,vec3(.95,.38,.14),smoothstep(.25,.55,h));
  c=mix(c,vec3(1.,.72,.32),smoothstep(.5,.8,h));
  return mix(c,vec3(1.,.96,.84),smoothstep(.8,1.,h));
}
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=mix(vec3(.082,.059,.051),vec3(.14,.086,.07),uv.y);
  float gl=.45+.55*uG, b1=br(11.,0.), b2=br(6.7,1.), b3=br(3.9,2.);
  vec2 hp=p+.06*vec2(vn(p*3.+vec2(0.,uT*.8))-.5,0.);
  float dh=length(hp);
  col=scr(col,vec3(1.,.45,.18),exp(-max(dh-.85,0.)*1.15)*(.20+.07*b1)*gl);
  col=scr(col,vec3(1.,.62,.30),exp(-max(dh-1.,0.)*4.5)*(.28+.12*b2)*gl);
  col=scr(col,vec3(.9,.35,.15),exp(-(p.x*p.x)/.5-pow((p.y-1.35)/.12,2.))*.22*gl);
  if(d<1.02){
    vec3 n=sph(p);
    vec2 q=rot(p,uSl*.7)/(.55+.45*n.z)*.9+vec2(0.,uM*.8);
    float t=uT;
    q+=vec2(t*.018,-t*.01);
    vec2 w=vec2(fbm(q*1.6+vec2(t*.04,0.)),fbm(q*1.6+vec2(4.1,2.7)-vec2(0.,t*.05)));
    float f=fbm(q*2.3+w*2.2);
    float vein=smoothstep(.035,.0,abs(fbm(q*3.4+w*1.2)-.5));
    float h=.18+smoothstep(.25,.85,f)*.66;
    h-=smoothstep(.55,.3,f)*smoothstep(.4,.6,w.y)*.38;
    h+=vein*.25;
    h*=.65+.35*n.z;
    h+=exp(-dot(p+vec2(.05,.1),p+vec2(.05,.1))*3.)*(.14+.08*b3)*(.6+.4*uG);
    h=clamp(h*(.82+.2*uG),0.,.97);
    vec3 c=heat(h);
    c=scr(c,vec3(1.,.5,.2),pow(1.-n.z,2.)*.55);
    c=glass(c,p,n,vec3(1.,.70,.45),.55);
    col=mix(col,c,cov(d));
  }
  float sp=dust(fc,18.,.05+.3*uG,vec2(.03*sin(uT*.3),-.55),13.);
  float sm=smoothstep(2.3,.6,length((p-vec2(0.,-.5))*vec2(1.3,.75)));
  col=scr(col,vec3(1.,.66,.32),sp*sm*1.2);
  return col;
}` };

/* 6. 달빛 오브: 크레이터가 보이는 달이 공부한 만큼 차오르고, 옅은 구름이 지나감 */
OGL.moon = { grow: 0, bg: '#151824', bg2: '#1F2333', dark: 1, ink: '#F1ECE0', sub: 'rgba(241,236,224,.55)', kick: 'MOONLIGHT', cap: g => g >= .995 ? '오늘은 보름달이 떴어요' : `달이 ${Math.round(g * 100)}% 찼어요`, fs: `
float crater(vec2 q){
  vec2 id=floor(q),f=fract(q); float s=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 o=vec2(float(i),float(j)); vec2 h=h22(id+o);
    if(h.x<.55){
      vec2 c=o+.5+.4*(h22(id+o+5.)-.5); float r=.12+.3*h.y*h.y;
      float dd=length(f-c)/r;
      s+=(-smoothstep(1.,.0,dd)*.6+smoothstep(.75,1.,dd)*smoothstep(1.25,1.,dd)*.7)*(.5+.5*h.x);
    }
  }
  return s;
}
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=mix(vec3(.082,.094,.141),vec3(.12,.137,.20),uv.y);
  col+=vec3(1.,.97,.88)*stars(fc,19.,.17,4.)*.8;
  float ph=max(uG,.02);
  float gl=.15+.85*ph, b1=br(13.,0.), b2=br(7.5,1.);
  col=scr(col,vec3(.95,.90,.76),exp(-max(d-.9,0.)*1.25)*(.15+.05*b1)*gl);
  col=scr(col,vec3(1.,.96,.85),exp(-max(d-1.,0.)*5.)*(.20+.08*b2)*gl);
  if(d<1.02){
    vec3 n=sph(p);
    vec2 su=vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.)))*1.6+vec2(uT*.004,0.);
    float alb=.72+.28*fbm(su*2.2+3.);
    float mare=smoothstep(.42,.62,fbm(su*.9+7.3));
    alb-=mare*.28;
    float cr=crater(su*3.)*.10+crater(su*7.+11.)*.06+crater(su*15.+3.)*.035;
    vec3 base=vec3(.95,.92,.84)*alb;
    float th=PI*(1.-ph);
    vec3 L=normalize(vec3(sin(th),-.12,cos(th)));
    float nl=dot(n,L);
    float lit=smoothstep(-.06,.22,nl);
    vec3 c=base*(.12+.95*lit*(.55+.45*max(nl,0.)))+cr*lit;
    c=mix(c,vec3(.10,.12,.18)+base*.05,1.-lit);
    c+=vec3(.25,.30,.42)*(1.-lit)*.14*(1.-n.z*.5);
    c+=vec3(.55,.60,.75)*pow(1.-n.z,4.)*.30*(1.-lit);
    c=scr(c,vec3(1.,.97,.88),pow(1.-n.z,3.)*.25*lit);
    col=mix(col,c,cov(d));
  }
  vec2 cq=vec2(p.x*.55+uT*.018,p.y*1.6);
  float cl=smoothstep(.5,.85,fbm(cq*1.4+vec2(0.,3.)))*smoothstep(1.9,.2,abs(p.y-.25));
  col=mix(col,mix(vec3(.24,.25,.32),vec3(.92,.88,.80),exp(-max(d-.2,0.)*1.1)*ph),cl*.42);
  return col;
}` };


/* 7. 잉크 오브: 맑은 물이 든 유리 안에서 파란 잉크가 피어오름 */
OGL.ink = { grow: 0, bg: '#FBF9F5', bg2: '#F3EFE7', dark: 0, ink: '#1C2240', sub: '#8A8FA6', kick: 'INK BLOOM', cap: g => `잉크가 ${Math.round(g * 100)}% 번졌어요`, fs: `
vec3 paper(vec2 fc,vec2 uv){ vec3 c=mix(vec3(.984,.976,.961),vec3(.953,.937,.906),uv.y); c*=1.-.035*fbm3(fc/uS*vec2(.015,.35)); return c; }
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=paper(fc,uv);
  float sh=exp(-(p.x*p.x)/.42-pow((p.y-1.17)/.06,2.));
  col*=1.-.13*sh;
  col=mix(col,vec3(.55,.65,.92),exp(-(p.x*p.x)/.6-pow((p.y-1.22)/.11,2.))*.22*(.4+.6*uG));
  if(d<1.02){
    vec3 n=sph(p);
    vec2 q=rot(p,uSl*.6)*(1.+.3*(1.-n.z))+vec2(uSl*.35,uM*1.2);
    vec3 c=paper(fc-p*Rpx*.9,uv)*vec3(.95,.97,1.);
    float t=uT*2.;
    vec2 w=vec2(fbm(q*1.4+vec2(0.,-t*.04)),fbm(q*1.4+vec2(3.3,7.1)+vec2(t*.03,0.)));
    float f=fbm(q*1.9+w*2.6+vec2(0.,-t*.025));
    float rad=.30+.58*uG;
    float rr=length(q*vec2(1.,.92)+vec2(0.,.04));
    float m=smoothstep(rad+.12,rad-.45,rr+(f-.5)*.55);
    float wisp=smoothstep(rad+.35,rad-.1,rr+(fbm(q*3.2+w*3.-t*.02)-.5)*.7);
    float a1=m*(.45+.75*smoothstep(.25,.75,f));
    float a2=wisp*(1.-m)*smoothstep(.45,.75,fbm(q*4.+w*2.))*.55;
    vec3 ic=mix(vec3(.50,.62,.92),vec3(.17,.28,.70),smoothstep(.2,.8,a1));
    ic=mix(ic,vec3(.07,.11,.40),smoothstep(.75,1.1,a1));
    c=mix(c,vec3(.48,.60,.92),clamp(a2,0.,1.));
    c=mix(c,ic,clamp(a1,0.,1.)*.96);
    c*=mix(.93,1.,n.z);
    c=glass(c,p,n,vec3(.96,.97,1.),.9);
    c=mix(c,vec3(.11,.13,.25),(1.-smoothstep(0.,2.2/Rpx,1.-d))*.28);
    col=mix(col,c,cov(d));
  }
  return col;
}` };

/* 8. 해돋이 오브: 유리 안의 작은 바다 위로 해가 떠오름 (g = 해 높이) */
OGL.sunrise = { grow: 0, bg: '#F9EEE6', bg2: '#F4CDBA', dark: 0, ink: '#3A2826', sub: '#A07D74', kick: 'SUNRISE', cap: g => g >= .995 ? '해가 다 떠올랐어요' : `해가 ${Math.round(g * 100)}% 떠올랐어요`, fs: `
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=mix(vec3(.93,.89,.93),vec3(.976,.84,.76),smoothstep(0.,1.,uv.y));
  float gl=.35+.65*uG, b1=br(12.,0.), b2=br(7.,1.);
  col=mix(col,vec3(1.,.82,.62),clamp(exp(-max(d-.8,0.)*1.1)*(.26+.08*b1)*gl,0.,1.));
  float sh=exp(-(p.x*p.x)/.42-pow((p.y-1.17)/.06,2.));
  col*=1.-.11*sh;
  col=mix(col,vec3(1.,.72,.52),exp(-(p.x*p.x)/.7-pow((p.y-1.22)/.11,2.))*.3*gl);
  if(d<1.02){
    vec3 n=sph(p);
    vec2 q=p*(1.+.3*(1.-n.z));
    float hz=.16+uSl*q.x*.55+uM*.45*cos(q.x*2.8);
    float sy=hz+.36-uG*.92, sr=.24;
    vec3 c=mix(vec3(.72,.66,.86),vec3(.97,.70,.70),smoothstep(-1.,hz-.25,q.y));
    c=mix(c,vec3(1.,.80,.56),smoothstep(hz-.45,hz,q.y)*.85);
    float sd=length(q-vec2(0.,sy));
    c=scr(c,vec3(1.,.80,.55),exp(-sd*2.6)*(.45+.3*uG)*(.85+.15*b2));
    float cl=smoothstep(.55,.8,fbm(vec2(q.x*1.1+uT*.035,q.y*5.5)+3.))*smoothstep(hz,hz-.7,q.y)*smoothstep(-.9,-.3,q.y);
    vec3 clc=mix(vec3(.88,.70,.84),vec3(1.,.78,.62),smoothstep(-.6,hz,q.y)+exp(-sd*2.)*.6);
    c=mix(c,clc,cl*.8);
    float sun=smoothstep(sr,sr-2./Rpx,sd)*step(q.y,hz);
    vec3 sc=mix(vec3(1.,.98,.90),vec3(1.,.70,.42),smoothstep(.0,sr,sd)*.8+smoothstep(-.1,.2,q.y-sy)*.2);
    c=mix(c,sc,sun);
    if(q.y>hz){
      float dep=(q.y-hz)/(1.-hz);
      vec3 sea=mix(vec3(.98,.72,.62),vec3(.86,.56,.60),smoothstep(0.,1.,dep));
      float vis=clamp((hz-(sy-sr))/(2.*sr),0.,1.);
      float pw=(.10+.55*dep)*(.4+.6*vis);
      vec2 gq=vec2(q.x/(.4+dep),q.y*(9.+40.*dep)-uT*.0);
      float lane=smoothstep(pw,pw*.2,abs(q.x))*(1.-dep*.45);
      float rh=.012+.04*dep;
      float ry=(q.y-hz+.004*sin(q.x*9.+uT*1.3))/rh; float rid=floor(ry), fy=fract(ry);
      float xs=q.x*(3.2/(.25+dep))+h21(vec2(rid,1.))*10.+sin(uT*.5+rid)*.3;
      float sid=floor(xs);
      float on=smoothstep(.2,.9,.5+.5*sin(uT*(2.2+2.*h21(vec2(sid,rid+2.)))+h21(vec2(rid,sid))*40.));
      float dw=.12+.3*h21(vec2(sid,rid+5.));
      float dash=on*smoothstep(dw,dw*.3,abs(fract(xs)-.5))*smoothstep(.2,.0,abs(fy-.5));
      float col0=exp(-pow(q.x/(pw*1.3+.02),2.));
      sea=mix(sea,vec3(1.,.86,.70),col0*.35*vis);
      sea=mix(sea,vec3(1.,.97,.88),dash*lane*(.3+.7*vis));
      float rip=smoothstep(.75,1.,vn(vec2(q.x*12.+uT*.6,q.y*(40.+80.*dep))));
      sea=mix(sea,vec3(1.,.88,.80),rip*.18);
      c=sea;
      c=mix(c,vec3(1.,.95,.86),(1.-smoothstep(0.,2./Rpx,q.y-hz))*.6);
    }
    c=glass(c,p,n,vec3(1.,.93,.88),.9);
    col=mix(col,c,cov(d));
  }
  return col;
}` };

/* 9. 비눗방울 오브: 무지갯빛 얇은 막이 천천히 흐르고 살짝 흔들림 */
OGL.bubble = { bg: '#EDF2F8', bg2: '#F8F2F7', dark: 0, ink: '#2A3142', sub: '#8A93A6', kick: 'SOAP BUBBLE', cap: g => `비눗방울이 ${Math.round(g * 100)}% 부풀었어요`, fs: `
vec3 bgc(vec2 uv){ return mix(vec3(.929,.949,.973),vec3(.973,.949,.969),uv.y); }
vec3 film(vec2 p,float d,vec2 uv,float t,float big){
  vec3 n=sph(p);
  float fr=pow(1.-n.z,1.4);
  vec2 q=p*(1.+.2*(1.-n.z));
  float th=fbm(rot(q,t*.05)*1.6+vec2(0.,t*.06))*1.4+q.y*.55+t*.02;
  vec3 ir=.5+.5*cos(6.2831*(th*1.8+fr*.6+vec3(0.,.33,.67)));
  ir=mix(vec3(1.),ir,.75);
  ir=mix(vec3(1.),ir,.62);
  vec3 c=bgc(uv-p*.12);
  c=mix(c,ir,clamp(.07+.75*pow(fr,1.7),0.,1.)*(.6+.4*vn(q*3.+t*.1)));
  c=mix(c,vec3(.55,.55,.75),smoothstep(.93,1.,d)*.18);
  c=mix(c,vec3(1.),smoothstep(.05,.0,abs(d-.988))*.4);
  float r=length(p), an=atan(p.y,p.x);
  c=mix(c,vec3(1.),smoothstep(.55,.0,abs(an+2.25))*smoothstep(.08,.0,abs(r-.82))*.6*big);
  c=mix(c,vec3(1.),smoothstep(.35,.0,abs(an-.95))*smoothstep(.04,.0,abs(r-.88))*.35*big);
  c=mix(c,vec3(1.),smoothstep(.05,.0,length(p-vec2(-.36,-.62)))*.8*big);
  return c;
}
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=bgc(uv);
  float an=atan(p.y,p.x);
  float wob=1.+uM*.35*cos(2.*an)+uSl*.06*cos(an)+.012*sin(3.*an+uT*1.1)+.008*sin(5.*an-uT*1.7)+.006*sin(2.*an+uT*.6);
  float dw=d/wob;
  col=mix(col,vec3(.85,.80,.98),exp(-(p.x*p.x)/.6-pow((p.y-1.36)/.12,2.))*.25);
  col=mix(col,vec3(.88,.84,1.),clamp(exp(-max(dw-1.,0.)*5.)*.25*step(1.,dw),0.,1.));
  if(dw<1.02){ vec3 c=film(p/wob,dw,uv,uT*2.2,1.); col=mix(col,c,cov(dw)); }
  for(int i=0;i<4;i++){
    float fi=float(i); vec2 hh=h22(vec2(fi,9.1));
    float yy=1.6-fract(hh.y+uT*(.012+.01*hh.x))*3.4;
    vec2 c0=vec2((hh.x-.5)*3.2+.15*sin(uT*.4+fi),yy);
    float rr=.07+.07*hh.y;
    vec2 lp=(p-c0)/rr; float ld=length(lp);
    if(ld<1.02){ vec3 c=film(lp,ld,uv,uT+fi*7.,.6); col=mix(col,c,smoothstep(1.,1.-1.4/(Rpx*rr),ld)*smoothstep(1.7,1.2,abs(yy))); }
  }
  return col;
}` };

/* 10. 궤도 오브: 대기가 빛나는 행성, 오늘 끝낸 할 일이 위성이 되어 돎 (uN = 위성 수) */
OGL.orbit = { grow: 0, bg: '#070A13', bg2: '#0F1526', dark: 1, ink: '#E8ECF5', sub: 'rgba(232,236,245,.55)', kick: 'ORBIT', cap: (g, o) => `위성 ${o.done || 0}개 · 오늘 끝낸 할 일`, fs: `
vec3 sats(vec3 col,vec2 p,float pass){
  float tilt=-.28+uSl*.3, sq=.26, rr=1.25;
  vec2 q=rot(p,-tilt); q.y/=sq;
  float f=length(q)-rr; float w=max(fwidth(f),1e-4);
  float ln=1.-smoothstep(0.,w*.9*uS,abs(f));
  float front=step(0.,q.y); float m=pass>.5?front:1.-front;
  col=scr(col,vec3(.75,.82,1.),ln*m*(pass>.5?.30:.14));
  for(int i=0;i<12;i++){
    float fi=float(i); if(fi>=uN) break;
    float a=fi/max(uN,1.)*6.2831+uT*6.2831/(70.+fi*3.)+.5;
    vec2 bq=vec2(cos(a),sin(a))*rr; float bf=step(0.,bq.y);
    if(abs(bf-pass)<.5){
      vec2 bp=rot(vec2(bq.x,bq.y*sq),tilt);
      float dd=length(p-bp)*Rpx/uS;
      float sz=2.2+mod(fi,3.)*.8;
      col=scr(col,vec3(1.,.90,.70),smoothstep(sz+.8,sz-.6,dd)+.5*exp(-dd*.32));
    }
  }
  return col;
}
vec3 scene(vec2 fc,vec2 p,float d){
  vec2 uv=fc/uRes;
  vec3 col=mix(vec3(.027,.039,.075),vec3(.06,.082,.15),uv.y);
  col+=vec3(.9,.93,1.)*stars(fc,18.,.2,6.)*.85;
  float b1=br(12.,0.);
  float dp=d/.68;
  col=scr(col,vec3(.40,.60,1.),exp(-max(dp-.95,0.)*2.2)*(.22+.06*b1));
  col=scr(col,vec3(.55,.75,1.),exp(-max(dp-1.,0.)*9.)*.45);
  col=sats(col,p,0.);
  p/=.68; d=length(p);
  if(d<1.02){
    vec3 n=sph(p);
    float lon=atan(n.x,n.z)+uT*.025, lat=n.y;
    float bands=fbm(vec2(lon*1.5,lat*9.+fbm3(vec2(lon*2.,lat*4.))*1.6));
    vec3 c=mix(vec3(.16,.24,.55),vec3(.45,.62,.95),bands);
    c=mix(c,vec3(.82,.88,1.),smoothstep(.62,.8,bands)*.6);
    c=mix(c,vec3(.10,.12,.35),smoothstep(.3,.6,fbm3(vec2(lon*3.,lat*14.)))*.25);
    vec3 L=normalize(vec3(-.62,-.35,.62));
    float nl=dot(n,L);
    c*=.05+1.05*smoothstep(-.15,.6,nl);
    c=scr(c,vec3(.55,.75,1.),pow(1.-n.z,2.2)*.9*smoothstep(-.4,.4,nl+.2));
    c+=vec3(1.)*pow(max(reflect(-L,n).z,0.),40.)*.12;
    col=mix(col,c,smoothstep(1.,1.-1.4/(Rpx*.68),d));
  }
  p*=.68;
  col=sats(col,p,1.);
  return col;
}` };

/* ---------- 실행부 ----------
   캔버스 하나에 컨텍스트 하나, 오브마다 프로그램을 한 번만 만들어 재사용 */
const OGL_D0 = new Float32Array(16);
function orbGL(canvas, k) {
  if (!OGL[k]) return null;
  let gl = canvas._gl;
  if (!gl) {
    gl = canvas.getContext('webgl', { preserveDrawingBuffer: !!canvas._keep, antialias: false, premultipliedAlpha: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;
    gl.getExtension('OES_standard_derivatives');
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    canvas._gl = gl; canvas._pr = {};
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas._dead = 1; });
  }
  if (canvas._dead || gl.isContextLost()) return null;
  let P = canvas._pr[k];
  if (!P) {
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(k + ': ' + gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, OGL_COMMON + OGL[k].fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(k + ': link');
    const U = n => gl.getUniformLocation(pr, n);
    P = canvas._pr[k] = { pr, a: gl.getAttribLocation(pr, 'a'), u: { res: U('uRes'), c: U('uC'), r: U('uR'), t: U('uT'), g: U('uG'), s: U('uS'), n: U('uN'), sl: U('uSl'), m: U('uM'), d: U('uD[0]') } };
  }
  return {
    draw(t, g, cx, cy, r, s, nsat, ph) {
      const u = P.u;
      gl.useProgram(P.pr); gl.enableVertexAttribArray(P.a); gl.vertexAttribPointer(P.a, 2, gl.FLOAT, false, 0, 0);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform2f(u.c, cx, cy);
      gl.uniform1f(u.r, r); gl.uniform1f(u.t, t); gl.uniform1f(u.g, g); gl.uniform1f(u.s, s); gl.uniform1f(u.n, nsat || 0);
      if (u.sl) { gl.uniform1f(u.sl, ph ? ph.s : 0); gl.uniform1f(u.m, ph ? ph.m : 0); gl.uniform4fv(u.d, ph ? ph.D : OGL_D0); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
