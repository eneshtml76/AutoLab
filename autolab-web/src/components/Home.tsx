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
  const [items, I] = useState<Entry[]>([]),
    [plans, P] = useState<ServicePlan[]>([]),
    [error, E] = useState('')
  useEffect(() => {
    let live = true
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
    km = Math.max(0, ...items.map((e) => e.odometer))
  const percent = (i: number) => (total ? (totals[i] / total) * 100 : 0)
  return (
    <>
      {error && <p className="error">{error}</p>}
      <section className="showcase panel">
        <Photo v={v} />
        <div className="profile">
          <div className="split">
            <span className="pill">
              <i /> Garajımda
            </span>
            <div className="inline">
              <button aria-label="Aracı düzenle" title="Düzenle" className="bare" onClick={edit}>
                <Pencil />
              </button>
              <button aria-label="Aracı sil" title="Sil" className="bare" onClick={remove}>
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
              v.topSpeed + ' km/sa',
              v.acceleration.toLocaleString('tr-TR') + ' sn',
            ].map((n, i) => (
              <div key={i}>
                <b>{n}</b>
                <small>{['Güç', 'Tork', 'Son hız', '0–100'][i]}</small>
              </div>
            ))}
          </div>
          <div className="split">
            <span className="inline">
              <Gauge />
              {km ? km.toLocaleString('tr-TR') + ' km' : 'Km kaydı yok'}
            </span>
            <button className="soft" onClick={history}>
              Gider geçmişi <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      <div className="trio">
        <section className="panel">
          <button className="cardhead" onClick={() => go('analytics')}>
            <Wallet />
            Araç giderleri
            <ArrowUpRight />
          </button>
          <div className="split">
            <div>
              <small>Toplam harcama</small>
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
              {['Yakıt', 'Bakım', 'Sigorta'][i]}
              <strong>{tryMoney(totals[i])}</strong>
            </div>
          ))}
          <button className="soft" onClick={history}>
            Giderleri yönet <ChevronRight />
          </button>
        </section>
        <section className="panel">
          <button className="cardhead" onClick={() => go('plans')}>
            <CalendarDays />
            Bakım takvimi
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
                    ? 'Vadesi geldi'
                    : p.dueOdometer
                      ? p.dueOdometer.toLocaleString('tr-TR') + ' km'
                      : 'Planlandı'}
                </strong>
              </div>
            ))
          ) : (
            <p>Planlı bakım yok. Kılavuzdaki tarih veya kilometreyi girerek başla.</p>
          )}
          <button className="soft" onClick={() => go('add')}>
            <Plus /> Bakım planla
          </button>
        </section>
        <section className="panel">
          <button className="cardhead" onClick={() => go('parts')}>
            <Wrench />
            Sanayi & Servis
            <ArrowUpRight />
          </button>
          <small>Son bakım</small>
          <h3>{items.find((e) => e.category === 'Maintenance')?.description || 'Henüz kayıt yok'}</h3>
          <button className="line" onClick={() => go('directory')}>
            <MapPin />
            Sanayi listesi
            <ChevronRight />
          </button>
          <button className="line" onClick={() => go('quotes')}>
            <Wallet />
            Teklif karşılaştır
            <ChevronRight />
          </button>
          <button className="soft" onClick={() => go('parts')}>
            Parçaları incele <ChevronRight />
          </button>
        </section>
      </div>
    </>
  )
}
