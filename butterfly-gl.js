import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const canvas=document.createElement('canvas');canvas.id='orangeButterflyGL';document.body.appendChild(canvas);
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const uniforms={uTime:{value:0},uRes:{value:new THREE.Vector2(1,1)}};
const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms,vertexShader:'void main(){gl_Position=vec4(position,1.);}',fragmentShader:`
precision highp float;uniform float uTime;uniform vec2 uRes;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float wing(vec2 p,float side,float flap){
 p.x*=side; float bend=sin(p.y*2.2-uTime*1.7)*.035;
 p.x+=bend; p.x/=max(.28,abs(cos(flap))); // 3D opening compression
 vec2 q=p-vec2(.34,.16); float upper=length(q/vec2(.38,.25))-1.;
 q=p-vec2(.28,-.20); float lower=length(q/vec2(.30,.22))-1.;
 float d=min(upper,lower);
 float veins=pow(abs(sin((p.x*18.+p.y*7.)+noise(p*5.)*2.)),18.);
 float membrane=noise(p*9.+uTime*.15)*.35+noise(p*28.)*.18;
 float body=smoothstep(.035,.0,abs(p.x))*smoothstep(.42,.1,abs(p.y));
 float alpha=smoothstep(.03,-.05,d)*(.48+membrane);
 return alpha+veins*smoothstep(.02,-.02,d)*.55+body;
}
void main(){
 vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
 vec2 p=uv-vec2(.58,.08); // right-side negative space on desktop
 float t=uTime; float flap=sin(t*2.15)*.72+sin(t*.73)*.18;
 float ghost=0.;
 for(int i=1;i<5;i++){float fi=float(i);ghost+=wing(p+vec2(fi*.018,-fi*.012),1.,flap-fi*.16)*.10;ghost+=wing(p+vec2(-fi*.018,-fi*.012),-1.,flap-fi*.16)*.10;}
 float a=wing(p,1.,flap)+wing(p,-1.,flap)+ghost;
 float disappear=smoothstep(.96,.995,sin(t*.37))*.72; a*=1.-disappear;
 vec3 primary=vec3(.988,.392,.133); vec3 glow=vec3(1.,.588,.361); vec3 hi=vec3(1.,.839,.737); vec3 shadow=vec3(.549,.169,.031);
 vec3 col=mix(shadow,primary,clamp(a,0.,1.)); col=mix(col,glow,pow(clamp(a,0.,1.),2.)); col=mix(col,hi,pow(clamp(a,0.,1.),5.)*.7);
 // orbit rings
 float ring=smoothstep(.006,.0,abs(length(p*vec2(1.,1.45))-.72))*.16+smoothstep(.005,.0,abs(length((p+vec2(.02,-.02))*vec2(1.35,1.))-.66))*.10;
 // tracking boxes
 vec2 bp=p-vec2(sin(t*.9)*.34,.18+cos(t*1.1)*.12); vec2 bd=abs(bp)-vec2(.17,.11); float box=smoothstep(.008,.0,abs(max(bd.x,bd.y)))*.55;
 vec2 bp2=p-vec2(-sin(t*.7)*.30,-.22); vec2 bd2=abs(bp2)-vec2(.13,.09); box+=smoothstep(.007,.0,abs(max(bd2.x,bd2.y)))*.35;
 float grain=(hash(gl_FragCoord.xy+t)-.5)*.025;
 float fog=smoothstep(-.2,-1.1,uv.y)*.16;
 col+=primary*fog+vec3(ring+box)+grain;
 float alpha=clamp(a+ring+box+fog,0.,.92);
 gl_FragColor=vec4(col,alpha);
}`});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);uniforms.uRes.value.set(w*renderer.getPixelRatio(),h*renderer.getPixelRatio());canvas.style.display=w<1024?'none':'block';}
addEventListener('resize',resize);resize();
const clock=new THREE.Clock();(function loop(){requestAnimationFrame(loop);if(innerWidth<1024||document.hidden)return;uniforms.uTime.value=clock.getElapsedTime();renderer.render(scene,camera);})();
