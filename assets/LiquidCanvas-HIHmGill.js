import{E as e,O as t,S as n,_ as r,a as i,b as a,c as o,d as s,f as c,g as l,h as u,i as d,l as f,m as p,n as m,o as h,p as g,r as _,s as v,t as y,u as b,v as x,w as S,x as C}from"./usePointer-C2M_wO23.js";import{a as w,i as T,l as E,n as D,o as O,r as k}from"./index-VWVhp0IQ.js";import{n as A,t as j}from"./loadImage-Bgunn5PB.js";var M=E(O(),1),N=`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 result;
uniform vec2 uSize;   // the canvas, in tile heights
uniform float uView;  // the screen's height, in tile heights
uniform vec2 uLoop;
${c}
void main() {
  const float FREQUENCY = 3.2; // scale 104
  vec2 p = (vUv * uSize - vec2(uSize.x * 0.5, uSize.y - uView * 0.5)) / uView;
  vec2 loopA = uLoop;
  vec2 loopB = vec2(-uLoop.y, uLoop.x);
  vec2 warp = vec2(
    noise4(vec4(p * FREQUENCY * 0.58 + vec2(5.3, 1.7), loopB * 0.72)),
    noise4(vec4(p * FREQUENCY * 0.58 + vec2(-2.1, 8.4), loopA * 0.72))
  );
  vec2 warped = p + (warp - 0.5) * 0.52;
  float broad = noise4(vec4(warped * FREQUENCY, loopA * 0.88));
  float fine = noise4(vec4(warped * FREQUENCY * 1.92 + 11.0, loopB * 1.18));
  result = vec4(mix(broad, fine, 0.045), 0.0, 0.0, 1.0);
}`,P=`
precision highp float;
in vec2 vUv;
out vec4 color;
uniform sampler2D uScene; // the nine tiles
uniform sampler2D uName;  // the designer's name
uniform sampler2D uSwell;
uniform sampler2D uField; // the liquid inside the tiles
uniform vec4 uNameBox;    // left, top, width and height, as shares of the canvas
uniform float uNameOn;
uniform vec2 uSize;
uniform float uView;
uniform vec4 uFrames[9];  // the frames: centre and half size, in tile heights
uniform float uFrameUnit; // height of one frame, in tile heights
uniform float uReach;     // how far the liquid starts from the frames, in frame heights
uniform float uRise;      // 0 to 1 while the liquid covers the screen
uniform float uTurn;      // 0 to 1 from covering to drawing back
uniform float uDrain;     // 0 to 1 while it draws back
uniform float uThin;      // 0 to 1 while the black clears inside the frames

/** Distance to the nine frames. Neighbours pull on each other until the liquid lets go. */
float frames(vec2 at) {
  float left = 1.0 - uDrain;
  float pull = max(0.85 * left, 0.001);
  vec2 half_ = uFrames[0].zw / uFrameUnit;
  float round_ = 0.98 * min(half_.x, half_.y) * (1.0 - smoothstep(0.86, 1.0, uDrain));
  float d = 1e3;
  for (int i = 0; i < 9; i++) {
    vec2 q = abs(at - uFrames[i].xy) / uFrameUnit - uFrames[i].zw / uFrameUnit + round_;
    float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round_;
    float h = max(pull - abs(d - box), 0.0) / pull;
    d = min(d, box) - h * h * pull * 0.25;
  }
  return d;
}
/** Height of the liquid. Above zero there is liquid. */
float heightAt(vec2 uv) {
  float swell = textureLod(uSwell, uv, 0.0).x - 0.5;
  vec2 at = uv * uSize;
  float down = 1.0 - (uSize.y - at.y) / uView;
  float rising = swell * 0.9 + mix(-1.0, 1.0, uRise) + (down - 0.5) * 0.9;
  float left = 1.0 - uDrain;
  // It tightens into nine separate drops, a little smaller than the frames, then relaxes to fill them.
  float tight = 0.17 * smoothstep(0.45, 0.8, uDrain) * (1.0 - smoothstep(0.84, 1.0, uDrain));
  float draining = uReach * pow(left, 2.1) - tight - frames(at) + swell * max(2.6 * left * min(1.0, left * 2.5), 0.75 * (1.0 - smoothstep(0.8, 1.0, uDrain)));
  return mix(rising, draining, uTurn);
}
vec4 under(vec2 uv) {
  vec4 scene = textureLod(uScene, vec2(uv.x, 1.0 - uv.y), 0.0);
  vec2 inName = (uv - uNameBox.xy) / uNameBox.zw;
  vec2 inside = step(abs(inName - 0.5), vec2(0.5));
  float name = textureLod(uName, inName, 0.0).a * inside.x * inside.y * uNameOn;
  return mix(scene, vec4(1.0), name);
}
void main() {
  // The page's zero is at the top, the canvas's at the bottom.
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float h = heightAt(uv);
  float blur = max(fwidth(h), 1e-5);
  float wet = smoothstep(-0.5 * blur, 0.5 * blur, h);

  vec2 px = 1.0 / vec2(textureSize(uSwell, 0));
  vec2 swell = vec2(
    textureLod(uSwell, uv + vec2(px.x, 0.0), 0.0).x - textureLod(uSwell, uv - vec2(px.x, 0.0), 0.0).x,
    textureLod(uSwell, uv + vec2(0.0, px.y), 0.0).x - textureLod(uSwell, uv - vec2(0.0, px.y), 0.0).x
  ) / (2.0 * px * uSize) * uView;
  vec2 e = 0.012 / uSize;
  vec2 lean = vec2(heightAt(uv + vec2(e.x, 0.0)) - h, heightAt(uv + vec2(0.0, e.y)) - h) / 0.012;
  lean /= max(length(lean), 1.0);

  // A rounded shoulder where the liquid ends, flat again further in.
  float shoulder = exp(-max(h, 0.0) / 0.09);
  vec2 slope = swell * 0.42 + lean * shoulder * 1.5;
  vec4 seen = under(clamp(uv + slope * shoulder * 0.05 / uSize, 0.0, 1.0));

  // Thin liquid lets some of the page through, as the 61 percent layer in Figma does.
  float depth = mix(0.61, 1.0, smoothstep(0.0, 0.5, h));
  depth = max(depth, smoothstep(0.65, 1.0, uRise));
  // The black leaves the gaps between the blobs first, then the blobs themselves.
  float level = mix(-0.75, 0.75, uThin);
  float ink = smoothstep(level - 0.09, level + 0.09, textureLod(uField, uv, 0.0).x);
  depth *= mix(1.0, ink, step(0.0001, uThin));

  vec3 normal = normalize(vec3(-slope * 0.62, 1.0));
  float strip = pow(max(dot(normal, normalize(vec3(-0.55, -0.75, 0.5))), 0.0), 7.0);
  float point = pow(max(dot(normal, normalize(vec3(0.62, -0.35, 0.6))), 0.0), 26.0);
  vec3 light = vec3(0.80, 0.83, 0.85) * (strip * 0.8 + point * 0.3) * depth;

  vec4 liquid = vec4(seen.rgb * (1.0 - depth) + light, seen.a * (1.0 - depth) + depth);
  color = mix(under(uv), liquid, wet);
  color.rgb = min(color.rgb, color.a);
}`,F=`
precision highp float;
in vec2 vUv;
out vec4 color;
uniform sampler2D uFrame;
void main() {
  color = textureLod(uFrame, vUv, 0.0);
}`,I=.3;function L(e,t){let n=e.getBoundingClientRect(),r=parseFloat(getComputedStyle(e).fontSize)*I,i=n.left-r,a=n.top-r,o=n.width+2*r,s=n.height+2*r,c=document.createElement(`canvas`);c.width=Math.max(1,Math.round(o*t)),c.height=Math.max(1,Math.round(s*t));let l=c.getContext(`2d`);l.scale(c.width/o,c.height/s),l.fillStyle=`#fff`;let u=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(;u.nextNode();){let e=u.currentNode;if(!e.data.trim())continue;let t=document.createRange();t.selectNodeContents(e);let n=t.getBoundingClientRect(),{fontStyle:r,fontWeight:o,fontSize:s,fontFamily:c}=getComputedStyle(e.parentElement);l.font=`${r} ${o} ${s} ${c}`;let{fontBoundingBoxAscent:d}=l.measureText(e.data);l.fillText(e.data,n.left-i,n.top-a+d)}return{image:c,left:i,top:a,width:o,height:s}}var R=T(),z=38,B=.45,V=128,H=1.25,U=320,W=40,G=.16,K=.42,q=[1,.75,.5],J=w.map(e=>e.src);function Y(){let n=h(),r=i(n),a=o(),c=o(),d=o(),f=o(),m=o(),_=[1,1],y={...r.uniforms,uOrigin:{value:new e},uLoop:{value:new e},uCanvas:{value:new e(1,1)},uDpr:{value:1},uHeight:{value:a.texture},uField:{value:c.texture},uZoom:{value:1},uFrequency:{value:s.opening.frequency},uThreshold:{value:s.opening.threshold},uThickness:{value:s.opening.thickness},uGloss:{value:s.opening.gloss},uSwell:{value:d.texture},uScene:{value:f.texture},uFrame:{value:m.texture},uName:{value:null},uNameBox:{value:new t(0,0,1,1)},uNameOn:{value:1},uView:{value:1},uFrames:{value:w.map(()=>new t(0,0,1,1))},uFrameUnit:{value:1},uReach:{value:1},uRise:{value:0},uTurn:{value:0},uDrain:{value:0},uThin:{value:0}},x=(e,t,n={})=>v(e,t,{...y,...n}),C={height:x(g,b),slope:x(g,p),swell:x(g,N),flood:x(g,P),enlarge:x(g,F)},T=w.map(()=>x(l,u,{uImage:{value:null},uShown:{value:0},uTile:{value:new t(0,0,1,1)},uBox:{value:new t(0,0,1,1)},uOpacity:{value:s.opening.opacity},uClear:{value:0}})),E=new S().add(...T.map(n.quad)),{run:D}=n,O=[1,1],k=1,A=(e,t,r)=>{let i=new S().add(...r.map(n.quad));return e.compileAsync(i,t)},j=e=>[Math.max(1,Math.round(_[0]*e)),Math.max(1,Math.round(_[1]*e))];return{uniforms:y,tiles:T,flow:r,prepareFirst:(e,t)=>A(e,t,[C.height,C.slope,T[0],...r.shaders]),prepareFlood:(e,t)=>A(e,t,[C.swell,C.flood,C.enlarge]),setFloodScale(e){k=e;let[t,n]=O.map(t=>Math.max(1,Math.round(t*e)));f.setSize(t,n),m.setSize(e<1?t:1,e<1?n:1)},setSize(e,t,n){_=[e,t],O=n,this.setFloodScale(k),d.setSize(...j(W)),r.setSize(e,t)},setFieldDetail(e){[a,c].forEach(t=>t.setSize(...j(e)))},draw(e,t,n){D(e,t,C.height,a),D(e,t,C.slope,c),n?(e.setRenderTarget(f),e.clear(),e.render(E,t),D(e,t,C.swell,d),D(e,t,C.flood,k<1?m:null),k<1&&D(e,t,C.enlarge,null)):(e.setRenderTarget(null),e.render(E,t))},dispose(){n.dispose(),r.dispose(),[a,c,d,f,m].forEach(e=>e.dispose()),y.uName.value?.dispose(),[...Object.values(C),...T].forEach(e=>e.dispose())}}}function X(e,n,r,i){let a=e.getBoundingClientRect(),o=e=>[...document.querySelectorAll(`${e} .artwork`)].map(e=>{let n=e.getBoundingClientRect(),r=e.querySelector(`.artwork__object`).getBoundingClientRect();return{tile:new t(n.left-a.left,n.top-a.top,n.width,n.height),box:new t((r.left+r.right)/2-n.left,(r.top+r.bottom)/2-n.top,r.width,r.height)}}),s={opening:o(`.opening__grid`),works:o(`.works__grid`)},c=e=>Math.max(1,...e.map(({tile:e})=>e.w)),l=c(s.opening),u=c(s.works),d=n.uniforms,f=Math.min(r.height,document.documentElement.clientHeight);d.uCanvas.value.set(r.width,r.height),d.uDpr.value=i,d.uView.value=f/l,d.uFrameUnit.value=u/l,s.works.forEach(({tile:e},t)=>{d.uFrames.value[t]?.set(e.x+e.z/2,e.y+e.w/2,e.z/2,e.w/2).divideScalar(l)});let p=s.works[0]?.tile,m=s.works.at(-1)?.tile;if(p&&m){let e=Math.max(p.x,r.width-m.x-m.z),t=Math.max(p.y-(r.height-f),r.height-m.y-m.w);d.uReach.value=Math.hypot(e,t)/u+1.5}return n.setSize(r.width/l,r.height/l,[Math.max(1,Math.round(r.width*i)),Math.max(1,Math.round(r.height*i))]),{unit:l,worksUnit:u,places:s}}function Z(e,t,n,r){let i=e.uniforms,a=s[n],o=n===`works`?t.unit/t.worksUnit:1,c=t.places[n];c.forEach(({tile:t,box:n},r)=>{let i=e.tiles[r];i&&(i.uniforms.uTile.value.copy(t),i.uniforms.uBox.value.copy(n),i.uniforms.uOpacity.value=a.opacity,i.uniforms.uClear.value=0)});let l=c[Math.floor(c.length/2)]?.tile;l&&i.uOrigin.value.set(l.x+l.z/2,l.y+l.w/2).divideScalar(t.unit),i.uZoom.value=o,i.uFrequency.value=a.frequency*o,i.uThreshold.value=a.threshold,i.uThickness.value=a.thickness,i.uGloss.value=a.gloss,e.setFieldDetail(n===`works`?Math.min(U,t.unit*r/H):V)}function ee(e,t,r,i){let a=document.querySelector(`.opening__name`);if(!a)return;let{image:o,left:s,top:c,width:l,height:u}=L(a,i),d=e.getBoundingClientRect(),f=new C(o);f.flipY=!1,f.generateMipmaps=!1,f.minFilter=n;let p=t.uniforms;p.uName.value?.dispose(),p.uName.value=f,p.uNameBox.value.set((s-d.left)/r.width,(c-d.top)/r.height,l/r.width,u/r.height)}var Q=(e,t,n)=>Math.min(1,Math.max(0,(n-e)/(t-e))),$=e=>e*e*(3-2*e);function te({moving:e,halfRate:t,onReady:n,onSlow:r,onMissing:i}){let o=a(e=>e.gl.domElement),s=a(e=>e.size),c=a(e=>e.viewport.dpr),l=a(e=>e.invalidate),u=a(e=>e.gl),p=a(e=>e.camera),h=M.useRef(null),g=M.useRef(null),_=M.useRef(`opening`),v=M.useRef(!1),b=y(e),S=m(r),C=M.useRef(0),w=m(()=>{C.current!==q.length-1&&(C.current+=1,h.current?.setFloodScale(q[C.current]))}),T=d(t),E=M.useRef(!1),O=M.useRef({time:0,drawn:!1}),N=M.useRef([]),P=M.useRef(i);return M.useEffect(()=>{P.current=i},[i]),M.useEffect(()=>{let e=Y(),t=!0;N.current=J.map(()=>!1);let n=J.map((n,r)=>{let i=A(n,()=>{t&&(N.current[r]=!0,l())},()=>t&&P.current());return e.tiles[r].uniforms.uImage.value=i,i});return e.setFloodScale(q[C.current]),h.current=e,E.current=!1,e.prepareFirst(u,p).then(()=>{t&&(E.current=!0,l(),e.prepareFlood(u,p))}),()=>{t=!1,h.current=null,n.forEach(e=>e.dispose()),e.dispose()}},[p,u,l]),M.useEffect(()=>{k.stale=!0,l()},[o,c,l,s]),x((t,r)=>{let i=h.current;if(!i||!E.current)return;let a=k.flood>0&&k.flood<1;e&&i.tiles.every(({uniforms:e})=>e.uShown.value===1)&&(a?w(r):S(r));let l=T(r,!e||a||k.stale);if(l===0&&e)return;let d=O.current,m=i.uniforms,{flood:y}=k,x=y<D.swap?`opening`:`works`;(k.stale||!g.current)&&(g.current=X(o,i,s,c)),(k.stale||x!==_.current)&&Z(i,g.current,x,c),a&&(k.stale||!v.current)&&ee(o,i,s,c),k.stale=!1,_.current=x,v.current=a;let{unit:A,worksUnit:M}=g.current;if(m.uDpr.value=a?c*q[C.current]:c,m.uRise.value=$(Q(0,D.covered,y)),m.uTurn.value=$(Q(D.covered,D.swap+.05,y)),m.uDrain.value=Q(D.swap,D.drained,y),m.uThin.value=Q(D.thinning,D.cleared,y),m.uNameOn.value=+(x===`opening`),x===`works`){let e=y>=D.arrived?k.active:-1,t=1-Math.exp(-l/G);i.tiles.forEach(({uniforms:n},r)=>{let i=e<0||e===r?1:K;n.uClear.value+=(+(e===r)-n.uClear.value)*t,n.uOpacity.value+=(i-n.uOpacity.value)*t})}if(i.tiles.forEach(({uniforms:t},n)=>{N.current[n]&&(t.uShown.value=e?Math.min(1,t.uShown.value+Math.min(l,.05)/j):1)}),e){let e=Math.min(Math.max(l,.001),.034);d.time+=e;let t=b.current,n=o.getBoundingClientRect(),r=t.down&&t.y<n.bottom&&(y<.1||y>D.arrived);i.flow.follow(e,x===`works`?f.radius*M/A:f.radius,r?{x:(t.x-n.left)/A,y:(t.y-n.top)/A}:void 0),(y<.3||y>D.thinning)&&i.flow.advance(u,p)}let P=(d.time/z+B)*Math.PI*2;m.uLoop.value.set(Math.cos(P),Math.sin(P)),i.draw(u,p,a),d.drawn||n(),d.drawn=!0},1),null}function ne({moving:e,onReady:t,onTooSlow:n}){let i=M.useRef(null),[a,o]=M.useState(!1),[s,c]=M.useState(!0),{dpr:l,halfRate:u,slowDown:d}=_(n);return M.useEffect(()=>{if(!i.current)return;let e=new IntersectionObserver(([e])=>c(e.isIntersecting));return e.observe(i.current),()=>e.disconnect()},[]),R.jsx(`div`,{className:a?`liquid liquid--ready`:`liquid`,ref:i,"aria-hidden":`true`,children:R.jsx(r,{flat:!0,linear:!0,dpr:l,frameloop:a&&!s?`never`:e?`always`:`demand`,gl:{antialias:!1,alpha:!0,depth:!1,stencil:!1,failIfMajorPerformanceCaveat:!0},children:R.jsx(te,{moving:e,halfRate:u,onReady:()=>{o(!0),t()},onSlow:d,onMissing:n})})})}export{ne as default};