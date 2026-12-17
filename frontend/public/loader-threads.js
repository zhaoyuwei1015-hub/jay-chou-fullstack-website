(() => {
  const canvas = document.getElementById('boot-threads')
  if (!(canvas instanceof HTMLCanvasElement)) {
    return
  }

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  })

  if (!gl) {
    return
  }

  const MAX_THREADS = 24
  const MAX_COLORS = 6
  const TAU = Math.PI * 2
  const STROKE_SECONDS = 1.25
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

  const vertexSource = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

  const fragmentSource = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uPhase;
uniform float uClock;
uniform int uCount;
uniform float uFrequency;
uniform float uSpread;
uniform float uTaper;
uniform float uPosition;
uniform float uPinch;
uniform vec2 uAngle;
uniform float uGlow;
uniform float uFalloff;
uniform float uThickness;
uniform float uBrightness;
uniform float uOpacity;
uniform float uMirror;
uniform float uDepth;
uniform float uGrain;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform vec3 uCore;
uniform vec3 uIntro;
uniform float uIntroOn;

out vec4 outColor;

const float PI = 3.14159265;
const float TAU = 6.28318530;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float easeInOut(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
}

vec3 palette(float t) {
  if (uColorCount <= 1) return uColors[0];
  float scaled = clamp(t, 0.0, 1.0) * float(uColorCount - 1);
  int index = int(min(floor(scaled), float(uColorCount - 2)));
  return mix(uColors[index], uColors[index + 1], scaled - float(index));
}

vec2 space(vec2 p, float aspect) {
  vec2 q = (p - 0.5) * vec2(aspect, 1.0);
  q = vec2(q.x * uAngle.x + q.y * uAngle.y, -q.x * uAngle.y + q.y * uAngle.x);
  return vec2(q.x / aspect + 0.5, q.y + 0.5);
}

vec3 thread(float x, float i, float n) {
  float lane = x - uPinch;
  float side = uMirror > 0.5 ? (mod(floor(lane), 2.0) < 0.5 ? -1.0 : 1.0) : 1.0;
  float dx = x - uPinch;
  float env = uSpread * abs(dx);
  float envelopeDerivative = uSpread * sign(dx);
  float amp = 1.0 + i * uTaper;
  float angle = x * uFrequency + (uPhase + i * TAU / max(n, 1.0)) * side;
  float wave = sin(angle);
  float y = uPosition - env * amp * wave;
  float slope = -(envelopeDerivative * amp * wave + env * amp * cos(angle) * uFrequency);
  return vec3(y, slope, angle);
}

void main() {
  vec2 point = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec2 sampled = space(point, aspect);
  float x = sampled.x;
  float y = sampled.y;
  float count = float(uCount);
  float pixel = 1.0 / uResolution.y;

  vec3 color = vec3(0.0);
  float energy = 0.0;

  for (int index = 0; index < ${MAX_THREADS}; index++) {
    if (index >= uCount) break;
    float i = float(index);
    float progress = 1.0;
    float head = 2.0;
    float bead = 0.0;
    float born = 1.0;

    if (uIntroOn > 0.5) {
      progress = clamp((uIntro.x - i * uIntro.y) / uIntro.z, 0.0, 1.0);
      head = mix(-0.06, 1.06, easeInOut(progress));
      bead = sin(PI * progress);
      born = progress > 0.0 ? smoothstep(-0.05, 0.03, head) : 0.0;
    }

    if (born <= 0.0) continue;

    bool tip = x > head;
    vec3 lead = bead > 0.0 || tip ? thread(head, i, count) : vec3(0.0);
    vec3 current = tip ? lead : thread(x, i, count);
    float depth = 0.5 + 0.5 * cos(current.z);
    float front = mix(1.0, 0.3 + 0.7 * depth, uDepth);
    float width = uThickness * mix(1.0, 0.55 + 0.7 * depth, uDepth);
    float distanceToThread;

    if (tip) {
      float back = head - 0.02;
      vec2 a = vec2(back * aspect, thread(back, i, count).x);
      vec2 b = vec2(head * aspect, lead.x);
      vec2 pa = vec2(x * aspect, y) - a;
      vec2 ba = b - a;
      distanceToThread = length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
    } else {
      float bend = current.y * smoothstep(0.0, 0.04, abs(x - uPinch));
      distanceToThread = abs(y - current.x) / sqrt(1.0 + bend * bend / (aspect * aspect));
    }

    float glow = uGlow / pow(max(distanceToThread / width, pixel * 0.35), uFalloff) * front * born;
    if (bead > 0.0) {
      vec2 nearHead = vec2((x - head) * aspect, y - lead.x);
      glow *= 1.0 + bead * 1.6 * exp(-dot(nearHead, nearHead) / 0.0025);
    }

    float colorIndex = count > 1.0 ? i / (count - 1.0) : 0.0;
    color += glow * mix(palette(colorIndex), uCore, 0.16);
    energy += glow;
  }

  float core = smoothstep(0.5, 2.2, energy);
  color = mix(color, uCore * energy, core * 0.5);
  color *= uBrightness;

  float alpha = clamp(energy, 0.0, 1.0) * uOpacity;
  float grain = (hash(gl_FragCoord.xy + fract(uClock) * 97.0) - 0.5) * uGrain;
  vec3 rgb = max(color * alpha * (1.0 + grain * 2.0), 0.0);
  outColor = vec4(rgb, alpha);
}`

  function compile(type, source) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('WebThreads loader shader:', gl.getShaderInfoLog(shader))
      gl.deleteShader(shader)
      return null
    }
    return shader
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource)
  const program = gl.createProgram()
  if (!vertex || !fragment || !program) {
    return
  }

  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.bindAttribLocation(program, 0, 'aPosition')
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return
  }

  const names = [
    'uResolution',
    'uPhase',
    'uClock',
    'uCount',
    'uFrequency',
    'uSpread',
    'uTaper',
    'uPosition',
    'uPinch',
    'uAngle',
    'uGlow',
    'uFalloff',
    'uThickness',
    'uBrightness',
    'uOpacity',
    'uMirror',
    'uDepth',
    'uGrain',
    'uColors',
    'uColorCount',
    'uCore',
    'uIntro',
    'uIntroOn',
  ]
  const uniforms = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]))

  const vertexArray = gl.createVertexArray()
  gl.bindVertexArray(vertexArray)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.useProgram(program)

  const colors = [
    [82 / 255, 39 / 255, 255 / 255],
    [255 / 255, 159 / 255, 252 / 255],
  ]
  const colorData = new Float32Array(MAX_COLORS * 3)
  colors.forEach((color, index) => colorData.set(color, index * 3))
  gl.uniform3fv(uniforms.uColors, colorData)
  gl.uniform1i(uniforms.uColorCount, colors.length)
  gl.uniform3f(uniforms.uCore, 1, 1, 1)
  gl.uniform1i(uniforms.uCount, 6)
  gl.uniform1f(uniforms.uFrequency, 5)
  gl.uniform1f(uniforms.uSpread, 0.18)
  gl.uniform1f(uniforms.uTaper, 1)
  gl.uniform1f(uniforms.uPosition, 0.5)
  gl.uniform1f(uniforms.uPinch, 0.5)
  gl.uniform2f(uniforms.uAngle, 1, 0)
  gl.uniform1f(uniforms.uGlow, 0.02 * Math.sqrt(6 / 6))
  gl.uniform1f(uniforms.uFalloff, 0.6)
  gl.uniform1f(uniforms.uThickness, 1.1)
  gl.uniform1f(uniforms.uBrightness, 0.6)
  gl.uniform1f(uniforms.uOpacity, 1)
  gl.uniform1f(uniforms.uMirror, 1)
  gl.uniform1f(uniforms.uDepth, 0)
  gl.uniform1f(uniforms.uGrain, 0.05)

  let width = 1
  let height = 1
  let startedAt = null
  let frame = 0

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = Math.max(1, Math.round(window.innerWidth * ratio))
    height = Math.max(1, Math.round(window.innerHeight * ratio))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, width, height)
    gl.uniform2f(uniforms.uResolution, width, height)
  }

  function draw(time) {
    if (!canvas.isConnected) {
      cancelAnimationFrame(frame)
      return
    }

    const seconds = reducedMotion ? 0 : time / 1000
    if (startedAt === null) startedAt = seconds
    const elapsed = Math.max(seconds - startedAt, 0)

    resize()
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(uniforms.uPhase, reducedMotion ? 0 : elapsed * 0.2)
    gl.uniform1f(uniforms.uClock, reducedMotion ? 0 : elapsed)
    gl.uniform3f(uniforms.uIntro, elapsed, Math.min(0.12, 0.9 / 5), STROKE_SECONDS)
    gl.uniform1f(uniforms.uIntroOn, reducedMotion ? 0 : 1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    frame = requestAnimationFrame(draw)
  }

  window.addEventListener('resize', resize, { passive: true })
  frame = requestAnimationFrame(draw)
})()
