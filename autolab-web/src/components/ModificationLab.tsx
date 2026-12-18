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
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 2,
  }).format(n)
const labels: Record<string, string> = {
  Wrap: 'Renk kaplama',
  Wheels: 'Jant',
  Spoiler: 'Spoiler',
  Body: 'Body kit',
}
const colors = ['#74263c', '#a91b27', '#194c95', '#20232b', '#a5aab1', '#eeeeee', '#395446', '#d29436']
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
      await api.saveModifications(token, id, { color, partIds: parts })
      setMessage('Renk ve katalog parçaları kaydedildi. Fotoğrafı saklamak için PNG indir.')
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
      'AutoLab modifiye planı',
      vehicle.brand + ' ' + vehicle.model + ' ' + vehicle.year,
      'Renk: ' + color,
      'Fiyat araştırması: ' + data?.priceDate,
      ...selected.map(
        (p) =>
          p.name +
          ' — ' +
          format(p.minPrice) +
          (p.minPrice !== p.maxPrice ? ' – ' + format(p.maxPrice) : '') +
          ' | ' +
          p.sourceUrl,
      ),
      'Toplam: ' + format(min) + (min !== max ? ' – ' + format(max) : ''),
      'Uyum ve fiyat teyit edilmeli. Montaj vb. hariç olabilir.',
    ]
    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/plain;charset=utf-8' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'autolab-modifiye-plan.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const local = vehicle ? localPhoto(vehicle) : undefined
  const src = custom || vehicle?.photo || local?.src
  if (!vehicles.length)
    return (
      <div className="panel empty">
        <h2>Önce garajına araç ekle.</h2>
        <p>Modifiye planı araçlarının birine bağlanır.</p>
      </div>
    )
  return (
    <div className="mod-lab">
      <label className="mod-picker">
        Aracım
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
            <h2>Fotoğraf stüdyosu</h2>
            <button className="secondary" onClick={() => setBefore(!before)}>
              {before ? 'Tasarımı göster' : 'Orijinali göster'}
            </button>
          </div>
          {src && data ? (
            <Suspense fallback={<p>Stüdyo yükleniyor…</p>}>
              <PhotoStudio
                palette={
                  <div className="swatches">
                    {colors.map((c) => (
                      <button
                        key={c}
                        aria-label={'Renk ' + c}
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
                      Özel renk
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
            <p>{loading ? 'Yükleniyor…' : 'Başlamak için aracının fotoğrafını seç.'}</p>
          )}
          {local && !custom && !vehicle?.photo && (
            <small>
              Model örneği ·{' '}
              <a href={local.url} target="_blank" rel="noreferrer">
                {local.author} · {local.license}
              </a>{' '}
              · Düzenlemeyi paylaşırken kaynağı ve değişikliği belirt.
            </small>
          )}
          <details open={!src || undefined}>
            <summary>Başka fotoğrafta dene</summary>
            <Upload
              change={(p) => {
                setCustom(p)
                setBefore(false)
              }}
            />
            <small>
              Deneme fotoğrafı bu ekranda kalır. Kalıcı fotoğrafı Garajım → Düzenle üzerinden ekle.
            </small>
          </details>
          <p className="muted">
            Kaplama ücretini parça kataloğundan ekle. Fırça ve konum ayarlarını saklamak için PNG indir.
          </p>
        </section>
        <section className="panel mod-cart">
          <h2>Modifiye listem</h2>
          {selected.length === 0 ? (
            <p className="muted">Henüz parça seçilmedi.</p>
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
                <button className="danger" onClick={() => toggle(p)} aria-label={p.name + ' kaldır'}>
                  ×
                </button>
              </div>
            ))
          )}
          <div className="cart-total">
            <span>Tahmini toplam</span>
            <strong>
              {format(min)}
              {min !== max ? ' – ' + format(max) : ''}
            </strong>
          </div>
          <small>
            Liste fiyatları araştırma anına aittir. Canlı stok, net montaj ücreti ve kesin uyumluluk
            değildir.
          </small>
          <button disabled={!data || loading} onClick={save}>
            Renk ve listeyi kaydet
          </button>
          <button disabled={!data || loading} className="secondary" onClick={download}>
            Listeyi indir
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
            <h2>Aracına göre parça kataloğu</h2>
            <p className="muted">Marka, model ve yıl bazlı aday seçenekler · {data?.priceDate ?? '—'}</p>
          </div>
        </div>
        <div className="mod-filters">
          <label>
            Kategori
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">Tümü</option>
              {Object.entries(labels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sırala
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="category">Varsayılan</option>
              <option value="low">Fiyat: artan</option>
              <option value="high">Fiyat: azalan</option>
            </select>
          </label>
        </div>
        {loading && !data ? (
          <p>Yükleniyor…</p>
        ) : catalog.length === 0 ? (
          <p className="muted">
            Bu araç/kategori için doğrulanabilir fiyat kataloğu henüz yok. Fotoğraf üzerinde renk
            önizlemesini kullanabilirsin.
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
                <button className={parts.includes(p.id) ? 'secondary' : ''} onClick={() => toggle(p)}>
                  {parts.includes(p.id) ? 'Seçimi kaldır' : 'Listeye ekle'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
