import { useEffect, useRef } from 'react'

const vertexSource = 'attribute vec2 position; void main() { gl_Position = vec4(position, 0.0, 1.0); }'
const fragmentSource = `
precision mediump float;
uniform vec2 size;
uniform float time;
uniform vec3 cursor;
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = uv - .5;
  p.x *= size.x / size.y;
  vec2 pointer = (cursor.xy - .5) * vec2(size.x / size.y, 1.);
  vec2 delta = p - pointer;
  float energy = exp(-4.5 * dot(delta, delta)) * cursor.z;
  p += energy * vec2(sin(delta.y * 8. - time) * .16, cos(delta.x * 7. + time) * .12);
  float t = time * .28;
  vec2 drift = vec2(sin(t), cos(t * .8)) * .19;
  float current = sin(p.x * 4.4 + p.y * 2.1 + t + sin(p.y * 5. + t * .6));
  vec2 flow = p + vec2(current * .13, sin(p.x * 4. + t) * .12);
  float lilac = exp(-4.4 * dot(flow - vec2(.22,.23) - drift, flow - vec2(.22,.23) - drift));
  float tide = exp(-5.2 * dot(flow + vec2(.28,.28) + drift, flow + vec2(.28,.28) + drift));
  float silk = smoothstep(.1,.9, .5 + .5 * sin(flow.x * 7. + flow.y * 4. - t));
  vec3 ink = vec3(.085,.055,.16);
  vec3 orchid = vec3(.61,.24,.62);
  vec3 cobalt = vec3(.20,.32,.72);
  vec3 color = mix(ink, orchid, lilac * .83);
  color = mix(color,cobalt,tide * .78);
  color += vec3(.11,.055,.11) * silk;
  float curve = p.y - .25 * sin(p.x * 3.0 - t) - .21;
  float arc = 1.0 - smoothstep(.006,.11,abs(curve));
  float reflection = 1.0 - smoothstep(.012,.16,abs(curve + .56 + .09 * sin(p.x * 5.0 + t * .7)));
  color += vec3(.34,.16,.27) * arc;
  color += vec3(.09,.18,.32) * reflection;
  float fold = p.y + .19 * sin(p.x * 3.5 + t * .85) - .11 * cos(p.x * 7. - t);
  float thread = exp(-10. * abs(fold + .26)) * smoothstep(-.8,.35,p.x);
  color += vec3(.03,.27,.24) * thread;
  color += vec3(.19,.12,.21) * energy * (.65 + .35 * sin(length(delta) * 17. - time * 1.2));
  gl_FragColor = vec4(color,1.);
}`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

export function AuthShader() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const gl = surface.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' })
    if (!gl) return
    const vertex = compile(gl,gl.VERTEX_SHADER,vertexSource)
    const fragment = compile(gl,gl.FRAGMENT_SHADER,fragmentSource)
    const program = gl.createProgram()
    const buffer = gl.createBuffer()
    function dispose() {
      gl!.deleteShader(vertex)
      gl!.deleteShader(fragment)
      gl!.deleteBuffer(buffer)
      gl!.deleteProgram(program)
    }
    if (!vertex || !fragment || !program || !buffer) { dispose(); return }
    gl.attachShader(program,vertex)
    gl.attachShader(program,fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) { dispose(); return }
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 3,-1, -1,3]),gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program,'position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0)
    const size = gl.getUniformLocation(program,'size')
    const time = gl.getUniformLocation(program,'time')
    const cursor = gl.getUniformLocation(program,'cursor')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    let visible = true
    let lost = false
    let clock = 0
    let targetX = .5
    let targetY = .5
    let targetEnergy = 0
    let x = .5
    let y = .5
    let energy = 0
    const editorial = surface.parentElement

    function pointerMove(event: PointerEvent) {
      if (!surface || motion.matches) return
      const rect = surface.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      targetX = (event.clientX - rect.left) / rect.width
      targetY = 1 - (event.clientY - rect.top) / rect.height
      targetEnergy = 1
    }
    function pointerLeave() { targetEnergy = 0 }

    function draw() {
      if (!surface || !gl || lost) return
      gl.viewport(0,0,surface.width,surface.height)
      gl.uniform2f(size,surface.width,surface.height)
      gl.uniform1f(time,clock)
      gl.uniform3f(cursor,x,y,motion.matches ? 0 : energy)
      gl.drawArrays(gl.TRIANGLES,0,3)
      surface.dataset.shader = 'active'
    }
    function run(now: number) {
      if (last && now - last < 33) { frame = requestAnimationFrame(run); return }
      if (last) clock = (clock + Math.min(100,now - last) / 1000) % 600
      last = now
      x += (targetX - x) * .16
      y += (targetY - y) * .16
      energy += (targetEnergy - energy) * .13
      draw()
      frame = requestAnimationFrame(run)
    }
    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      if (lost || document.hidden || !visible) return
      if (motion.matches) draw()
      else frame = requestAnimationFrame(run)
    }
    function resize() {
      if (!surface) return
      const { width, height } = surface.getBoundingClientRect()
      if (!width || !height) return
      const scale = Math.min(.8,560 / Math.max(width,height))
      surface.width = Math.max(1,Math.round(width * scale))
      surface.height = Math.max(1,Math.round(height * scale))
      draw()
    }
    function contextLost() {
      lost = true
      if (surface) delete surface.dataset.shader
      cancelAnimationFrame(frame)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(surface)
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    observer.observe(surface)
    surface.addEventListener('webglcontextlost',contextLost)
    editorial?.addEventListener('pointermove',pointerMove)
    editorial?.addEventListener('pointerleave',pointerLeave)
    editorial?.addEventListener('pointerup',pointerLeave)
    editorial?.addEventListener('pointercancel',pointerLeave)
    document.addEventListener('visibilitychange',sync)
    motion.addEventListener('change',sync)
    resize()
    sync()
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      observer.disconnect()
      surface.removeEventListener('webglcontextlost',contextLost)
      editorial?.removeEventListener('pointermove',pointerMove)
      editorial?.removeEventListener('pointerleave',pointerLeave)
      editorial?.removeEventListener('pointerup',pointerLeave)
      editorial?.removeEventListener('pointercancel',pointerLeave)
      document.removeEventListener('visibilitychange',sync)
      motion.removeEventListener('change',sync)
      dispose()
    }
  },[])
  return <canvas ref={canvas} className="auth-shader" aria-hidden="true"/>
}

