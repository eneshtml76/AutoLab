import { useState } from 'react'
import {
  Droplets,
  Wind,
  Link2,
  Disc3,
  Settings2,
  BatteryCharging,
  Fan,
  CarFront,
  ShieldCheck,
  MapPin,
  Phone,
  ArrowUpRight,
  Plus,
  Search,
  Check,
  ChevronRight,
  Timer,
  PlugZap,
} from 'lucide-react'
import type { ServicePlan, Entry, Vehicle } from '../types'
import { norm } from './Catalog'

import catalogue from '../maintenance.json'
const groups = [
  {
    icon: Droplets,
    name: 'Oils and fluids',
  },
  {
    icon: Wind,
    name: 'Filters',
  },
  {
    icon: Link2,
    name: 'Engine and timing',
  },
  {
    icon: Disc3,
    name: 'Brakes and tyres',
  },
  {
    icon: Settings2,
    name: 'Transmission and driveline',
  },
  {
    icon: BatteryCharging,
    name: 'Electrics and ignition',
  },
  {
    icon: CarFront,
    name: 'Suspension and steering',
  },
  {
    icon: Fan,
    name: 'Climate and cooling',
  },
  {
    icon: PlugZap,
    name: 'Electric and hybrid',
  },
  {
    icon: ShieldCheck,
    name: 'Body and safety',
  },
]
const details: Record<string, string> = {
  'Timing chain':
    'Confirm the engine code. Ask about the tensioner and guides as well as the chain.',
  'Timing belt':
    'Check the factory age and mileage limits. Ask for separate pump and tensioner prices.',
  'Oil filter': 'Confirm part number, seal and labour for your engine.',
  'Engine oil': 'Check viscosity, approval and fill volume in the manual.',
  'Front brake pads': 'Ask for separate front and rear pad and disc measurements.',
  'CVT fluid': 'Check fluid specification and procedure for your transmission code.',
}
export const parts = groups.flatMap((g) =>
  catalogue
    .filter((item) => item.group === g.name)
    .map(({ name, code, legacyName }) => ({ ...g, code, legacyName, group: g.name, name })),
)
export const dateTR = (s: string) => s.slice(0, 10).split('-').reverse().join('.')
export const tryMoney = (n: number) =>
  n.toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ' ₺'
import type { Overview } from '../services/maintenance'
export function PartsBoard({
  care,
  v,
  plans,
  history,
  choose,
  initial,
}: {
  care?: Overview
  v: Vehicle
  plans: ServicePlan[]
  history: Entry[]
  choose: (s: string) => void
  initial: string
}) {
  const [q, Q] = useState(initial),
    [group, G] = useState(''),
    [filter, F] = useState(''),
    [checks, C] = useState<string[]>([])
  const [all, setAll] = useState(false)
  const [mode, setMode] = useState('popular')
  const list = parts
    .filter((p) => care?.allowed.includes(p.code))
    .map((p) => ({
      ...p,
      forecast: care?.tracked.find((r) => r.code === p.code),
      plan: plans.find((x) => !x.completed && (x.title === p.name || x.title === p.legacyName)),
      last: history.find((x) => x.description === p.name || x.description === p.legacyName),
    }))
  const top = [
    'Engine oil',
    'Oil filter',
    'Air filter',
    'Cabin filter',
    'Timing chain',
    'Timing belt',
    'Front brake pads',
    'CVT fluid',
    '12 V battery',
    'Coolant',
  ]
  const filtered = list.filter(
    (p) =>
      (!group || p.group === group) &&
      norm(p.name + ' ' + p.group).includes(norm(q)) &&
      (!filter ||
        (filter === 'plan' ? p.plan : filter === 'history' ? p.last : checks.includes(p.name))),
  )
  if (mode === 'popular' && !group && !q && !filter)
    filtered.sort(
      (a, b) =>
        (a.forecast?.maintenanceScore ?? 101) - (b.forecast?.maintenanceScore ?? 101) ||
        (top.includes(a.name) ? top.indexOf(a.name) : 100) -
          (top.includes(b.name) ? top.indexOf(b.name) : 100),
    )
  function toggle(name: string) {
    C(checks.includes(name) ? checks.filter((x) => x !== name) : [...checks, name])
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(
        [
          '\uFEFF' +
            v.brand +
            ' ' +
            v.model +
            ' · ' +
            v.year +
            '\nWorkshop checklist\n' +
            checks.map((x) => '[ ] ' + x + '   Parts ____ TRY    Labour ____ TRY').join('\n'),
        ],
        { type: 'text/plain;charset=utf-8' },
      ),
    )
    a.download = 'workshop-checklist.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="panel board">
      <div className="split">
        <div>
          <h2>Parts checklist</h2>
          <small>
            {list.length} of {parts.length} checks · {v.fuelType}
          </small>
        </div>
        <button disabled={!checks.length} onClick={download}>
          Download list ({checks.length})
        </button>
      </div>
      <div className="toolrow">
        <label className="find">
          <Search />
          <input
            placeholder="Oil filter, timing chain…"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <select aria-label="Part group" value={group} onChange={(e) => G(e.target.value)}>
          <option value="">All groups</option>
          {groups
            .filter((g) => list.some((i) => i.group === g.name))
            .map((g) => (
              <option key={g.name}>{g.name}</option>
            ))}
        </select>
        <select aria-label="Status" value={filter} onChange={(e) => F(e.target.value)}>
          <option value="">All statuses</option>
          <option value="plan">Scheduled</option>
          <option value="history">Serviced</option>
          <option value="check">Selected</option>
        </select>
      </div>
      <p className="notice">
        Filtered by fuel. Tracked intervals appear first. Check fit and intervals in your manual.
        History matches expenses by name.
      </p>
      <div className="partline th">
        <span>Task / part</span>
        <span>Last service</span>
        <span>Next check</span>
        <span />
      </div>
      {filtered.slice(0, limitFor(q, group, filter)).map((p) => (
        <div className="partline" key={p.name}>
          <div className="inline">
            <button
              aria-label={p.name + ' · add to checklist'}
              aria-pressed={checks.includes(p.name)}
              className="tick"
              onClick={() => toggle(p.name)}
            >
              {checks.includes(p.name) && <Check />}
            </button>
            <p.icon />
            <div>
              <strong>{p.name}</strong>
              <small>{p.group}</small>
            </div>
          </div>
          <div>
            {p.last ? (
              <>
                {dateTR(p.last.date)}
                <small>
                  {p.last.odometer.toLocaleString('en-GB')} km · {tryMoney(p.last.cost)}
                </small>
              </>
            ) : (
              <small>No record</small>
            )}
          </div>
          <div>
            {p.plan ? (
              <>
                <b>{dateTR(p.plan.dueDate)}</b>
                <small>
                  {p.plan.dueOdometer != null
                    ? p.plan.dueOdometer.toLocaleString('en-GB') + ' km'
                    : 'Scheduled'}
                </small>
              </>
            ) : (
              <small>
                {p.forecast
                  ? p.forecast.nextServiceKm.toLocaleString('en-GB') +
                    ' km · ' +
                    (p.forecast.urgency === 'DueSoon' ? 'Due soon' : p.forecast.urgency)
                  : 'Not scheduled'}
              </small>
            )}
          </div>
          <button className="soft" onClick={() => choose(p.name)}>
            {p.plan ? (
              'View plan'
            ) : (
              <>
                Schedule <Plus />
              </>
            )}
          </button>
          {details[p.name] && (q || group) && <small className="wide">{details[p.name]}</small>}
        </div>
      ))}
      {!filtered.length && <p>No parts match these filters.</p>}
      {filtered.length > limitFor(q, group, filter) && (
        <button
          className="secondary"
          onClick={() => {
            setMode('all')
            setAll(true)
          }}
        >
          Show all items ({filtered.length})
        </button>
      )}
    </div>
  )
  function limitFor(search: string, g: string, f: string) {
    return search || g || f || all ? parts.length : 10
  }
}
const bor = 'https://www.borovaliotomotiv.com.tr/borovali-satis-ve-servis-noktalari.html'
const directory = [
  [
    'Bozkurt Oto Bosch Car Service',
    'Bornova',
    '5. Sanayi Sitesi, 419/12 Sok. No 70, Pınarbaşı',
    'General maintenance',
    '',
    'https://www.bozkurtotobcs.com/',
  ],
  [
    'Torcar Bosch Car',
    'Bornova',
    'Ankara Cad. 80A',
    'Vehicle service',
    '0232 461 49 49',
    'https://yandex.com.tr/maps/org/torcar_bosch_car/227162571285/',
  ],
  [
    'Toyota Plaza Borovalı',
    'Bayraklı',
    'Mansuroğlu Mah. 286/10 Sok. No 2',
    'Toyota',
    '0232 479 19 52',
    bor,
  ],
  [
    'Nissan Borovalı',
    'Bayraklı',
    'Mansuroğlu Mah. Ankara Cad. No 85',
    'Nissan',
    '0232 700 19 93',
    bor,
  ],
]
const maps = (q: string) =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q)
export function Directory({
  choose,
  initial,
}: {
  initial: string
  choose?: (name: string) => void
}) {
  const [q, Q] = useState(initial),
    [loc, L] = useState('İzmir'),
    [type, T] = useState('Vehicle service')
  const results = directory.filter((row) => norm(row.slice(0, 5).join(' ')).includes(norm(q)))
  return (
    <>
      <div className="panel">
        <h2>Workshop directory</h2>
        <p className="muted">
          Selected workshops in İzmir. Confirm the address and services before visiting.
        </p>
        <label className="find">
          <Search />
          <input
            placeholder="Search workshop, make or district"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <div className="places">
          {results.map(([name, district, address, area, phone, url]) => (
            <article key={name}>
              <div className="inline">
                <MapPin />
                <small>
                  {district} · {area}
                </small>
              </div>
              <h3>{name}</h3>
              <p>{address}</p>
              <div className="actions">
                {phone && (
                  <a href={'tel:' + phone.replaceAll(' ', '')}>
                    <Phone />
                    {phone}
                  </a>
                )}
                <a
                  href={maps(name + ' ' + address + ' ' + district + ' İzmir')}
                  target="_blank"
                  rel="noreferrer"
                >
                  Map <ArrowUpRight />
                </a>
                <a href={url} target="_blank" rel="noreferrer">
                  Source
                </a>
              </div>
              {choose && (
                <button className="soft" onClick={() => choose(name)}>
                  Create service plan <ChevronRight />
                </button>
              )}
            </article>
          ))}
        </div>
        {!results.length && <p>No matches. Try the map below.</p>}
      </div>
      <section className="panel">
        <h2>Find workshops elsewhere</h2>
        <div className="toolrow">
          <input aria-label="City and district" value={loc} onChange={(e) => L(e.target.value)} />
          <select aria-label="Speciality" value={type} onChange={(e) => T(e.target.value)}>
            {[
              'Vehicle service',
              'Auto electrician',
              'Oil and filter change',
              'Tyres',
              'Wheel alignment and balance',
              'Transmission',
              'Brakes',
              'Body and paint',
              'Air conditioning',
              'Industrial estate',
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <a className="actionlink" target="_blank" rel="noreferrer" href={maps(loc + ' ' + type)}>
            Search map <ArrowUpRight />
          </a>
        </div>
      </section>
    </>
  )
}
