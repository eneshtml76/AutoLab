import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision'
import type { ModPart } from './ModificationLab'
let engine: Promise<ImageSegmenter> | undefined
async function segment(im: HTMLImageElement, w: number, h: number) {
  engine ??= FilesetResolver.forVisionTasks('/vision').then((files) =>
    ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: '/vision/car.tflite' },
      runningMode: 'IMAGE',
      outputCategoryMask: true,
      outputConfidenceMasks: false,
    }),
  )
  const net = await engine
  const result = net.segment(im)
  const m = result.categoryMask!
  const buf = m.getAsUint8Array(),
    region = new Uint8Array(w * h)
  let count = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const tag = buf[Math.floor((y * m.height) / h) * m.width + Math.floor((x * m.width) / w)]
      if (tag === 7) {
        region[y * w + x] = 1
        count++
      }
    }
  result.close()
  if (count < 0.02 * w * h) throw Error()
  // Include a narrow border for bumpers and rooflines. Neutral colours use the unexpanded mask.
  const radius = Math.ceil(Math.min(w, h) * 0.035)
  const rows = region.slice()
  for (let y = 0; y < h; y++) {
    let edge = -1
    for (let x = 0; x < w; x++)
      if (region[y * w + x]) {
        const end = Math.min(w, x + radius + 1)
        rows.fill(1, y * w + Math.max(0, x - radius, edge), y * w + end)
        edge = end
      }
  }
  for (let x = 0; x < w; x++) {
    let edge = -1
    for (let y = 0; y < h; y++)
      if (rows[y * w + x]) {
        const end = Math.min(h, y + radius + 1)
        for (let yy = Math.max(0, edge, y - radius); yy < end; yy++)
          if (!region[yy * w + x]) region[yy * w + x] = 2
        edge = end
      }
  }
  return region
}
type Pt = { x: number; y: number }
type Layer = Pt & { width: number; height: number; angle: number }
const positions: Record<string, Layer> = {
  left: { x: 0.24, y: 0.69, width: 0.13, height: 0.23, angle: 0 },
  right: { x: 0.72, y: 0.72, width: 0.135, height: 0.24, angle: 0 },
  spoiler: { x: 0.16, y: 0.42, width: 0.23, height: 0.053, angle: 0 },
  skirt: { x: 0.48, y: 0.795, width: 0.35, height: 0.033, angle: 0 },
}
function preset(src: string): Record<string, Layer> {
  if (src === '/cars/0.jpg')
    return {
      ...positions,
      left: { x: 0.1005, y: 0.632, width: 0.055, height: 0.229, angle: -5 },
      right: { x: 0.4676, y: 0.766, width: 0.081, height: 0.28, angle: -6 },
      spoiler: { x: 0.086, y: 0.289, width: 0.098, height: 0.022, angle: -17 },
      skirt: { x: 0.274, y: 0.733, width: 0.289, height: 0.026, angle: 12 },
    }
  if (src === '/cars/1.jpg')
    return {
      ...positions,
      left: { x: 0.094, y: 0.636, width: 0.056, height: 0.196, angle: -5 },
      right: { x: 0.466, y: 0.778, width: 0.088, height: 0.25, angle: -7 },
    }
  return positions
}
// Explicit panels for the bundled Civic only. Coordinates use a 720 x 369 reference.
function civicBody(w: number, h: number, photo: Uint8ClampedArray) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.scale(w / 720, h / 369)
  g.fillStyle = '#fff'
  g.fill(
    new Path2D(
      'M30 225 L27 169 L36 130 L51 106 L95 78 Q155 40 222 40 C299 33 407 31 449 55 Q487 77 518 100 Q537 92 547 105 L536 118 Q642 135 657 166 L683 201 L690 229 L687 256 L691 281 L659 291 L648 279 L532 297 L520 312 L386 318 Q380 214 337 206 Q284 193 294 294 L106 260 Q95 168 64 170 Q38 174 46 238Z',
    ),
  )
  g.fillStyle = '#000'
  for (const shape of [
    'M79 99 Q157 42 229 61 Q257 64 282 136 Q134 130 79 99Z',
    'M258 62 Q365 47 430 53 Q465 55 535 123 Q417 145 301 137Z',
    'M231 42 Q324 30 387 38 L269 50Z',
    'M379 186 Q499 207 647 185 L657 169 L670 206 L649 242 L546 254 L500 231 L406 215Z',
    'M410 288 L428 261 L544 277 L505 300 L435 301Z',
    'M555 252 L649 243 L655 279 L556 291Z',
    'M654 263 L690 234 L688 265 L663 278Z',
    'M355 217 L384 225 L373 233Z',
  ])
    g.fill(new Path2D(shape))
  g.fillStyle = '#fff'
  g.fill(new Path2D('M209 129 Q210 116 253 116 Q271 116 269 132Z'))
  const pixels = g.getImageData(0, 0, w, h).data
  // Recover saturated paint just outside the hand-traced edges, never the whole background.
  // Exclude the reddish brick wall above the glass.
  const sky = document.createElement('canvas')
  sky.width = w
  sky.height = h
  const skyCtx = sky.getContext('2d')!
  skyCtx.scale(w / 720, h / 369)
  skyCtx.fill(
    new Path2D(
      'M221 0H720V155H646Q623 130 547 118L549 104Q545 92 519 97Q478 66 447 53C404 30 299 32 221 39Z',
    ),
  )
  const skyline = skyCtx.getImageData(0, 0, w, h).data
  g.resetTransform()
  g.filter = 'blur(5px)'
  g.drawImage(c, 0, 0)
  const feather = g.getImageData(0, 0, w, h).data
  return Uint8Array.from({ length: w * h }, (_, i) => {
    const j = i * 4
    if (skyline[j + 3] > 127) return 0
    if (pixels[j] > 125) return 1
    if (feather[j] < 4) return 0
    const red = photo[j] - Math.max(photo[j + 1], photo[j + 2])
    return red > 23 && photo[j + 1] < photo[j + 2] + 32 ? 1 : 0
  })
}

type Finish = 'silver' | 'graphite' | 'bronze'

// Wikimedia Commons crops. Source images, authors and licence links: /cars/CREDITS.txt.
// Coordinates isolate the alloy face, leaving the tyre and wheel arch in the target photo.
const sources = {
  bronze: { file: 24, credit: 'Alexander-93', x: 424, y: 329, rx: 54, ry: 72, tilt: 5 },
  silver: { file: 12, credit: 'Vauxford', x: 456, y: 328, rx: 51, ry: 76, tilt: 6 },
  graphite: { file: 24, credit: 'Alexander-93', x: 424, y: 329, rx: 54, ry: 72, tilt: 5 },
}
const textures = new Map<Finish, Promise<HTMLCanvasElement>>()

function wheelFace(style: Finish) {
  const cached = textures.get(style)
  if (cached) return cached
  const photo = new Image()
  const ref = sources[style]
  photo.src = '/cars/' + ref.file + '.jpg'
  const ready = photo.decode().then(() => {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 256
    const g = tile.getContext('2d')!
    g.translate(128, 128)
    g.scale(128 / ref.rx, 128 / ref.ry)
    g.rotate((-ref.tilt * Math.PI) / 180)
    g.drawImage(photo, -ref.x, -ref.y)
    g.resetTransform()
    if (style === 'bronze') {
      const frame = g.getImageData(0, 0, 256, 256),
        a = frame.data
      for (let j = 0; j < a.length; j += 4) {
        const light = (a[j] + 2 * a[j + 1] + a[j + 2]) / 4
        const metal = Math.min(1, light / 88, (255 - light) / 52)
        a[j] += light * 0.36 * metal
        a[j + 1] += light * 0.055 * metal
        a[j + 2] -= light * 0.28 * metal
      }
      g.putImageData(frame, 0, 0)
    }

    // Replace the donor badge with a recessed centre cap, keeping the brake and spoke detail.
    const cap = g.createLinearGradient(110, 110, 145, 145)
    cap.addColorStop(0, '#81868a')
    cap.addColorStop(0.45, '#32363b')
    cap.addColorStop(1, '#15161b')
    g.fillStyle = cap
    g.strokeStyle = '#18191b'
    g.lineWidth = 2
    g.beginPath()
    g.arc(style === 'silver' ? 115 : 118, 128, 16, 0, 2 * Math.PI)
    g.fill()
    g.stroke()

    // Feather the lip so that the edge blends into the existing sidewall.
    const mask = g.createRadialGradient(128, 128, 120, 128, 128, 128)
    mask.addColorStop(0, '#000')
    mask.addColorStop(1, 'transparent')
    g.globalCompositeOperation = 'destination-in'
    g.fillStyle = mask
    g.fillRect(0, 0, 256, 256)
    return tile
  })
  textures.set(style, ready)
  ready.catch(() => textures.delete(style))
  return ready
}

function drawRim(
  ctx: CanvasRenderingContext2D,
  face: HTMLCanvasElement,
  layer: Layer,
  raw: ImageData,
  exposure: number,
  mirror: boolean,
) {
  const { width: w, height: h, data } = raw
  const cx = layer.x * w,
    cy = layer.y * h
  const rx = (layer.width * w) / 2,
    ry = (layer.height * h) / 2
  const angle = (layer.angle * Math.PI) / 180
  // Estimate ambient exposure from the original wheel before paint or overlays.
  let total = 0,
    count = 0
  for (let v = -8; v <= 8; v++) {
    for (let u = -8; u <= 8; u++) {
      if (u * u + v * v > 64) continue
      const x = Math.round(cx + (u * rx * Math.cos(angle) - v * ry * Math.sin(angle)) / 9)
      const y = Math.round(cy + (v * ry * Math.cos(angle) + u * rx * Math.sin(angle)) / 9)
      if (x < 0 || x >= w || y < 0 || y >= h) continue
      const j = (x + w * y) * 4
      total += data[j] * 0.299 + data[j + 1] * 0.587 + data[j + 2] * 0.114
      count++
    }
  }
  const gain = Math.min(1.08, Math.max(0.57, 0.48 + total / Math.max(1, count) / 175))
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle)
  ctx.scale(mirror ? -rx : rx, ry)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.filter = 'brightness(' + (gain * exposure) / 100 + ') saturate(0.78)'
  ctx.drawImage(face, -1, -1, 2, 2)
  ctx.filter = 'none'
  const shade = ctx.createLinearGradient(0, -1, 0, 1)
  shade.addColorStop(0, 'rgba(9,10,14,.34)')
  shade.addColorStop(0.36, 'rgba(12,12,15,.03)')
  shade.addColorStop(0.82, 'rgba(20,17,15,.01)')
  shade.addColorStop(1, 'rgba(15,13,10,.15)')
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, 2 * Math.PI)
  ctx.fillStyle = shade
  ctx.fill()
  ctx.restore()
}

function drawTrim(ctx: CanvasRenderingContext2D, l: Layer, w: number, h: number) {
  ctx.save()
  ctx.translate(l.x * w, l.y * h)
  ctx.rotate((l.angle * Math.PI) / 180)
  ctx.scale((l.width * w) / 2, (l.height * h) / 2)
  ctx.beginPath()
  ctx.moveTo(-1, -0.8)
  ctx.quadraticCurveTo(0, -0.32, 1, -1)
  ctx.lineTo(0.9, 0.32)
  ctx.quadraticCurveTo(0, 1, -0.9, 0.68)
  ctx.closePath()
  ctx.fillStyle = '#191b1e'
  ctx.fill()
  ctx.restore()
}
// Fixed reference shot only. Protect glass, tyres, lamps and trim for this camera angle.
function ix35Body(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.scale(w / 440, h / 252)
  ctx.fillStyle = 'white'
  ctx.fill(
    new Path2D(
      'M18 122 L21 74 L45 36 Q57 22 79 21 L222 20 Q237 21 264 37 L329 80 Q395 91 412 109 L424 155 L400 196 L245 213 L175 190 L58 163 L17 131 Z',
    ),
  )
  ctx.fillStyle = 'black'
  for (const d of [
    'M32 48 Q58 22 104 27 L84 73 L43 66 Z',
    'M108 27 L133 29 Q165 34 195 83 L101 75 Z',
    'M148 28 L226 26 Q253 29 319 78 L209 82 Q184 46 148 28 Z',
    'M231 107 L301 117 L319 135 L278 139 Q249 136 231 107 Z',
    'M317 126 L400 111 L411 119 L386 158 L323 163 L308 139 Z',
    'M250 189 Q258 160 272 162 L316 170 L304 187 Z',
    'M260 201 L410 160 L409 213 L260 221 Z',
    'M50 142 L178 178 L180 210 L49 190 Z',
    'M20 70 L38 71 L20 85 Z',
  ])
    ctx.fill(new Path2D(d))
  for (const [x, y, rx, ry] of [
    [42, 161, 24, 44],
    [206, 199, 35, 56],
  ]) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, -0.19, 0, 2 * Math.PI)
    ctx.fill()
  }
  const pixels = ctx.getImageData(0, 0, w, h).data
  return Uint8Array.from({ length: w * h }, (_, i) => (pixels[4 * i] > 128 ? 1 : 0))
}
function chroma(d: Uint8ClampedArray, j: number) {
  const r = d[j],
    g = d[j + 1],
    b = d[j + 2],
    m = Math.max(r, g, b),
    n = Math.min(r, g, b)
  return { r, g, b, s: (m - n) / Math.max(m, 1), y: 0.299 * r + 0.587 * g + 0.114 * b }
}
export default function PhotoStudio({
  src,
  color,
  paint,
  parts,
  before,
  activatePaint,
  resetPaint,
  palette,
}: {
  activatePaint: () => void
  resetPaint: () => void
  palette: import('react').ReactNode
  src: string
  color: string
  paint: boolean
  parts: ModPart[]
  before: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    raw = useRef<ImageData | null>(null),
    region = useRef<Uint8Array | null>(null),
    mask = useRef(new Uint8Array(0)),
    last = useRef<Pt | null>(null)
  const closeup = useRef<HTMLCanvasElement>(null)
  const defaultSample = useRef(-1)
  const [tool, setTool] = useState('pick'),
    [size, setSize] = useState(25),
    [tol, setTol] = useState(38),
    [sample, setSample] = useState(-1)
  const [status, setStatus] = useState('Opening photo…'),
    [revision, bump] = useState(0),
    [layers, setLayers] = useState(() => preset(src))
  const [manual, setManual] = useState<string[]>([]),
    [undo, setUndo] = useState<Uint8Array[]>([])
  const wheels = parts.find((p) => p.category === 'Wheels')
  const [stock, setStock] = useState(false)
  const [split, setSplit] = useState(false)
  const [line, setLine] = useState(45)
  const [coat, setCoat] = useState('Gloss')
  const enabled = [
    ...new Set([
      ...manual,
      ...(wheels ? ['left', 'right'] : []),
      ...parts.flatMap((p) => (['spoiler', 'skirt'].includes(p.visual) ? [p.visual] : [])),
    ]),
  ].filter((k) => !stock || (k !== 'left' && k !== 'right'))
  const names: Record<string, string> = {
    left: 'Left wheel',
    right: 'Right wheel',
    spoiler: 'Spoiler',
    skirt: 'Side skirt',
  }
  const [placed, setPlaced] = useState<string[]>(() =>
    src === '/cars/0.jpg' ? Object.keys(positions) : src === '/cars/1.jpg' ? ['left', 'right'] : [],
  )
  const visible = enabled.filter((k) => placed.includes(k))
  const missing = enabled.filter((k) => !placed.includes(k))
  const hasRims = enabled.includes('left') || enabled.includes('right')
  const [finish, setFinish] = useState<Finish | null>(null)
  const style = finish ?? (wheels?.visual === 'dark' ? 'graphite' : 'silver')
  const [tile, setTile] = useState<{ style: Finish; image: HTMLCanvasElement } | null>(null)
  const [exposure, setExposure] = useState(100)
  const [mirror, setMirror] = useState(true)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!hasRims) return
    let active = true
    setFailed(false)
    wheelFace(style)
      .then((image) => {
        if (active) setTile({ style, image })
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [style, hasRims])
  useEffect(() => {
    setFinish(null)
    setStock(false)
    setManual((old) => old.filter((k) => k !== 'left' && k !== 'right'))
  }, [wheels?.id])
  const selected = enabled.includes(tool) ? layers[tool] : null
  const refresh = () => bump((v) => v + 1)
  useEffect(() => {
    let alive = true
    const image = new Image()
    image.onload = async () => {
      if (!alive || !ref.current) return
      const c = ref.current,
        scale = Math.min(1, 1200 / image.width, 1000 / image.height)
      const w = (c.width = Math.round(image.width * scale)),
        h = (c.height = Math.round(image.height * scale))
      const ctx = c.getContext('2d', { willReadFrequently: true })!
      ctx.drawImage(image, 0, 0, w, h)
      raw.current = ctx.getImageData(0, 0, w, h)
      mask.current = new Uint8Array(w * h)
      setStatus('Detecting vehicle…')
      try {
        const area =
          src === '/cars/0.jpg'
            ? civicBody(w, h, raw.current.data)
            : src === '/cars/1.jpg'
              ? ix35Body(w, h)
              : await segment(image, w, h)
        if (!alive) return
        region.current = area
        const d = raw.current.data
        // Sample the most frequent colour family, avoiding windows and bright reflections.
        const groups = new Map<number, number[]>()
        for (let y = Math.floor(0.37 * h); y < 0.73 * h; y += 3)
          for (let x = Math.floor(w * 0.12); x < w * 0.88; x += 3) {
            const i = y * w + x
            if (area[i] !== 1) continue
            const p = chroma(d, i * 4)
            if (p.y < 45 || p.y > 234) continue
            const key =
              p.s < 0.23 ? -1 : Math.round((Math.atan2(p.b - p.g, p.r - p.g) * 6) / Math.PI)
            if (!groups.has(key)) groups.set(key, [])
            groups.get(key)!.push(i)
          }
        const ranked = [...groups.entries()].sort(
          ([a, x], [b, y]) => y.length * (b === -1 ? 1 : 2) - x.length * (a === -1 ? 1 : 2),
        )
        const group = ranked[0]?.[1] ?? []
        group.sort((a, b) => chroma(d, a * 4).y - chroma(d, b * 4).y)
        const best =
          src === '/cars/0.jpg'
            ? Math.round(0.55 * h) * w + Math.round(0.3 * w)
            : (group[Math.floor(group.length * 0.55)] ?? -1)
        defaultSample.current = best
        setSample(best)
        setStatus(
          src === '/cars/0.jpg'
            ? 'Civic body selected. Refine the edges with the brush or eraser.'
            : 'Tap the body to sample paint. Use the eraser to protect windows and lights.',
        )
      } catch {
        if (alive) setStatus('Automatic selection unavailable. Brush over the bodywork.')
      }
      if (alive) refresh()
    }
    image.onerror = () => setStatus('Cannot open image. Choose another photo.')
    image.src = src
    return () => {
      alive = false
    }
  }, [src])
  useEffect(() => {
    const input = raw.current,
      c = ref.current
    if (!input || !c) return
    const ctx = c.getContext('2d')!,
      d = input.data,
      w = c.width,
      h = c.height
    if (before) {
      ctx.putImageData(input, 0, 0)
      return
    }
    const out = new ImageData(new Uint8ClampedArray(d), w, h),
      dest = out.data
    const base = sample >= 0 ? chroma(d, sample * 4) : null
    const rgb = [1, 3, 5].map((j) => parseInt(color.slice(j, j + 2), 16))
    const target = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]
    function surface(value: number, index: number) {
      if (coat === 'Satin') return value * 0.82 + Math.min(15, value * 0.25)
      if (coat === 'Metallic') {
        const fleck = (Math.imul(index, 0x9e3779b1) >>> 24) / 255 - 0.5
        return value + Math.min(1, value / 65) * (fleck * 12 + 4)
      }
      return value
    }
    if (paint)
      for (let i = 0; i < w * h; i++) {
        const j = i * 4,
          m = mask.current[i]
        if (m === 2 || (!m && (!base || !region.current?.[i]))) continue
        const p = chroma(d, j)
        // The Civic reference has red bodywork and strong white sky reflections.
        // Preserve neutral glass, tyre rubber and reflected highlights while swapping paint.
        if (!m && src === '/cars/0.jpg') {
          const red = p.r - (p.g + p.b) / 2
          if (red < 4) continue
          const opacity = Math.min(1, (red - 4) / 10)
          const reflection = Math.max(0, (p.g + p.b) / 2 - red * 0.18)
          const diffuse = Math.max(0, p.r - reflection) / 228
          for (let k = 0; k < 3; k++) {
            const shade = Math.min(255, reflection + rgb[k] * diffuse)
            dest[j + k] = d[j + k] * (1 - opacity) + surface(shade, i) * opacity
          }
          continue
        }
        let a = 1
        if (!m && base) {
          if (region.current?.[i] === 2 && (base.s <= 0.23 || p.s < Math.max(0.35, base.s * 0.67)))
            continue
          const u = p.r - p.g,
            v = p.b - p.g,
            U = base.r - base.g,
            V = base.b - base.g
          const cos = (u * U + v * V) / Math.max(1, Math.hypot(u, v) * Math.hypot(U, V))
          const diff = base.s > 0.23 ? Math.acos(Math.min(1, Math.max(-1, cos))) : p.s
          const limit = (tol / 100) * (base.s > 0.23 ? 1.5 : 0.6)
          a =
            Math.min(1, Math.max(0, (limit - diff) / (0.32 * limit))) *
            Math.min(1, Math.max(0, (p.y - 14) / 30), Math.max(0, (250 - p.y) / 26))
          if (base.s > 0.23) a *= Math.min(1, Math.max(0, (p.s - 0.07) / 0.21))
          if (base.s <= 0.23) {
            const cutoff = base.y * (0.69 - (0.45 * tol) / 100)
            a *= Math.min(1, Math.max(0, (p.y - cutoff) / 21))
            if (src !== '/cars/1.jpg' && base.y > 115 && i < w * h * 0.36 && p.y < base.y * 0.94)
              a *= 0.05
            if (base.y < 82) a *= Math.min(1, Math.max(0, (base.y * 2 - p.y) / 24))
          }
        }
        const refL = base?.y ?? 115
        const ratio = (p.y + 25) / (refL + 25)
        const lum = Math.min(255, Math.max(0, target * Math.pow(ratio, 0.8) + (p.y - refL) * 0.28))
        for (let k = 0; k < 3; k++) {
          const shade = Math.min(
            255,
            (rgb[k] * lum) / Math.max(1, target) + Math.max(0, lum - target) * 0.4,
          )
          dest[j + k] = d[j + k] * (1 - a) + a * surface(shade, i)
        }
      }
    ctx.putImageData(out, 0, 0)
    for (const key of visible) {
      if (key === 'left' || key === 'right') {
        if (tile?.style === style) drawRim(ctx, tile.image, layers[key], input, exposure, mirror)
      } else drawTrim(ctx, layers[key], w, h)
    }
    const detail = closeup.current?.getContext('2d')
    if (detail) {
      detail.fillStyle = '#211e22'
      detail.fillRect(0, 0, 720, 300)
      ;['left', 'right'].forEach((key, n) => {
        const layer = layers[key],
          length = Math.max(layer.width * w, layer.height * h) * 1.45
        detail.save()
        detail.beginPath()
        detail.rect(n * 362, 0, 358, 300)
        detail.clip()
        detail.drawImage(
          c,
          layer.x * w - length * 0.6,
          layer.y * h - length / 2,
          length * 1.2,
          length,
          n * 362,
          0,
          360,
          300,
        )
        detail.restore()
      })
    }
  }, [
    src,
    color,
    paint,
    before,
    sample,
    tol,
    coat,
    revision,
    layers,
    visible.join(),
    tile,
    style,
    exposure,
    mirror,
  ])
  function point(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(0.9999, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(0.9999, (e.clientY - r.top) / r.height)),
    }
  }
  function draw(e: PointerEvent<HTMLCanvasElement>) {
    if (!raw.current || before) return
    const c = e.currentTarget,
      w = c.width,
      h = c.height,
      p = point(e)
    if (selected) {
      if (!placed.includes(tool)) setPlaced([...placed, tool])
      setLayers((old) => ({ ...old, [tool]: { ...old[tool], ...p } }))
      return
    }
    if (tool === 'pick') {
      setSample(Math.floor(p.y * h) * w + Math.floor(p.x * w))
      return
    }
    if (!['brush', 'erase'].includes(tool)) return
    const prev = last.current ?? p,
      R = (size * w) / 1000,
      steps = Math.max(
        1,
        Math.ceil(Math.hypot((prev.x - p.x) * w, (prev.y - p.y) * h) / Math.max(1, R / 2)),
      )
    for (let t = 1; t <= steps; t++) {
      const x = (prev.x + ((p.x - prev.x) * t) / steps) * w,
        y = (prev.y + ((p.y - prev.y) * t) / steps) * h
      for (let row = Math.max(0, Math.floor(y - R)); row < Math.min(h, y + R); row++) {
        const span = Math.sqrt(Math.max(0, R * R - (y - row) ** 2))
        mask.current.fill(
          tool === 'brush' ? 1 : 2,
          row * w + Math.max(0, Math.floor(x - span)),
          row * w + Math.min(w, Math.ceil(x + span)),
        )
      }
    }
    last.current = p
    refresh()
  }
  function download() {
    const a = document.createElement('a')
    a.download = 'AutoLab-design.png'
    a.href = ref.current!.toDataURL()
    a.click()
  }
  return (
    <div className="studio">
      <div className="studio-stage">
        <canvas
          ref={ref}
          aria-label="Paint vehicle body"
          onPointerDown={(e) => {
            if (before) return
            if (split) setSplit(false)
            e.currentTarget.setPointerCapture(e.pointerId)
            last.current = null
            if (tool === 'brush' || tool === 'erase')
              setUndo((h) => [...h.slice(-7), mask.current.slice()])
            draw(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) draw(e)
          }}
          onPointerUp={() => {
            last.current = null
          }}
        />
        {split && !before && (
          <>
            <img alt="" src={src} style={{ clipPath: 'inset(0 ' + (100 - line) + '% 0 0)' }} />
            <i style={{ left: line + '%' }} />
            <span>Original</span>
            <span>Design</span>
          </>
        )}
      </div>
      <div className="finish-row">
        <button
          className="secondary"
          aria-pressed={split && !before}
          disabled={before}
          onClick={() => setSplit(!split)}
        >
          Split view
        </button>
        {split && !before ? (
          <input
            type="range"
            aria-label="Comparison divider"
            min={0}
            max={100}
            value={line}
            onChange={(e) => setLine(+e.target.value)}
          />
        ) : (
          <small>Compare your design with the original photo</small>
        )}
      </div>
      <div className="finish-row">
        <strong>Wheels</strong>
        <button
          aria-pressed={!hasRims}
          disabled={before}
          onClick={() => {
            setStock(true)
            setManual((old) => old.filter((k) => k !== 'left' && k !== 'right'))
            setTool('pick')
          }}
        >
          Factory
        </button>
        {(['silver', 'graphite', 'bronze'] as const).map((f) => (
          <button
            key={f}
            disabled={before}
            aria-pressed={hasRims && style === f}
            onClick={() => {
              setStock(false)
              if (!wheels) setManual((old) => [...new Set([...old, 'left', 'right'])])
              setFinish(f)
            }}
          >
            <RimIcon finish={f} />
            {f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>
      <div className="finish-row">
        <strong>Paint</strong>
        {['Gloss', 'Satin', 'Metallic'].map((kind) => (
          <button
            key={kind}
            disabled={before}
            aria-pressed={kind === coat}
            onClick={() => {
              setCoat(kind)
              activatePaint()
            }}
          >
            {kind}
          </button>
        ))}
        <button disabled={before} onClick={resetPaint}>
          Original paint
        </button>
      </div>
      {palette}
      {hasRims && (
        <details>
          <summary>Wheel detail &amp; lighting</summary>
          {missing.every((k) => k !== 'left' && k !== 'right') && !before && (
            <canvas
              className="rim-detail"
              ref={closeup}
              width={720}
              height={300}
              aria-label="Magnified left and right wheel positions"
            />
          )}
          <div className="actions">
            <button className="secondary" disabled={before} onClick={() => setMirror(!mirror)}>
              Flip rims
            </button>
          </div>
          <label>
            Exposure · {exposure}%
            <input
              type="range"
              min={60}
              max={145}
              disabled={before}
              value={exposure}
              onChange={(e) => setExposure(Number(e.target.value))}
            />
          </label>
          <small>
            Visual sample only. Export a PNG to keep this finish. The quoted product is unchanged.
          </small>
          <small>
            Adapted rim photo · {sources[style].credit} ·{' '}
            <a href="/cars/CREDITS.txt" target="_blank" rel="noreferrer">
              Source and CC BY-SA 4.0
            </a>
          </small>
          {failed && <small role="alert">Wheel photo unavailable. Check local car assets.</small>}
        </details>
      )}
      {missing.length > 0 && (
        <div className="actions">
          <small>Place on photo</small>
          {missing.map((k) => (
            <button key={k} className={tool === k ? '' : 'secondary'} onClick={() => setTool(k)}>
              {names[k]}
            </button>
          ))}
        </div>
      )}
      {selected && <small>{names[tool]} · Tap its centre in the photo.</small>}
      <small role="status">
        {before ? 'Original photo' : !paint ? 'Select paint to preview. ' + status : status}
      </small>
      <div className="actions">
        {Object.entries({ pick: 'Sample colour', brush: 'Brush', erase: 'Eraser' }).map(([k, n]) =>
          src === '/cars/0.jpg' && k === 'pick' ? null : (
            <button
              disabled={before}
              key={k}
              className={tool === k ? '' : 'secondary'}
              onClick={() => setTool(k)}
            >
              {n}
            </button>
          ),
        )}
        <button
          className="secondary"
          disabled={!undo.length}
          onClick={() => {
            mask.current = new Uint8Array(undo[undo.length - 1])
            setUndo(undo.slice(0, -1))
            refresh()
          }}
        >
          Undo
        </button>
        <button
          className="secondary"
          onClick={() => {
            setUndo([])
            mask.current.fill(0)
            setSample(-1)
            setTool('brush')
            refresh()
          }}
        >
          Clear selection
        </button>
        <button
          className="secondary"
          onClick={() => {
            mask.current.fill(0)
            setUndo([])
            setSample(defaultSample.current)
            setTool('pick')
            refresh()
          }}
        >
          Restore mask
        </button>
      </div>
      {tool === 'pick' ? (
        src === '/cars/0.jpg' ? null : (
          <label>
            Colour tolerance
            <input
              type="range"
              min="5"
              max="100"
              value={tol}
              onChange={(e) => setTol(+e.target.value)}
            />
          </label>
        )
      ) : (
        !selected && (
          <label>
            Brush size
            <input
              type="range"
              min="2"
              max="85"
              value={size}
              onChange={(e) => setSize(+e.target.value)}
            />
          </label>
        )
      )}
      <details open={missing.length > 0 || undefined}>
        <summary>Position wheels and trim</summary>
        <small>
          Select each rim and tap its centre. Match the metal edge, leaving the tyre visible.
          Preview parts are excluded from the quote.
        </small>
        <div className="actions">
          {Object.entries(names).map(([k, n]) => (
            <button
              key={k}
              className={tool === k ? '' : 'secondary'}
              onClick={() => {
                if (k === 'left' || k === 'right') setStock(false)
                if (!enabled.includes(k)) setManual([...manual, k])
                setTool(k)
              }}
            >
              {enabled.includes(k) ? '' : '＋ '}
              {n}
            </button>
          ))}
        </div>
        {selected && (
          <>
            {(['width', 'height', 'angle'] as const).map((k, i) => (
              <label key={k}>
                {['Width', 'Height', 'Angle'][i]}
                <input
                  type="range"
                  min={i === 2 ? -90 : 0.01}
                  max={i === 2 ? 90 : 0.95}
                  step={i === 2 ? 1 : 0.001}
                  value={selected[k]}
                  onChange={(e) =>
                    setLayers({ ...layers, [tool]: { ...selected, [k]: +e.target.value } })
                  }
                />
              </label>
            ))}
            <button
              className="secondary"
              onClick={() => {
                setLayers({ ...layers, [tool]: preset(src)[tool] })
                if (!['/cars/0.jpg', '/cars/1.jpg'].includes(src))
                  setPlaced(placed.filter((k) => k !== tool))
              }}
            >
              Reset position
            </button>
            {manual.includes(tool) && (
              <button
                className="secondary"
                onClick={() => {
                  setManual(manual.filter((k) => k !== tool))
                  setTool('pick')
                }}
              >
                Remove preview
              </button>
            )}
          </>
        )}
      </details>
      <button
        className="secondary"
        disabled={before || (hasRims && tile?.style !== style)}
        onClick={download}
      >
        Download PNG
      </button>
    </div>
  )
}

function RimIcon({ finish }: { finish: Finish }) {
  const [icon, setIcon] = useState('')
  useEffect(() => {
    let active = true
    wheelFace(finish)
      .then((tile) => {
        if (active) setIcon(tile.toDataURL())
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [finish])
  return icon ? <img alt="" width={24} height={24} src={icon} /> : null
}
