import { bodySlope, opticalShift, resolve } from './optics';

// WebGL is optional. Sample a supplied media element, never the foreground DOM.
// A single full-screen triangle covers the clipped surface, no mesh or CPU readback.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  uv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outputColor;
uniform sampler2D scene;
uniform vec4 crop;
uniform vec4 box;      // CSS width, height, radius, ellipse
uniform vec4 material; // bevel width, maximum bend, body slope, dispersion
uniform vec3 pointer;  // xy normalized, filtered pressure
uniform vec2 frost;    // sampling radius in CSS pixels, texture LOD

vec3 sampleScene(vec2 p) {
  return textureLod(scene, crop.xy + p * crop.zw, frost.y).rgb;
}
void main() {
  vec2 halfSize = box.xy * .5;
  vec2 p = (uv - .5) * box.xy;
  float r = min(box.z, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - halfSize + r;
  vec2 outer = max(q, 0.);
  float len = length(outer);
  float d = r - len - min(0., max(q.x, q.y));
  vec2 n = sign(p) * (len > .001 ? outer / len : (q.x > q.y ? vec2(1,0) : vec2(0,1)));
  if (box.w > .5) {
    vec2 ellipse = p / halfSize;
    float radius = length(ellipse);
    float slope = length(ellipse / halfSize);
    d = slope > 0. ? (1. - radius) * radius / slope : min(halfSize.x, halfSize.y);
    n = slope > 0. ? ellipse / halfSize / slope : vec2(0.);
  }

  // Compress the near face under the finger and widen its bevel. One
  // continuous projection keeps the background anchored as pressure falls.
  vec2 delta = (uv - pointer.xy) * box.xy;
  float spread = clamp(min(halfSize.x, halfSize.y) * .78, 28., 108.);
  float contact = pointer.z * exp(-dot(delta, delta) / (spread * spread));
  float width = material.x * (1. + .20 * contact);
  float u = clamp(d / width, 0., 1.);
  float edge = (1. - u) * (1. - u);
  vec2 axis = n;
  if (box.w < .5 && r < width && d < width) {
    vec2 v = max(abs(p) - halfSize + width, 0.);
    axis = sign(p) * v / max(length(v), .0001);
  }
  vec2 bend = axis * (edge * material.y * (1.32 + .34 * contact));
  vec2 face = p * material.z * (1. + .15 * pointer.z) + delta * contact * .095;
  vec2 at = uv - (face + bend) / box.xy;
  vec3 color = sampleScene(at);
  if (frost.x > 0.) {
    // Interpolate prefiltered texels for a continuous blur. A sparse
    // screen-space kernel by itself makes ghost copies of high-contrast text.
    vec2 b = frost.x / box.xy;
    vec2 c = vec2(b.x, -b.y);
    vec2 bx = vec2(b.x,0.);
    vec2 by = vec2(0.,b.y);
    vec3 axes = sampleScene(at+bx) + sampleScene(at-bx) + sampleScene(at+by) + sampleScene(at-by);
    color = (color * 4. + axes * 2. + sampleScene(at+b) + sampleScene(at-b)
      + sampleScene(at+c) + sampleScene(at-c)) * .0625;
  }
  if (material.w > .001 && edge > .001) {
    vec2 split = bend * (.09 * material.w) / box.xy;
    color.r = mix(color.r, sampleScene(at-split).r, edge * .72);
    color.b = mix(color.b, sampleScene(at+split).b, edge * .72);
  }

  // A single polished edge. Light and dark facets alternate along the
  // circumference. No second ring on the inside of a circle or capsule.
  vec2 key = normalize(vec2(-.43,-.9028) + (clamp(pointer.xy, 0., 1.) - .5) * (.47 * pointer.z));
  float facing = dot(n,key);
  float spec = facing * facing;
  float hair = max(.54, .67 * length(vec2(dFdx(d), dFdy(d))));
  float distanceToLine = (d - hair) / hair;
  float line = exp(-distanceToLine * distanceToLine);
  // A soft directional reflection widens the bright lip into the bevel.
  // Its envelope decays continuously from the one visible edge.
  float fade = exp(-9.61 * u * u);
  line += (1. - line) * .54 * fade;
  float light = (.23 + .27 * spec + .5 * spec * spec) * (facing > 0. ? 1. : .91);
  vec3 rim = mix(vec3(.06,.10,.15), vec3(1.), min(1., .16 + 4.4 * spec));
  color = mix(color, vec3(1.), contact * .092);
  outputColor = vec4(mix(color, rim, line * light), 1.);
}`;

// A tab lens has two interfaces. A ray leaving the moving lens can land
// either inside the stationary glass rail or outside it on the source.
// Coordinates in the rail pass are screen pixels relative to the lens center.
const railFragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outputColor;
uniform sampler2D scene;
uniform vec4 crop;
uniform vec4 box;
uniform vec4 material;
uniform vec3 pointer;
uniform vec2 frost;
uniform vec2 screenSize;
uniform vec4 rail;
uniform vec4 fill;
uniform vec4 railStyle; // corner, saturation, brightness, index of refraction
uniform vec4 railBend;  // bevel width, thickness, strength, contrast

// Positive distance inside, followed by the outward surface normal.
vec3 rounded(vec2 p, vec2 halfSize, float radius) {
  float r = min(radius, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - halfSize + r;
  vec2 v = max(q, 0.);
  float len = length(v);
  vec2 n = len > .001 ? v / len : (q.x > q.y ? vec2(1.,0.) : vec2(0.,1.));
  return vec3(r - len - min(0., max(q.x, q.y)), sign(p) * n);
}

vec3 sampleAt(vec2 p, float lod) {
  return textureLod(scene, crop.xy + (.5 + p / screenSize) * crop.zw, lod).rgb;
}

vec3 throughRail(vec2 p, out float cover) {
  vec2 local = p - rail.xy;
  vec3 surface = rounded(local, rail.zw, railStyle.x);
  cover = smoothstep(-.8, .8, surface.x);
  if (cover <= 0.) return sampleAt(p, 0.);
  // Original squircle h(t) = (1 - (1-t)^4)^.25. Compute the slope
  // and Snell exit tangent algebraically, without trig or extra textures.
  float q = 1. - clamp(surface.x / railBend.x, .002, 1.);
  float h = sqrt(sqrt(1. - q*q*q*q));
  float slope = q*q*q / max(.0001, h*h*h);
  float transmitted = slope * inversesqrt((1. + slope*slope) * railStyle.w * railStyle.w - slope*slope);
  float tangent = (slope - transmitted) / (1. + slope * transmitted);
  float bend = tangent * railBend.y * (.35 + .65 * h) * railBend.z;
  vec2 at = p - surface.yz * bend;
  vec3 color = sampleAt(at, frost.y);
  if (frost.x > 0.) {
    vec2 b = vec2(frost.x);
    vec2 c = vec2(b.x, -b.y);
    color = (color * 4. + sampleAt(at+b, frost.y) + sampleAt(at-b, frost.y)
      + sampleAt(at+c, frost.y) + sampleAt(at-c, frost.y)) * .125;
  }
  float luma = dot(color, vec3(.2126,.7152,.0722));
  color = mix(vec3(luma), color, railStyle.y) * railStyle.z;
  color = clamp((color - .5) * railBend.w + .5, 0., 1.);
  color = mix(color, fill.rgb, fill.a);
  if (cover < 1.) color = mix(sampleAt(p, 0.), color, cover);
  return color;
}

void main() {
  vec2 p = (uv - .5) * box.xy;
  vec2 scale = screenSize / box.xy;
  vec3 lens = rounded(p, .5 * box.xy, box.z);
  vec2 n = lens.yz;
  float u = clamp(1. - lens.x / material.x, 0., 1.);
  // Original lens: a quadratic stretch followed by a magnified sample.
  // At the edge of the underlying glass a ray also exits that material.
  // Test both surfaces, including the rounded ends during an overshoot.
  // Opposing normals refract inward and aligned normals reach the scene.
  float shift = -.5 * material.x * material.y * u * u;
  vec3 boundary = rounded(p * scale - rail.xy, rail.zw, railStyle.x);
  float alignment = smoothstep(.25, .96, dot(n, boundary.yz));
  // End the exit transition inside the shoulder. A wider transition
  // loses the rail at the upper lip when engines round to device pixels.
  float nearEdge = 1. - smoothstep(0., .36 * material.x * min(scale.x,scale.y), boundary.x);
  vec2 bend = n * shift * scale * mix(1., -.86, alignment * nearEdge);
  vec2 at = (p * scale + bend) / material.z;
  float sine = .966 * u * u;
  float cover;
  vec3 light = throughRail(at, cover);
  float chroma = max(light.r, max(light.g, light.b)) - min(light.r, min(light.g, light.b));
  if (sine > .12 && chroma > .005) {
    // Split sample locations only at colored edges. An achromatic rail's
    // contrast adjustment alone must never generate a spurious fringe.
    float channelCover;
    vec2 split = bend * (.048 + .05 * material.w) * smoothstep(.005, .09, chroma);
    light.r = throughRail(at - split, channelCover).r;
    light.b = throughRail(at + split, channelCover).b;
  }
  // Reflect a second direction into the source texture. Fresnel weights
  // rise toward grazing incidence and follow the live contact direction.
  vec2 key = normalize(vec2(-1.,-1.) + (pointer.xy - .5) * pointer.z * .6);
  float facet = dot(n, key);
  float energy = .26 + .74 * facet * facet;
  float r = (railStyle.w - 1.) / (railStyle.w + 1.);
  float F = r*r + (1. - r*r) * pow(1. - sqrt(1. - sine*sine), 5.);
  vec2 reflected = (p + n * (material.x + length(bend)) - key * material.x) * scale;
  vec3 radiance = sampleAt(reflected, 0.);
  float gain = energy * sine * sine;
  light = mix(light, radiance, clamp(F + .35 * gain, 0., 1.));
  // Same contrast transfer as the DOM lens. The specular response depends
  // on the measured normal and pixel density, even against pure black.
  light = (light - .5) * (1. - .16 * cover) + .5;
  float hair = max(.55, .75 * fwidth(lens.x));
  float v = (lens.x - hair) / hair;
  float k = lens.x / max(1., material.x * .55);
  float rim = .42 * exp(-v*v) + .06 * exp(-k*k);
  float spec = .22 + .78 * pow(abs(facet), 2.2) * (facet > 0. ? 1. : .62);
  vec3 reflectedLight = mix(vec3(1.), radiance, .38);
  outputColor = vec4(mix(light + radiance * gain * .48, reflectedLight, clamp(rim * spec, 0., 1.)), 1.);
}`;

export interface RailGeometry {
  renderScale: number;
  lens: DOMRect;
  rail: DOMRect;
  radius: number;
  fill: [number, number, number, number];
  blur: number;
  saturation: number;
  brightness: number;
  contrast: number;
}

export function createWater(canvas: HTMLCanvasElement, compact = false, track = false) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
  });
  if (!gl) return;
  const program = gl.createProgram();
  const texture = gl.createTexture();
  const dispose = () => {
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  if (!program || !texture) { dispose(); return; }
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, track ? railFragment : fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) { dispose(); return; }
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { dispose(); return; }
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const edge of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, edge, gl.CLAMP_TO_EDGE);
  const loc = (key: string) => gl.getUniformLocation(program, key);
  const box = loc('box'), material = loc('material'), pointer = loc('pointer');
  const crop = loc('crop'), frost = loc('frost');
  const trackLoc = track ? {
    screen: loc('screenSize'), rail: loc('rail'), fill: loc('fill'),
    style: loc('railStyle'), bend: loc('railBend'),
  } : null;
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  let cssWidth = 1, cssHeight = 1, uvScale = 1;
  let staticWidth = 0, mips = false;
  return {
    dispose,
    max,
    upload(source: TexImageSource) {
      if (mips) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      mips = false;
      staticWidth = source instanceof HTMLImageElement ? source.naturalWidth :
        source instanceof HTMLCanvasElement ? source.width : 0;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    },
    fit(width: number, height: number, radius: number, ellipse: boolean, view: number[], renderScale = 1) {
      // Resolve enlarged tracks without reallocating for every fractional spring step.
      const density = Math.max(1, Math.round(renderScale));
      const dpr = Math.min((window.devicePixelRatio || 1) * density, compact ? 1 : track ? 3 : 2,
        Math.sqrt((compact ? 180000 : 750000) / (width * height)), 4096 / Math.max(width, height));
      const w = Math.max(1, Math.round(width * dpr)), h = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      cssWidth = width;
      cssHeight = height;
      uvScale = view[2] / width;
      gl.uniform4f(box, width, height, radius, +ellipse);
      gl.uniform4fv(crop, view);
    },
    paint(config: WaterConfig, x: number, y: number, press: number, geometry?: RailGeometry) {
      if (trackLoc && geometry) {
        const { lens, rail, radius, saturation, brightness, fill, renderScale } = geometry;
        const short = Math.min(rail.width, rail.height) / Math.max(.001, renderScale);
        gl.uniform2f(trackLoc.screen, lens.width, lens.height);
        gl.uniform4f(trackLoc.rail, rail.left - lens.left + (rail.width - lens.width) * .5,
          rail.top - lens.top + (rail.height - lens.height) * .5, rail.width * .5, rail.height * .5);
        gl.uniform4fv(trackLoc.fill, fill);
        gl.uniform4f(trackLoc.style, radius, saturation, brightness, config.ior);
        gl.uniform4f(trackLoc.bend, renderScale * Math.min(16, Math.max(5, short * .2)),
          renderScale * Math.min(26, Math.max(8, short * .32)), config.strength, geometry.contrast);
        gl.uniform4f(material, 24, config.strength, 1.04, config.dispersion);
      } else {
        const shape = resolve({
          depth: config.depth, ior: config.ior, dispersion: config.dispersion, strength: config.strength,
          bezel: (10 + 10 * config.depth) * config.bevel,
          thickness: (15 + 14 * config.depth) * config.bevel,
        }, cssWidth, cssHeight);
        const slope = bodySlope(shape, Math.max(cssWidth, cssHeight) * 0.5, true);
        gl.uniform4f(material, shape.bezel, opticalShift(shape), slope, shape.dispersion);
      }
      gl.uniform3f(pointer, x, y, press);
      // Generate once per static image and only for frosted surfaces.
      // Avoid rebuilding a full mip chain every frame for video.
      const blur = geometry?.blur ?? config.blur;
      const lod = !compact && staticWidth && blur > 1 ? Math.max(0, Math.log2(uvScale * staticWidth * blur * .93)) : 0;
      if (lod && !mips) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        mips = true;
      }
      const radius = blur < 0.5 ? 0 : lod ? blur * 0.94 : Math.min(1.1, blur * 0.71);
      gl.uniform2f(frost, radius * (geometry?.renderScale ?? 1), lod);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export interface WaterConfig {
  depth: number;
  ior: number;
  dispersion: number;
  strength: number;
  viscosity: number;
  bevel: number;
  blur: number;
  motion: 'ambient' | 'interactive' | 'still';
  interactive: boolean;
}
