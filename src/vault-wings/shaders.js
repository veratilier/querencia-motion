// WebGL 2 port of the Vault feather surfaces. Each instance has three cubic
// shafts followed by its width, layer, position, noise seed and vane detail.
const header = `#version 300 es
precision highp float;
uniform vec4 scene[3];
float saturate(float x){return clamp(x,0.0,1.0);}
vec2 rotate(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
float bell(float x) {return exp(-x*x);}
float rnd(float p) {
    p=fract(p*0.1031);p*=p+33.33;p*=p+p;return fract(p);
}
float surfNoise(float x){
    float a=floor(x), t=fract(x);
    return mix(rnd(a),rnd(a+1.0),t*t*(3.0-2.0*t));
}
`;
const varyings = (q) => `
${q} vec2 v_uv, v_along;
${q} vec4 v_kind, v_data, v_sun;
${q} vec3 v_world;
`;

export const flight =
  header +
  varyings('out') +
  `
layout(location=0) in vec4 f0;
layout(location=1) in vec4 f1;
layout(location=2) in vec4 f2;
layout(location=3) in vec4 f3;
layout(location=4) in vec4 f4;
layout(location=5) in vec4 f5;
layout(location=6) in vec4 f6;
layout(location=7) in vec4 f7;
void main() {
    vec3 q=scene[0].xyz;
    vec4 start=q.x*f0+q.y*f2+q.z*f4, end=q.x*f1+q.y*f3+q.z*f5;
    // More meridians at the rounded shaft tip keep the silhouette smooth.
    float t=1.0-pow(1.0-float(gl_VertexID/17)/56.0,1.44);
    float u=1.0-t, v=(float(gl_VertexID%17)/8.0-1.0)*1.22;
    vec4 k=f6, detail=f7;
    float seed=k.w, layer=k.y, j=k.z;
    float amp=scene[1].w, elapsed=scene[1].x, a=elapsed*1.09272788;
    float touch=scene[1].y*bell((j-scene[1].z)*6.4);
    float inertia=t*(0.13+0.87/(1.0+layer));
    float wave=a-0.9*inertia-0.85*j;
    float beat=(sin(wave)+0.24*sin(2.0*wave+0.4))*amp;
    float puff=scene[2].x;
    vec2 p=u*u*u*start.xy+3.0*t*u*u*start.zw+3.0*t*t*u*end.xy+t*t*t*end.zw;
    vec2 tangent=normalize(u*u*(start.zw-start.xy)+2.0*t*u*(end.xy-start.zw)+t*t*(end.zw-end.xy)+vec2(0.001,0.001));
    vec2 across=vec2(-tangent.y,tangent.x);
    float dt=0.17*sin(wave-0.21*seed)*amp;
    float halfW=k.x*pow(max(0.0001,sin(t*3.14159)),0.424-0.008*q.y)*(0.86+0.34*t)*(1.0-0.18*q.y*t);
    if(layer==0.0) {
        float reach=(1.0-smoothstep(0.15,0.47,j));
        // Real primaries finish in a soft, off-axis cap. On paper white
        // broaden it further to avoid sharp points against the ground.
        float paper=1.0-scene[0].w;
        float taper=smoothstep(0.59,0.93,t);
        halfW*=1.0-(0.135*reach+0.055*q.y-0.073*paper)*taper;
        halfW*=1.0+(0.12+0.056*paper+0.05*q.y)*smoothstep(0.83,0.987,t);
        p.y-=q.y*reach*t*t*t*t*11.0*(0.6+0.4*sin(seed));
    }
    float curl=detail.x+dt+0.2*beat-0.22*t+0.16*scene[2].x;
    float ridge=halfW*(0.48-0.30*abs(v)-0.21*v*v+v*curl);
    float depth=layer*7.0+ridge+halfW*1.12*4.0*t*u;
    vec2 xy=p+across*v*halfW*(1.0-0.10*v);
    float alpha=1.0;
    float shine=(0.22+0.78*pow(0.5+0.5*sin(a-0.49*t-j*3.1+0.4),2.0))*amp;
    if (layer<5.5) {
        // The shoulder rotates first. The wrist opens in depth, tips trail behind.
        float w=smoothstep(-24.0,296.0,xy.x)*0.8+0.15;
        float yaw=(0.28*beat+0.097*sin(wave*2.0-0.4)*amp+0.23*puff)*w;
        vec2 pair=rotate(vec2(xy.x+20.0,depth-16.0),yaw);
        xy.x=-20.0+pair.x;depth=16.0+pair.y;
        xy=rotate(xy-vec2(-28,408),(-0.052*beat+0.030*puff-inertia*0.008*amp*sin(wave+1.0))*w)+vec2(-28,408);
        xy.y+=6.0+sin(wave-1.0)*amp*(2.4+5.0*inertia)*w;
        xy+=tangent*inertia*(13.0*touch+5.3*puff);
        xy+=across*inertia*dt*6.0;
        xy.x+=4.5*amp*sin(wave)*w+inertia*(puff*6.5);
        depth+=inertia*19.0*touch;
        shine+=0.54*touch+0.35*puff;
    }else{
        // A shed covert leaves the trailing edge, slowly rolling as it loses height.
        // Alternate two paths along the trailing edge.
        // Release comes early in each downstroke, with enough time between falls.
        float phase=(elapsed-(j==0.0 ? 0.68:6.21))/11.5;
        float age=saturate(fract(phase)*(j==0.0 ? 2.61:2.25));
        float breeze=(rnd(floor(phase)+17.0*j+30.0)-0.5)*8.0;
        float spin=age*10.2+1.65*j;
        float fall=age-0.037*sin(12.56637*age);
        float y=mix(367.0,281.0,j)+(542.0-mix(367.0,281.0,j))*fall;
        float x=mix(145.,210.,j);
        float swing=mix(sin(age*7.1)*19.0,sin(age*8.2+0.42)*10.,j);
        x+=swing+breeze-0.45*max(0.,y-mix(398.,294.,j));
        // Lean toward the quill as the vane rolls over at the end of a drift.
        x=mix(x,122.+5.*sin(10.0*age+3.*j),smoothstep(435.,476.,y)*(1.-smoothstep(499.,532.,y)));
        vec2 hub=vec2(x,y);
        vec2 plume=xy-vec2(mix(17.5,15.5,j),0);
        plume.y*=0.43+0.64*abs(cos(spin));plume.x*=0.94+0.12*sin(spin*0.76);
        float flutter=0.90*sin(spin*0.91)+0.54-1.27*age;
        xy=hub+rotate(plume,flutter);tangent=rotate(tangent,flutter);
        alpha=amp*smoothstep(0.0,0.12,age)*(1.0-smoothstep(0.76,1.0,age))*0.96;
        shine=0.41;
    }
    v_world=vec3(xy,depth);
    gl_Position=vec4(xy.x/201.0-1.0,1.0-xy.y/277.0,0.5,1.0);
    v_kind=k;v_data=detail;
    v_uv=vec2(t,v);v_along=tangent;
    v_sun=vec4(shine,alpha,curl,beat);
}
`;
export const silverVane =
  header +
  varyings('in') +
  `
out vec4 color;
void main() {
    vec3 blend=scene[0].xyz;
    float night=scene[0].w;
    float t=v_uv.x, v=v_uv.y, av=abs(v), side=sign(v);
    float layer=v_kind.y, seed=v_kind.w;
    float loosen=(1.0-smoothstep(0.0,3.0,layer));
    float end=smoothstep(0.25,0.86,t);
    float dist=t-(av*(0.065+0.17*t)+av*av*0.028)*(1.05-0.32*end);
    float h=dist*(51.0+loosen*33.0)+seed+(v>0.0?37.0:0.0);
    float fine=surfNoise(h*2.8);
    float rip=surfNoise(h*0.48);
    float n=abs(fract(h+0.22*rip)-0.5);
    float tear=smoothstep(0.37,0.49,n)*smoothstep(0.61,0.88,surfNoise(h*0.84+8.0));
    float outline=1.0-(0.055+0.07*blend.y)*fine-(0.035+0.1*end)*rip
                       -tear*(0.12+0.26*end)-0.12*end*blend.z;
    if(layer>5.5) {
        // Leave the shaft exposed near the base of the falling feather.
        outline=mix(0.13,outline,smoothstep(0.095,0.32,t));
    }
    float zone=av-outline;
    float aa=clamp(fwidth(v)*0.75,0.012,0.19)+(1.-night)*0.021;
    float body=1.0-smoothstep(-aa,aa,zone);
    float shadow=(1.0-smoothstep(0.0,0.23,zone))*0.55;
    // Curvature of the shaft in world space plus vane camber and fine barbs.
    vec2 normal=vec2(-v_along.y,v_along.x);
    vec3 raw=normalize(cross(dFdx(v_world),dFdy(v_world)));
    if(v_sun.y<0.008||zone>0.23) discard;
    float drift=(fine-0.5)*0.15+(rip-0.5)*0.16;
    float slope=v_sun.z-side*(0.29+0.45*av)+drift;
    vec3 N=normalize(vec3(-normal*slope+0.155*v_along*(t-0.42),1.0));
    N=normalize(mix(N,raw*sign(raw.z),0.34));
    vec3 L=normalize(vec3(0.06,-0.78,0.68));
    float light=saturate(dot(N,L));
    vec3 R=reflect(vec3(0,0,-1),N);
    float broad=bell((R.y+0.62+0.2*R.x+0.06*v_sun.w)*3.8);
    float strip=bell((R.x*0.76-R.y*0.35-0.29)*9.0);
    float glint=bell((R.x+0.78-0.38*R.y)*18.);
    float rim=pow(av,3.0);
    float highlight=0.44*broad+0.32*strip+0.54*glint;
    float shine=v_sun.x;
    float base=0.108+0.46*light+0.072*fine+0.08*rip;
    float silver=base*0.78+highlight*(0.73+0.33*shine)+0.156*av*av;
    float white=0.315+0.70*base+0.34*highlight+0.075*(1.0-rim);
    float crystal=0.47+0.31*base+0.70*highlight;
    float shaft=1.0-smoothstep(0.013,0.054+aa,av);
    float shafts=shaft*(0.26+0.19*shine);
    float spines=bell((av-0.06)*26.)*0.19;
    float gleam=bell((t-0.58-0.26*v_sun.w+0.16*sin(seed))*8.)*shine*0.17;
    float rib=smoothstep(0.12,0.47,n);
    float value=dot(vec3(silver,white,crystal),blend);
    value=value*(v_data.y+0.07)+shafts-spines+gleam+0.085*rib-0.035;
    value*=0.56+0.44*smoothstep(0.03,0.59,t);
    value+=0.11*shine*(0.44+broad);
    if(value>0.76){value=0.76+0.24*(1.-exp(-3.72*(value-0.76)));}
    value=mix(0.069+value*0.746,value,night);
    value+=mix(0.014,0.0,night);
    float sheer=blend.z*smoothstep(0.1,0.8,t)*(0.9+0.1*loosen);
    float coverage=1.0-sheer*(0.86-0.45*rim-0.24*rib-0.27*tear);
    coverage+=sheer*(0.47*shaft+0.07*fine);
    float alpha=body*saturate(coverage)*(1.-(1.-night)*0.10*end);
    float ao=(1.-body)*shadow*(1.-0.8*sheer)*mix(0.51,1.,night);
    if(layer>5.5) {value=mix(0.07+0.46*value,0.20+0.8*value,night);ao*=0.06;alpha=mix(alpha,body,0.8);}
    float total=alpha+ao;
    float gray=(saturate(value)*alpha+0.01*ao)/max(total,0.0001);
    color=vec4(gray,gray,gray,total*v_sun.y);
}
`;

export const plane = `#version 300 es
out vec2 uv;
void main(){
    uv = vec2(gl_VertexID==1?2.0:0.0,gl_VertexID==2?2.0:0.0);
    gl_Position=vec4(uv*2.0-1.0,0.0,1.0);
}
`;

export const featherLight =
  header +
  `
in vec2 uv;
uniform sampler2D original, tight, wide;
out vec4 color;
void main(){
    vec4 c=texture(original,uv), s=texture(tight,uv), b=texture(wide,uv);
    float night=scene[0].w;
    float a=scene[1].x*1.09272788;
    float strength=0.79+0.19*scene[1].w*sin(a+0.28-(1.0-uv.y)*4.7)+0.12*scene[1].y;
    float drop=saturate(1.0-c.a);
    float air=saturate(0.70*s.r+0.43*b.r)*strength;
    float paper=0.41*s.a+0.24*b.a;
    float glow=mix(paper,air,night);
    float inner=saturate((c.a-s.a)*1.62+(c.a-b.a)*0.68);
    float penumbra=inner*strength*mix(0.68,0.45,night);
    float veil=drop*glow*smoothstep(0.0,0.022,min(uv.y,1.-uv.y));
    float value=c.r+(c.a-c.r)*penumbra+veil*mix(0.78,1.,night);
    color=vec4(vec3(value),c.a+veil);
}
`;
