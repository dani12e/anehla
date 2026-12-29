/** Draws many lit blocks in one call. Plain WebGL2, no libraries. */

const VERTEX = `#version 300 es
layout(location=0) in vec3 corner;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 place;    // centre, in page pixels
layout(location=3) in vec3 size;
layout(location=4) in vec4 turn;     // quaternion
layout(location=5) in vec3 colour;
uniform vec2 view;
uniform float eye;
uniform mat4 flatten;
uniform bool isShadow;
out vec3 vNormal; out vec3 vColour; out vec3 vCorner; out vec3 vSize; out vec3 vWorld;
vec3 rotate(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vec3 world = place.xyz + rotate(turn, corner * size);
  if (isShadow) world = (flatten * vec4(world, 1.0)).xyz;
  vNormal = rotate(turn, normal);
  vColour = colour; vCorner = corner; vSize = size; vWorld = world;
  vec2 centred = vec2(world.x - view.x * 0.5, view.y * 0.5 - world.y);
  float w = (eye - world.z) / eye;
  gl_Position = vec4(centred / (view * 0.5), clamp(-world.z / 2400.0, -0.99, 0.99) * w, w);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal; in vec3 vColour; in vec3 vCorner; in vec3 vSize; in vec3 vWorld;
uniform bool isShadow; uniform float shadowAlpha; uniform vec2 view; uniform float eye;
out vec4 colour;
void main() {
  if (isShadow) { colour = vec4(0.0, 0.0, 0.0, shadowAlpha); return; }
  vec3 n = normalize(vNormal);
  vec3 toLight = normalize(vec3(-0.45, -0.75, 0.62));
  vec3 toEye = normalize(vec3(view * 0.5, eye) - vWorld);
  float key = max(dot(n, toLight), 0.0);
  float sky = 0.5 - 0.5 * n.y;
  float shine = pow(max(dot(n, normalize(toLight + toEye)), 0.0), 38.0);
  // A fine lit bevel, so that each block reads as its own machined piece.
  vec3 edge = (0.5 - abs(vCorner)) * vSize;
  vec3 a = abs(vCorner);
  float near = a.x > 0.499 ? min(edge.y, edge.z) : a.y > 0.499 ? min(edge.x, edge.z) : min(edge.x, edge.y);
  float bevel = 1.0 - smoothstep(0.0, 1.1, near);
  vec3 lit = vColour * (0.52 + 0.24 * sky + 0.62 * key) + shine * 0.32;
  lit = mix(lit, lit * 0.72, bevel * 0.55);
  colour = vec4(min(lit, 1.0), 1.0);
}`

function cube() {
  const data: number[] = []
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3]
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        const corner = [0, 0, 0]
        const normal = [0, 0, 0]
        corner[axis] = side / 2
        corner[u] = a / 2
        corner[v] = b / 2
        normal[axis] = side
        data.push(...corner, ...normal)
      }
    }
  return new Float32Array(data)
}

/** Floats per block: centre 4, size 3, quaternion 4, colour 3. */
export const STRIDE = 14
export const EYE = 1700

export function createRenderer(canvas: HTMLCanvasElement, count: number) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, stencil: true, premultipliedAlpha: true })
  if (!gl) return null

  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const uView = uniform('view')
  const uFlatten = uniform('flatten')
  const uIsShadow = uniform('isShadow')
  const uShadowAlpha = uniform('shadowAlpha')
  gl.uniform1f(uniform('eye'), EYE)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, cube(), gl.STATIC_DRAW)
  for (const location of [0, 1]) {
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, location * 12)
  }
  const instances = new Float32Array(count * STRIDE)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, instances.byteLength, gl.DYNAMIC_DRAW)
  let offset = 0
  ;[4, 3, 4, 3].forEach((size, i) => {
    gl.enableVertexAttribArray(2 + i)
    gl.vertexAttribPointer(2 + i, size, gl.FLOAT, false, STRIDE * 4, offset * 4)
    gl.vertexAttribDivisor(2 + i, 1)
    offset += size
  })
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  return {
    instances,
    resize(width: number, height: number, ratio: number) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uView, width, height)
    },
    draw(shadow: { matrix: Float32Array; alpha: number } | null) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instances)
      if (shadow && shadow.alpha > 0.002) {
        // The stencil stops overlapping shadows from adding up.
        gl.disable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.enable(gl.STENCIL_TEST)
        gl.stencilFunc(gl.EQUAL, 0, 255)
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR)
        gl.uniform1i(uIsShadow, 1)
        gl.uniform1f(uShadowAlpha, shadow.alpha)
        gl.uniformMatrix4fv(uFlatten, false, shadow.matrix)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count)
        gl.disable(gl.STENCIL_TEST)
        gl.disable(gl.BLEND)
      }
      gl.enable(gl.DEPTH_TEST)
      gl.uniform1i(uIsShadow, 0)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count)
    },
    clear() {
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
