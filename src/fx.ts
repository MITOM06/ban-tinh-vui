// Nền trời động + pháo sáng khen thưởng bằng WebGPU.
// Máy không có WebGPU thì giữ nền CSS tĩnh (vẫn đẹp, không tốn pin). Vẽ ở 1/2 độ phân giải, ~30 fps, dừng khi ẩn tab.
const WGSL = /* wgsl */ `
struct U { res: vec2f, time: f32, burst: f32, big: f32, p0: f32, p1: f32, p2: f32 };
@group(0) @binding(0) var<uniform> u: U;

@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -3.0), vec2f(-1.0, 1.0), vec2f(3.0, 1.0));
  return vec4f(p[i], 0.0, 1.0);
}
fn hash(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn palette(i: i32) -> vec3f {
  switch (i % 5) {
    case 0: { return vec3f(0.94, 0.24, 0.21); }
    case 1: { return vec3f(1.0, 0.82, 0.25); }
    case 2: { return vec3f(0.24, 0.69, 0.29); }
    case 3: { return vec3f(0.23, 0.51, 0.96); }
    default: { return vec3f(0.49, 0.30, 1.0); }
  }
}
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = fc.xy / u.res;
  let asp = u.res.x / u.res.y;
  // bầu trời: xanh đậm trên, nhạt dần xuống
  var col = mix(vec3f(0.40, 0.76, 1.0), vec3f(0.80, 0.93, 1.0), smoothstep(0.0, 0.85, uv.y));
  // mặt trời góc phải
  let sp = vec2f((uv.x - 0.86) * asp, uv.y - 0.07);
  col += vec3f(1.0, 0.80, 0.35) * exp(-dot(sp, sp) * 22.0) * 0.55;
  // mây trôi chậm: ghép vài vòng tròn mềm
  for (var c = 0; c < 4; c++) {
    let fc2 = f32(c);
    let cx = fract(hash(vec2f(fc2, 4.0)) + u.time * 0.006 * (1.0 + fc2 * 0.3)) * 1.4 - 0.2;
    let cy = 0.12 + 0.16 * hash(vec2f(fc2, 8.0));
    var m = 0.0;
    for (var k = 0; k < 4; k++) {
      let fk = f32(k);
      let o = vec2f((uv.x - cx - fk * 0.045) * asp, uv.y - cy + 0.012 * sin(fk * 2.0));
      m = max(m, smoothstep(0.055 + 0.01 * fk, 0.035, length(o)));
    }
    col = mix(col, vec3f(1.0), m * 0.85);
  }
  // bong bóng sáng bay lên
  for (var i = 0; i < 10; i++) {
    let fi = f32(i);
    let h = hash(vec2f(fi, 1.7));
    let x = fract(h + 0.03 * sin(u.time * 0.4 + fi));
    let y = 1.15 - fract(u.time * 0.012 * (0.6 + h) + hash(vec2f(fi, 9.1))) * 1.35;
    let r = 0.02 + 0.03 * hash(vec2f(fi, 3.3));
    let d = length(vec2f((uv.x - x) * asp, uv.y - y));
    col = mix(col, vec3f(1.0), smoothstep(r, r * 0.55, d) * 0.18);
  }
  // đồi cỏ phía dưới, hai lớp
  let h1 = 0.90 + 0.025 * sin(uv.x * 5.0 + 0.8);
  let h2 = 0.94 + 0.02 * sin(uv.x * 7.0 + 2.5);
  if (uv.y > h1) { col = mix(vec3f(0.47, 0.82, 0.45), vec3f(0.40, 0.74, 0.40), (uv.y - h1) * 6.0); }
  if (uv.y > h2) { col = mix(vec3f(0.33, 0.72, 0.34), vec3f(0.27, 0.62, 0.29), (uv.y - h2) * 8.0); }
  // pháo sáng khen thưởng
  let bt = u.time - u.burst;
  if (bt > 0.0 && bt < 1.8) {
    let n = select(24, 48, u.big > 0.5);
    let fade = 1.0 - bt / 1.8;
    for (var i = 0; i < n; i++) {
      let fi = f32(i);
      let a = fi / f32(n) * 6.2832 + hash(vec2f(fi, u.burst)) * 0.4;
      let sp2 = 0.25 + 0.35 * hash(vec2f(fi, 2.0 + u.burst));
      let origin = vec2f(0.5, select(0.42, 0.35, u.big > 0.5));
      var p = origin + vec2f(cos(a) / asp, sin(a)) * sp2 * bt;
      p.y += 0.25 * bt * bt; // trọng lực
      let d = length(vec2f((uv.x - p.x) * asp, uv.y - p.y));
      let s = smoothstep(0.018, 0.0, d) * fade;
      col = mix(col, palette(i), s);
      col += palette(i) * exp(-d * 60.0) * 0.25 * fade;
    }
  }
  return vec4f(col, 1.0);
}`

let burstAt = -10, bigBurst = 0, now = 0
export function celebrate(big: boolean) { burstAt = now; bigBurst = big ? 1 : 0 }

export async function startFx() {
  const gpu = (navigator as Navigator & { gpu?: GPU }).gpu
  if (!gpu) return false
  try {
    const adapter = await gpu.requestAdapter({ powerPreference: 'low-power' })
    if (!adapter) return false
    const device = await adapter.requestDevice()
    const canvas = document.createElement('canvas')
    canvas.className = 'fx'
    document.body.prepend(canvas)
    const ctx = canvas.getContext('webgpu') as GPUCanvasContext
    const format = gpu.getPreferredCanvasFormat()
    ctx.configure({ device, format, alphaMode: 'opaque' })
    const mod = device.createShaderModule({ code: WGSL })
    const pipe = device.createRenderPipeline({ layout: 'auto', vertex: { module: mod, entryPoint: 'vs' }, fragment: { module: mod, entryPoint: 'fs', targets: [{ format }] }, primitive: { topology: 'triangle-list' } })
    const ubuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    const bind = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] })
    const data = new Float32Array(8)
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const resize = () => {
      const s = Math.min(devicePixelRatio, 2) * 0.5 // nửa độ phân giải: nền mềm nên không thấy khác, nhẹ GPU
      canvas.width = Math.max(1, Math.round(innerWidth * s)); canvas.height = Math.max(1, Math.round(innerHeight * s))
    }
    resize(); addEventListener('resize', resize)
    const t0 = performance.now()
    let last = 0
    const frame = (t: number) => {
      requestAnimationFrame(frame)
      if (document.hidden || t - last < 33) return // ~30 fps
      last = t
      now = reduce ? 0 : (t - t0) / 1000
      data.set([canvas.width, canvas.height, now, reduce ? -10 : burstAt, bigBurst])
      device.queue.writeBuffer(ubuf, 0, data)
      const enc = device.createCommandEncoder()
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: { r: 0.5, g: 0.8, b: 1, a: 1 } }] })
      pass.setPipeline(pipe); pass.setBindGroup(0, bind); pass.draw(3); pass.end()
      device.queue.submit([enc.finish()])
    }
    requestAnimationFrame(frame)
    document.documentElement.classList.add('gpu')
    device.lost.then(() => { canvas.remove(); document.documentElement.classList.remove('gpu') })
    return true
  } catch { return false }
}
