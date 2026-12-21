import { overview, type Overview } from '../services/maintenance'
import { Photo } from './Catalog'
import { CalendarClock, Wallet, History } from 'lucide-react'
import { Directory, PartsBoard, dateTR, parts } from './Workshop'
import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../services/api'
import type { Entry, Vehicle, ServicePlan, ServicePlanInput } from '../types'

export const formatTry = (n: number) =>
  n.toLocaleString('en-GB', { style: 'currency', currency: 'TRY' })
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
  return days === 0 ? 'Today' : days < 0 ? Math.abs(days) + ' days overdue' : days + ' days left'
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
      (q) =>
        q.workshop.trim() && valid(q.parts) && valid(q.labor) && +q.parts + +q.labor <= 100000000,
    )
    .map((q) => ({ ...q, total: Math.round(+q.parts * 100) + Math.round(+q.labor * 100) }))
    .sort((a, b) => a.total - b.total)
  return (
    <div className="panel quote">
      <h2>Quotes for the same job</h2>
      <p className="muted">
        Enter prices including VAT. Check part brands and warranty periods. Drafts stay here.
      </p>
      <label>
        Job
        <input
          maxLength={100}
          placeholder="Oil and filter change"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      {items.map((q, i) => (
        <div className="offer" key={i}>
          <label>
            Workshop {i + 1}
            <input
              maxLength={100}
              value={q.workshop}
              onChange={(e) => edit(i, 'workshop', e.target.value)}
              placeholder="Workshop name"
            />
          </label>
          {(['parts', 'labor'] as const).map((k) => (
            <label key={k}>
              {k === 'parts' ? 'Parts' : 'Labour'} (₺)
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
              Remove
            </button>
          )}
        </div>
      ))}
      {items.length < 4 && (
        <button className="secondary" onClick={() => setItems([...items, quote()])}>
          + Add workshop
        </button>
      )}
      <h3>
        {ranked.length > 1
          ? 'Quote spread ' + formatTry((ranked[ranked.length - 1].total - ranked[0].total) / 100)
          : 'Enter two quotes to compare'}
      </h3>
      <small>{!title.trim() ? 'Enter a job name first. ' : ''}Enter 0 for free items.</small>
      {ranked.map((q, i) => (
        <div className="service-toolbar offer-row" key={i}>
          <div>
            <strong>
              {q.workshop} · {formatTry(q.total / 100)}
            </strong>
            <br />
            <small>
              {q.total === ranked[0].total
                ? 'Lowest price'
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
            Use in plan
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
  const [care, setCare] = useState<Overview>()
  const [mileage, setMileage] = useState('')
  const [completing, setCompleting] = useState<ServicePlan | null>(null)
  const [actual, setActual] = useState({ date: today(), actualCost: 0, odometer: 0 })
  const [show, setShow] = useState(initial === 'add')
  function fail(e: unknown) {
    if (e instanceof ApiError && e.status === 401) onExpired()
    else setError(e instanceof Error ? e.message : 'Action failed.')
  }
  useEffect(() => {
    let ignore = false
    overview(token, vehicle)
      .then((result) => {
        if (!ignore) {
          setCare(result)
          if (result.currentKm) setMileage(String(result.currentKm))
        }
      })
      .catch((e) => {
        if (!ignore) fail(e)
      })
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
    x.description.toLocaleLowerCase('en').includes(filter.trim().toLocaleLowerCase('en')),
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
              <small>Next service</small>
              <b>{pending.length ? dateTR(pending[0].dueDate) : 'Create plan'}</b>
            </div>
          </button>
          <button onClick={() => setTab('quotes')}>
            <Wallet />
            <div>
              <small>Planned expenses</small>
              <b>{formatTry(pending.reduce((s, p) => s + p.estimatedTotal, 0))}</b>
            </div>
          </button>
          <button onClick={() => setTab('history')}>
            <History />
            <div>
              <small>Maintenance history</small>
              <b>{history.length} records</b>
            </div>
          </button>
        </div>
      )}
      <div className="actions svc-tabs">
        {Object.entries({
          parts: 'Parts checklist',
          directory: 'Workshop directory',
          plans: 'Service plans',
          quotes: 'Compare quotes',
          history: 'Service history',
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
          care={care}
          initial={initial === 'parts' ? search : ''}
          history={history}
          v={vehicle}
          plans={plans}
          choose={(name) => {
            const prior = pending.find(
              (p) => p.title === name || p.title === parts.find((i) => i.name === name)?.legacyName,
            )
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
            Search service history
            <input
              type="search"
              value={filter}
              placeholder="e.g. oil"
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          {reading ? (
            <p>Loading…</p>
          ) : (
            <>
              <h3>
                {visible.length} services · {formatTry(visible.reduce((n, x) => n + x.cost, 0))}
              </h3>
              {visible.map((x) => (
                <div className="service-toolbar offer-row" key={x.id}>
                  <div>
                    <strong>{x.description}</strong>
                    <br />
                    <small>
                      {x.date.slice(0, 10).split('-').reverse().join('.')} ·{' '}
                      {x.odometer.toLocaleString('en-GB')} km
                    </small>
                  </div>
                  <strong>{formatTry(x.cost)}</strong>
                </div>
              ))}
              {!visible.length && <p>No matching records.</p>}
            </>
          )}
        </div>
      )}
      {tab === 'plans' && (
        <>
          <div className="metrics">
            <div className="metric">
              <span>Pending services</span>
              <strong>{pending.length}</strong>
            </div>
            <div className="metric">
              <span>Due</span>
              <strong>{pending.filter(due).length}</strong>
            </div>
            <div className="metric">
              <span>Estimated total</span>
              <strong>{formatTry(pending.reduce((n, p) => n + p.estimatedTotal, 0))}</strong>
            </div>
          </div>
          <div className="panel service-toolbar">
            <label>
              Current mileage (optional)
              <input
                type="number"
                min={0}
                max={10000000}
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                placeholder="Enter for mileage reminders"
              />
            </label>
            <button disabled={busy || loading} onClick={() => setShow(!show)}>
              {show ? 'Close form' : '+ Service plan'}
            </button>
          </div>
          <p className="muted">
            Reminders use the date or mileage entered. Use a workshop quote for costs. No booking is
            made.
          </p>

          {show && (
            <form id="plan-form" className="panel form-grid" onSubmit={add}>
              <label>
                Service / task
                <input
                  required
                  maxLength={100}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Oil and filter change"
                />
              </label>
              <label>
                Workshop name
                <input
                  maxLength={100}
                  value={draft.workshop}
                  onChange={(e) => setDraft({ ...draft, workshop: e.target.value })}
                />
              </label>
              <label>
                Planned date
                <input
                  required
                  type="date"
                  value={draft.dueDate}
                  onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
                />
              </label>
              <label>
                Target mileage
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
                Parts quote (₺)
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
                Labour quote (₺)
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
                <strong>Total: {formatTry(draft.partsCost + draft.laborCost)}</strong>
                <button disabled={busy}>Save plan</button>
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
              <h2 className="wide">{completing.title} — complete</h2>
              <label>
                Completion date
                <input
                  required
                  type="date"
                  value={actual.date}
                  onChange={(e) => setActual({ ...actual, date: e.target.value })}
                />
              </label>
              <label>
                Total paid (₺)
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
                Service mileage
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
              <small>Actual cost is recorded once in garage expenses.</small>
              <div className="wide actions">
                <button disabled={busy}>Complete and record expense</button>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => setCompleting(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          <div className="service-list">
            {loading ? (
              <p role="status">Loading…</p>
            ) : !plans.length ? (
              <div className="panel empty">
                <h3>No service plans yet</h3>
                <p>Schedule your next service.</p>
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
                      {p.completed ? 'Completed' : due(p) ? 'Service due' : 'Scheduled'}
                    </span>
                  </div>
                  <p className="muted">
                    {p.workshop || 'No workshop selected'} · {p.dueDate}
                    {p.dueOdometer !== null
                      ? ' · ' + p.dueOdometer.toLocaleString('en-GB') + ' km'
                      : ''}
                  </p>
                  {!p.completed && (
                    <strong>
                      {deadline(p.dueDate)}
                      {mileage !== '' && p.dueOdometer !== null
                        ? ' · ' +
                          (p.dueOdometer <= Number(mileage)
                            ? 'Mileage reached'
                            : (p.dueOdometer - Number(mileage)).toLocaleString('en-GB') +
                              ' km left')
                        : ''}
                    </strong>
                  )}
                  <div className="service-costs">
                    <span>
                      Parts <strong>{formatTry(p.partsCost)}</strong>
                    </span>
                    <span>
                      Labour <strong>{formatTry(p.laborCost)}</strong>
                    </span>
                    <span>
                      Quoted total <strong>{formatTry(p.estimatedTotal)}</strong>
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
                        Complete
                      </button>
                      <button
                        className="danger"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm('Delete this plan?'))
                            run(async () => {
                              await api.deletePlan(token, vehicle.id, p.id)
                              if (completing?.id === p.id) setCompleting(null)
                            })
                        }}
                      >
                        Delete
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
          <span>Add a vehicle to track parts and maintenance.</span>
          <button onClick={onGarage}>Back to garage</button>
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
