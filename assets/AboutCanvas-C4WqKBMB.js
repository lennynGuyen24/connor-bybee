import{C as e,D as t,E as n,O as r,T as i,_ as a,b as o,c as s,f as c,i as l,n as u,o as d,p as f,r as p,s as m,t as h,v as g,y as _}from"./usePointer-C2M_wO23.js";import{i as v,l as y,o as b}from"./index-VWVhp0IQ.js";import{t as x}from"./aboutStage-DH1v4T6R.js";var S=y(b(),1),C=`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 result;
uniform vec2 uCanvas;
uniform float uView;      // the screen's height
uniform vec4 uRects[5];   // blue bag, portrait, green bag, left liquid, right liquid
uniform float uArrived[5];
uniform vec2 uLoop;
uniform float uColumn;    // width of the column each drip runs in
${c}
float liquid(vec2 p, float frequency, float detail) {
  vec2 loopA = uLoop;
  vec2 loopB = vec2(-uLoop.y, uLoop.x);
  vec2 warp = vec2(
    noise4(vec4(p * frequency * 0.58 + vec2(5.3, 1.7), loopB * 0.72)),
    noise4(vec4(p * frequency * 0.58 + vec2(-2.1, 8.4), loopA * 0.72))
  );
  vec2 warped = p + (warp - 0.5) * 0.52;
  float broad = noise4(vec4(warped * frequency, loopA * 0.88));
  float fine = noise4(vec4(warped * frequency * 1.92 + 11.0, loopB * 1.18));
  return mix(broad, fine, detail);
}
float hash(float n) {
  return fract(sin(n * 127.1 + 11.7) * 43758.5453);
}
vec2 oil = vec2(1e4, 0.0);
/** Runs into the oil that is already there, the way two drops do. */
void add(float d, float thick, float soft) {
  float h = max(soft - abs(oil.x - d), 0.0) / soft;
  oil.x = min(oil.x, d) - h * h * soft * 0.25;
  float g = max(soft - abs(oil.y - thick), 0.0) / soft;
  oil.y = max(oil.y, thick) + g * g * soft * 0.25 * smoothstep(0.0, soft * 0.6, oil.y + thick);
}
/** A thread from a down to b that ends in a heavier drop. */
void thread(vec2 p, float x, float a, float b, float neck, float drop) {
  x += sin(p.y * 0.011 + x) * neck * 0.5;
  float along = clamp((p.y - a) / max(b - a, 1.0), 0.0, 1.0);
  float r = mix(neck * 1.5, neck, smoothstep(0.0, 0.35, along));
  float away = length(vec2(p.x - x, p.y - clamp(p.y, a, max(a, b))));
  if (neck > 0.5) add(away - r, sqrt(max(r * r - away * away, 0.0)), uColumn * 0.3);
  // The drop is taller than it is wide while it hangs.
  vec2 q = (p - vec2(x, b)) * vec2(1.0, p.y < b ? 0.62 : 1.0);
  away = length(q);
  if (drop > 0.5) add(away - drop, sqrt(max(drop * drop - away * away, 0.0)), uColumn * 0.3);
}
void sheet(float d) {
  float r = uColumn * 0.45;
  float depth = r - clamp(-d, 0.0, r);
  add(d, sqrt(max(r * r - depth * depth, 0.0)), uColumn * 0.4);
}
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uCanvas;
  float swell = liquid((p - 0.5 * uCanvas) / uView, 3.2, 0.045);
  float blobs = 0.0;
  for (int i = 3; i < 5; i++) {
    vec4 r = uRects[i];
    // One pixel over the edge, so the slope can be read right up to it.
    if (any(lessThan(p, r.xy - 3.0)) || any(greaterThan(p, r.xy + r.zw + 3.0))) continue;
    // Scale 111 and 106, detail 14.
    blobs = liquid((p - r.xy - 0.5 * r.zw) / r.w, i == 3 ? 3.0 : 3.1415, 0.063);
  }

  float column = floor(p.x / uColumn);
  float wave = (swell - 0.5) * uView;
  for (int i = 0; i < 5; i++) {
    float e = uArrived[i];
    vec4 r = uRects[i];
    if (e <= 0.0 || e >= 1.0) continue;
    if (p.x < r.x - uColumn || p.x > r.x + r.z + uColumn || p.y < r.y - uColumn) continue;
    float foot = r.y + r.w;
    // The film that still covers the picture runs down off it, faster in some columns than others.
    float film = r.y + r.w * (1.45 * smoothstep(0.0, 0.85, e) - 0.2);
    bool inside = p.x > r.x - 1.0 && p.x < r.x + r.z + 1.0 && p.y < foot + 1.5;
    if (i < 3 && inside) sheet(film + wave * 0.42 * min(2.0 * r.w / uView, 1.0) - p.y);
    // Drips come out from under the picture, so nothing of them shows beside it.
    if (!inside && p.y < foot) continue;
    if (i > 2 && inside) continue;
    float hang = smoothstep(0.0, 0.3, e);
    float letGo = smoothstep(0.5, 0.88, e);
    for (float j = -1.0; j <= 1.0; j++) {
      float id = column + j;
      float seed = id + float(i) * 13.0;
      float a = hash(seed), b = hash(seed + 31.0), c = hash(seed + 67.0);
      float x = (id + 0.5 + (b - 0.5) * 0.9) * uColumn;
      if (c < 0.36 || x < r.x + uColumn * 0.2 || x > r.x + r.z - uColumn * 0.2) continue;
      float size = uColumn * mix(0.07, 0.22, a * b + 0.3 * c);
      float fall = uView * (mix(0.03, 0.36, a * a) * hang * (0.4 + e) + letGo * letGo * mix(0.3, 0.9, c));
      float thin = 1.0 - letGo;
      // Streaks run down the picture ahead of the film, then on below it.
      float lead = film + r.w * mix(-0.05, 0.1, a);
      float top = i < 3 && lead < foot + size ? min(lead, foot) : foot - 2.0 * size + fall * 0.6 * letGo;
      thread(p, x, top, foot + fall * mix(1.0, 0.75, letGo), size * thin, 0.0);
      thread(p, x, foot + fall, foot + fall, 0.0, size * 1.5 * (1.0 - 0.4 * letGo) * hang * (1.0 - smoothstep(0.9, 1.0, e)));
    }
  }
  result = vec4(oil, blobs, swell);
}`,w=`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 color;
uniform vec2 uCanvas;
uniform float uView;
uniform float uDpr;
uniform sampler2D uField;
uniform vec4 uRects[5];
uniform sampler2D uBlue, uGreen;
uniform vec2 uCrop[2];    // each photograph's shape, width over height, and its focus
uniform vec3 uTouches[48]; // where the cursor has been, 24 for each bag: place and radius

float hashPixel(uvec2 p) {
  uint h = (p.x * 0x8da6b343u) ^ (p.y * 0xd8163841u);
  h = (h ^ (h >> 16u)) * 0x7feb352du;
  h = (h ^ (h >> 15u)) * 0x846ca68bu;
  h = h ^ (h >> 16u);
  return float(h) * (1.0 / 4294967295.0);
}
vec4 fieldAt(vec2 at) {
  return textureLod(uField, vec2(at.x, uCanvas.y - at.y) / uCanvas, 0.0);
}
float cover(vec2 at, vec4 r) {
  vec2 q = clamp((min(at - r.xy, r.xy + r.zw - at)) * uDpr + 0.5, 0.0, 1.0);
  return q.x * q.y;
}
void main() {
  vec2 at = vec2(vUv.x, 1.0 - vUv.y) * uCanvas;
  vec4 field = fieldAt(at);
  color = vec4(0.0);

  // The two dark sheets with thin moving lines of light. The bags lie on them and let 52 percent
  // through, so there the light is added to the photograph instead of covering it.
  float bag = max(cover(at, uRects[0]), cover(at, uRects[2]));
  for (int i = 3; i < 5; i++) {
    vec4 r = uRects[i];
    float on = cover(at, r);
    if (on <= 0.0) continue;
    float e = max(0.008 * r.w, 1.0);
    vec2 slope = vec2(
      fieldAt(at + vec2(e, 0.0)).z - fieldAt(at - vec2(e, 0.0)).z,
      fieldAt(at + vec2(0.0, e)).z - fieldAt(at - vec2(0.0, e)).z
    );
    float rim = exp(-abs(field.z - 0.55) / 0.002);
    float highlight = pow(max(dot(normalize(slope + 1e-6), normalize(vec2(0.7, 1.0))), 0.0), 7.0);
    float base = i == 3 ? 0.0235 : 0.0157;
    float light = mix(base, 1.0, rim * highlight * 0.34) * (1.0 - rim * (1.0 - highlight) * 0.12);
    light += (hashPixel(uvec2(at)) - 0.5) * 0.018;
    color = vec4(vec3(max(light, 0.0) * mix(1.0, 0.52, bag)), 1.0 - bag) * on;
  }

  // The bags in colour, where the cursor has been.
  for (int i = 0; i < 2; i++) {
    vec4 r = uRects[i * 2];
    float on = cover(at, r);
    if (on <= 0.0) continue;
    float d = 1e4;
    for (int j = 0; j < 24; j++) {
      vec3 t = uTouches[i * 24 + j];
      if (t.z <= 0.0) continue;
      float next = length(at - t.xy) - t.z;
      float soft = 0.16 * r.w;
      float h = max(soft - abs(d - next), 0.0) / soft;
      d = min(d, next) - h * h * soft * 0.25;
    }
    if (d > 1e3) continue;
    d += (field.w - 0.5) * r.w * 0.55;
    float open = 1.0 - smoothstep(-0.05 * r.w, 0.012 * r.w, d);
    if (open <= 0.0) continue;
    // The same crop as object-fit: cover in the CSS.
    vec2 q = (at - r.xy) / r.zw;
    float shape = (r.z / r.w) / uCrop[i].x;
    vec2 part = shape > 1.0 ? vec2(1.0, 1.0 / shape) : vec2(shape, 1.0);
    q = q * part + (1.0 - part) * vec2(0.5, uCrop[i].y);
    vec3 photo = i == 0 ? texture(uBlue, q).rgb : texture(uGreen, q).rgb;
    color = mix(color, vec4(photo * 0.79, 1.0), open * on);
  }

  // The oil over everything.
  float wet = clamp(0.5 - field.x * uDpr * 0.7, 0.0, 1.0);
  if (wet > 0.0) {
    // The film on a picture ends at the picture's edge, so its slope is read on that side only.
    vec2 low = vec2(0.0), high = uCanvas;
    for (int i = 0; i < 5; i++) {
      // The edge of the liquid behind a bag doesn't show in the film on the bag.
      if (i > 2 && bag > 0.0) break;
      vec4 r = uRects[i];
      vec2 foot = r.xy + r.zw;
      if (at.x < r.x || at.x > foot.x || at.y < r.y) continue;
      if (at.y < foot.y) {
        low = max(low, r.xy + 1.2);
        high = min(high, foot - 1.2);
      } else if (at.y < foot.y + 6.0) low.y = max(low.y, foot.y + 2.7);
    }
    high = max(high, low + 0.5);
    const float e = 2.2;
    vec2 one = clamp(at - e, low, high), two = clamp(at + e, low, high);
    vec2 gap = max(two - one, 0.5);
    vec2 here = clamp(at, low, high);
    vec4 right = (fieldAt(vec2(two.x, here.y)) - fieldAt(vec2(one.x, here.y))) / gap.x;
    vec4 down = (fieldAt(vec2(here.x, two.y)) - fieldAt(vec2(here.x, one.y))) / gap.y;
    vec2 slope = vec2(right.y, down.y);
    slope = slope * min(1.0, 1.7 / max(length(slope), 1e-4)) + vec2(right.w, down.w) * uView * 0.42;
    vec3 normal = normalize(vec3(-slope, 1.0));
    float strip = pow(max(dot(normal, normalize(vec3(-0.55, -0.75, 0.5))), 0.0), 7.0);
    float point = pow(max(dot(normal, normalize(vec3(0.62, -0.35, 0.6))), 0.0), 26.0);
    vec3 light = vec3(0.80, 0.83, 0.85) * (strip * 0.8 + point * 0.3) + 0.012;
    color = mix(color, vec4(light, 1.0), wet);
  }
}`,T=v(),E=82,D=.45,O=.8,k=1.4,A=24,j=.3,M=1.5,N=.07,P=1.2,F=({src:e,small:t})=>t&&window.innerWidth*Math.min(devicePixelRatio,2)<1600?t:e;function I(){let e=d(),i=s(),a={uCanvas:{value:new n(1,1)},uView:{value:1},uDpr:{value:1},uRects:{value:Array.from({length:5},()=>new r)},uArrived:{value:[0,0,0,0,0]},uLoop:{value:new n},uColumn:{value:1},uField:{value:i.texture},uBlue:{value:null},uGreen:{value:null},uCrop:{value:[new n,new n]},uTouches:{value:Array.from({length:48},()=>new t)}},o={field:m(f,C,a),about:m(f,w,a)};return{...e,field:i,uniforms:a,steps:o,dispose(){e.dispose(),i.dispose(),Object.values(o).forEach(e=>e.dispose())}}}function L({section:t,bags:n,halfRate:r,onReady:a,onSlow:s}){let c=o(e=>e.gl.domElement),d=o(e=>e.size),f=o(e=>e.viewport.dpr),p=_(i,S.useMemo(()=>n.map(F),[n])),m=S.useRef(null),v=h(!0),y=u(s),b=l(r),C=S.useRef({time:0,drawn:!1,touchless:!1}),w=S.useRef(n.map(()=>({list:[],x:0,y:0,idle:0})));return S.useEffect(()=>{let t=I(),r=p.map(t=>{let n=t.clone();return n.flipY=!1,n.generateMipmaps=!0,n.minFilter=e,n.anisotropy=4,n.needsUpdate=!0,n});return t.uniforms.uBlue.value=r[0],t.uniforms.uGreen.value=r[1],n.forEach(({width:e,height:n,focus:r},i)=>t.uniforms.uCrop.value[i].set(e/n,r)),m.current=t,C.current.touchless=matchMedia(`(hover: none)`).matches,()=>{m.current=null,r.forEach(e=>e.dispose()),t.dispose()}},[n,p]),S.useEffect(()=>{let e=m.current;if(!e)return;let t=e.uniforms;t.uCanvas.value.set(d.width,d.height),t.uDpr.value=f,t.uColumn.value=Math.min(84,Math.max(30,d.width*.034));let n=Math.min(f*O,k);e.field.setSize(Math.round(d.width*n),Math.round(d.height*n))},[f,p,d]),g(({gl:e,camera:n},r)=>{let i=m.current;if(!i)return;y(r);let o=b(r);if(o===0)return;let s=Math.min(o,.05),l=i.uniforms,u=C.current;u.time+=s;let d=(u.time/E+D)*Math.PI*2;l.uLoop.value.set(Math.cos(d),Math.sin(d)),l.uView.value=window.innerHeight,l.uArrived.value=x.arrived;let f=c.getBoundingClientRect();t.querySelectorAll(`[data-part]`).forEach((e,t)=>{let{left:n,top:r,width:i,height:a}=e.getBoundingClientRect();l.uRects.value[t].set(n-f.left,r-f.top,i,a)});let p=v.current;w.current.forEach((e,t)=>{let n=l.uRects.value[t*2],r=(p.x-f.left-n.x)/n.z,i=(p.y-f.top-n.y)/n.w,a=n.z/n.w,o=p.down&&r>0&&r<1&&i>0&&i<1;e.idle=o?0:e.idle+s,!o&&u.touchless&&e.idle>P&&x.arrived[t*2]>=1&&(r=.5+.34*Math.sin(u.time*.55+t*2),i=.5+.26*Math.sin(u.time*.83+t),o=!0);let c=e.list.at(-1);if(e.list.forEach(e=>e.age+=s),o){let t=c&&c.age<.2?1-Math.exp(-s/N):1;e.x+=(r-e.x)*t,e.y+=(i-e.y)*t;let n=c?Math.hypot((e.x-c.x)*a,e.y-c.y):1;c&&n<.09?c.age=Math.min(c.age,.1):e.list.push({x:e.x,y:e.y,age:0})}e.list=e.list.filter(e=>e.age<M).slice(-23);for(let r=0;r<A;r+=1){let i=e.list[r],a=r===e.list.length&&o?{x:e.x,y:e.y,age:.1}:i,s=l.uTouches.value[t*A+r];if(!a){s.set(0,0,0);continue}let c=1-(a.age/M)**2,u=Math.min(1,a.age/.1+.4);s.set(n.x+a.x*n.z,n.y+a.y*n.w,n.w*j*c*u)}}),i.run(e,n,i.steps.field,i.field),i.run(e,n,i.steps.about,null),u.drawn||a(),u.drawn=!0},1),null}function R({section:e,bags:t,onShown:n,onTooSlow:r}){let[i,o]=S.useState(!0),{dpr:s,halfRate:c,slowDown:l}=p(r);return S.useEffect(()=>{let t=new IntersectionObserver(([e])=>o(e.isIntersecting));return t.observe(e),()=>t.disconnect()},[e]),T.jsx(a,{flat:!0,linear:!0,dpr:s,style:{pointerEvents:`none`},frameloop:i?`always`:`never`,gl:{antialias:!1,alpha:!0,depth:!1,stencil:!1,failIfMajorPerformanceCaveat:!0},children:T.jsx(L,{section:e,bags:t,halfRate:c,onReady:n,onSlow:l})})}export{R as default};