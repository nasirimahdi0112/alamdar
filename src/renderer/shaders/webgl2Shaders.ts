/**
 * شیدرهای GLSL ES 3.00 هم‌ارز کامل شیدرهای WGSL برای رندرر پشتیبان WebGL2
 * شامل آسمان شب، خیابان‌های مرطوب، ساختمان‌ها و پنجره‌های روشن، چراغ‌های Instanced، پرچم و پس‌پردازش Bloom+ACES
 */

export const GL2_SKY_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uProj, uView;
out vec3 vDir;
void main(){
  mat4 rv = uView; rv[3] = vec4(0.0,0.0,0.0,1.0);
  gl_Position = (uProj * rv * vec4(aPos,1.0)).xyww;
  vDir = normalize(aPos);
}`;

export const GL2_SKY_FS = `#version 300 es
precision highp float;
in vec3 vDir;
uniform float uTime, uRocket;
uniform vec3 uLightDir, uFogColor;
out vec4 outCol;
float h31(vec3 p){ vec3 q=fract(p*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn2(vec2 p){
  vec2 i=floor(p), f=fract(p), u=f*f*(3.0-2.0*f);
  return mix(mix(h31(vec3(i,1.0)),h31(vec3(i+vec2(1.0,0.0),1.0)),u.x),
             mix(h31(vec3(i+vec2(0.0,1.0),1.0)),h31(vec3(i+vec2(1.0,1.0),1.0)),u.x),u.y);
}
float fbm2(vec2 p){
  float v=0.0, a=0.5;
  for(int i=0;i<4;i++){ v+=a*vn2(p); p=p*2.03+vec2(17.3,9.1); a*=0.5; }
  return v;
}
vec3 stars(vec3 d, float sc, float th, float t){
  vec3 g=floor(d*sc), c=fract(d*sc)-0.5; float r=h31(g); if(r<th) return vec3(0.0);
  vec3 off=(vec3(h31(g+vec3(1.7,0,0)),h31(g+vec3(0,2.3,0)),h31(g+vec3(0,0,3.1)))-0.5)*0.55;
  float core=smoothstep(0.16,0.014,length(c-off));
  float tw=0.65+0.35*sin(t*(1.8+r*4.8)+r*62.83);
  return mix(vec3(0.76,0.85,1.0),vec3(1.0,0.92,0.78),fract(r*19.7))*core*tw*((r-th)/(1.0-th));
}
void main(){
  vec3 d=normalize(vDir); float h=clamp(d.y,0.0,1.0);
  vec3 col=mix(vec3(0.088,0.078,0.145),vec3(0.036,0.052,0.115),smoothstep(0.0,0.26,h));
  col=mix(col,vec3(0.012,0.018,0.045),smoothstep(0.22,0.86,h));
  if(d.y>0.02){
    float gc=d.x*0.72+d.z*0.42-d.y*0.55;
    col+=vec3(0.55,0.68,0.95)*exp(-gc*gc*9.5)*smoothstep(0.05,0.35,d.y)*fbm2(d.xz*4.5+vec2(1.2,3.4))*0.13;
  }
  col+=(stars(d,145.0,0.989,uTime)+stars(d+vec3(0.37,0.19,0.53),245.0,0.9935,uTime*1.15)*0.72
       +stars(d+vec3(0.71,0.43,0.17),340.0,0.996,uTime*1.4)*0.5)*smoothstep(0.03,0.24,d.y)*1.4;
  float ma=acos(clamp(dot(d,normalize(uLightDir)),-1.0,1.0));
  float cr=sin(d.x*95.0+d.y*72.0)*cos(d.z*88.0-d.y*54.0);
  col+=vec3(0.55,0.68,0.94)*(exp(-ma*9.5)*0.45+exp(-ma*3.0)*0.18);
  col=mix(col,vec3(0.97,0.96,0.91)*(0.90+0.10*cr),smoothstep(0.048,0.042,ma));
  if(d.y>0.03){
    vec2 cuv=(d.xz/max(d.y+0.16,0.18))*1.35+vec2(uTime*0.008,uTime*0.004);
    float cm=smoothstep(0.48,0.78,fbm2(cuv))*smoothstep(0.03,0.25,d.y)*(1.0-smoothstep(0.75,0.98,d.y));
    col=mix(col,mix(vec3(0.09,0.11,0.18),vec3(0.36,0.44,0.62),exp(-ma*2.6)),cm*0.36);
  }
  if(d.y>-0.01 && d.y<0.075){
    float az=atan(d.z,d.x);
    float cg=smoothstep(0.075,0.0,abs(d.y-0.01))*(0.5+0.5*sin(az*7.0+1.4));
    float cars=smoothstep(0.92,0.99,sin(az*48.0+uTime*0.6))*smoothstep(0.025,0.0,abs(d.y-0.008));
    col+=vec3(0.85,0.48,0.18)*(cg*0.14+cars*0.28);
  }
  if(uRocket>0.5 && d.y>0.04){
    float cy=fract(uTime*0.055), act=smoothstep(0.05,0.12,cy)*(1.0-smoothstep(0.42,0.52,cy));
    if(act>0.001){
      float th=clamp((cy-0.05)/0.45,0.0,1.0);
      vec3 s=normalize(vec3(0.68,0.14,-0.72)), e=normalize(vec3(-0.25,0.48,-0.84));
      vec3 hd=normalize(mix(s,e,th)), tl=normalize(mix(s,e,max(0.0,th-0.16))), sg=hd-tl;
      float pr=clamp(dot(d-tl,sg)/max(dot(sg,sg),0.0001),0.0,1.0);
      float tr=smoothstep(0.0045,0.0007,length(d-normalize(tl+sg*pr)))*pr*act;
      col+=vec3(1.0,0.62,0.25)*tr*1.15+vec3(1.0,0.92,0.72)*exp(-length(d-hd)*140.0)*act*1.6;
    }
  }
  outCol=vec4(mix(col,uFogColor,smoothstep(0.05,-0.04,d.y)),1.0);
}`;

export const GL2_SURF_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in float aWeight;
uniform mat4 uProj, uView, uModel;
out vec3 vWPos, vWNorm; out vec2 vUv; out float vDepth, vWeight;
void main(){
  vec4 wp=uModel*vec4(aPos,1.0), vp=uView*wp;
  gl_Position=uProj*vp;
  vWPos=wp.xyz; vWNorm=normalize((uModel*vec4(aNorm,0.0)).xyz); vUv=aUv; vDepth=-vp.z; vWeight=aWeight;
}`;

export const GL2_SURF_FS = `#version 300 es
precision highp float;
in vec3 vWPos, vWNorm; in vec2 vUv; in float vDepth, vWeight;
uniform sampler2D uTex;
uniform vec3 uCamPos, uLightDir, uAmb, uSun, uFog;
uniform vec4 uObjCol, uLightPos[16], uLightCol[16];
uniform float uTime, uFogDensity, uHazeHeight, uWetness, uSnowCover;
uniform int uMode, uLightCount;
out vec4 outCol;

vec3 winCol(float b){
  if(b<1.5) return vec3(1.0,0.80,0.44);
  if(b<2.5) return vec3(0.90,0.94,1.0);
  if(b<3.5) return vec3(0.52,0.76,1.0);
  return vec3(0.42,0.95,0.66);
}

void main(){
  vec3 n=normalize(vWNorm); if(uMode==2 && !gl_FrontFacing) n=-n;
  vec3 ld=normalize(uLightDir), vd=normalize(uCamPos-vWPos), hv=normalize(ld+vd);

  // حالت ۲: پرچم ایران با بافت کتان واقعی، چین‌خوردگی، جلای مخملی و عبور نور از پشت
  if(uMode==2){
    vec4 t=texture(uTex,vUv);
    float wv=1.0+sin(vUv.x*680.0)*sin(vUv.y*400.0)*0.028;
    vec3 bc=t.rgb*uObjCol.rgb*wv;
    float ndl=dot(n,ld), wd=clamp((ndl+0.18)/1.18,0.0,1.0), fs=0.72+0.28*smoothstep(-0.35,0.75,ndl);
    float bs=pow(max(-ndl,0.0),1.35)*0.36;
    vec3 toL=vec3(0.7,0.85,2.0)-vWPos; float ld2=length(toL); float lndl=dot(n,toL/max(ld2,0.001));
    float lDiff=(clamp((lndl+0.25)/1.25,0.0,1.0)*0.78+max(-lndl,0.0)*0.24)/(1.0+0.065*ld2*ld2);
    float sh=pow(1.0-max(dot(n,vd),0.0),3.4)*(0.14+0.14*wd);
    vec3 lit=bc*(uAmb*(1.05*fs)+uSun*(wd*0.94*fs)+vec3(0.98,0.79,0.54)*0.52*lDiff)
      +bc*(vec3(0.86)+bc*0.24)*uSun*bs+mix(bc,uSun,0.58)*sh;
    float f=clamp(1.0-exp(-pow(max(vDepth,0.0)*0.015,1.5)),0.0,0.92);
    outCol=vec4(mix(lit,uFog,f),t.a); return;
  }

  // حالت ۴: پنجره‌های روشن و چشمک‌زن ساختمان‌ها
  if(uMode==4){
    vec3 tc=texture(uTex,vUv).rgb;
    float b=floor(vWeight), inten=fract(vWeight);
    vec3 c=vec3(0.04,0.06,0.11);
    if(b>=0.5){
      float fl=(b>2.5 && b<3.5)?(0.72+0.28*sin(uTime*9.5+vWPos.x*3.1+vWPos.y*5.7)):1.0;
      c=winCol(b)*tc*(0.65+inten*1.35)*fl;
    } else {
      c+=uSun*pow(1.0-max(dot(n,vd),0.0),3.0)*0.28;
    }
    float f=clamp(1.0-exp(-pow(max(vDepth,0.0)*uFogDensity,1.45)),0.0,0.95);
    outCol=vec4(mix(c,uFog,f),1.0); return;
  }

  // جمع‌بندی نور ۱۶ چراغ نزدیک برای خیابان، ساختمان و زمین
  vec3 diff=uAmb*1.15+uSun*max(dot(n,ld),0.0)*0.36;
  vec3 spec=vec3(0.0);
  float wet=(uMode==5)?(0.42+0.22*sin(vWPos.x*0.22)*cos(vWPos.z*0.22)+uWetness*0.65):(uMode==1?0.7:0.16+uWetness*0.55);
  float shin=(uMode==5)?mix(40.0,110.0,uWetness):(uMode==1?64.0:mix(20.0,72.0,uWetness));
  for(int i=0;i<16;i++){
    if(i>=uLightCount) break;
    vec3 lp=uLightPos[i].xyz; float lr=max(uLightPos[i].w,1.0);
    vec3 tl=lp-vWPos; float dist=length(tl);
    if(dist<lr*1.5){
      vec3 dir=tl/max(dist,0.001);
      float att=(1.0/(1.0+0.085*dist*dist))*clamp(1.0-dist/(lr*1.5),0.0,1.0);
      vec3 cc=uLightCol[i].rgb*uLightCol[i].w*att;
      diff+=cc*max(dot(n,dir),0.0);
      spec+=cc*pow(max(dot(n,normalize(dir+vd)),0.0),shin)*wet;
    }
  }
  vec2 uv=(uMode==0)?vWPos.xz*0.42:vUv;
  vec3 alb=(uMode==1)?uObjCol.rgb:texture(uTex,uv).rgb*uObjCol.rgb;
  if(uMode==0||uMode==5||uMode==6){
    alb=mix(alb,alb*0.58,uWetness);
    alb=mix(alb,vec3(0.84,0.89,0.96),clamp(uSnowCover*max(n.y,0.0)*0.85,0.0,0.82));
  }
  float ao=(uMode==3)?clamp(0.68+vWPos.y*0.035,0.68,1.0):1.0;
  vec3 pGlow=(uMode==0||uMode==5||uMode==6)?vec3(0.98,0.80,0.54)*exp(-length(vWPos.xz)*0.15)*0.38:vec3(0.0);
  vec3 lit=alb*(diff+pGlow)*ao+spec+uSun*pow(max(dot(n,hv),0.0),shin)*(0.14+uWetness*0.35);
  float df=1.0-exp(-pow(max(vDepth,0.0)*uFogDensity,1.45));
  float hf=exp(-max(vWPos.y,0.0)/max(uHazeHeight,0.5))*clamp(vDepth/85.0,0.0,0.42);
  outCol=vec4(mix(lit,uFog,clamp(df+hf*0.42,0.0,0.96)),1.0);
}`;

export const GL2_INST_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in float aWeight;
layout(location=4) in vec4 aInstPosRot;
layout(location=5) in vec4 aInstParams;
uniform mat4 uProj, uView;
uniform float uTime, uWindStr;
uniform vec3 uWindDir;
out vec3 vWPos, vWNorm; out vec2 vUv; out float vDepth, vWeight, vInstInt;
void main(){
  float r=aInstPosRot.w, sc=max(aInstParams.x,0.01), c=cos(r), s=sin(r);
  vec3 lp=aPos*sc;
  if(aWeight>0.5 && aWeight<1.5 && aInstParams.z<0.5 && aPos.y>2.2){
    float sw=sin(uTime*2.1+aInstPosRot.x*0.4+aInstPosRot.z*0.3)*0.045*min(uWindStr,8.0);
    lp.x+=uWindDir.x*sw*(aPos.y-2.0)*0.35; lp.z+=uWindDir.z*sw*(aPos.y-2.0)*0.35;
  }
  vec4 wp=vec4(lp.x*c+lp.z*s+aInstPosRot.x, lp.y+aInstPosRot.y, -lp.x*s+lp.z*c+aInstPosRot.z, 1.0);
  vec4 vp=uView*wp; gl_Position=uProj*vp;
  vWPos=wp.xyz; vWNorm=normalize(vec3(aNorm.x*c+aNorm.z*s,aNorm.y,-aNorm.x*s+aNorm.z*c));
  vUv=aUv; vDepth=-vp.z; vWeight=aWeight; vInstInt=aInstParams.y;
}`;

export const GL2_INST_FS = `#version 300 es
precision highp float;
in vec3 vWPos, vWNorm; in vec2 vUv; in float vDepth, vWeight, vInstInt;
uniform sampler2D uTex;
uniform vec3 uCamPos, uLightDir, uAmb, uSun, uFog;
uniform vec4 uObjCol, uLightPos[16], uLightCol[16];
uniform float uFogDensity;
uniform int uInstMode, uLightCount, uTrafficPhase;
out vec4 outCol;
void main(){
  float f=clamp(1.0-exp(-pow(max(vDepth,0.0)*uFogDensity,1.45)),0.0,0.94);
  if(uInstMode==1){
    vec3 b=vec3(1.0,0.92,0.74)*(0.25+max(vInstInt,0.0)*0.85);
    outCol=vec4(mix(b,uFog,f*0.5),1.0); return;
  }
  vec3 n=normalize(vWNorm), ld=normalize(uLightDir), vd=normalize(uCamPos-vWPos);
  vec3 tc=texture(uTex,vUv).rgb, alb=tc*uObjCol.rgb, em=vec3(0.0);
  if(uInstMode==2){ alb=(vWeight>0.5)?vec3(0.13,0.27,0.14)*(0.85+0.3*tc.g):tc*vec3(0.48,0.34,0.24); }
  else if(uInstMode==3 && vWeight>0.5){
    float st=step(0.35,fract(vUv.y*4.0))*step(0.15,vUv.x)*step(vUv.x,0.85);
    alb=mix(vec3(0.09,0.28,0.62),vec3(0.92,0.95,1.0),st*0.65); em=alb*0.14;
  } else if(uInstMode==4){ alb=vec3(0.76,0.12,0.12)*(0.75+0.35*tc.r); }
  else if(uInstMode==5 && vWeight>1.5){
    if(vWeight<2.5) em=vec3(1.0,0.16,0.12)*(uTrafficPhase==0?1.8:0.12);
    else if(vWeight<3.5) em=vec3(1.0,0.78,0.14)*(uTrafficPhase==1?1.8:0.12);
    else em=vec3(0.14,0.96,0.36)*(uTrafficPhase==2?1.8:0.12);
  }
  vec3 litL=uAmb*1.25+uSun*max(dot(n,ld),0.0)*0.45;
  for(int i=0;i<16;i++){
    if(i>=uLightCount) break;
    vec3 tl=uLightPos[i].xyz-vWPos; float d=length(tl), r=max(uLightPos[i].w,1.0);
    if(d<r*1.35) litL+=uLightCol[i].rgb*uLightCol[i].w*(1.0/(1.0+0.09*d*d))*max(dot(n,tl/max(d,0.001)),0.0);
  }
  vec3 col=alb*litL+uSun*pow(max(dot(n,normalize(ld+vd)),0.0),32.0)*0.16+em;
  outCol=vec4(mix(col,uFog,f),1.0);
}`;

export const GL2_POST_VS = `#version 300 es
precision highp float;
out vec2 vUv;
void main(){
  vec2 p[3]=vec2[3](vec2(-1.0,-3.0),vec2(3.0,1.0),vec2(-1.0,1.0));
  gl_Position=vec4(p[gl_VertexID],0.0,1.0);
  vUv=p[gl_VertexID]*0.5+0.5;
}`;

export const GL2_POST_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSceneTex;
uniform vec2 uTexelSize;
uniform float uTime, uFlash, uFogHalo, uBloomStr, uVigStr, uGrainStr;
out vec4 outCol;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
void main(){
  vec3 base=texture(uSceneTex,vUv).rgb;
  vec3 bloom=vec3(0.0);
  if(uBloomStr>0.001){
    for(int x=-1;x<=1;x++){
      for(int y=-1;y<=1;y++){
        vec3 s=texture(uSceneTex,vUv+vec2(float(x),float(y))*uTexelSize*(3.2+uFogHalo*2.4)).rgb;
        float l=dot(s,vec3(0.2126,0.7152,0.0722));
        bloom+=s*smoothstep(0.62-uFogHalo*0.18,0.98,l);
      }
    }
    bloom/=9.0;
  }
  vec3 c=aces((base+bloom*(uBloomStr+uFogHalo*0.55*step(0.001,uBloomStr))+vec3(0.62,0.74,0.98)*uFlash*0.55)*(1.12+uFlash*0.42));
  float luma=dot(c,vec3(0.299,0.587,0.114));
  c=mix(vec3(luma),c,0.88)*vec3(0.95,0.98,1.06);
  vec2 d=vUv-0.5; c*=clamp(1.0-dot(d,d)*uVigStr,0.45,1.0);
  float g=(fract(sin(dot(vUv*900.0+vec2(uTime*13.0,uTime*7.0),vec2(12.9898,78.233)))*43758.5453)-0.5)*uGrainStr;
  outCol=vec4(clamp(c+g,0.0,1.0),1.0);
}`;
