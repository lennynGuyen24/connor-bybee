import{E as e,O as t,_ as n,a as r,b as i,c as a,f as o,i as s,l as c,n as l,o as u,p as d,r as f,s as p,t as m,v as h}from"./usePointer-C2M_wO23.js";import{i as g,l as _,o as v}from"./index-VWVhp0IQ.js";import{n as y,t as b}from"./loadImage-Bgunn5PB.js";var x=_(v(),1),S=`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 result;
uniform sampler2D uState;
uniform vec2 uSize;       // the canvas, in the simulation's unit of length
uniform float uUnit;      // that unit in CSS pixels
uniform float uReference; // the sheet's own height in Figma, in CSS pixels here
uniform vec4 uObject;     // the object's frame: left, top, width and height in CSS pixels
uniform vec2 uLoop;
const float THRESHOLD = 0.55; // threshold 60
${o}
float liquid(vec2 p, float frequency, float detail) {
  vec2 loopA = uLoop;
  vec2 loopB = vec2(-uLoop.y, uLoop.x);
  float warpX = noise4(vec4(p * frequency * 0.58 + vec2(5.3, 1.7), loopB * 0.72));
  float warpY = noise4(vec4(p * frequency * 0.58 + vec2(-2.1, 8.4), loopA * 0.72));
  vec2 warped = p + (vec2(warpX, warpY) - 0.5) * 0.52;
  float broad = noise4(vec4(warped * frequency, loopA * 0.88));
  float fine = noise4(vec4(warped * frequency * 1.92 + 11.0, loopB * 1.18));
  return mix(broad, fine, detail);
}
void main() {
  vec3 state = textureLod(uState, vUv, 0.0).xyz;
  vec2 at = (vUv * uSize - state.xy) * uUnit;
  float sheet = liquid((at - 0.5 * uSize * uUnit) / uReference, 2.775, 0.1935);           // scale 120, detail 43
  float lens = liquid((at - uObject.xy - 0.5 * uObject.zw) / uObject.w, 3.33, 0.045);    // scale 100, detail 10
  // Pushed liquid piles up into a swollen lip around the opening, as it does in the opening view.
  float lip = smoothstep(0.0, 0.14, state.z) * (1.0 - smoothstep(0.14, 0.42, state.z));
  float push = lip * 0.26 - state.z * 0.95 - THRESHOLD;
  result = vec4(sheet + push, lens + push, state.z, 1.0);
}`,C=`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 color;
uniform sampler2D uField;
uniform sampler2D uImage;
uniform float uShown;      // rises to 1 once the photograph has loaded
uniform vec2 uCanvas;     // CSS pixels
uniform float uDpr;
uniform float uReference;
uniform vec4 uObject;     // the object's frame: left, top, width and height in CSS pixels
uniform vec4 uFile;       // the same for the whole image file, which has room for shadows
uniform float uDivider;   // the line under the contact links, in CSS pixels from the top

const float RIM = 0.002;        // softness 0
const float DISPERSION = 0.012; // dispersion 50
const float SHADOW = 0.12;      // shadow 20
const float BEND = 0.075;       // strength 100
const float OBJECT = 0.33;      // the object's opacity in the frame
const float SHEET = 0.7;        // the sheet's opacity in the frame
const float COVER = 0.7357;     // the same with the shadow the sheet casts on what lies below it
const float SURFACE = 0.27;     // light on the surface behind the object, as in the opening view

float hashPixel(uvec2 p) {
  uint h = (p.x * 0x8da6b343u) ^ (p.y * 0xd8163841u);
  h = (h ^ (h >> 16u)) * 0x7feb352du;
  h = (h ^ (h >> 15u)) * 0x846ca68bu;
  h = h ^ (h >> 16u);
  return float(h) * (1.0 / 4294967295.0);
}
vec3 fieldAt(vec2 at) {
  return textureLod(uField, at / uCanvas, 0.0).xyz;
}
/** Premultiplied. The place is a share of the object's frame. */
vec4 objectAt(vec2 place) {
  vec2 inFile = (uObject.xy + place * uObject.zw - uFile.xy) / uFile.zw;
  vec2 inside = step(abs(inFile - 0.5), vec2(0.5));
  vec2 texels = vec2(textureSize(uImage, 0)) / (uFile.zw * uDpr);
  float lod = log2(max(max(texels.x, texels.y), 1.0));
  return textureLod(uImage, inFile, lod) * inside.x * inside.y * uShown;
}
vec2 calmSlope(vec2 slope) {
  // A steep lip would otherwise throw the picture across the footer.
  return slope * min(1.0, 4.0 / max(length(slope), 1e-4));
}
float rimOf(float n) {
  return exp(-abs(n) / RIM);
}
float highlightOf(vec2 slope) {
  return pow(max(dot(normalize(slope + 0.0001), normalize(vec2(0.7, 1.0))), 0.0), 7.0);
}
vec3 shadeAt(vec2 at) {
  vec3 field = fieldAt(at);
  vec2 px = uCanvas / vec2(textureSize(uField, 0));
  vec2 right = fieldAt(at + vec2(px.x, 0.0)).xy - fieldAt(at - vec2(px.x, 0.0)).xy;
  vec2 down = fieldAt(at + vec2(0.0, px.y)).xy - fieldAt(at - vec2(0.0, px.y)).xy;
  vec2 sheetSlope = calmSlope(vec2(right.x, down.x) / (2.0 * px) * uReference);
  vec2 lensSlope = calmSlope(vec2(right.y, down.y) / (2.0 * px) * uObject.w);
  float open = smoothstep(0.1, 0.6, field.z);

  // The object, bent by its own layer of liquid.
  float rim = rimOf(field.y);
  float highlight = highlightOf(lensSlope);
  vec2 tangent = normalize(vec2(-lensSlope.y, lensSlope.x) + 0.0001);
  vec2 place = (at - uObject.xy) / uObject.zw + (lensSlope * step(0.0, field.y) + tangent * rim * 0.14) * BEND;
  vec2 split = lensSlope * DISPERSION * rim;
  vec4 object = objectAt(place);
  object.r = objectAt(place - split).r;
  object.b = objectAt(place + split).b;
  object.rgb = mix(object.rgb, vec3(object.a), rim * highlight * 0.34) * (1.0 - rim * (1.0 - highlight) * SHADOW);
  float falloff = mix(1.0, 0.2, min(length(at - uObject.xy - uObject.zw * vec2(0.3, 0.2)) / uObject.w, 1.0));
  vec3 rgb = object.rgb * mix(OBJECT, 1.0, open) + SURFACE * falloff * open * (1.0 - object.a);

  // The dark sheet above it, which only shows where its edges catch the light.
  rim = rimOf(field.x);
  highlight = highlightOf(sheetSlope);
  rgb *= 1.0 - COVER * (1.0 - open);
  rgb += rim * highlight * 0.34 * (1.0 - rim * (1.0 - highlight) * SHADOW) * SHEET;

  // Where the cursor pushes the liquid up it turns glossy. Less so behind the contact links.
  float gloss = smoothstep(0.02, 0.12, field.z) * smoothstep(-0.02, 0.02, field.x);
  gloss *= mix(0.3, 1.0, smoothstep(uDivider - 30.0, uDivider + 60.0, at.y));
  vec3 normal = normalize(vec3(-sheetSlope * 0.55, 1.0));
  float strip = pow(max(dot(normal, normalize(vec3(-0.55, -0.75, 0.5))), 0.0), 5.0);
  rgb += vec3(0.80, 0.83, 0.85) * strip * gloss;
  return clamp(rgb, 0.0, 1.0);
}
void main() {
  vec2 at = vec2(vUv.x, 1.0 - vUv.y) * uCanvas;
  vec3 rgb = shadeAt(at);
  if (fwidth(dot(rgb, vec3(0.2126, 0.7152, 0.0722))) > 0.004) {
    float px = 1.0 / uDpr;
    rgb = (
      shadeAt(at + px * vec2(-0.375, -0.125)) + shadeAt(at + px * vec2(0.125, -0.375)) +
      shadeAt(at + px * vec2(0.375, 0.125)) + shadeAt(at + px * vec2(-0.125, 0.375))
    ) * 0.25;
  }
  float grain = (hashPixel(uvec2(at)) - 0.5) * 0.018 * SHEET;
  color = vec4(clamp(rgb + grain, 0.0, 1.0), 1.0);
}`,w=g(),T=38,E=.45,D=.6;function O(){let n=u(),i=r(n),o=a(),s={...i.uniforms,uLoop:{value:new e},uCanvas:{value:new e(1,1)},uDpr:{value:1},uUnit:{value:1},uReference:{value:1},uObject:{value:new t(0,0,1,1)},uFile:{value:new t(0,0,1,1)},uDivider:{value:0},uField:{value:o.texture},uImage:{value:null},uShown:{value:0}},c={field:p(d,S,s),footer:p(d,C,s)};return{...n,flow:i,field:o,uniforms:s,steps:c,dispose(){n.dispose(),i.dispose(),o.dispose(),Object.values(c).forEach(e=>e.dispose())}}}function k({src:e,parts:t,moving:n,halfRate:r,onReady:a,onSlow:o,onMissing:u}){let d=i(e=>e.gl.domElement),f=i(e=>e.size),p=i(e=>e.viewport.dpr),g=i(e=>e.invalidate),_=x.useRef(null),v=m(n),S=l(o),C=s(r),w=x.useRef({time:0,drawn:!1}),k=x.useRef(!1),A=x.useRef(u);return x.useEffect(()=>{A.current=u},[u]),x.useEffect(()=>{let t=O(),n=!0;k.current=!1;let r=y(e,()=>{n&&(k.current=!0,g())},()=>n&&A.current());return t.uniforms.uImage.value=r,_.current=t,()=>{n=!1,_.current=null,r.dispose(),t.dispose()}},[g,e]),x.useEffect(()=>{let e=_.current;if(!e)return;let{width:t,height:n}=f,r=e.uniforms,i=Math.max(1,Math.min(n/3,t/2.2));r.uUnit.value=i,r.uCanvas.value.set(t,n),r.uReference.value=Math.min(n,t*1.3),r.uDpr.value=p,e.flow.setSize(t/i,n/i),e.field.setSize(Math.max(1,Math.round(t*D)),Math.max(1,Math.round(n*D))),g()},[p,g,f,e]),h(({gl:e,camera:r},i)=>{let o=_.current,{object:s,image:l,divider:u}=t;if(!o||!s.current||!l.current||!u.current)return;let f=o.uniforms;n&&f.uShown.value===1&&S(i);let p=C(i,!n);if(p===0&&n)return;let m=d.getBoundingClientRect(),h=(e,t)=>{let{left:n,top:r,width:i,height:a}=e.getBoundingClientRect();t.set(n-m.left,r-m.top,i,a)};h(s.current,f.uObject.value),h(l.current,f.uFile.value),f.uDivider.value=u.current.getBoundingClientRect().top-m.top,k.current&&(f.uShown.value=n?Math.min(1,f.uShown.value+Math.min(p,.05)/b):1);let g=w.current;if(n){let t=Math.min(Math.max(p,.001),.034);g.time+=t;let n=v.current,i=f.uUnit.value,a=n.down&&n.y>m.top&&n.y<m.bottom;o.flow.follow(t,c.radius,a?{x:(n.x-m.left)/i,y:(n.y-m.top)/i}:void 0),o.flow.advance(e,r)}let y=(g.time/T+E)*Math.PI*2;f.uLoop.value.set(Math.cos(y),Math.sin(y)),o.run(e,r,o.steps.field,o.field),o.run(e,r,o.steps.footer,null),g.drawn||a(),g.drawn=!0},1),null}function A({src:e,parts:t,moving:r,onShown:i,onTooSlow:a}){let o=x.useRef(null),[s,c]=x.useState(!1),[l,u]=x.useState(!0),{dpr:d,halfRate:p,slowDown:m}=f(a);return x.useEffect(()=>{if(!o.current)return;let e=new IntersectionObserver(([e])=>u(e.isIntersecting));return e.observe(o.current),()=>e.disconnect()},[]),w.jsx(`div`,{className:s?`liquid liquid--ready`:`liquid`,ref:o,children:w.jsx(n,{flat:!0,linear:!0,dpr:d,frameloop:s&&!l?`never`:r?`always`:`demand`,gl:{antialias:!1,alpha:!1,depth:!1,stencil:!1,failIfMajorPerformanceCaveat:!0},children:w.jsx(k,{src:e,parts:t,moving:r,halfRate:p,onReady:()=>{c(!0),i()},onSlow:m,onMissing:a})})})}export{A as default};