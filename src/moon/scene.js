import * as THREE from 'three';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
renderer.setClearColor(0,0);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(29,1,.1,28);
const orbit = new THREE.Group();
scene.add(orbit);
const tau = 2*Math.PI;
const vertex = `
varying vec3 surface;
varying vec3 normalView;
void main(){
 surface=position;
 normalView=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const noise = `
float hash(vec3 p) {p=fract(p*.3183099+vec3(.13,.47,.71));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float landscape(vec3 p){return .5*noise3(p)+.29*noise3(2.04*p+7.)+.14*noise3(4.17*p)+.07*noise3(8.3*p-11.);}
`;
// Each disc stays parallel to the page while its center follows the spatial curve.
const discVertex = `
varying vec2 disc;
void main() {
 disc = uv * 2.0 - 1.0;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;
const moonSurface = `
varying vec2 disc;
uniform float phase;
uniform bool dark;
void main() {
 float radius = length(disc);
 if (radius > 1.0) discard;
 // The projected terminator is an ellipse, a straight diameter at quarter phase.
 float along = dot(disc, vec2(.8660254,.5));
 float height = sqrt(max(0.,1.-dot(disc,disc)));
 float light = sin(phase)*along - cos(phase)*height;
 float fringe = max(.001, fwidth(light)*.55);
 float ink = smoothstep(-fringe,fringe,light);
 vec3 paper = dark ? vec3(.04) : vec3(1.);
 vec3 pigment = dark ? vec3(.96) : vec3(.047,.046,.055);
 gl_FragColor = vec4(mix(paper,pigment,ink),1.);
}`;
const coreRadius=.455;
const planet = new THREE.Mesh(new THREE.SphereGeometry(coreRadius,72,48),new THREE.ShaderMaterial({
 vertexShader:vertex,fragmentShader:'varying vec3 surface; varying vec3 normalView;'+noise+`
void main(){
 vec3 p=normalize(surface), n=normalize(normalView);
 float w=landscape(p*3.3), dust=landscape(p*12.+w*5.);
 float silver=smoothstep(.43,.69,dust*.65+w*.35);
 vec3 ink=mix(vec3(.087,.095,.147),vec3(.30,.32,.40),silver);
 float l=dot(n,normalize(vec3(-.65,.62,.47)));
 float rim=pow(1.-max(0.,n.z),2.7);
 ink=ink*(.70+.32*max(0.,l)) + vec3(.81,.84,.91)*rim*(.91+.16*l);
 gl_FragColor=vec4(ink,1.);
}`}));
scene.add(planet);

const corona=new THREE.Mesh(new THREE.PlaneGeometry(2.45,2.45),new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 tex;'+noise+`
void main(){
 vec2 p=(tex-.5)*2.45;float r=length(p);
 vec2 dir=p/max(.001,r);float edge=r-.449;
 float streamer=noise3(vec3(dir*8.,1.))*.65+noise3(vec3(dir*23.,3.))*.35;
 float hair=pow(noise3(vec3(dir*60.,r*3.)),2.);
 // The corona plane sits behind the sphere. Match the apparent limb at this depth.
 float x=r-.479;
 float theta=atan(dir.y,dir.x);
 float beam=noise3(vec3(dir*16.,2.3));
 float striae=smoothstep(.33,.74,noise3(vec3(dir*43.+vec2(1.3*x,-2.2*x),.8)));
 float sweep=.72+.28*cos(theta-1.96);
 float falloff=exp(-max(0.,x)/(0.050+.138*pow(beam,2.)+.035*streamer));
 float graphite=falloff*(.30+.39*striae+.13*hair)*sweep;
 float keyline=.49*exp(-pow((x-.016)/.012,2.));
 float silver=.92*exp(-pow((x-.001)/.0085,2.));
 float alpha=max(silver,max(graphite,keyline))*smoothstep(-.035,-.013,x)*(1.-smoothstep(.33,.48,x));
 vec3 ink=mix(vec3(.23,.25,.30),vec3(.99,.985,.96),silver);
 gl_FragColor=vec4(ink,alpha);
}`}));
corona.position.z=-.30;corona.renderOrder=-3;scene.add(corona);

// Sparse silver orbital engravings, partly occluded by the sphere and the passing moons.
const engravings=new THREE.Group();scene.add(engravings);
function engraving(radius, rx, ry, rz, start, span){
 const carrier=new THREE.Group();
 carrier.rotation.set(rx,ry,rz,'ZXY');
 const vertices=[];
 for(let i=0;i<=210;i++){
  const a=start+span*i/210;
  vertices.push(new THREE.Vector3(radius*Math.cos(a),radius*Math.sin(a),0));
 }
 const stroke=new THREE.Line(new THREE.BufferGeometry().setFromPoints(vertices),
  new THREE.LineBasicMaterial({color:0xd9d4d5,transparent:true,opacity:.59,depthWrite:false}));
 carrier.add(stroke);
 const dot=new THREE.Mesh(new THREE.SphereGeometry(.016,14,10),new THREE.MeshBasicMaterial({color:0xe1dce2}));
 dot.position.copy(vertices[0]);carrier.add(dot);engravings.add(carrier);
}
engraving(.69,1.12,.18,.41,.85,5.94);
engraving(.83,1.09,-.19,.47,3.32,5.51);
let seed=231;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const grains=[];
for(let i=0;i<158;i++){
 const a=random()*tau,r=.47+Math.pow(random(),1.5)*.37;
 grains.push(r*Math.cos(a),r*Math.sin(a),-.34+random()*.14);
}
const grainGeometry=new THREE.BufferGeometry();
grainGeometry.setAttribute('position',new THREE.Float32BufferAttribute(grains,3));
scene.add(new THREE.Points(grainGeometry,new THREE.PointsMaterial({size:.006,color:0xf2eaec,transparent:true,opacity:.51,depthWrite:false})));
// Projection of the two crossing branches. Their centers sit on opposite sides of the planet in depth.
const orbitPoints = [[.03,.03,-.76],[-.59,.45,-.57],[-1.15,.57,-.25],[-1.65,.48,.03],[-1.87,.18,.21],[-1.70,-.13,.35],[-1.29,-.25,.50],[-.78,-.22,.58],[.02,.04,.65],[.69,.28,.44],[1.28,.27,.16],[1.70,.06,-.01],[1.77,-.28,-.18],[1.48,-.54,-.38],[1.03,-.57,-.56],[.55,-.39,-.73]];
const route = new THREE.CatmullRomCurve3(orbitPoints.map(point => new THREE.Vector3(...point)), true, "centripetal");
route.arcLengthDivisions = 1200;
const count=28;
const disc=new THREE.CircleGeometry(.118,96);
const moons=Array.from({length:count},(_,i)=>{
 const moon=new THREE.Mesh(disc,new THREE.ShaderMaterial({
   vertexShader:discVertex,fragmentShader:moonSurface,
   uniforms:{phase:{value:(i/count+.16)*tau},dark:{value:false}}
 }));
 orbit.add(moon);return moon;
});
const orbitPeriodMs = 90_000;
const idleFrameMs = 1000 / 30;
let frame = 0;
let position = 0;
let drift = 0;
let active = false;
let automatic = false;
let previousFrame = null;
let needsRender = true;

function scheduleFrame() {
 if (!frame && active && !document.hidden) frame = requestAnimationFrame(draw);
}

function invalidate() {
 needsRender = true;
 scheduleFrame();
}

function draw(now) {
 frame = 0;
 if (!active || document.hidden) return;
 const elapsed = previousFrame === null ? 0 : now - previousFrame;
 if (needsRender || elapsed >= idleFrameMs - 1) {
   if (automatic) drift = (drift + Math.min(elapsed, 100) / orbitPeriodMs) % 1;
   previousFrame = now;
   needsRender = false;
   engravings.rotation.z = position * .08;
   planet.rotation.set(0, position * .34, .33, "ZYX");
   moons.forEach((moon, i) => {
     const u = THREE.MathUtils.euclideanModulo(i / count + drift - position * .16, 1);
     route.getPointAt(u, moon.position);
   });
   renderer.render(scene, camera);
   canvas.classList.add("ready");
 }
 if (automatic) scheduleFrame();
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 camera.aspect=w/h;
 camera.position.set(0,0,Math.max(6.6,4.35/(2*Math.tan(29*Math.PI/360)*camera.aspect)));
 camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);invalidate();
}
window.setMoonStage = (value, visible, dark, scrubbing, reducedMotion) => {
 const shouldAdvance = visible && !scrubbing && !reducedMotion;
 if (automatic !== shouldAdvance || active !== visible) previousFrame = null;
 active = visible;
 automatic = shouldAdvance;
 position = value;
 moons.forEach(moon => { moon.material.uniforms.dark.value = dark; });
 if (active) invalidate();
 else { cancelAnimationFrame(frame); frame = 0; }
};

new ResizeObserver(resize).observe(canvas);
document.addEventListener('visibilitychange', () => {
 previousFrame = null;
 if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
 else invalidate();
});
resize();
