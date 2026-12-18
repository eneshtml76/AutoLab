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
      left: { x: 0.1, y: 0.634, width: 0.059, height: 0.22, angle: -7 },
      right: { x: 0.465, y: 0.759, width: 0.084, height: 0.272, angle: -8 },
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
function part(ctx: CanvasRenderingContext2D, k: string, l: Layer, w: number, h: number, dark: boolean) {
  ctx.save()
  ctx.translate(l.x * w, l.y * h)
  ctx.rotate((l.angle * Math.PI) / 180)
  ctx.scale((l.width * w) / 2, (l.height * h) / 2)
  const metal = ctx.createLinearGradient(-1, -1, 1, 1)
  ;(dark
    ? ['#111', '#606368', '#15171d', '#373d45']
    : ['#767b7f', '#fff', '#959ca3', '#e2e5e9']
  ).forEach((c, i) => metal.addColorStop(i / 3, c))
  const circle = (r: number, c: string | CanvasGradient) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
  }
  if (k === 'left' || k === 'right') {
    circle(1, '#101115')
    circle(0.97, metal)
    circle(0.9, '#15161a')
    circle(0.72, '#393c40')
    for (let i = 0; i < (dark ? 10 : 5); i++) {
      ctx.rotate((Math.PI * 2) / (dark ? 10 : 5))
      ctx.fillStyle = metal
      ctx.beginPath()
      ctx.moveTo(-0.13, 0.11)
      ctx.lineTo(-0.09, 0.88)
      ctx.lineTo(0.1, 0.925)
      ctx.lineTo(0.08, 0.13)
      ctx.fill()
    }
    circle(0.23, metal)
    circle(0.11, '#222')
  } else {
    ctx.beginPath()
    ctx.moveTo(-1, -0.8)
    ctx.quadraticCurveTo(0, -0.32, 1, -1)
    ctx.lineTo(0.9, 0.32)
    ctx.quadraticCurveTo(0, 1, -0.9, 0.68)
    ctx.closePath()
    ctx.fillStyle = dark ? '#191b1e' : metal
    ctx.fill()
  }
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
  palette,
}: {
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
  const [tool, setTool] = useState('pick'),
    [size, setSize] = useState(25),
    [tol, setTol] = useState(38),
    [sample, setSample] = useState(-1)
  const [status, setStatus] = useState('Fotoğraf açılıyor…'),
    [revision, bump] = useState(0),
    [layers, setLayers] = useState(() => preset(src))
  const [manual, setManual] = useState<string[]>([]),
    [undo, setUndo] = useState<Uint8Array[]>([])
  const wheels = parts.find((p) => p.category === 'Wheels')
  const enabled = [
    ...new Set([
      ...manual,
      ...(wheels ? ['left', 'right'] : []),
      ...parts.flatMap((p) => (['spoiler', 'skirt'].includes(p.visual) ? [p.visual] : [])),
    ]),
  ]
  const names: Record<string, string> = {
    left: 'Sol jant',
    right: 'Sağ jant',
    spoiler: 'Spoiler',
    skirt: 'Marşpiyel',
  }
  const [placed, setPlaced] = useState<string[]>(() =>
    src === '/cars/0.jpg' ? Object.keys(positions) : src === '/cars/1.jpg' ? ['left', 'right'] : [],
  )
  const visible = enabled.filter((k) => placed.includes(k))
  const missing = enabled.filter((k) => !placed.includes(k))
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
      setStatus('Araç algılanıyor…')
      try {
        const area = src === '/cars/1.jpg' ? ix35Body(w, h) : await segment(image, w, h)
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
            const key = p.s < 0.23 ? -1 : Math.round((Math.atan2(p.b - p.g, p.r - p.g) * 6) / Math.PI)
            if (!groups.has(key)) groups.set(key, [])
            groups.get(key)!.push(i)
          }
        const ranked = [...groups.entries()].sort(
          ([a, x], [b, y]) => y.length * (b === -1 ? 1 : 2) - x.length * (a === -1 ? 1 : 2),
        )
        const group = ranked[0]?.[1] ?? []
        group.sort((a, b) => chroma(d, a * 4).y - chroma(d, b * 4).y)
        const best = group[Math.floor(group.length * 0.55)] ?? -1
        setSample(best)
        setStatus('Kaportaya dokunarak renk örneği al. Cam ve farları silgiyle koruyabilirsin.')
      } catch {
        if (alive) setStatus('Otomatik seçim yapılamadı. Fırçayla kaportayı işaretle.')
      }
      if (alive) refresh()
    }
    image.onerror = () => setStatus('Görsel açılamadı. Başka bir fotoğraf seç.')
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
    if (paint)
      for (let i = 0; i < w * h; i++) {
        const j = i * 4,
          m = mask.current[i]
        if (m === 2 || (!m && (!base || !region.current?.[i]))) continue
        const p = chroma(d, j)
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
          dest[j + k] = d[j + k] * (1 - a) + a * shade
        }
      }
    ctx.putImageData(out, 0, 0)
    for (const key of visible)
      part(
        ctx,
        key,
        layers[key],
        w,
        h,
        key === 'spoiler' || key === 'skirt' || wheels?.visual === 'dark',
      )
  }, [src, color, paint, before, sample, tol, revision, layers, visible.join(), wheels?.visual])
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
    a.download = 'AutoLab-tasarim.png'
    a.href = ref.current!.toDataURL()
    a.click()
  }
  return (
    <div className="studio">
      <canvas
        ref={ref}
        aria-label="Fotoğraf üzerinde kaporta boyası"
        onPointerDown={(e) => {
          if (before) return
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
      {palette}
      {missing.length > 0 && (
        <div className="actions">
          <small>Fotoğrafa yerleştir</small>
          {missing.map((k) => (
            <button key={k} className={tool === k ? '' : 'secondary'} onClick={() => setTool(k)}>
              {names[k]}
            </button>
          ))}
        </div>
      )}
      {selected && <small>{names[tool]} için fotoğrafta merkez noktasına dokun.</small>}
      <small role="status">
        {before ? 'Orijinal fotoğraf' : !paint ? 'Önizlemek için bir boya seç. ' + status : status}
      </small>
      <div className="actions">
        {Object.entries({ pick: 'Renk örneği', brush: 'Fırça', erase: 'Silgi' }).map(([k, n]) => (
          <button
            disabled={before}
            key={k}
            className={tool === k ? '' : 'secondary'}
            onClick={() => setTool(k)}
          >
            {n}
          </button>
        ))}
        <button
          className="secondary"
          disabled={!undo.length}
          onClick={() => {
            mask.current = new Uint8Array(undo[undo.length - 1])
            setUndo(undo.slice(0, -1))
            refresh()
          }}
        >
          Geri al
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
          Seçimi sil
        </button>
      </div>
      {tool === 'pick' ? (
        <label>
          Renk toleransı
          <input type="range" min="5" max="100" value={tol} onChange={(e) => setTol(+e.target.value)} />
        </label>
      ) : (
        !selected && (
          <label>
            Fırça boyutu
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
      <details open={enabled.length > 0 || undefined}>
        <summary>Jant ve dış parçaları konumlandır</summary>
        <small>
          Temsili parçayı seçip fotoğrafta geleceği yere dokun. Sonra sürükleyip boyutunu ayarla.
          Buradaki denemeler fiyat listesine eklenmez.
        </small>
        <div className="actions">
          {Object.entries(names).map(([k, n]) => (
            <button
              key={k}
              className={tool === k ? '' : 'secondary'}
              onClick={() => {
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
                {['En', 'Boy', 'Açı'][i]}
                <input
                  type="range"
                  min={i === 2 ? -90 : 0.01}
                  max={i === 2 ? 90 : 0.95}
                  step={i === 2 ? 1 : 0.005}
                  value={selected[k]}
                  onChange={(e) =>
                    setLayers({ ...layers, [tool]: { ...selected, [k]: +e.target.value } })
                  }
                />
              </label>
            ))}
            {manual.includes(tool) && (
              <button
                className="secondary"
                onClick={() => {
                  setManual(manual.filter((k) => k !== tool))
                  setTool('pick')
                }}
              >
                Denemeyi kaldır
              </button>
            )}
          </>
        )}
      </details>
      <button className="secondary" disabled={before} onClick={download}>
        Tasarımı PNG olarak indir
      </button>
    </div>
  )
}
