import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// шум fBm
const rnd=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y,w){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),a=i%w,b=(i+1)%w;
 return (rnd(a,j)*(1-u)+rnd(b,j)*u)*(1-v)+(rnd(a,j+1)*(1-u)+rnd(b,j+1)*u)*v}
const fbm=(x,y)=>{let s=0,a=.5,k=8;for(let o=0;o<6;o++){s+=a*noise(x*k,y*k/2,k);a*=.5;k*=2}return s};
function paint(fn){const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),d=g.createImageData(W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)d.data.set(fn(x/W,y/H),(y*W+x)*4);g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const V='varying vec3 n,v;varying vec2 u;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-m.xyz;gl_Position=projectionMatrix*m;}';
const add=(frag,uniforms,side=THREE.FrontSide)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec3 n,v;varying vec2 u;uniform float time;'+frag,uniforms,side,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});

export function start(el){
 const intro=el.classList.contains('intro');
 const low=(navigator.deviceMemory||4)<=3||(navigator.hardwareConcurrency||4)<=4;
 const r=new THREE.WebGLRenderer({antialias:!low});
 r.setPixelRatio(Math.min(devicePixelRatio,low?1:2));r.toneMapping=THREE.ACESFilmicToneMapping;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#07051c');
 const cam=new THREE.PerspectiveCamera(40,1,.1,100);
 const pm=new THREE.PMREMGenerator(r),room=new RoomEnvironment(r);const env=pm.fromScene(room,.04).texture;pm.dispose();
 const time={value:0};
 const world=new THREE.Group();scene.add(world);
 // планета: материки, облака, огни городов
 const hgt=(x,y)=>fbm(x+(fbm(x+.21,y)-.5)*.22,y+(fbm(x,y+.43)-.5)*.3);const land=(x,y)=>hgt(x,y)>.52;
 const map=paint((x,y)=>{const h=hgt(x,y),d=fbm(x*6,y*6);if(h>.52){const e=(h-.52)*4+d*.5;return[45+e*75,45+e*55,105+e*60,255]}const c=Math.max(0,h-.44)*9;return[10+c*30,22+h*60+c*60,70+h*120+c*60,255]});
 const lights=paint((x,y)=>land(x,y)&&land(x+.002,y)&&fbm(x*9,y*9)>.66?[255,170,80,255]:[0,0,0,255]);
 const planet=new THREE.Mesh(new THREE.SphereGeometry(1.45,64,48),new THREE.MeshStandardMaterial({map,emissiveMap:lights,emissive:'#ffffff',emissiveIntensity:.7,roughness:.6,metalness:.1}));
 const cloud=new THREE.Mesh(new THREE.SphereGeometry(1.48,48,32),new THREE.MeshStandardMaterial({map:paint((x,y)=>[235,225,255,Math.max(0,hgt(x+.37,y*1.7+.11)*.7+fbm(x*5,y*9)*.3-.5)*800]),transparent:true,depthWrite:false}));
 const air=new THREE.Mesh(new THREE.SphereGeometry(1.75,48,32),add('void main(){float f=pow(abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(.45,.28,1.,f*1.1);}',{},THREE.BackSide));
 world.add(planet,cloud,air);
 // кольца с бегущим бликом
 const rings=new THREE.Group();rings.rotation.set(1.32,-.25,0);world.add(rings);
 const glow={value:1};
 [2,2.12,2.3].forEach((R,i)=>rings.add(new THREE.Mesh(new THREE.TorusGeometry(R,.012+(i===0)*.012,8,160),
  add(`uniform float glow;void main(){float s=pow(.5+.5*sin(u.x*6.283-time*1.6-${i}.),18.);gl_FragColor=vec4(vec3(.6,.35,1.)+s*1.5,(.45+s)*glow);}`,{time,glow}))));
 // космонавт
 const man=new THREE.Group();world.add(man);
 const suit=new THREE.MeshStandardMaterial({color:'#e9e6f7',roughness:.45,envMap:env,envMapIntensity:.5});
 const violet=new THREE.MeshStandardMaterial({color:'#6b3df5',roughness:.35,metalness:.3,envMap:env});
 const part=(geo,mat,x,y,z,rz=0,rx=0,parent=man)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,0,rz);parent.add(m);return m};
 const cap=(a,b)=>new THREE.CapsuleGeometry(a,b,6,16);
 part(new RoundedBoxGeometry(.46,.5,.34,4,.16),suit,0,0,0);
 part(new RoundedBoxGeometry(.34,.4,.18,3,.06),suit,0,.03,-.24);
 part(new THREE.SphereGeometry(.31,40,28),suit,0,.5,0);
 part(new THREE.SphereGeometry(.245,40,28),new THREE.MeshStandardMaterial({color:'#1a1150',metalness:1,roughness:.06,envMap:env,envMapIntensity:1.6}),0,.5,.14).scale.set(1,.88,.85);
 part(new THREE.TorusGeometry(.07,.022,8,24),violet,0,.02,.18);
 for(const s of [-1,1]){part(cap(.11,.24),suit,s*.15,-.3,.2,s*.15,-1.25);part(cap(.1,.2),suit,s*.22,-.52,.4,s*.1,-.25);part(new RoundedBoxGeometry(.19,.13,.26,2,.05),violet,s*.24,-.69,.45)}
 const arm=new THREE.Group();arm.position.set(.27,.13,0);man.add(arm);
 part(cap(.085,.32),suit,.14,.16,0,-.75,0,arm);part(new THREE.SphereGeometry(.1,20,16),suit,.3,.35,0,0,0,arm);
 part(cap(.085,.32),suit,-.34,-.08,.08,-.55,-.35);
 part(new RoundedBoxGeometry(.34,.36,.16,2,.03),violet,-.47,-.42,.22);
 part(new THREE.TorusGeometry(.09,.018,8,24,Math.PI),violet,-.47,-.24,.22);
 // коробка, подарок, корзина на стеклянных плитках
 const tiles=['box','gift','cart'].map(k=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineWidth=1.6;g.lineCap=g.lineJoin='round';g.scale(4,4);g.translate(4,4);
  g.stroke(new Path2D({box:'M12 3l9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9',gift:'M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7C5 7 7 0 12 7c5-7 7 0 0 0',cart:'M3 4h3l2 11h10l3-8H7M9 20h.1M17 20h.1'}[k]));
  const t=new THREE.Group();t.add(new THREE.Mesh(new RoundedBoxGeometry(.46,.46,.1,3,.09),new THREE.MeshStandardMaterial({color:'#7b52f0',transparent:true,opacity:.55,roughness:.1,metalness:.4,envMap:env})));
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));face.position.z=.06;t.add(face);scene.add(t);return t});
 // звёзды, туманность, облака
 const N=low?900:4000,pos=new Float32Array(N*3);for(let i=0;i<N;i++)pos.set([(Math.random()-.5)*30,(Math.random()-.5)*30,-3-Math.random()*12],i*3);
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const fade={value:1};
 scene.add(new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:{time,fade},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'uniform float time;varying float a;void main(){vec4 m=modelViewMatrix*vec4(position,1.);a=.55+.45*sin(time*2.+position.x*7.);gl_PointSize=60./-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float fade;varying float a;void main(){gl_FragColor=vec4(.8,.78,1.,smoothstep(.5,0.,length(gl_PointCoord-.5))*a*fade);}'})));
 const fog=(w,h,y,z,color,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),add(`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){vec2 p=u*5.+vec2(time*.04,0);float s=N(p)*.5+N(p*2.1)*.3+N(p*4.3)*.2;float e=smoothstep(.5,0.,length(u-.5));gl_FragColor=vec4(${color},smoothstep(.35,.85,s)*e*${k});}`,{time}));m.position.set(0,y,z);scene.add(m)};
 fog(22,22,1,-7,'.35,.15,.8','.8');fog(9,3.2,-3.2,1,'.45,.25,.95','1.1');
 const sun=new THREE.DirectionalLight('#ffe9d0',2.4);sun.position.set(-3,2,4);const rim=new THREE.DirectionalLight('#8a4dff',5);rim.position.set(4,2,-2);
 scene.add(sun,rim,new THREE.AmbientLight('#3b3080',1.2));
 let comp=null;
 if(!low){comp=new EffectComposer(r);comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),.75,.65,.72));comp.addPass(new OutputPass());comp.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:V,
  fragmentShader:'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.15);c=(c-.5)*1.05+.5;c*=vec3(1.02,.98,1.08)*(1.-.5*dot(u-.5,u-.5));gl_FragColor=vec4(c,1.);}'}))}
 // пыль вокруг планеты: вращение считает видеокарта
 const M=low?300:1800,dp=new Float32Array(M*3);for(let i=0;i<M;i++){const a=Math.random()*6.283,R=1.85+Math.random()*.8;dp.set([Math.cos(a)*R,Math.sin(a)*R,(Math.random()-.5)*.12],i*3)}
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
 rings.add(new THREE.Points(dg,new THREE.ShaderMaterial({uniforms:{time,glow},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'uniform float time;void main(){float a=time*.12,c=cos(a),s=sin(a);vec3 p=position;p.xy=mat2(c,s,-s,c)*p.xy;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=22./-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float glow;void main(){gl_FragColor=vec4(.75,.55,1.,smoothstep(.5,0.,length(gl_PointCoord-.5))*glow*.8);}'})));
 // объёмный луч света
 const beam=new THREE.Mesh(new THREE.PlaneGeometry(3,11),add('void main(){float w=.08+(1.-u.y)*.4;float a=smoothstep(w,0.,abs(u.x-.5))*smoothstep(0.,.3,u.y)*(.8+.2*sin(u.x*40.+time));gl_FragColor=vec4(.55,.38,1.,a*.3);}',{time}));
 beam.position.set(-1.2,1.4,-2.5);beam.rotation.z=-.7;scene.add(beam);
 let wide=1;
 const size=()=>{const w=el.clientWidth||1,h=el.clientHeight||1;r.setSize(w,h,false);comp?.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();wide=Math.max(1,.55/cam.aspect)};
 el.prepend(r.domElement);size();addEventListener('resize',size);
 if(intro){world.position.set(0,-.55,0);man.position.set(.05,2.1,.35)}else{world.position.set(1.05,.75,0);world.scale.setScalar(.85);man.position.set(-.35,2,.4);man.scale.setScalar(.8)}
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let t0=null;
 r.setAnimationLoop(ms=>{if(document.hidden)return;t0??=ms;
  const s=still?4:(ms-t0)/1000;time.value=s;
  const T=intro?s:4;
  fade.value=ease(T);cam.position.set(0,0,(9+(1-ease((T-.6)/1.6))*6)*wide);
  glow.value=ease((T-2)/.8);const k=ease((T-1.8)/1);arm.rotation.z=Math.sin(s*3)*.25;
  man.visible=k>0;man.scale.setScalar((intro?1:.8)*(.6+.4*k));man.rotation.set(0,Math.sin(s*.7)*.25,Math.sin(s*1.3)*.06);
  man.position.y=(intro?1.95:2)+Math.sin(s*1.8)*.05;
  planet.rotation.y=2+s*.09;cloud.rotation.y=s*.13;
  const pts=intro?[[-1.25,1.55],[1.3,1.45],[1.2,-1.9]]:[[-1.2,.1],[1.3,-.5],[.2,2.5]];
  tiles.forEach((t,i)=>{const p=s*.8+i*2.1;t.visible=k>0;t.scale.setScalar(k*(intro?1:.8));t.position.set(pts[i][0]+Math.cos(p)*.1,pts[i][1]+Math.sin(p)*.14,.5);t.rotation.set(Math.sin(p)*.15,Math.sin(p*.8)*.35,Math.sin(p*.6)*.12)});
  comp?comp.render():r.render(scene,cam)});
 el.classList.add('three');
 return()=>{r.setAnimationLoop(null);removeEventListener('resize',size);el.classList.remove('three');
  scene.traverse(o=>{o.geometry?.dispose();for(const k of ['map','emissiveMap'])o.material?.[k]?.dispose();o.material?.dispose()});env.dispose();room.dispose?.();comp?.dispose();r.dispose();r.forceContextLoss();r.domElement.remove()};
}
