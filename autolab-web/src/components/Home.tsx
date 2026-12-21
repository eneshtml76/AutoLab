import { overview, type Overview } from '../services/maintenance'
import {
  CalendarDays,
  Wallet,
  ChevronRight,
  Wrench,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  ArrowUpRight,
  Fuel,
  ShieldCheck,
  Droplets,
  Gauge,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Photo } from './Catalog'
import { api } from '../services/api'
import type { Vehicle, Entry, ServicePlan } from '../types'
import { dateTR, tryMoney } from './Workshop'
import { today } from './ServiceCenter'
export function Home({
  v,
  token,
  go,
  edit,
  remove,
  history,
}: {
  v: Vehicle
  token: string
  go: (x: string) => void
  edit: () => void
  remove: () => void
  history: () => void
}) {
  const [care, setCare] = useState<Overview>()
  const [items, I] = useState<Entry[]>([]),
    [plans, P] = useState<ServicePlan[]>([]),
    [error, E] = useState('')
  useEffect(() => {
    let live = true
    overview(token, v)
      .then((data) => {
        if (live) setCare(data)
      })
      .catch((e) => {
        if (live) E(e.message)
      })
    Promise.all([api.entries(token, v.id), api.plans(token, v.id)])
      .then(([a, b]) => {
        if (live) {
          I([...a].sort((x, y) => y.date.localeCompare(x.date)))
          P(b.filter((p) => !p.completed))
        }
      })
      .catch((e) => {
        if (live) E(e.message)
      })
    return () => {
      live = false
    }
  }, [token, v.id])
  const totals = ['Fuel', 'Maintenance', 'Insurance'].map((k) =>
    items.filter((e) => e.category === k).reduce((n, e) => n + e.cost, 0),
  )
  const total = totals.reduce((a, b) => a + b, 0),
    km = Math.max(care?.currentKm ?? 0, ...items.map((e) => e.odometer))
  const percent = (i: number) => (total ? (totals[i] / total) * 100 : 0)
  return (
    <>
      {error && <p className="error">{error}</p>}
      <section className="showcase panel">
        <Photo v={v} />
        <div className="profile">
          <div className="split">
            <span className="pill">
              <i /> In garage
            </span>
            <div className="inline">
              <button aria-label="Edit vehicle" title="Edit" className="bare" onClick={edit}>
                <Pencil />
              </button>
              <button aria-label="Delete vehicle" title="Delete" className="bare" onClick={remove}>
                <Trash2 />
              </button>
            </div>
          </div>
          <div>
            <h2>
              {v.brand} {v.model}
            </h2>
            <p>
              {v.year}　·　{v.engineDisplacement} L　·　{v.transmission}　·　{v.fuelType}
            </p>
          </div>
          <div className="specsheet">
            {[
              v.horsepower + ' HP',
              v.torque + ' Nm',
              v.topSpeed + ' km/h',
              v.acceleration.toLocaleString('en-GB') + ' s',
            ].map((n, i) => (
              <div key={i}>
                <b>{n}</b>
                <small>{['Power', 'Torque', 'Top speed', '0–100'][i]}</small>
              </div>
            ))}
          </div>
          <div className="split">
            <span className="inline">
              <Gauge />
              {km ? km.toLocaleString('en-GB') + ' km' : 'No mileage recorded'}
            </span>
            <button className="soft" onClick={history}>
              Expense history <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      <button className="care-link" onClick={() => go('maintenance')}>
        <Gauge /> Smart care{' '}
        <span>
          {care?.score == null
            ? 'Set your first interval'
            : care.score + '% remaining · ' + care.tracked.length + ' tracked'}
        </span>
        <ChevronRight />
      </button>
      <div className="trio">
        <section className="panel">
          <button className="cardhead" onClick={() => go('analytics')}>
            <Wallet />
            Expenses
            <ArrowUpRight />
          </button>
          <div className="split">
            <div>
              <small>Total spent</small>
              <h2>{tryMoney(total)}</h2>
            </div>
            <div
              className="ring"
              style={{
                background: total
                  ? 'conic-gradient(#891b37 ' +
                    percent(0) +
                    '%,#d98265 0 ' +
                    (percent(0) + percent(1)) +
                    '%,#c7ad90 0)'
                  : '#eee',
              }}
            />
          </div>
          {[Fuel, Wrench, ShieldCheck].map((Icon, i) => (
            <div className="line" key={i}>
              <Icon />
              {['Fuel', 'Maintenance', 'Insurance'][i]}
              <strong>{tryMoney(totals[i])}</strong>
            </div>
          ))}
          <button className="soft" onClick={history}>
            Manage expenses <ChevronRight />
          </button>
        </section>
        <section className="panel">
          <button className="cardhead" onClick={() => go('plans')}>
            <CalendarDays />
            Calendar
            <ArrowUpRight />
          </button>
          {plans.length ? (
            plans.slice(0, 3).map((p) => (
              <div className="line" key={p.id}>
                <Droplets />
                <div>
                  {p.title}
                  <small>{dateTR(p.dueDate)}</small>
                </div>
                <strong>
                  {p.dueDate <= today()
                    ? 'Due'
                    : p.dueOdometer
                      ? p.dueOdometer.toLocaleString('en-GB') + ' km'
                      : 'Scheduled'}
                </strong>
              </div>
            ))
          ) : (
            <p>No planned service. Enter the mileage or date from your manual.</p>
          )}
          <button className="soft" onClick={() => go('add')}>
            <Plus /> Schedule service
          </button>
        </section>
        <section className="panel">
          <button className="cardhead" onClick={() => go('parts')}>
            <Wrench />
            Workshop
            <ArrowUpRight />
          </button>
          <small>Last service</small>
          <h3>
            {items.find((e) => e.category === 'Maintenance')?.description || 'No records yet'}
          </h3>
          <button className="line" onClick={() => go('directory')}>
            <MapPin />
            Workshop directory
            <ChevronRight />
          </button>
          <button className="line" onClick={() => go('quotes')}>
            <Wallet />
            Compare quotes
            <ChevronRight />
          </button>
          <button className="soft" onClick={() => go('parts')}>
            Browse parts <ChevronRight />
          </button>
        </section>
      </div>
    </>
  )
}
