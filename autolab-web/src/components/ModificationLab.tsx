import { localPhoto, Upload } from './Catalog'
import { lazy, Suspense, useEffect, useState } from 'react'
const PhotoStudio = lazy(() => import('./PhotoStudio'))
import { api } from '../services/api'
import type { Vehicle } from '../types'

export interface ModPart {
  id: string
  category: string
  name: string
  minPrice: number
  maxPrice: number
  source: string
  sourceUrl: string
  note: string
  visual: string
}
export interface ModData {
  color: string
  partIds: string[]
  catalog: ModPart[]
  saved: boolean
  priceDate: string
  totalMin: number
  totalMax: number
}
const format = (n: number) =>
  new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 2,
  }).format(n)
const labels: Record<string, string> = {
  Wrap: 'Colour wrap',
  Wheels: 'Wheels',
  Spoiler: 'Spoiler',
  Body: 'Body kit',
}
const colors = [
  '#74263c',
  '#a91b27',
  '#194c95',
  '#20232b',
  '#a5aab1',
  '#eeeeee',
  '#395446',
  '#d29436',
]
export default function ModificationLab({
  vehicles,
  token,
  onExpired,
}: {
  vehicles: Vehicle[]
  token: string
  onExpired: () => void
}) {
  const [id, setId] = useState(vehicles[0]?.id ?? 0)
  const [data, setData] = useState<ModData | null>(null)
  const [color, setColor] = useState(colors[0])
  const [parts, setParts] = useState<string[]>([])
  const [sort, setSort] = useState('category')
  const [category, setCategory] = useState('all')
  const [before, setBefore] = useState(false)
  const [custom, setCustom] = useState<string | null>(null)
  const [budget, setBudget] = useState('')
  const [labour, setLabour] = useState('')
  const [paint, setPaint] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const vehicle = vehicles.find((v) => v.id === id)
  useEffect(() => {
    let active = true
    setCustom(null)
    setPaint(false)
    setData(null)
    setParts([])
    setMessage('')
    setError('')
    setBudget('')
    setLabour('')
    setCategory('all')
    setBefore(false)
    if (!id) return
    setLoading(true)
    api
      .modifications(token, id)
      .then((d) => {
        if (active) {
          setData(d)
          setColor(d.color)
          setPaint(d.saved)
          setParts(d.partIds)
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message)
          if (e.status === 401) onExpired()
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // Reload only on the selected vehicle or session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token])
  const selected = data?.catalog.filter((p) => parts.includes(p.id)) ?? []
  const min = selected.reduce((n, p) => n + p.minPrice, 0),
    max = selected.reduce((n, p) => n + p.maxPrice, 0)
  const estimate = max + Number(labour),
    balance = Number(budget) - estimate
  let catalog = (data?.catalog ?? []).filter((p) => category === 'all' || p.category === category)
  if (sort === 'low') catalog = [...catalog].sort((a, b) => a.minPrice - b.minPrice)
  if (sort === 'high') catalog = [...catalog].sort((a, b) => b.maxPrice - a.maxPrice)
  function toggle(p: ModPart) {
    setBefore(false)
    if (p.category === 'Wrap') setPaint(true)
    const ids = parts.filter((x) => data?.catalog.find((y) => y.id === x)?.category !== p.category)
    setParts(parts.includes(p.id) ? ids : [...ids, p.id])
    setMessage('')
  }
  async function save() {
    setLoading(true)
    setError('')
    setMessage('')
    try {
      if (
        !paint &&
        !window.confirm(
          'The build stores a paint colour. Save ' +
            color +
            ' with your parts? Cancel to keep previewing the original.',
        )
      )
        return
      await api.saveModifications(token, id, { color, partIds: parts })
      setBefore(false)
      setPaint(true)
      setMessage('Colour and parts saved. Download a PNG to keep the image.')
    } catch (e) {
      const err = e as { message: string; status?: number }
      setError(err.message)
      if (err.status === 401) onExpired()
    } finally {
      setLoading(false)
    }
  }
  function download() {
    if (!vehicle) return
    const lines = [
      'AutoLab build sheet',
      vehicle.brand + ' ' + vehicle.model + ' ' + vehicle.year,
      'Colour: ' + (paint ? color : 'Original'),
      'Price checked: ' + data?.priceDate,
      ...selected.map(
        (p) =>
          p.name +
          ' — ' +
          format(p.minPrice) +
          (p.minPrice !== p.maxPrice ? ' – ' + format(p.maxPrice) : '') +
          ' | ' +
          p.sourceUrl,
      ),
      'Total: ' + format(min) + (min !== max ? ' – ' + format(max) : ''),
      'Labour allowance: ' + format(Number(labour)),
      'Upper estimate: ' + format(estimate),
      ...(budget ? ['Budget: ' + format(Number(budget))] : []),
      'Confirm fit and pricing with the supplier.',
    ]
    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'autolab-build.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const local = vehicle ? localPhoto(vehicle) : undefined
  const src = custom || vehicle?.photo || local?.src
  if (!vehicles.length)
    return (
      <div className="panel empty">
        <h2>Add a vehicle first.</h2>
        <p>Each build belongs to a vehicle in your garage.</p>
      </div>
    )
  return (
    <div className="mod-lab">
      <label className="mod-picker">
        My vehicle
        <select value={id} disabled={loading} onChange={(e) => setId(Number(e.target.value))}>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.brand} {v.model} · {v.year}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      <div className="mod-workspace">
        <section className="panel mod-view">
          <div className="mod-toolbar">
            <h2>Photo studio</h2>
            <button className="secondary" onClick={() => setBefore(!before)}>
              {before ? 'Show design' : 'Show original'}
            </button>
          </div>
          {src && data ? (
            <Suspense fallback={<p>Loading studio…</p>}>
              <PhotoStudio
                activatePaint={() => setPaint(true)}
                resetPaint={() => {
                  setPaint(false)
                  setMessage('')
                }}
                palette={
                  <div className="swatches">
                    {colors.map((c) => (
                      <button
                        key={c}
                        aria-label={'Colour ' + c}
                        aria-pressed={paint && color === c}
                        className={paint && color === c ? 'swatch current' : 'swatch'}
                        style={{ background: c }}
                        onClick={() => {
                          setPaint(true)
                          setColor(c)
                          setBefore(false)
                          setMessage('')
                        }}
                      />
                    ))}
                    <label className="custom-color">
                      Custom colour
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => {
                          setPaint(true)
                          setColor(e.target.value)
                          setBefore(false)
                          setMessage('')
                        }}
                      />
                    </label>
                  </div>
                }
                key={String(id) + src.slice(-70)}
                src={src}
                paint={paint}
                color={color}
                parts={selected}
                before={before}
              />
            </Suspense>
          ) : (
            <p>{loading ? 'Loading…' : 'Select a photo of your car to begin.'}</p>
          )}
          {local && !custom && !vehicle?.photo && (
            <small>
              Example model ·{' '}
              <a href={local.url} target="_blank" rel="noreferrer">
                {local.author} · {local.license}
              </a>{' '}
              · Credit the source and describe changes when sharing.
            </small>
          )}
          <details open={!src || undefined}>
            <summary>Try another photo</summary>
            <Upload
              change={(p) => {
                setCustom(p)
                setBefore(false)
              }}
            />
            <small>Temporary preview. Save a permanent photo in My garage → Edit.</small>
          </details>
          <p className="muted">
            Add a wrap from the parts list. Export a PNG to keep brushwork and placement.
          </p>
        </section>
        <section className="panel mod-cart">
          <h2>My build</h2>
          {selected.length === 0 ? (
            <p className="muted">No parts selected.</p>
          ) : (
            selected.map((p) => (
              <div className="cart-row" key={p.id}>
                <div>
                  <strong>{p.name}</strong>
                  <small>
                    {format(p.minPrice)}
                    {p.minPrice !== p.maxPrice ? ' – ' + format(p.maxPrice) : ''}
                  </small>
                </div>
                <button
                  className="danger"
                  onClick={() => toggle(p)}
                  aria-label={p.name + ' remove'}
                >
                  ×
                </button>
              </div>
            ))
          )}
          <div className="cart-total">
            <span>Estimated total</span>
            <strong>
              {format(min)}
              {min !== max ? ' – ' + format(max) : ''}
            </strong>
          </div>
          <div className="budget-box">
            <strong>Budget planner</strong>
            <div>
              {['Budget', 'Labour'].map((name, i) => (
                <label key={name}>
                  {name} · TRY
                  <input
                    inputMode="numeric"
                    placeholder="0"
                    value={i ? labour : budget}
                    onChange={(e) => {
                      if (/^\d{0,9}$/.test(e.target.value))
                        (i ? setLabour : setBudget)(e.target.value)
                    }}
                  />
                </label>
              ))}
            </div>
            <div>
              <span>Upper estimate</span>
              <strong>{format(estimate)}</strong>
            </div>
            {Number(budget) > 0 && (
              <>
                <progress max={Number(budget)} value={Math.min(Number(budget), estimate)} />
                <small role="status" style={{ color: balance < 0 ? '#961432' : '#17634a' }}>
                  {format(Math.abs(balance))} {balance < 0 ? 'over budget' : 'remaining'}
                </small>
              </>
            )}
          </div>
          <small>
            Preview finishes are visual only. Export a PNG to keep them. The planner is local to
            this view.
          </small>
          <small>
            Prices are snapshots. Confirm availability, installation and fit with the supplier.
          </small>
          <button disabled={!data || loading} onClick={save}>
            Save colour and parts
          </button>
          <button disabled={!data || loading} className="secondary" onClick={download}>
            Download list
          </button>
          {message && (
            <p role="status" className="success">
              {message}
            </p>
          )}
        </section>
      </div>
      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Parts for your vehicle</h2>
            <p className="muted">Matches by make, model and year · {data?.priceDate ?? '—'}</p>
          </div>
        </div>
        <div className="mod-filters">
          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All</option>
              {Object.entries(labels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="category">Default</option>
              <option value="low">Price ascending</option>
              <option value="high">Price descending</option>
            </select>
          </label>
        </div>
        {loading && !data ? (
          <p>Loading…</p>
        ) : catalog.length === 0 ? (
          <p className="muted">
            No verified prices for this selection. You can still preview paint.
          </p>
        ) : (
          <div className="mod-parts">
            {catalog.map((p) => (
              <article key={p.id} className={'part-card ' + (parts.includes(p.id) ? 'chosen' : '')}>
                <small>{labels[p.category]}</small>
                <h3>{p.name}</h3>
                <strong className="part-price">
                  {format(p.minPrice)}
                  {p.minPrice !== p.maxPrice ? ' – ' + format(p.maxPrice) : ''}
                </strong>
                <p>{p.note}</p>
                <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                  {p.source} ↗
                </a>
                <button
                  className={parts.includes(p.id) ? 'secondary' : ''}
                  onClick={() => toggle(p)}
                >
                  {parts.includes(p.id) ? 'Deselect' : 'Add to list'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
