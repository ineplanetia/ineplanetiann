import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

// процедурная текстура планеты
function tex(a,b){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle=a;g.fillRect(0,0,512,256);g.fillStyle=b;
 for(let i=0;i<700;i++){g.globalAlpha=Math.random()*.35;g.beginPath();g.ellipse(Math.random()*512,Math.random()*256,Math.random()*28,Math.random()*9,0,0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const glowMat=(color,power)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,uniforms:{c:{value:new THREE.Color(color)},p:{value:power}},
 vertexShader:'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform vec3 c;uniform float p;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),p);gl_FragColor=vec4(c,f);}'});

export function start(el){
 const low=(navigator.deviceMemory||4)<=3||(navigator.hardwareConcurrency||4)<=4;
 const r=new THREE.WebGLRenderer({antialias:!low,powerPreference:'low-power'});
 r.setPixelRatio(Math.min(devicePixelRatio,low?1:1.5));r.toneMapping=THREE.ACESFilmicToneMapping;el.prepend(r.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#090b26');
 const cam=new THREE.PerspectiveCamera(45,1,.1,100);cam.position.z=7;
 const world=new THREE.Group();world.position.set(.6,.35,0);scene.add(world);
 const bump=tex('#777777','#ffffff');
 const planet=new THREE.Mesh(new THREE.SphereGeometry(1.35,low?32:64,low?24:48),new THREE.MeshStandardMaterial({map:tex('#2b4fd8','#38e0c8'),bumpMap:bump,bumpScale:2,roughness:.55,metalness:.25}));
 const ring=new THREE.Mesh(new THREE.TorusGeometry(2.15,.045,12,120),new THREE.MeshStandardMaterial({color:'#ffb547',emissive:'#ffb547',emissiveIntensity:.8,metalness:1,roughness:.3}));
 ring.rotation.set(1.25,-.3,0);
 const moon=new THREE.Mesh(new THREE.IcosahedronGeometry(.22,1),new THREE.MeshStandardMaterial({color:'#c9b8ff',roughness:.4,metalness:.6,flatShading:true}));
 world.add(planet,ring,moon,new THREE.Mesh(new THREE.SphereGeometry(1.75,32,24),glowMat('#6a5cff',3)));
 const sun=new THREE.DirectionalLight('#fff1dd',3);sun.position.set(-4,3,4);scene.add(sun,new THREE.AmbientLight('#4a55aa',.8));
 // объёмный луч (имитация конусом)
 const beam=new THREE.Mesh(new THREE.ConeGeometry(1.8,8,32,1,true),glowMat('#4b3fbf',4));beam.position.set(-2,1.5,-2);beam.rotation.z=-.9;scene.add(beam);
 // частицы, движение считает видеокарта
 const n=low?500:2500,pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=(Math.random()-.5)*14;
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const time={value:0};
 scene.add(new THREE.Points(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time},
  vertexShader:'uniform float time;void main(){vec3 p=position;p.y=mod(p.y+time*.25+7.,14.)-7.;p.x+=sin(time*.4+p.z)*.3;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=18./-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader:'void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.6,.8,1.,smoothstep(.5,0.,d));}'})));
 let comp=null;
 if(!low){comp=new EffectComposer(r);comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),.55,.5,.7));comp.addPass(new OutputPass());
  comp.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.15);c*=vec3(1.03,.99,1.07);c*=1.-.45*dot(u-.5,u-.5);gl_FragColor=vec4(c,1.);}'}))}
 const size=()=>{const w=el.clientWidth,h=el.clientHeight;r.setSize(w,h,false);comp?.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()};
 size();addEventListener('resize',size);
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 r.setAnimationLoop(ms=>{const s=still?0:ms/1000;time.value=s;planet.rotation.y=s*.15;moon.position.set(Math.cos(s*.6)*2.15,Math.sin(s*.6)*.65,Math.sin(s*.6)*2);comp?comp.render():r.render(scene,cam)});
 return()=>{r.setAnimationLoop(null);removeEventListener('resize',size);scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});bump.dispose();comp?.dispose();r.dispose();r.forceContextLoss();r.domElement.remove()};
}
