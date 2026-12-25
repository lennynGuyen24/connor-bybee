import{E as e,S as t,a as n,b as r,c as i,d as a,f as o,g as s,h as c,i as l,l as u,m as d,n as f,o as p,p as m,r as h,s as g,t as _,u as v,v as y,w as b,y as x}from"./usePointer-Dv0nXXXv.js";import{a as S,i as C,l as w,n as T,o as E,r as D}from"./index-BndQ0en6.js";import{n as O,t as k}from"./loadImage-BEQG9AKj.js";var A=w(E(),1),j=`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 result;
uniform vec2 uSize;   // the canvas, in tile heights
uniform float uView;  // the screen's height, in tile heights
uniform vec2 uLoop;
${v}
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
}`,M=`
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
}`,N=.3;function P(e,t){let n=e.getBoundingClientRect(),r=parseFloat(getComputedStyle(e).fontSize)*N,i=n.left-r,a=n.top-r,o=n.width+2*r,s=n.height+2*r,c=document.createElement(`canvas`);c.width=Math.max(1,Math.round(o*t)),c.height=Math.max(1,Math.round(s*t));let l=c.getContext(`2d`);l.scale(c.width/o,c.height/s),l.fillStyle=`#fff`;let u=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(;u.nextNode();){let e=u.currentNode;if(!e.data.trim())continue;let t=document.createRange();t.selectNodeContents(e);let n=t.getBoundingClientRect(),{fontStyle:r,fontWeight:o,fontSize:s,fontFamily:c}=getComputedStyle(e.parentElement);l.font=`${r} ${o} ${s} ${c}`;let{fontBoundingBoxAscent:d}=l.measureText(e.data);l.fillText(e.data,n.left-i,n.top-a+d)}return{image:c,left:i,top:a,width:o,height:s}}var F=C(),I=38,L=.45,R=128,z=192,B=40,V=.16,H=.42,U=.5,W=S.map(e=>e.src);function G(){let r=l(),s=h(r),c=p(),f=p(),g=p(),_=p(),v=[1,1],y={...s.uniforms,uOrigin:{value:new b},uLoop:{value:new b},uCanvas:{value:new b(1,1)},uDpr:{value:1},uHeight:{value:c.texture},uField:{value:f.texture},uZoom:{value:1},uFrequency:{value:u.opening.frequency},uThreshold:{value:u.opening.threshold},uThickness:{value:u.opening.thickness},uGloss:{value:u.opening.gloss},uSwell:{value:g.texture},uScene:{value:_.texture},uName:{value:null},uNameBox:{value:new e(0,0,1,1)},uNameOn:{value:1},uView:{value:1},uFrames:{value:S.map(()=>new e(0,0,1,1))},uFrameUnit:{value:1},uReach:{value:1},uRise:{value:0},uTurn:{value:0},uDrain:{value:0},uThin:{value:0}},x=(e,t,r={})=>n(e,t,{...y,...r}),C={height:x(a,i),slope:x(a,o),swell:x(a,j),flood:x(a,M)},w=S.map(()=>x(d,m,{uImage:{value:null},uShown:{value:0},uTile:{value:new e(0,0,1,1)},uBox:{value:new e(0,0,1,1)},uOpacity:{value:u.opening.opacity},uClear:{value:0}})),T=new t().add(...w.map(r.quad)),{run:E}=r,D=e=>[Math.max(1,Math.round(v[0]*e)),Math.max(1,Math.round(v[1]*e))];return{uniforms:y,tiles:w,flow:s,setSize(e,t,n){v=[e,t],_.setSize(...n),g.setSize(...D(B)),s.setSize(e,t)},setFieldDetail(e){[c,f].forEach(t=>t.setSize(...D(e)))},draw(e,t,n){E(e,t,C.height,c),E(e,t,C.slope,f),n?(e.setRenderTarget(_),e.clear(),e.render(T,t),E(e,t,C.swell,g),E(e,t,C.flood,null)):(e.setRenderTarget(null),e.render(T,t))},dispose(){r.dispose(),s.dispose(),[c,f,g,_].forEach(e=>e.dispose()),y.uName.value?.dispose(),[...Object.values(C),...w].forEach(e=>e.dispose())}}}function K(t,n,r,i){let a=t.getBoundingClientRect(),o=t=>[...document.querySelectorAll(`${t} .artwork`)].map(t=>{let n=t.getBoundingClientRect(),r=t.querySelector(`.artwork__object`).getBoundingClientRect();return{tile:new e(n.left-a.left,n.top-a.top,n.width,n.height),box:new e((r.left+r.right)/2-n.left,(r.top+r.bottom)/2-n.top,r.width,r.height)}}),s={opening:o(`.opening__grid`),works:o(`.works__grid`)},c=e=>Math.max(1,...e.map(({tile:e})=>e.w)),l=c(s.opening),u=c(s.works),d=n.uniforms,f=Math.min(r.height,document.documentElement.clientHeight);d.uCanvas.value.set(r.width,r.height),d.uDpr.value=i,d.uView.value=f/l,d.uFrameUnit.value=u/l,s.works.forEach(({tile:e},t)=>{d.uFrames.value[t]?.set(e.x+e.z/2,e.y+e.w/2,e.z/2,e.w/2).divideScalar(l)});let p=s.works[0]?.tile,m=s.works.at(-1)?.tile;if(p&&m){let e=Math.max(p.x,r.width-m.x-m.z),t=Math.max(p.y-(r.height-f),r.height-m.y-m.w);d.uReach.value=Math.hypot(e,t)/u+1.5}return n.setSize(r.width/l,r.height/l,[Math.max(1,Math.round(r.width*i)),Math.max(1,Math.round(r.height*i))]),{unit:l,worksUnit:u,places:s}}function q(e,t,n){let r=e.uniforms,i=u[n],a=n===`works`?t.unit/t.worksUnit:1,o=t.places[n];o.forEach(({tile:t,box:n},r)=>{let a=e.tiles[r];a&&(a.uniforms.uTile.value.copy(t),a.uniforms.uBox.value.copy(n),a.uniforms.uOpacity.value=i.opacity,a.uniforms.uClear.value=0)});let s=o[Math.floor(o.length/2)]?.tile;s&&r.uOrigin.value.set(s.x+s.z/2,s.y+s.w/2).divideScalar(t.unit),r.uZoom.value=a,r.uFrequency.value=i.frequency*a,r.uThreshold.value=i.threshold,r.uThickness.value=i.thickness,r.uGloss.value=i.gloss,e.setFieldDetail(n===`works`?z:R)}function J(e,t,n,i){let a=document.querySelector(`.opening__name`);if(!a)return;let{image:o,left:s,top:c,width:l,height:u}=P(a,i),d=e.getBoundingClientRect(),f=new x(o);f.flipY=!1,f.generateMipmaps=!1,f.minFilter=r;let p=t.uniforms;p.uName.value?.dispose(),p.uName.value=f,p.uNameBox.value.set((s-d.left)/n.width,(c-d.top)/n.height,l/n.width,u/n.height)}var Y=(e,t,n)=>Math.min(1,Math.max(0,(n-e)/(t-e))),X=e=>e*e*(3-2*e);function Z({moving:e,onReady:t,onSlow:n,onMissing:r}){let i=y(e=>e.gl.domElement),a=y(e=>e.size),o=y(e=>e.viewport.dpr),c=y(e=>e.invalidate),l=A.useRef(null),u=A.useRef(null),d=A.useRef(`opening`),p=A.useRef(!1),m=_(e),h=f(n),v=A.useRef({time:0,drawn:!1}),b=A.useRef([]),x=A.useRef(r);return A.useEffect(()=>{x.current=r},[r]),A.useEffect(()=>{let e=G(),t=!0;b.current=W.map(()=>!1);let n=W.map((n,r)=>{let i=O(n,()=>{t&&(b.current[r]=!0,c())},()=>t&&x.current());return e.tiles[r].uniforms.uImage.value=i,i});return l.current=e,()=>{t=!1,l.current=null,n.forEach(e=>e.dispose()),e.dispose()}},[c]),A.useEffect(()=>{D.stale=!0,c()},[i,o,c,a]),s(({gl:n,camera:r},s)=>{let c=l.current;if(!c)return;let f=v.current,_=c.uniforms,{flood:y}=D,x=y<T.swap?`opening`:`works`,S=y>0&&y<1;(D.stale||!u.current)&&(u.current=K(i,c,a,o)),(D.stale||x!==d.current)&&q(c,u.current,x),S&&(D.stale||!p.current)&&J(i,c,a,o),D.stale=!1,d.current=x,p.current=S;let{unit:C,worksUnit:w}=u.current;if(_.uRise.value=X(Y(0,T.covered,y)),_.uTurn.value=X(Y(T.covered,T.swap+.05,y)),_.uDrain.value=Y(T.swap,T.drained,y),_.uThin.value=Y(T.thinning,T.cleared,y),_.uNameOn.value=+(x===`opening`),x===`works`){let e=y>=T.arrived?D.active:-1,t=1-Math.exp(-s/V);c.tiles.forEach(({uniforms:n},r)=>{let i=e<0||e===r?1:H;n.uClear.value+=(+(e===r)-n.uClear.value)*t,n.uOpacity.value+=(i-n.uOpacity.value)*t})}if(c.tiles.forEach(({uniforms:t},n)=>{b.current[n]&&(t.uShown.value=e?Math.min(1,t.uShown.value+Math.min(s,.05)/k):1)}),e){let e=Math.min(Math.max(s,.001),.034);f.time+=e;let t=m.current,a=i.getBoundingClientRect(),o=t.down&&t.y<a.bottom&&(y<.1||y>T.arrived);c.flow.follow(e,x===`works`?g.radius*w/C:g.radius,o?{x:(t.x-a.left)/C,y:(t.y-a.top)/C}:void 0),(y<.3||y>T.thinning)&&c.flow.advance(n,r)}let E=(f.time/I+L)*Math.PI*2;_.uLoop.value.set(Math.cos(E),Math.sin(E)),c.draw(n,r,S),f.drawn||t(),f.drawn=!0,e&&c.tiles.every(({uniforms:e})=>e.uShown.value===1)&&h(s)},1),null}function Q({moving:e,onReady:t,onTooSlow:n}){let r=A.useRef(null),[i,a]=A.useState(!1),[o,s]=A.useState(!0),l=A.useMemo(()=>Math.min(devicePixelRatio,matchMedia(`(pointer: coarse)`).matches?1.5:2),[]),[u,d]=A.useState(l);return A.useEffect(()=>{if(!r.current)return;let e=new IntersectionObserver(([e])=>s(e.isIntersecting));return e.observe(r.current),()=>e.disconnect()},[]),F.jsx(`div`,{className:i?`liquid liquid--ready`:`liquid`,ref:r,"aria-hidden":`true`,children:F.jsx(c,{flat:!0,linear:!0,dpr:u,frameloop:i&&!o?`never`:e?`always`:`demand`,gl:{antialias:!1,alpha:!0,depth:!1,stencil:!1,failIfMajorPerformanceCaveat:!0},children:F.jsx(Z,{moving:e,onReady:()=>{a(!0),t()},onSlow:e=>{u>U?d(Math.max(U,u*(e>.05?.5:.75))):e>.05&&n()},onMissing:n})})})}export{Q as default};