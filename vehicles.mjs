import * as THREE from './vendor/three.module.js';

export const VEHICLES = {
  sport: { name:'M4-inspired coupe', badge:'M / SPORT', length:4.79, width:1.89, roof:1.43, acceleration:9.5, maxSpeed:44, engine:1.2, color:'#69818a' },
  muscle: { name:'Challenger-inspired muscle', badge:'V8 / MUSCLE', length:5.02, width:1.95, roof:1.47, acceleration:8.4, maxSpeed:42, engine:.72, color:'#0c0f13' },
};
export function createVehicle(type='sport', color) {
  const config=VEHICLES[type], g=new THREE.Group(), paint=new THREE.MeshPhysicalMaterial({color:color||config.color,metalness:.48,roughness:.23,clearcoat:.8,clearcoatRoughness:.18});
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.5,...extra});
  const dark=mat('#10151a'),chrome=mat('#bac6c9',{metalness:.85,roughness:.2}),glass=mat('#243040',{metalness:.54,roughness:.12,transparent:true,opacity:.88,side:THREE.DoubleSide}),tire=mat('#161a1d'),white=mat('#fff7df',{emissive:'#fff4d1',emissiveIntensity:1});
  const brake=mat('#73170f',{emissive:'#fa301e',emissiveIntensity:.3}), indicators=[-1,1].map(()=>mat('#9f5314',{emissive:'#ff9c18',emissiveIntensity:0}));
  const wheels=[],L=config.length,W=config.width,muscle=type==='muscle';
  function box(w,h,d,m,x,y,z){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=true;g.add(mesh);return mesh;}
  function cylinder(r,h,m,x,y,z,rotation=0){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,20),m);mesh.position.set(x,y,z);mesh.rotation.x=rotation;g.add(mesh);return mesh;}
  const sections=[[-L/2,.83,.94],[-L*.43,.96,1.04],[-L*.22,1,1.07],[L*.20,1,1.07],[L*.43,.97,1.04],[L/2,.88,.99]];
  const vertices=[],indices=[];
  for(const [z,width,top]of sections){const w=W/2*width;for(const [x,y]of[[-w*.91,.42],[-w,.60],[-w,.87],[-w*.85,top],[w*.85,top],[w,.87],[w,.60],[w*.91,.42]])vertices.push(x,y,z);}
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<8;j++){const a=i*8+j,b=i*8+(j+1)%8,c=(i+1)*8+j,d=(i+1)*8+(j+1)%8;indices.push(a,c,b,b,c,d);}
  for(let i=1;i<7;i++)indices.push(0,i,i+1,40,40+i+1,40+i);
  const bodyGeometry=new THREE.BufferGeometry();bodyGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));bodyGeometry.setIndex(indices);bodyGeometry.computeVertexNormals();const shell=new THREE.Mesh(bodyGeometry,paint);shell.castShadow=true;g.add(shell);
  const hood=box(W*.92,.12,L*.30,paint,0,1.05,-L*.31);hood.rotation.x=.04;
  box(W*.77,.075,L*.28,paint,0,config.roof,.28);
  const wind=box(W*.77,.54,.025,glass,0,1.24,-L*.15);wind.rotation.x=.70;
  const back=box(W*.76,.46,.025,glass,0,1.24,L*.25);back.rotation.x=-.72;
  for(const side of [-1,1]){const sideWindow=box(.018,.37,L*.33,glass,side*W*.39,1.24,.20);sideWindow.rotation.z=side*.12;}
  for(const side of [-1,1]){
    box(.063,.57,.066,paint,side*W*.38,1.25,-L*.15).rotation.x=.70
    box(.065,.45,.095,paint,side*W*.38,1.25,.18)
    box(.17,.1,.16,paint,side*W*.505,1.11,-.63)
    box(.09,.54,.21,paint,side*W*.38,1.25,L*.25).rotation.x=-.72
    box(.09,.18,L*.71,paint,side*W*.45,.413,0)
  }
  box(W*.83,.13,.9,paint,0,1.01,L*.34);
  box(W*.9,.10,.16,dark,0,.39,-L/2-.025);box(W*.92,.18,.17,dark,0,.43,L/2+.02);
  box(W*.75,.23,.07,dark,0,.70,-L/2-.04);
  if(muscle){
    box(W*.91,.26,.06,dark,0,.91,-L/2-.05);
    for(const x of [-.67,-.37,.37,.67]){const lamp=cylinder(.113,.055,dark,x,.93,-L/2-.095,Math.PI/2);const ring=new THREE.Mesh(new THREE.TorusGeometry(.117,.013,8,32),white);ring.position.copy(lamp.position);g.add(ring);}
    for(let k=0;k<6;k++)box(1.68,.009,.025,chrome,0,.575+k*.027,-L/2-.083);
    box(.48,.055,.6,dark,0,1.13,-1.45);box(.62,.03,.9,dark,0,1.12,-1.2);
    box(W*.85,.23,.07,dark,0,.91,L/2+.05);
    for(const side of [-1,1]){const points=[[-.34,-.08],[-.38,-.04],[-.38,.04],[-.34,.08],[.34,.08],[.38,.04],[.38,-.04],[.34,-.08]].map(([x,y])=>new THREE.Vector3(x+side*.45,y+.92,L/2+.10));const curve=new THREE.CatmullRomCurve3(points,true);const ring=new THREE.Mesh(new THREE.TubeGeometry(curve,36,.022,6,true),brake);g.add(ring);}
  }else{
    for(const x of [-.24,.24]){box(.36,.46,.08,dark,x,.86,-L/2-.055);for(let j=0;j<4;j++)box(.018,.38,.10,chrome,x-.12+j*.08,.86,-L/2-.075);}
    for(const s of [-1,1]){box(.43,.12,.08,white,s*.67,.98,-L/2-.07);box(.51,.10,.07,brake,s*.64,1.01,L/2+.05);}
    for(const s of [-1,1])box(.12,.035,.73,dark,s*.55,1.13,-1.4);
  }
  for(const side of [-1,1]){
    box(.07,.52,.12,paint,side*W*.395,1.22,.26);box(.07,.43,.13,paint,side*W*.395,1.20,1.08);
    box(.23,.13,.29,paint,side*(W/2+.10),1.13,-.68);box(.15,.03,.04,chrome,side*(W/2+.01),.98,.40);
    box(.08,.09,.19,indicators[side===-1?0:1],side*(W/2+.025),.85,-1.78);box(.25,.09,.04,indicators[side===-1?0:1],side*.77,.85,-L/2-.10);box(.22,.09,.04,indicators[side===-1?0:1],side*.79,.83,L/2+.09);
    for(const z of [-L*.30,L*.30]){
      const pivot=new THREE.Group();pivot.position.set(side*W*.48,.40,z);g.add(pivot);wheels.push(pivot);
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.26,20),tire);wheel.rotation.z=Math.PI/2;pivot.add(wheel);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.275,16),chrome);rim.rotation.z=Math.PI/2;pivot.add(rim);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.29,12),dark);hub.rotation.z=Math.PI/2;pivot.add(hub);
      for(let i=0;i<5;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.29,.025,.52),dark);spoke.rotation.x=i*Math.PI/5;pivot.add(spoke);}
    }
    for(const dx of [-.09,.09]){const exhaust=cylinder(.07,.23,chrome,side*.62+dx,.39,L/2+.07,Math.PI/2);exhaust.userData.exhaust=true;}
  }
  box(.40,.11,.03,white,0,.65,L/2+.12);
  const lights=[];
  for(const side of [-1,1]){const light=new THREE.SpotLight('#e9f2ff',0,90,.40,.6,1.3);light.position.set(side*.67,.87,-L/2);light.target.position.set(side*2,.02,-65);g.add(light,light.target);lights.push(light);}
  const interior=new THREE.Group();g.add(interior);
  const insideBox=(w,h,d,m,x,y,z)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);interior.add(mesh);return mesh;};
  insideBox(W*.91,.24,.52,dark,0,.89,-.65);insideBox(W*.87,.10,.48,mat('#252b30'),0,1.04,-.62);
  insideBox(.24,.36,1.4,dark,0,.60,.22);
  for(const side of [-1,1]){insideBox(.52,.12,.58,dark,side*.48,.47,.50);const seat=insideBox(.52,.69,.12,dark,side*.48,.76,.88);seat.rotation.x=-.12;insideBox(.3,.23,.10,dark,side*.48,1.17,.95);insideBox(.07,.42,1.35,dark,side*W*.46,.76,.20);insideBox(.06,.025,1.2,mat('#763929',{emissive:'#d55624',emissiveIntensity:.7}),side*W*.45,.95,.13);}
  const steering=new THREE.Group();steering.position.set(-.40,1.02,-.37);steering.rotation.x=-.18;interior.add(steering);
  const wheelRing=new THREE.Mesh(new THREE.TorusGeometry(.205,.026,10,40),dark);steering.add(wheelRing);const hub=new THREE.Mesh(new THREE.BoxGeometry(.17,.10,.06),dark);steering.add(hub);for(const s of [-1,1]){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,.025),chrome);spoke.position.set(s*.13,-.025,0);spoke.rotation.z=s*.25;steering.add(spoke);}
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.36,.18),mat('#10222c',{emissive:'#173b43',emissiveIntensity:.8}));screen.position.set(.35,1.02,-.365);interior.add(screen);
  const instrument=new THREE.Mesh(new THREE.PlaneGeometry(.34,.16),mat('#0b151d',{emissive:'#1c323c',emissiveIntensity:.4}));instrument.position.set(-.40,1.07,-.58);interior.add(instrument);
  interior.traverse(o=>{o.userData.interior=true;});hood.userData.hood=true;
  g.userData={type,config,paint,brake,indicators,wheels,lights,front:white,steering,screen,instrument,interior};
  return g;
}
export function updateVehicle(model,state,dt){
  const data=model.userData,blink=state.blink && Math.floor(state.time/.45)%2===0;
  data.indicators.forEach((mat,i)=>{const on=blink&&(state.signal==='hazard'||state.signal===(i===0?'left':'right'));mat.emissiveIntensity=on?4:0;mat.color.set(on?'#ffb629':'#704118');});
  data.brake.emissiveIntensity=state.braking?3.5:state.headlights?.8:.2;
  data.front.emissiveIntensity=state.headlights?2.5:.25;
  data.lights.forEach(light=>{light.intensity=state.headlights?90:0;});
  for(const wheel of data.wheels)wheel.rotation.x+=state.speed*dt/.36;
  data.steering.rotation.z=-(state.steer||0)*2;
}

