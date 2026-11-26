import * as T from 'three';
import {buildPaperCanvas} from './paperCanvas.js';
window.buildPaperCanvas = buildPaperCanvas;

window.buildDiaryBook = function buildDiaryBook(mount, getSheet, dates) {
  const renderer = new T.WebGLRenderer({antialias:true, alpha:true, powerPreference:'default'});
  let contextLost = false;
  renderer.domElement.addEventListener("webglcontextlost", () => { contextLost = true; });
  renderer.setClearColor(0xffffff,0);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden','true');
  Object.assign(renderer.domElement.style,{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'});
  mount.prepend(renderer.domElement);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.04,40), book=new T.Group();
  scene.add(book);
  scene.add(new T.HemisphereLight(0xffffff,0xf5f2ed,1.92));
  const key=new T.DirectionalLight(0xfff9ee,1.57);key.position.set(-2.2,3.3,5);
  key.castShadow=true;key.shadow.mapSize.set(512,512);
  Object.assign(key.shadow.camera,{left:-1.65,right:1.65,top:2.4,bottom:-2.4,near:.2,far:12});
  key.shadow.bias=-.00012;key.shadow.normalBias=.0011;scene.add(key);
  // Soft contact shadows come from the two resting boards. Raised leaves cast
  // their directional shadows onto other leaves, not across the whole screen.
  const sc=document.createElement('canvas');sc.width=sc.height=128;
  const sg=sc.getContext('2d');sg.shadowColor='rgba(54,44,36,.50)';sg.shadowBlur=4;
  sg.fillStyle='#3a3530';sg.fillRect(10,10,108,108);
  const shadowMap=new T.CanvasTexture(sc);
  const restingShadows=[-1,1].map(hand=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(1,1),
      new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.14,depthWrite:false}));
    mesh.position.set(hand*.5,-.008,-.065);scene.add(mesh);return mesh;
  });
  let aspect=1.6,scaleX=1,width,height,leafHeight;
  let textures=new Map(),surfaces=[],titleTex,coverTex;
  const mat=(params={})=>new T.MeshStandardMaterial({roughness:.95,metalness:0,...params});
  const cover=new T.Group();book.add(cover);
  const spine = new T.Mesh(new T.CylinderGeometry(1,1,1,32),mat({color:0x626158}));
  spine.receiveShadow=true;
  book.add(spine);
  const topBoard=new T.Mesh(new T.BoxGeometry(1,1,1),mat({color:0x565652}));
  topBoard.receiveShadow=true;topBoard.castShadow=true;cover.add(topBoard);
  const jacket=new T.Mesh(new T.PlaneGeometry(1,1),mat());cover.add(jacket);
  const liner=new T.Mesh(new T.PlaneGeometry(1,1),mat({color:0xdfd9c9}));
  liner.rotation.y=Math.PI;cover.add(liner);
  const piles=[];
  function canvasTexture(c){
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
  }
  function art(isCover){
    const c=document.createElement('canvas');c.width=600;c.height=Math.round(600*aspect);
    const g=c.getContext('2d'),cy=c.height*.40;
    g.fillStyle=isCover?'#616259':'#f7f1e1';g.fillRect(0,0,c.width,c.height);
    if(isCover){
      for(let y=0;y<c.height;y+=3){g.fillStyle=y%2?'#ffffff09':'#0000000a';g.fillRect(0,y,600,1)}
      for(let x=1;x<600;x+=3){g.fillStyle='#33332e1b';g.fillRect(x,0,1,c.height)}
      const joint=g.createLinearGradient(0,0,31,0);
      joint.addColorStop(0,'#22241f66');joint.addColorStop(.40,'#ffffff0d');
      joint.addColorStop(.82,'#00000008');joint.addColorStop(.92,'#191b1760');joint.addColorStop(1,'#ffffff18');
      g.fillStyle=joint;g.fillRect(0,0,31,c.height);
      g.strokeStyle='#d5c7a16b';g.lineWidth=1.4;g.strokeRect(28,30,544,c.height-60);
      g.strokeRect(33,35,534,c.height-70);
    }
    g.fillStyle=isCover?'#ede1c3':'#705744';g.textAlign='center';
    g.font='italic 62px Georgia';g.fillText('Diary',300,cy);
    g.font='17px Georgia';g.fillText('Q U E R E N C I A',300,cy+56);
    return canvasTexture(c);
  }
  for(const hand of [-1,1]){
    const pile=new T.Group();book.add(pile);
    const board=new T.Mesh(new T.BoxGeometry(1,1,1),mat({color:0x76766c}));
    board.castShadow=true;board.receiveShadow=true;pile.add(board);
    const c=document.createElement('canvas');c.width=16;c.height=96;const g=c.getContext('2d');
    g.fillStyle='#e4dac4';g.fillRect(0,0,16,96);
    for(let y=0;y<96;y+=2){g.fillStyle=['#dcd1bd','#f0e9d9','#cfc6b7','#ede3cd'][Math.floor(y/2)%4];g.fillRect(0,y,16,1)}
    const edge=mat({map:canvasTexture(c)});
    const face=mat({color:0xefe6d3});
    const geom=new T.BoxGeometry(1,1,1),uv=geom.attributes.uv;
    const pos=geom.attributes.position;
    for(let i=0;i<16;i++)uv.setXY(i,pos.getX(i)+pos.getY(i)+1,pos.getZ(i)+.5);
    const block=new T.Mesh(geom,[edge,edge,edge,edge,face,face]);block.castShadow=true;block.receiveShadow=true;pile.add(block);
    piles.push({hand,board,block});
  }
  const nx=40,ny=5;
  const tangents=Array.from({length:nx+1},(_,col)=>{
    const mid=(col+.5)/nx;
    return {mid,bend:1.53-2.76*mid+.38*Math.sin(Math.PI*2*mid)};
  });
  function faceGeometry(back){
    const g=new T.PlaneGeometry(1,1,nx,ny);
    g.setAttribute("color",new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3).setUsage(T.DynamicDrawUsage));
    g.attributes.position.setUsage(T.DynamicDrawUsage);
    g.attributes.normal.setUsage(T.DynamicDrawUsage);
    if(back){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}
    return g;
  }
  function surface(receiveShadows=true){
    const front=new T.Mesh(faceGeometry(false),mat({vertexColors:true})),back=new T.Mesh(faceGeometry(true),mat({side:T.BackSide,vertexColors:true}));
    // Both faces bend together. Only the UVs differ on the reverse side.
    for(const name of ['color','position','normal'])back.geometry.setAttribute(name,front.geometry.attributes[name]);
    for(const mesh of [front,back]){mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=receiveShadows;book.add(mesh)}
    return {front,back};
  }
  const flatLeft=surface(),flatRight=surface();
  function texture(d,s){
    const k=d+':'+s;
    if(!textures.has(k))textures.set(k,canvasTexture(getSheet(d,s)));
    return textures.get(k)
  }
  function curve(pair,p,frontTex,backTex,leftZ,rightZ){
    if (pair.p !== p || pair.leftZ !== leftZ || pair.rightZ !== rightZ || pair.aspect !== aspect) {
      pair.p=p;pair.leftZ=leftZ;pair.rightZ=rightZ;pair.aspect=aspect;
      const amp=(p===0||p===1)?0:Math.sin(p*Math.PI),geo=pair.front.geometry,pos=geo.attributes.position;
      // Fade the bend at both ends of the turn. Keeping the entire tangent
      // within the upper half-space prevents the page cutting through the stack.
      const angle=p*Math.PI, headroom=Math.min(angle,Math.PI-angle);
      const bend=Math.min(amp,headroom/1.73);
      // Integrate tangents along the paper: the sheet keeps its length as the
      // bound edge swings over, the middle arches and the far corners trail.
      for(let row=0;row<=ny;row++){
        const v=row/ny;let x=0,z=0;
        for(let col=0;col<=nx;col++){
          const u=col/nx,idx=row*(nx+1)+col;
          // Both sides share the same root. The book block rises gently away
          // from that root while the turning surface always clears the block.
          const gutter=Math.exp(-Math.abs(x)/.036);
          const tint=1-.32*gutter*(1-amp)*(1-amp);
          geo.attributes.color.setXYZ(idx,tint,tint,tint);
          pos.setXYZ(idx,x,(.5-v)*aspect+.038*amp*u*u*(1-v),z+.003+(1-p)*rightZ+p*leftZ+.017*(1-gutter));
          const tangent=tangents[col];
          const tilt=angle+bend*(tangent.bend+.38*(v-.48)*tangent.mid);
          x+=Math.cos(tilt)/nx;z+=Math.sin(tilt)/nx
        }
      }
      pos.needsUpdate=true;geo.attributes.color.needsUpdate=true;geo.computeVertexNormals();
    }
    for(const [mesh,map] of [[pair.front,frontTex],[pair.back,backTex]]){
      mesh.visible=true;
      if(mesh.material.map!==map){
        const usesMap=Boolean(mesh.material.map);
        mesh.material.map=map;
        if(usesMap!==Boolean(map))mesh.material.needsUpdate=true;
      }
    }
  }
  function resize(w,h,l,lh,dpr){
    if (width===w && height===h && leafHeight===lh && scaleX===w/l) return;
    width=w;height=h;leafHeight=lh;aspect=lh/l;scaleX=w/l;
    renderer.setPixelRatio(Math.min(dpr,2));renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    titleTex?.dispose();coverTex?.dispose();titleTex=art(false);coverTex=art(true);
    jacket.material.map=coverTex;jacket.material.needsUpdate=true;
  }
  function render({left,right,turns=[],focus,zoom,progress=left,opening=1,frontispiece=false,showCover=false}){
    if(contextLost) throw Error("Lost journal surface");
    if(!width)return;
    // The book stays on one plane. Only the camera tracks the opening spread.
    const dist=(height/leafHeight)*aspect/(2*Math.tan(T.MathUtils.degToRad(15))*zoom);
    camera.position.set(focus,-.17*dist,dist);camera.lookAt(focus,.013,0);camera.updateMatrixWorld();
    restingShadows.forEach((m,i)=>{m.visible=i===1||!showCover||opening>.98;m.scale.set(1.20,aspect*1.18,1)});
    const frac=.20+.60*progress/(dates-1);
    const lz=0,rz=0;
    const open=showCover?opening:1;
    spine.scale.set(.039,aspect+.017,.048-.032*open);
    spine.position.set(0,0,-.008-.042*open);
    for(const {hand,board,block} of piles){
      const depth=.026+.03*(hand<0?frac:1-frac),surfaceZ=0;
      board.scale.set(1.016,aspect+.018,.013);board.position.set(hand*.504,0,surfaceZ-depth-.007);
      block.scale.set(1,aspect,depth);block.position.set(hand*.5,0,surfaceZ-depth/2);
      board.visible=block.visible=!(showCover&&hand<0&&opening<.99);
    }
    curve(flatLeft,1,texture(left,0),texture(left,0),lz,rz);
    curve(flatRight,0,frontispiece?titleTex:texture(right,1),texture(right,1),lz,rz);
    if(showCover&&opening<.99){flatLeft.front.visible=flatLeft.back.visible=false}
    cover.visible=showCover;
    if(cover.visible){
      cover.position.set(0,0,rz+.045-.056*opening);
      cover.rotation.y=-opening*Math.PI;
      topBoard.scale.set(1.018,aspect+.018,.018);topBoard.position.set(.505,0,0);
      jacket.scale.set(1.018,aspect+.018,1);jacket.position.set(.505,0,.0095);
      liner.scale.copy(jacket.scale);liner.position.set(.505,0,-.0095);
    }
    turns.forEach(({p,a,b,title},i)=>{
      // Keep the rising sheet softly modelled by its normals. The rested pages below receive its cast shadow.
      if(!surfaces[i])surfaces[i]=surface(false);
      // The leaf closest to landing clears the underlying stack.
      const lift=.0015+i*.001;
      curve(surfaces[i],p,title?titleTex:texture(a,1),texture(b,0),lz+lift,rz+lift)
    });
    for(let i=turns.length;i<surfaces.length;i++)surfaces[i].front.visible=surfaces[i].back.visible=false;
    renderer.render(scene,camera)
  }
  function loadSpreads(count) {
    for (const tex of textures.values()) tex.dispose();
    textures.clear();
    for (let i=0;i<count;i++) for (let side=0;side<2;side++) renderer.initTexture(texture(i,side));
  }
  // WebKit can issue animation callbacks even when the GPU returns only
  // transparent pixels. Sample the center of the book immediately after draw.
  function hasPaper() {
    const gl=renderer.getContext(), pixel=new Uint8Array(4);
    if(gl.isContextLost()) return false;
    gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    return pixel[3]>0;
  }
  function dispose() {
    renderer.domElement.remove();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {resize,render,loadSpreads,hasPaper,dispose,focus:s=>scaleX*(s-.5)*(1-32/width)};
};
