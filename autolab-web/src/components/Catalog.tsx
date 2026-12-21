import { photos } from '../photos'
import { useState, useEffect } from 'react'
import type { VehicleInput } from '../types'

export type Car = VehicleInput & {
  weight?: number
  trim?: string
  body?: string
  generation?: string
  end?: string
  price?: number
}
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')
export const title = (v: Car) => v.brand + ' ' + v.model
export const localPhoto = (v: Car) => {
  const n = norm(title(v))
    .replace('mercedesamg', 'mercedesbenz')
    .replace('mercedesbenzamg', 'mercedesbenz')
    .replace('toyotagrsupra', 'toyotasupra')
    .replace('fiategea', 'fiattipo')
    .replace('vwgolf', 'volkswagengolf')
  return photos.find(
    (x) => n.startsWith(norm(x.name)) && !/^[0-9]/.test(n.slice(norm(x.name).length)),
  )
}
export const picks: Car[] = [
  ['Honda', 'Civic FC5', 2017, 125, 152, 196, 11.6, 1.6, 'CVT', 'Front'],
  ['Hyundai', 'ix35', 2013, 135, 164, 178, 11.1, 1.6, 'Manual', 'Front'],
  ['BMW', 'M3 G80', 2020, 480, 550, 250, 4.2, 3, 'Manual', 'Rear'],
  ['Mercedes-Benz', 'C63 AMG W205', 2016, 476, 650, 250, 4.1, 4, 'Automatic', 'Rear'],
  ['Audi', 'RS6 C8', 2019, 600, 800, 250, 3.6, 4, 'Automatic', '4x4'],
  ['Toyota', 'Supra A90', 2019, 340, 500, 250, 4.3, 3, 'Automatic', 'Rear'],
  ['Porsche', '911 Carrera 992', 2020, 385, 450, 293, 4.2, 3, 'PDK', 'Rear'],
  ['Volkswagen', 'Golf GTI', 2021, 245, 370, 250, 6.2, 2, 'DSG', 'Front'],
  ['Toyota', 'Corolla 1.6', 2019, 132, 160, 190, 10.2, 1.6, 'CVT', 'Front'],
  ['Renault', 'Megane 1.5 dCi', 2017, 110, 250, 190, 11.6, 1.5, 'EDC', 'Front'],
  ['Ford', 'Focus 1.5 EcoBlue', 2019, 120, 300, 193, 10.2, 1.5, 'Manual', 'Front'],
  ['Fiat', 'Egea 1.4', 2020, 95, 127, 185, 11.5, 1.4, 'Manual', 'Front'],
  ['Tesla', 'Model 3 Performance', 2021, 513, 660, 261, 3.3, 0, 'Single speed', '4x4'],
  ['BMW', '320i F30', 2016, 184, 270, 235, 7.3, 2, 'Automatic', 'Rear'],
  ['Mercedes-Benz', 'C200 W206', 2022, 204, 300, 246, 7.3, 1.5, 'Automatic', 'Rear'],
  ['Nissan', 'GT-R R35', 2017, 570, 637, 315, 2.9, 3.8, 'DCT', '4x4'],
].map(([b, m, y, h, t, s, a, d, g, w], i) => ({
  brand: String(b),
  model: String(m),
  year: +y,
  horsepower: +h,
  torque: +t,
  topSpeed: +s,
  acceleration: +a,
  engineDisplacement: +d,
  transmission: String(g),
  drivetrain: String(w),
  fuelType: i === 12 ? 'Electric' : i === 9 || i === 10 ? 'Diesel' : 'Petrol',
  trim: 'Sample trim',
}))
type Row = [
  string,
  string,
  number,
  string,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  string,
  number,
  string,
  string,
  string,
]
let promise: Promise<Row[]> | undefined
const tr: Record<string, string> = {
  gasoline: 'Petrol',
  petrol: 'Petrol',
  diesel: 'Diesel',
  automatic: 'Automatic',
  manual: 'Manual',
  'front wheel drive': 'Front',
  'rear wheel drive': 'Rear',
  'all wheel drive (awd)': '4x4',
  full: '4x4',
}
const translate = (x: string) => tr[x.toLowerCase()] || x
function car(r: Row): Car {
  const [
    brand,
    model,
    year,
    trim,
    horsepower,
    torque,
    topSpeed,
    acceleration,
    engineDisplacement,
    fuelType,
    transmission,
    drivetrain,
    weight,
    body,
    generation,
    end,
  ] = r
  return {
    brand,
    model,
    year,
    trim,
    horsepower,
    torque,
    topSpeed,
    acceleration,
    engineDisplacement,
    fuelType: translate(fuelType),
    transmission: translate(transmission),
    drivetrain: translate(drivetrain),
    weight,
    body,
    generation,
    end,
  }
}
export function Finder({ choose }: { choose: (v: Car) => void }) {
  const [rows, setRows] = useState<Row[]>([]),
    [query, setQuery] = useState(''),
    [error, setError] = useState(false)
  const [year, setYear] = useState(''),
    [limit, setLimit] = useState(24)
  useEffect(() => {
    promise ??= fetch('/data/cars.json').then((r) => r.json())
    promise.then(setRows).catch(() => {
      promise = undefined
      setError(true)
    })
  }, [])
  const words = query.trim().split(/\s+/).map(norm)
  const matches = (s: string) => words.every((w) => s.includes(w))
  const quick = picks.filter(
    (v) => (!year || +year === v.year) && matches(norm(title(v) + v.year + ' ' + v.horsepower)),
  )
  const found = rows.filter(
    (r) =>
      (!year || (+year >= r[2] && +year <= Number(r[15] || r[2]))) &&
      (!query || matches(norm(r[0] + r[1] + r[3] + r[14] + r[2] + ' ' + r[4]))),
  )
  const total = quick.length + found.length
  return (
    <div className="finder">
      <div className="searchline">
        <input
          aria-label="Find a vehicle"
          placeholder="Search make, model, engine or HP"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(24)
          }}
        />
        <input
          aria-label="Model year"
          type="number"
          placeholder="Year"
          value={year}
          onChange={(e) => {
            setYear(e.target.value)
            setLimit(24)
          }}
        />
      </div>
      <small>
        {error
          ? 'Catalogue unavailable. Sample vehicles are available.'
          : rows.length
            ? total.toLocaleString('en-GB') + ' results · Check model years and engine variant.'
            : 'Loading catalogue…'}
      </small>
      <div className="lookup">
        {[...quick, ...found.slice(0, limit).map(car)].map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => choose({ ...v, year: year ? Number(year) : v.year })}
          >
            {localPhoto(v) && (
              <img className="mini-car" loading="lazy" alt="" src={localPhoto(v)?.src} />
            )}
            <b>
              {title(v)} · {v.horsepower} HP
            </b>
            <small>
              {v.year}
              {v.end && v.end !== String(v.year) ? '–' + v.end : ''} · {v.trim} {v.body}{' '}
              {v.generation}
            </small>
          </button>
        ))}
        {found.length > limit && (
          <button type="button" onClick={() => setLimit(limit + 40)}>
            Show more
          </button>
        )}
      </div>
    </div>
  )
}

const requests = new Map<string, Promise<string>>()
export function Photo({ v }: { v: Car }) {
  const local = localPhoto(v),
    [remote, setRemote] = useState(''),
    [failed, setFailed] = useState(false)
  const q = title(v).trim()
  const allowed = !!v.trim && !('id' in v)
  useEffect(() => {
    setRemote('')
    setFailed(false)
    if (!allowed || !q || v.photo || local) return
    let live = true
    const timer = setTimeout(() => {
      if (!requests.has(q))
        requests.set(
          q,
          fetch(
            'https://en.wikipedia.org/api/rest_v1/page/summary/' +
              encodeURIComponent(q.replaceAll(' ', '_')),
            { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) },
          )
            .then((r) => r.json())
            .then((d) =>
              d.thumbnail?.source?.startsWith('https://upload.wikimedia.org/')
                ? d.thumbnail.source
                : '',
            )
            .catch(() => ''),
        )
      requests.get(q)!.then((src) => {
        if (live) {
          setRemote(src)
          setFailed(!src)
        }
      })
    }, 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [q, allowed, local, v.photo])
  const src = v.photo || local?.src || remote
  return (
    <div className="vehicle-image">
      {src && !failed ? (
        <>
          <img
            className="backdrop"
            aria-hidden="true"
            alt=""
            src={src}
            referrerPolicy="no-referrer"
          />
          <img src={src} alt={q} referrerPolicy="no-referrer" onError={() => setFailed(true)} />
          {!v.photo && (
            <a
              target="_blank"
              rel="noreferrer"
              href={
                local?.url ||
                'https://en.wikipedia.org/wiki/' + encodeURIComponent(q.replaceAll(' ', '_'))
              }
            >
              {local ? local.author + ' · ' + local.license : 'Wikipedia'} · representative model
            </a>
          )}
        </>
      ) : (
        <div className="blank-photo">
          <strong>{q || 'Vehicle photo'}</strong>
          <small>{!failed && allowed ? 'Looking for a photo…' : 'Add your own photo.'}</small>
          {q && (
            <a
              className="morephotos"
              href={
                'https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=' +
                encodeURIComponent(q)
              }
              target="_blank"
              rel="noreferrer"
            >
              Search Commons ↗
            </a>
          )}
        </div>
      )}
    </div>
  )
}
export function Upload({ change }: { change: (url: string | null) => void }) {
  const [err, setErr] = useState('')
  async function read(f: File) {
    try {
      setErr('')
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || f.size > 10485760)
        throw Error()
      const img = await createImageBitmap(f)
      const c = document.createElement('canvas'),
        scale = Math.min(1, 1080 / Math.max(img.width, img.height))
      c.width = Math.max(1, Math.round(img.width * scale))
      c.height = Math.max(1, Math.round(img.height * scale))
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      img.close()
      for (const quality of [0.87, 0.7, 0.48, 0.3]) {
        const data = c.toDataURL('image/jpeg', quality)
        if (data.length <= 400000) {
          change(data)
          return
        }
      }
      throw Error()
    } catch {
      setErr('Choose a JPEG, PNG or WebP under 10 MB.')
    }
  }
  return (
    <div className="upload">
      <label>
        Upload photo
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void read(f)
            e.target.value = ''
          }}
        />
      </label>
      <button type="button" className="secondary" onClick={() => change(null)}>
        Remove upload
      </button>
      {err && <small role="alert">{err}</small>}
    </div>
  )
}
