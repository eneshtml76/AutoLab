import { Photo } from './Catalog'
import { CalendarClock, Wallet, History } from 'lucide-react'
import { Directory, PartsBoard, dateTR } from './Workshop'
import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../services/api'
import type { Entry, Vehicle, ServicePlan, ServicePlanInput } from '../types'

export const formatTry = (n: number) => n.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })
export const today = () => {
  const d = new Date()
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
const emptyPlan = (): ServicePlanInput => ({
  title: '',
  workshop: '',
  dueDate: today(),
  dueOdometer: null,
  partsCost: 0,
  laborCost: 0,
})

const quote = () => ({ workshop: '', parts: '', labor: '' })
type Offer = ReturnType<typeof quote>
function deadline(date: string) {
  const days = Math.round((Date.parse(date.slice(0, 10)) - Date.parse(today())) / 86400000)
  return days === 0 ? 'Bugün' : days < 0 ? Math.abs(days) + ' gün gecikti' : days + ' gün kaldı'
}
function Quotes({ choose }: { choose: (value: ServicePlanInput) => void }) {
  const [title, setTitle] = useState('')
  const [items, setItems] = useState([quote(), quote()])
  function edit(i: number, field: keyof Offer, value: string) {
    setItems(items.map((q, j) => (i === j ? { ...q, [field]: value } : q)))
  }
  const valid = (s: string) => /^\d+(\.\d{1,2})?$/.test(s) && Number(s) <= 100000000
  const ranked = items
    .filter(
      (q) => q.workshop.trim() && valid(q.parts) && valid(q.labor) && +q.parts + +q.labor <= 100000000,
    )
    .map((q) => ({ ...q, total: Math.round(+q.parts * 100) + Math.round(+q.labor * 100) }))
    .sort((a, b) => a.total - b.total)
  return (
    <div className="panel quote">
      <h2>Aynı işlem için servis teklifleri</h2>
      <p className="muted">
        KDV dahil tutarları gir. Parça markası ve garanti süresini de kontrol et. Taslaklar bu ekranda
        kalır.
      </p>
      <label>
        Yapılacak işlem
        <input
          maxLength={100}
          placeholder="Yağ ve filtre değişimi"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      {items.map((q, i) => (
        <div className="offer" key={i}>
          <label>
            Servis {i + 1}
            <input
              maxLength={100}
              value={q.workshop}
              onChange={(e) => edit(i, 'workshop', e.target.value)}
              placeholder="Servis adı"
            />
          </label>
          {(['parts', 'labor'] as const).map((k) => (
            <label key={k}>
              {k === 'parts' ? 'Parça' : 'İşçilik'} (₺)
              <input
                type="number"
                min="0"
                step=".01"
                max="100000000"
                value={q[k]}
                placeholder="0"
                onChange={(e) => edit(i, k, e.target.value)}
              />
            </label>
          ))}
          {items.length > 2 && (
            <button className="secondary" onClick={() => setItems(items.filter((_, j) => j !== i))}>
              Kaldır
            </button>
          )}
        </div>
      ))}
      {items.length < 4 && (
        <button className="secondary" onClick={() => setItems([...items, quote()])}>
          + Servis ekle
        </button>
      )}
      <h3>
        {ranked.length > 1
          ? 'En yüksek ve en düşük teklif farkı ' +
            formatTry((ranked[ranked.length - 1].total - ranked[0].total) / 100)
          : 'Karşılaştırmak için iki teklifi doldur'}
      </h3>
      <small>
        {!title.trim() ? 'Plana aktarmak için işlem adını yaz. ' : ''}Ücretsiz kalemler için 0 gir.
      </small>
      {ranked.map((q, i) => (
        <div className="service-toolbar offer-row" key={i}>
          <div>
            <strong>
              {q.workshop} · {formatTry(q.total / 100)}
            </strong>
            <br />
            <small>
              {q.total === ranked[0].total
                ? 'En düşük tutar'
                : '+' + formatTry((q.total - ranked[0].total) / 100)}
            </small>
          </div>
          <button
            disabled={!title.trim()}
            onClick={() =>
              choose({
                ...emptyPlan(),
                title: title.trim(),
                workshop: q.workshop.trim(),
                partsCost: +q.parts,
                laborCost: +q.labor,
              })
            }
          >
            Plana aktar
          </button>
        </div>
      ))}
    </div>
  )
}

function Plans({
  initial,
  search,
  vehicle,
  token,
  onExpired,
}: {
  initial: string
  search: string
  vehicle: Vehicle
  token: string
  onExpired: () => void
}) {
  const [plans, setPlans] = useState<ServicePlan[]>([])
  const [draft, setDraft] = useState(emptyPlan)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mileage, setMileage] = useState('')
  const [completing, setCompleting] = useState<ServicePlan | null>(null)
  const [actual, setActual] = useState({ date: today(), actualCost: 0, odometer: 0 })
  const [show, setShow] = useState(initial === 'add')
  function fail(e: unknown) {
    if (e instanceof ApiError && e.status === 401) onExpired()
    else setError(e instanceof Error ? e.message : 'İşlem başarısız.')
  }
  useEffect(() => {
    let ignore = false
    api
      .plans(token, vehicle.id)
      .then((v) => {
        if (!ignore) setPlans(v)
      })
      .catch((e) => {
        if (!ignore) fail(e)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [token, vehicle.id])
  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await fn()
      setPlans(await api.plans(token, vehicle.id))
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }
  async function add(e: FormEvent) {
    e.preventDefault()
    await run(async () => {
      await api.addPlan(token, vehicle.id, draft)
      setDraft(emptyPlan())
      setShow(false)
    })
  }
  const [focus, setFocus] = useState(0)
  const [tab, setTab] = useState(initial === 'add' ? 'plans' : initial)
  const [history, setHistory] = useState<Entry[]>([])
  const [filter, setFilter] = useState('')
  const [reading, setReading] = useState(false)
  useEffect(() => {
    if (tab !== 'history' && tab !== 'parts') return
    let live = true
    setReading(true)
    api
      .entries(token, vehicle.id)
      .then((rows) => {
        if (live)
          setHistory(
            rows
              .filter((x) => x.category === 'Maintenance')
              .sort((a, b) => b.date.localeCompare(a.date)),
          )
      })
      .catch((e) => {
        if (live) fail(e)
      })
      .finally(() => {
        if (live) setReading(false)
      })
    return () => {
      live = false
    }
  }, [tab, token, vehicle.id])
  const visible = history.filter((x) =>
    x.description.toLocaleLowerCase('tr').includes(filter.trim().toLocaleLowerCase('tr')),
  )
  const pending = plans.filter((p) => !p.completed)
  const due = (p: ServicePlan) =>
    p.dueDate <= today() ||
    (mileage !== '' && p.dueOdometer !== null && Number(mileage) >= p.dueOdometer)
  return (
    <section>
      {tab === 'parts' && (
        <div className="overview">
          <div className="car-mini">
            <Photo v={vehicle} />
            <div>
              <small>
                {vehicle.year} · {vehicle.transmission}
              </small>
              <strong>
                {vehicle.brand} {vehicle.model}
              </strong>
            </div>
          </div>
          <button onClick={() => setTab('plans')}>
            <CalendarClock />
            <div>
              <small>En yakın plan</small>
              <b>{pending.length ? dateTR(pending[0].dueDate) : 'Plan oluştur'}</b>
            </div>
          </button>
          <button onClick={() => setTab('quotes')}>
            <Wallet />
            <div>
              <small>Planlanan gider</small>
              <b>{formatTry(pending.reduce((s, p) => s + p.estimatedTotal, 0))}</b>
            </div>
          </button>
          <button onClick={() => setTab('history')}>
            <History />
            <div>
              <small>Bakım geçmişi</small>
              <b>{history.length} kayıt</b>
            </div>
          </button>
        </div>
      )}
      <div className="actions svc-tabs">
        {Object.entries({
          parts: 'Parça takibi',
          directory: 'Sanayi listesi',
          plans: 'Bakım planları',
          quotes: 'Teklif karşılaştır',
          history: 'Servis geçmişi',
        }).map(([id, name]) => (
          <button
            key={id}
            disabled={busy}
            className={tab === id ? '' : 'secondary'}
            onClick={() => {
              setTab(id)
              setError('')
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      <div hidden={tab !== 'parts'}>
        <PartsBoard
          initial={initial === 'parts' ? search : ''}
          history={history}
          v={vehicle}
          plans={plans}
          choose={(name) => {
            const prior = pending.find((p) => p.title === name)
            setFocus(prior?.id ?? 0)
            setTab('plans')
            setShow(!prior)
            setCompleting(null)
            setDraft({ ...emptyPlan(), title: name })
            requestAnimationFrame(() =>
              document
                .getElementById(prior ? 'plan' + prior.id : 'plan-form')
                ?.scrollIntoView({ block: 'center' }),
            )
          }}
        />
      </div>
      {tab === 'directory' && (
        <Directory
          initial={initial === 'directory' ? search : ''}
          choose={(workshop) => {
            setDraft({ ...emptyPlan(), workshop })
            setCompleting(null)
            setTab('plans')
            setShow(true)
            window.scrollTo(0, 0)
          }}
        />
      )}
      <div hidden={tab !== 'quotes'}>
        <Quotes
          choose={(value) => {
            setDraft(value)
            setCompleting(null)
            setShow(true)
            setTab('plans')
          }}
        />
      </div>
      {tab === 'history' && (
        <div className="panel">
          <label>
            Bakım kayıtlarında ara
            <input
              type="search"
              value={filter}
              placeholder="Örn. yağ"
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          {reading ? (
            <p>Yükleniyor…</p>
          ) : (
            <>
              <h3>
                {visible.length} bakım · {formatTry(visible.reduce((n, x) => n + x.cost, 0))}
              </h3>
              {visible.map((x) => (
                <div className="service-toolbar offer-row" key={x.id}>
                  <div>
                    <strong>{x.description}</strong>
                    <br />
                    <small>
                      {x.date.slice(0, 10).split('-').reverse().join('.')} ·{' '}
                      {x.odometer.toLocaleString('tr-TR')} km
                    </small>
                  </div>
                  <strong>{formatTry(x.cost)}</strong>
                </div>
              ))}
              {!visible.length && <p>Bu seçime uygun bakım kaydı yok.</p>}
            </>
          )}
        </div>
      )}
      {tab === 'plans' && (
        <>
          <div className="metrics">
            <div className="metric">
              <span>Bekleyen bakım</span>
              <strong>{pending.length}</strong>
            </div>
            <div className="metric">
              <span>Vadesi gelen</span>
              <strong>{pending.filter(due).length}</strong>
            </div>
            <div className="metric">
              <span>Planlanan toplam</span>
              <strong>{formatTry(pending.reduce((n, p) => n + p.estimatedTotal, 0))}</strong>
            </div>
          </div>
          <div className="panel service-toolbar">
            <label>
              Güncel kilometre (isteğe bağlı)
              <input
                type="number"
                min={0}
                max={10000000}
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                placeholder="Km hatırlatmaları için gir"
              />
            </label>
            <button disabled={busy || loading} onClick={() => setShow(!show)}>
              {show ? 'Formu kapat' : '+ Servis planı'}
            </button>
          </div>
          <p className="muted">
            Hatırlatmalar tarih veya girdiğin kilometreye göre bu ekranda gösterilir. Fiyatları servis
            teklifinden gir. Bu ekran randevu oluşturmaz.
          </p>

          {show && (
            <form id="plan-form" className="panel form-grid" onSubmit={add}>
              <label>
                Bakım / işlem
                <input
                  required
                  maxLength={100}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Örn. Yağ ve filtre değişimi"
                />
              </label>
              <label>
                Servis adı
                <input
                  maxLength={100}
                  value={draft.workshop}
                  onChange={(e) => setDraft({ ...draft, workshop: e.target.value })}
                />
              </label>
              <label>
                Planlanan tarih
                <input
                  required
                  type="date"
                  value={draft.dueDate}
                  onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
                />
              </label>
              <label>
                Hedef kilometre
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  step={1}
                  value={draft.dueOdometer ?? ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      dueOdometer: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </label>
              <label>
                Parça teklifi (₺)
                <input
                  required
                  type="number"
                  min={0}
                  max={100000000}
                  step=".01"
                  value={draft.partsCost}
                  onChange={(e) => setDraft({ ...draft, partsCost: Number(e.target.value) })}
                />
              </label>
              <label>
                İşçilik teklifi (₺)
                <input
                  required
                  type="number"
                  min={0}
                  max={100000000}
                  step=".01"
                  value={draft.laborCost}
                  onChange={(e) => setDraft({ ...draft, laborCost: Number(e.target.value) })}
                />
              </label>
              <div className="wide service-toolbar">
                <strong>Toplam: {formatTry(draft.partsCost + draft.laborCost)}</strong>
                <button disabled={busy}>Planı kaydet</button>
              </div>
            </form>
          )}
          {completing && (
            <form
              className="panel form-grid"
              onSubmit={(e) => {
                e.preventDefault()
                run(async () => {
                  await api.completePlan(token, vehicle.id, completing.id, actual)
                  setCompleting(null)
                })
              }}
            >
              <h2 className="wide">{completing.title} — tamamla</h2>
              <label>
                Tamamlanma tarihi
                <input
                  required
                  type="date"
                  value={actual.date}
                  onChange={(e) => setActual({ ...actual, date: e.target.value })}
                />
              </label>
              <label>
                Ödenen toplam (₺)
                <input
                  required
                  type="number"
                  min={0}
                  max={100000000}
                  step=".01"
                  value={actual.actualCost}
                  onChange={(e) => setActual({ ...actual, actualCost: Number(e.target.value) })}
                />
              </label>
              <label>
                Servisteki kilometre
                <input
                  required
                  type="number"
                  min={0}
                  max={10000000}
                  step={1}
                  value={actual.odometer}
                  onChange={(e) => setActual({ ...actual, odometer: Number(e.target.value) })}
                />
              </label>
              <small>Gerçek maliyet garaj giderlerine bir kez kaydedilir.</small>
              <div className="wide actions">
                <button disabled={busy}>Tamamla ve gideri kaydet</button>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => setCompleting(null)}
                >
                  Vazgeç
                </button>
              </div>
            </form>
          )}
          <div className="service-list">
            {loading ? (
              <p role="status">Yükleniyor…</p>
            ) : !plans.length ? (
              <div className="panel empty">
                <h3>Henüz servis planı yok</h3>
                <p>Bir sonraki bakımını planla.</p>
              </div>
            ) : (
              plans.map((p) => (
                <article
                  id={'plan' + p.id}
                  className={focus === p.id ? 'panel service-card focused' : 'panel service-card'}
                  key={p.id}
                >
                  <div className="service-toolbar">
                    <h3>{p.title}</h3>
                    <span
                      className={
                        'service-status ' + (p.completed ? 'complete' : due(p) ? 'overdue' : '')
                      }
                    >
                      {p.completed ? 'Tamamlandı' : due(p) ? 'Bakım zamanı' : 'Planlandı'}
                    </span>
                  </div>
                  <p className="muted">
                    {p.workshop || 'Servis belirtilmedi'} · {p.dueDate}
                    {p.dueOdometer !== null ? ' · ' + p.dueOdometer.toLocaleString('tr-TR') + ' km' : ''}
                  </p>
                  {!p.completed && (
                    <strong>
                      {deadline(p.dueDate)}
                      {mileage !== '' && p.dueOdometer !== null
                        ? ' · ' +
                          (p.dueOdometer <= Number(mileage)
                            ? 'Hedef km geldi'
                            : (p.dueOdometer - Number(mileage)).toLocaleString('tr-TR') + ' km kaldı')
                        : ''}
                    </strong>
                  )}
                  <div className="service-costs">
                    <span>
                      Parça <strong>{formatTry(p.partsCost)}</strong>
                    </span>
                    <span>
                      İşçilik <strong>{formatTry(p.laborCost)}</strong>
                    </span>
                    <span>
                      Teklif toplamı <strong>{formatTry(p.estimatedTotal)}</strong>
                    </span>
                  </div>
                  {!p.completed && (
                    <div className="actions">
                      <button
                        disabled={busy}
                        onClick={() => {
                          setCompleting(p)
                          setActual({
                            date: today(),
                            actualCost: p.estimatedTotal,
                            odometer: Number(mileage) || 0,
                          })
                        }}
                      >
                        Tamamla
                      </button>
                      <button
                        className="danger"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm('Bu plan silinsin mi?'))
                            run(async () => {
                              await api.deletePlan(token, vehicle.id, p.id)
                              if (completing?.id === p.id) setCompleting(null)
                            })
                        }}
                      >
                        Sil
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </>
      )}
    </section>
  )
}
export default function ServiceCenter({
  vehicles,
  token,
  onExpired,
  onGarage,
  initial,
  search,
}: {
  vehicles: Vehicle[]
  token: string
  onExpired: () => void
  onGarage: () => void
  initial: string
  search: string
}) {
  const vehicle = vehicles[0]
  if (!vehicle)
    return (
      <>
        <div className="panel split">
          <span>Parça ve bakım takibi için bir araç ekle.</span>
          <button onClick={onGarage}>Garaja dön</button>
        </div>
        <Directory initial={search} />
      </>
    )
  return (
    <Plans
      key={vehicle.id}
      initial={initial}
      search={search}
      vehicle={vehicle}
      token={token}
      onExpired={onExpired}
    />
  )
}
