function getThree() {
  // Three.js is hosted locally in this repository at ./vendor/three.min.js.
  // index.html loads it before app.js, so no external CDN is required.
  if (!window.THREE) {
    throw new Error("本地 Three.js 未加载。请确认 vendor/three.min.js 已上传。");
  }
  return window.THREE;
}
const palettes = {
  rose:["#f6b3c9","#e98cab","#d976a1","#fff0f4"],
  lavender:["#d2c0ef","#b5a0dd","#8f79c1","#f7efff"],
  blue:["#b7d5f1","#86add9","#648bc5","#edf7ff"],
  mint:["#c5e8d8","#98cbb8","#70ad9b","#f0fff7"],
  cream:["#f5e5d1","#e7c9a9","#cfae8d","#fff8e9"],
  gold:["#f0d79d","#d8b56e","#b68a4d","#fff2cc"]
};
export async function createBirthdayCake(container) {
  const THREE = getThree();
  const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.domElement.className="cake-3d-canvas";
  renderer.domElement.setAttribute("aria-label","可拖动旋转的三维星河生日蛋糕");
  container.replaceChildren(renderer.domElement);

  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(34,1,.1,100);
  camera.position.set(7.1,5.8,8.8);
  const target=new THREE.Vector3(0,1.75,0);
  camera.lookAt(target);
  scene.add(new THREE.HemisphereLight("#fff1fb","#191631",1.35));
  const key=new THREE.DirectionalLight("#fff2e4",2.25);key.position.set(4,8,6);scene.add(key);
  const fill=new THREE.DirectionalLight("#a9b8ff",1.3);fill.position.set(-6,3,-4);scene.add(fill);
  const pink=new THREE.PointLight("#ff9fce",2.5,14);pink.position.set(-3,2.5,3.5);scene.add(pink);
  const blue=new THREE.PointLight("#8ccaff",1.8,14);blue.position.set(3,3,-3.5);scene.add(blue);

  const turntable=new THREE.Group();turntable.rotation.y=-.38;scene.add(turntable);
  const owned=[];
  const mat=(color,rough=.36,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  const shared={sphere:new THREE.SphereGeometry(1,24,16)};
  function mesh(geo,material,parent,x=0,y=0,z=0){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  function sphere(parent,r,material,x,y,z,sx=1,sy=1,sz=1){const o=mesh(shared.sphere,material,parent,x,y,z);o.scale.set(r*sx,r*sy,r*sz);return o;}
  function labelTexture(text){
    const c=document.createElement("canvas");c.width=1024;c.height=256;const g=c.getContext("2d");
    const grad=g.createLinearGradient(0,0,1024,256);grad.addColorStop(0,"#fff8ec");grad.addColorStop(1,"#f6d9e8");
    g.fillStyle=grad;g.fillRect(0,0,1024,256);g.strokeStyle="rgba(157,105,137,.6)";g.lineWidth=8;g.strokeRect(12,12,1000,232);
    g.fillStyle="#80506b";g.textAlign="center";g.textBaseline="middle";const t=Array.from(text||"陈金茹，生日快乐").slice(0,18).join("");
    g.font=`${t.length>10?62:78}px "KaiTi","Microsoft YaHei",serif`;g.fillText(t,512,128,950);
    const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;owned.push(tx);return tx;
  }
  let cakeGroup=null, flames=[], candleGroup=null, smoke=[], config={tiers:3,color:"rose",decor:"stars",message:"陈金茹，生日快乐"};
  let blown=false,disposed=false,last=0,drag=false,lastPt=null,zoom=1,pinch=0;
  const pointers=new Map(),floating=[];
  // A softly luminous elliptical orbit and deep starfield.
  const orbit=mesh(new THREE.TorusGeometry(3.08,.012,8,180),new THREE.MeshBasicMaterial({color:"#d8b9ff",transparent:true,opacity:.56}),scene);
  orbit.rotation.x=Math.PI/2;orbit.position.y=.15;
  const orbit2=mesh(new THREE.TorusGeometry(3.3,.008,8,180),new THREE.MeshBasicMaterial({color:"#ffbadb",transparent:true,opacity:.32}),scene);
  orbit2.rotation.set(.3,0,.12);orbit2.position.y=1.25;
  const starPos=new Float32Array(780*3);
  for(let i=0;i<780;i++){const a=Math.random()*Math.PI*2,r=3.7+Math.random()*6.5;starPos[i*3]=Math.cos(a)*r;starPos[i*3+1]=Math.random()*8-1.5;starPos[i*3+2]=Math.sin(a)*r;}
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute("position",new THREE.BufferAttribute(starPos,3));
  const starField=mesh(starGeo,new THREE.PointsMaterial({color:"#fff0fa",size:.035,transparent:true,opacity:.85,depthWrite:false}),scene);
  for(let i=0;i<14;i++){const m=mesh(new THREE.OctahedronGeometry(.05+Math.random()*.055),mat(i%2?"#f6c6e2":"#d7c7ff",.2,.2),scene);floating.push({m,a:i/14*Math.PI*2,r:2.8+Math.random()*.65,y:.8+Math.random()*2.7,s:.12+Math.random()*.17,p:Math.random()*5});}

  function makeCake(next){
    config={...config,...next};const colors=palettes[config.color]||palettes.rose;
    if(cakeGroup){turntable.remove(cakeGroup);cakeGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose();});}
    cakeGroup=new THREE.Group();turntable.add(cakeGroup);flames=[];candleGroup=new THREE.Group();cakeGroup.add(candleGroup);
    const plateMat=mat("#b8a6d6",.2,.65);
    const plate=mesh(new THREE.CylinderGeometry(2.35,2.35,.13,96),plateMat,cakeGroup,0,.1,0);
    mesh(new THREE.TorusGeometry(2.22,.035,10,96),mat("#f4d7a1",.22,.72),cakeGroup,0,.18,0).rotation.x=Math.PI/2;
    mesh(new THREE.CylinderGeometry(.38,.55,.42,48),mat("#d9c7e9",.25,.5),cakeGroup,0,-.13,0);
    const tiers=Math.max(1,Math.min(3,Number(config.tiers)||3));
    const widths=tiers===1?[1.72]:tiers===2?[1.68,1.3]:[1.96,1.48,1.02];
    const heights=tiers===1?[1.25]:tiers===2?[.94,.92]:[.82,.78,.74];
    let y=.18;
    for(let i=0;i<tiers;i++){
      const radius=widths[i],height=heights[i],bodyMat=mat(colors[2-i],.27,.1);
      bodyMat.emissive=new THREE.Color(colors[2-i]);bodyMat.emissiveIntensity=.16;
      const body=mesh(new THREE.CylinderGeometry(radius*.98,radius,height,96,1,false),bodyMat,cakeGroup,0,y+height/2,0);
      // Glossy galaxy glaze, layered frosting rim and hand-piped pearls.
      const topMat=mat(colors[0],.22,.08);
      mesh(new THREE.CylinderGeometry(radius*.985,radius*.985,.085,96),topMat,cakeGroup,0,y+height-.015,0);
      const rim=mesh(new THREE.TorusGeometry(radius*.92,.065,12,96),mat(colors[3],.24),cakeGroup,0,y+height-.045,0);rim.rotation.x=Math.PI/2;
      const dripMat=mat(colors[3],.25);
      for(let j=0;j<14;j++){const a=j/14*Math.PI*2;const h=.13+((j*7+i*3)%5)*.035;sphere(cakeGroup,.075,dripMat,Math.cos(a)*radius*.94,y+height-.12-h/2,Math.sin(a)*radius*.94,1,h/.075,1);}
      for(let j=0;j<24;j++){const a=j/24*Math.PI*2;sphere(cakeGroup,.055,mat("#fff3ed",.22),Math.cos(a)*(radius-.12),y+height+.025,Math.sin(a)*(radius-.12));}
      // Individual piped rosettes.
      for(let j=0;j<Math.max(7,Math.round(radius*8));j++){const a=j/Math.max(7,Math.round(radius*8))*Math.PI*2;const x=Math.cos(a)*(radius-.13),z=Math.sin(a)*(radius-.13);const flower=sphere(cakeGroup,.085,dripMat,x,y+height+.045,z,1,.72,1);flower.rotation.y=a;}
      // Tiny star-sugar and galaxy flecks around the vertical surface.
      for(let j=0;j<36;j++){const a=j*2.399,yy=y+.12+((j*13)%100)/100*(height-.2),r=radius+.006;sphere(cakeGroup,.018,mat(j%3?"#fff1fb":"#f9d58f",.25,.15),Math.cos(a)*r,yy,Math.sin(a)*r);}
      y+=height-.06;
    }
    const topY=y+.08,topRadius=widths[widths.length-1]*.72;
    // Fruit and edible decorations around the crown.
    for(let i=0;i<7;i++){
      const a=i/7*Math.PI*2,x=Math.cos(a)*topRadius*.78,z=Math.sin(a)*topRadius*.78;
      if(config.decor==="flowers"){
        const petal=mat("#fff0f7",.28);for(let p=0;p<5;p++){const pa=p/5*Math.PI*2;sphere(cakeGroup,.09,petal,x+Math.cos(pa)*.09,topY,z+Math.sin(pa)*.09);}
        sphere(cakeGroup,.05,mat("#f3ce79"),x,topY+.04,z);
      }else if(config.decor==="hearts"){
        const heart=mesh(new THREE.TorusGeometry(.09,.028,8,20),mat("#f3a4c3",.2),cakeGroup,x,topY+.08,z);heart.rotation.x=Math.PI/2;
      }else{
        const berry=sphere(cakeGroup,.13,mat(i%2?"#d94b70":"#7c4caa",.24),x,topY,z, .9,1.1,.9);
        sphere(cakeGroup,.035,mat("#fff1e8",.2),x-.04,topY+.1,z+.07);
        for(let k=0;k<4;k++){const a2=k*1.7;sphere(cakeGroup,.012,mat("#ffe8b4"),x+Math.cos(a2)*.08,topY+.04,z+Math.sin(a2)*.08);}
      }
    }
    // Plaque with Chinese dedication.
    const plaque=mesh(new THREE.BoxGeometry(1.72,.34,.09),mat("#fff0e4",.25,.15),cakeGroup,0,.66,widths[0]+.025);
    const text=mesh(new THREE.PlaneGeometry(1.62,.27),new THREE.MeshBasicMaterial({map:labelTexture(config.message),transparent:true}),cakeGroup,0,.66,widths[0]+.075);
    // Three spiral-striped candles with luminous animated flames.
    const candleCount=3;
    for(let i=0;i<candleCount;i++){
      const a=i/candleCount*Math.PI*2+.4,x=Math.cos(a)*topRadius*.42,z=Math.sin(a)*topRadius*.42;
      const group=new THREE.Group();group.position.set(x,topY+.05,z);candleGroup.add(group);
      mesh(new THREE.CylinderGeometry(.055,.065,.58,20),mat(["#f2bfd6","#c9b7ed","#a9d9d2"][i],.22),group,0,.29,0);
      for(let n=0;n<6;n++){const yy=.08+n*.085;const stripe=mesh(new THREE.TorusGeometry(.057,.012,6,24),mat("#fff2e5",.2),group,0,yy,0);stripe.rotation.x=Math.PI/2;}
      mesh(new THREE.CylinderGeometry(.012,.012,.09,8),mat("#332a39"),group,0,.64,0);
      const flameMat=new THREE.MeshBasicMaterial({color:"#ffad55"});
      const flame=mesh(new THREE.SphereGeometry(.09,16,12),flameMat,group,0,.76,0);flame.scale.set(.72,1.65,.72);
      const core=mesh(new THREE.SphereGeometry(.04,12,10),new THREE.MeshBasicMaterial({color:"#fff7c8"}),group,0,.77,.025);core.scale.set(.7,1.25,.7);
      const glow=new THREE.PointLight("#ffbd72",.75,2.1);glow.position.set(0,.78,.02);group.add(glow);
      flames.push({flame,core,glow,phase:i*1.7});
    }
    return {topY};
  }
  function resize(){const r=container.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
  function cameraZoom(){camera.position.set(7.1*zoom,5.8*zoom,8.8*zoom);camera.lookAt(target);}
  function down(e){pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){drag=true;lastPt={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture?.(e.pointerId);}else if(pointers.size===2){const a=[...pointers.values()];pinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);drag=false;}}
  function move(e){if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch>0)zoom=THREE.MathUtils.clamp(zoom*pinch/d,.78,1.35);pinch=d;cameraZoom();return;}if(drag&&lastPt){turntable.rotation.y+=(e.clientX-lastPt.x)*.008;turntable.rotation.x=THREE.MathUtils.clamp(turntable.rotation.x+(e.clientY-lastPt.y)*.003,-.15,.2);lastPt={x:e.clientX,y:e.clientY};}}
  function up(e){pointers.delete(e.pointerId);if(pointers.size<2)pinch=0;if(!pointers.size){drag=false;lastPt=null;}else if(pointers.size===1){lastPt=[...pointers.values()][0];drag=true;}}
  function wheel(e){e.preventDefault();zoom=THREE.MathUtils.clamp(zoom+(e.deltaY>0?-.05:.05),.78,1.35);cameraZoom();}
  renderer.domElement.addEventListener("pointerdown",down);renderer.domElement.addEventListener("pointermove",move);renderer.domElement.addEventListener("pointerup",up);renderer.domElement.addEventListener("pointercancel",up);renderer.domElement.addEventListener("wheel",wheel,{passive:false});
  const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;ro?.observe(container);window.addEventListener("resize",resize);resize();makeCake(config);
  function puffSmoke(){for(const f of flames){const p=new THREE.Vector3();f.flame.getWorldPosition(p);for(let i=0;i<8;i++){const m=mesh(new THREE.SphereGeometry(.025+Math.random()*.025,8,6),new THREE.MeshBasicMaterial({color:"#e4dff0",transparent:true,opacity:.48,depthWrite:false}),scene,p.x+(Math.random()-.5)*.15,p.y,p.z);smoke.push({m,life:0,v:new THREE.Vector3((Math.random()-.5)*.12,.25+Math.random()*.2,(Math.random()-.5)*.12)});}}}
  let smoke=[];
  function animate(now){if(disposed)return;requestAnimationFrame(animate);const t=now*.001,dt=Math.min(.05,(t-last)||0);last=t;if(!drag)turntable.rotation.y+=dt*.1;turntable.position.y=Math.sin(t*1.1)*.035;orbit.rotation.z=t*.06;orbit2.rotation.y=-t*.04;starField.rotation.y=t*.008;
    flames.forEach(f=>{const scale=.92+Math.sin(t*10+f.phase)*.09;f.flame.scale.set(.72,1.65*scale,.72);f.core.scale.y=1.25*scale;f.glow.intensity=blown?0:.65+Math.sin(t*12+f.phase)*.18;f.flame.visible=!blown;f.core.visible=!blown;});
    floating.forEach(f=>{const a=f.a+t*f.s;f.m.position.set(Math.cos(a)*f.r,f.y+Math.sin(t*1.2+f.p)*.13,Math.sin(a)*f.r);f.m.rotation.x+=dt*.4;f.m.rotation.y+=dt*.6;});
    for(let i=smoke.length-1;i>=0;i--){const s=smoke[i];s.life+=dt;s.m.position.addScaledVector(s.v,dt);s.m.scale.setScalar(1+s.life);s.m.material.opacity=Math.max(0,.48*(1-s.life/1.4));if(s.life>1.4){scene.remove(s.m);s.m.geometry.dispose();s.m.material.dispose();smoke.splice(i,1);}}
    renderer.render(scene,camera);
  }
  requestAnimationFrame(animate);
  return {
    update(next){config={...config,...next};clearTimeout(this.timer);this.timer=setTimeout(()=>makeCake(config),150);},
    blowOut(){if(blown)return;blown=true;flames.forEach(f=>{f.flame.visible=false;f.core.visible=false;f.glow.intensity=0;});puffSmoke();},
    relight(){blown=false;flames.forEach(f=>{f.flame.visible=true;f.core.visible=true;});},
    dispose(){disposed=true;clearTimeout(this.timer);ro?.disconnect();window.removeEventListener("resize",resize);renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointercancel",up);renderer.domElement.removeEventListener("wheel",wheel);renderer.dispose();container.replaceChildren();}
  };
}
