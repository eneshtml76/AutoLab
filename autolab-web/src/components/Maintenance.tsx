import { useEffect, useState, type FormEvent } from 'react'
import { Activity, Gauge, Pencil, Trash2, CalendarDays } from 'lucide-react'
import type { Vehicle } from '../types'
import {
  overview,
  remove,
  save,
  partsByCode,
  type Overview,
  type Forecast,
} from '../services/maintenance'
import catalogue from '../maintenance.json'
import './maintenance.css'

const labels = {
  Healthy: 'On track',
  Upcoming: 'Upcoming',
  DueSoon: 'Due soon',
  Due: 'Due now',
  Overdue: 'Overdue',
}
const number = (n: number) => n.toLocaleString('en-GB')
const distance = (n: number) =>
  !n ? 'Due now' : number(Math.abs(n)) + (n < 0 ? ' km overdue' : ' km left')
const urgent = (f: Forecast) => ['DueSoon', 'Due', 'Overdue'].includes(f.urgency)

export default function Maintenance({ car, token }: { car: Vehicle; token: string }) {
  const [data, setData] = useState<Overview>()
  const [km, setKm] = useState('')
  const [code, select] = useState('')
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  const [filter, setFilter] = useState('All')
  const [query, search] = useState('')

  function apply(result: Overview) {
    setData(result)
    setKm(String(result.currentKm))
  }
  useEffect(() => {
    let active = true
    overview(token, car)
      .then((result) => {
        if (active) apply(result)
      })
      .catch((e) => {
        if (active) fail(e.message)
      })
    return () => {
      active = false
    }
  }, [token, car])

  async function change(task: () => Promise<void>) {
    lock(true)
    fail('')
    try {
      await task()
      apply(await overview(token, car))
      select('')
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Unable to save changes.')
    } finally {
      lock(false)
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const date = String(values.get('date') || '')
    const months = Number(values.get('months'))
    if (Boolean(date) !== Boolean(months))
      return fail('Enter both a service date and a month interval, or leave both blank.')
    if (!km || Number(km) < Number(values.get('last')))
      return fail('Check your current and last service mileage.')
    void change(() =>
      save(token, car.id, Number(km), code, {
        lastServiceKm: Number(values.get('last')),
        intervalKm: Number(values.get('interval')),
        lastServiceDate: date || null,
        intervalMonths: months || null,
      }),
    )
  }

  if (!data)
    return (
      <div className="panel" role="status">
        {error || 'Loading schedules…'}
      </div>
    )
  const { score, tracked, allowed } = data
  const available = catalogue.filter((p) => allowed.includes(p.code))
  const active = tracked.find((r) => r.code === code)
  const rows = tracked.filter(
    (r) =>
      (filter === 'All' || (filter === 'Priority' ? urgent(r) : r.urgency === filter)) &&
      partsByCode.get(r.code)?.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const edit = (id: string) => {
    select(id)
    fail('')
    document.getElementById('care-editor')?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <div className="care">
      <section className="care-header">
        <div
          className="care-ring"
          style={{ background: 'conic-gradient(#ffb796 ' + (score ?? 0) + '%,#ffffff26 0)' }}
        >
          <strong>{score == null ? '—' : score + '%'}</strong>
        </div>
        <div className="care-title">
          <small>SHORTEST REMAINING INTERVAL</small>
          <h2>{score == null ? 'No schedule yet' : partsByCode.get(tracked[0].code)?.name}</h2>
          <span>
            {tracked.length} tracked · {tracked.filter(urgent).length} need attention
          </span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void change(() => save(token, car.id, Number(km)))
          }}
        >
          <label>
            <Gauge size={17} /> Current mileage (km)
            <input
              type="number"
              min={data.currentKm}
              max={9999999}
              required
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </label>
          <button disabled={busy || km === String(data.currentKm)}>Update</button>
        </form>
      </section>
      {error && (
        <p role="alert" className="care-error">
          {error}
        </p>
      )}
      <div className="care-layout">
        <section className="panel">
          <h2>
            <Activity /> Service outlook
          </h2>
          <p>
            Based on {number(data.currentKm)} km · {data.today} UTC
          </p>
          <div className="care-tools">
            <input
              type="search"
              placeholder="Find tracked parts"
              aria-label="Search tracked parts"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select aria-label="Urgency" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="All">All statuses</option>
              <option value="Priority">Needs attention</option>
              {Object.entries(labels).map(([key, name]) => (
                <option value={key} key={key}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          {!rows.length && (
            <p className="care-empty">
              {tracked.length
                ? 'No matching items.'
                : 'Choose a part and enter its service interval to see your first forecast.'}
            </p>
          )}
          {rows.map((r) => (
            <article key={r.code} className="care-row">
              <div className="care-line">
                <strong>{partsByCode.get(r.code)?.name}</strong>
                <span className={'care-status ' + r.urgency}>{labels[r.urgency]}</span>
              </div>
              <div className="care-meter">
                <div style={{ width: r.maintenanceScore + '%' }} />
              </div>
              <div className="care-line">
                <div>
                  <b>{distance(r.remainingKm)}</b> · {r.maintenanceScore}%
                  <small>Next at {number(r.nextServiceKm)} km</small>
                  {r.remainingDays != null && (
                    <small>
                      {r.nextServiceDate} ·{' '}
                      {r.remainingDays === 0
                        ? 'Today'
                        : Math.abs(r.remainingDays) +
                          (r.remainingDays < 0 ? ' days overdue' : ' days left')}
                    </small>
                  )}
                </div>
                <div>
                  <button
                    className="bare"
                    disabled={busy}
                    aria-label={'Edit ' + r.code}
                    onClick={() => edit(r.code)}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    className="bare"
                    disabled={busy}
                    aria-label={'Remove ' + r.code}
                    onClick={() => {
                      if (confirm('Remove this schedule? Expense history will stay intact.'))
                        void change(() => remove(token, car.id, r.code))
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </article>
          ))}
          <p>
            Scores reflect the remaining service interval, not mechanical safety. The first limit
            reached determines urgency.
          </p>
        </section>
        <section id="care-editor" className="panel">
          <h2>
            <CalendarDays /> {active ? 'Edit schedule' : 'Track a part'}
          </h2>
          <p>
            {available.length} of {catalogue.length} items ·{' '}
            {data.fuel === 'None' ? 'Unknown fuel, general items only' : car.fuelType}
          </p>
          <form key={code} onSubmit={submit}>
            <label>
              Maintenance item
              <select
                value={code}
                required
                onChange={(e) => {
                  select(e.target.value)
                  fail('')
                }}
              >
                <option value="">Choose a part</option>
                {[...new Set(available.map((p) => p.group))].map((g) => (
                  <optgroup key={g} label={g}>
                    {available
                      .filter((p) => p.group === g)
                      .map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.name}
                          {tracked.some((t) => t.code === p.code) ? ' · tracked' : ''}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              Last service (km)
              <input
                name="last"
                required
                type="number"
                min={0}
                max={Number(km)}
                defaultValue={active?.lastServiceKm}
              />
            </label>
            <label>
              Distance interval (km)
              <input
                name="interval"
                required
                type="number"
                min={1}
                max={1000000}
                defaultValue={active?.intervalKm}
              />
            </label>
            <label>
              Last service date (optional)
              <input
                name="date"
                type="date"
                min="1900-01-01"
                max={data.today}
                defaultValue={active?.lastServiceDate ?? ''}
              />
            </label>
            <label>
              Time interval (months)
              <input
                name="months"
                type="number"
                min={1}
                max={600}
                defaultValue={active?.intervalMonths ?? ''}
              />
            </label>
            <p>
              Confirm fit and intervals in the vehicle manual. Fuel type alone cannot confirm a
              specific part.
            </p>
            <button disabled={busy || !km || Number(km) < data.currentKm}>
              {active ? 'Save changes' : 'Save schedule'}
            </button>
            {active && (
              <button className="secondary" type="button" onClick={() => select('')}>
                Cancel
              </button>
            )}
          </form>
        </section>
      </div>
    </div>
  )
}
