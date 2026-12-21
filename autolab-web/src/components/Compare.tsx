import { useState } from 'react'
import { norm, Photo, Finder, Upload, title, picks, type Car } from './Catalog'
import type { Vehicle } from '../types'
import VehicleForm from './VehicleForm'
import PerformanceLab from './PerformanceLab'

const money = (n: number) => n.toLocaleString('en-GB') + ' TL'
function example(c: Car) {
  const name = norm(title(c))
  if (c.year === 2017 && name.startsWith('hondacivic') && c.engineDisplacement === 1.6)
    return {
      price: 1320000,
      desc: 'Civic Eco Executive · automatic · 180,000 km · Dec 2026',
      url: 'https://www.arabam.com/ikinci-el/otomobil/honda-civic-1-6-i-vtec-eco-executive',
    }
  if (c.year === 2013 && name.startsWith('hyundaiix35') && c.engineDisplacement === 1.6)
    return /manuel|manual/i.test(c.transmission)
      ? {
          price: 919000,
          desc: 'ix35 Style Plus · manual · 205,000 km · Dec 2026',
          url: 'https://www.arabam.com/ilan/galeriden-satilik-hyundai-ix35-1-6-gdi-style-plus/2013-model-hyundai-ix35-205-bin-km-de-cam-tavan-4-koltuk-isitma/46306436',
        }
      : {
          price: 1300000,
          desc: 'ix35 Elite · automatic · 107,000 km · Dec 2026',
          url: 'https://www.arabam.com/ilan/sahibinden-satilik-hyundai-ix35-1-6-gdi-elite/sahibinden-hyundai-ix35-1-6-gdi-4x2-elite-otomatik-2013-model/46311440',
        }
  if (c.year === 2017 && name.startsWith('renaultmegane') && c.engineDisplacement === 1.5)
    return {
      price: 1170000,
      desc: 'Megane dCi Icon EDC · 182,000 km · Dec 2026',
      url: 'https://www.arabam.com/ilan/sahibinden-satilik-renault-megane-1-5-dci-icon/sahibinden-renault-megane-1-5-dci-icon-edc-2017-model/46173114',
    }
}
const price = (v: Car) => v.price ?? example(v)?.price ?? 0
function Market({ v, change }: { v: Car; change: (c: Car) => void }) {
  const ad = example(v)
  return (
    <div className="market">
      <strong>{price(v) ? money(price(v)) : 'No price supplied'}</strong>
      <small>
        {v.price
          ? 'Your price'
          : ad
            ? 'Sample listing · ' + ad.desc
            : 'No matching listing for this trim.'}{' '}
        {ad && (
          <a href={ad.url} target="_blank" rel="noreferrer">
            Arabam ↗
          </a>
        )}
      </small>
      <details>
        <summary>Enter asking price</summary>
        <label>
          Price (TRY)
          <input
            type="number"
            min="1"
            step="1"
            value={v.price ?? ''}
            placeholder={ad ? String(ad.price) : 'TL'}
            onChange={(e) => {
              const n = Number(e.target.value)
              if (!n || (Number.isSafeInteger(n) && n > 0)) change({ ...v, price: n || undefined })
            }}
          />
        </label>
        <small>Clear to restore the sample price.</small>
      </details>
    </div>
  )
}
function comment(c: Car, track: boolean) {
  const name = norm(title(c)),
    auto = /otomatik|automatic|cvt|dsg|edc|dct|pdk|tek vites|single speed/i.test(c.transmission)
  const suv = /suv|crossover/i.test(c.body || '') || name.startsWith('hyundaiix35')
  const sporty =
    /^bmwm3|^mercedesbenzc63|^porsche911|^nissangtr|^toyotasupra|^volkswagengolfgti/.test(name)
  if (!track) {
    const body = suv
      ? 'Raised seats make getting in and out easier for families.'
      : name.startsWith('hondacivicfc5')
        ? 'The separate boot is useful for family trips.'
        : /hatchback/i.test(c.body || '') || name.startsWith('volkswagengolf')
          ? 'The wide hatch makes loading easier.'
          : sporty
            ? 'Consider tyre costs and ride comfort for daily use.'
            : /elektrik|electric/i.test(c.fuelType)
              ? 'Check access to regular charging.'
              : c.torque
                ? 'This engine delivers ' +
                  c.torque +
                  ' Nm. In-gear acceleration also depends on gearing.'
                : 'Check visibility and turning radius in town.'
    return (
      body +
      ' ' +
      (auto
        ? c.transmission + ' requires no clutch pedal in traffic.'
        : /manuel|manual/i.test(c.transmission)
          ? 'A manual can be tiring in heavy traffic.'
          : 'Check the gearbox type.')
    )
  }
  const focus = suv
    ? 'A taller body may roll more in corners. Best suited to everyday use.'
    : sporty
      ? 'A sporting setup may suit occasional track use.'
      : c.acceleration > 8
        ? 'Acceleration is suited to everyday driving.'
        : c.acceleration > 0 && c.acceleration <= 5
          ? 'Strong straight-line performance.'
          : 'Power alone cannot establish track suitability.'
  const detail =
    c.weight && c.weight >= 100 && c.weight <= 10000
      ? Math.round((c.horsepower * 1000) / c.weight) + ' HP per tonne.'
      : c.acceleration
        ? '0–100 km/h time ' + c.acceleration.toLocaleString('en-GB') + ' s.'
        : 'Enter weight to calculate power per tonne.'
  return (
    focus +
    ' ' +
    detail +
    ' ' +
    (/önden|front/i.test(c.drivetrain)
      ? 'The front tyres handle both steering and traction on corner exit.'
      : /arkadan|rear/i.test(c.drivetrain)
        ? 'Rear grip matters on corner exit.'
        : 'Check brakes and cooling before repeated laps.')
  )
}
function Insights({ a, b }: { a: Car; b: Car }) {
  const [track, setTrack] = useState(false)
  const x = price(a),
    y = price(b),
    gap = Math.abs(x - y)
  return (
    <section className="panel insights">
      <div className="service-toolbar">
        <div>
          <small>PRICE DIFFERENCE</small>
          <h2>{x && y ? (gap ? money(gap) : 'Equal prices') : 'Enter both prices'}</h2>
        </div>
        <strong>
          {x && y && gap
            ? title(x < y ? a : b) +
              ' is about ' +
              ((100 * gap) / Math.max(x, y)).toLocaleString('en-GB', { maximumFractionDigits: 1 }) +
              '% cheaper.'
            : !x || !y
              ? 'Enter the missing asking price on the vehicle card.'
              : ''}
        </strong>
      </div>
      <small>
        Dated examples only. Trim, mileage and condition vary. These are neither live averages nor
        final sale prices.
      </small>
      <div className="actions">
        <button className={track ? 'secondary' : ''} onClick={() => setTrack(false)}>
          Daily driving
        </button>
        <button className={track ? '' : 'secondary'} onClick={() => setTrack(true)}>
          Track day
        </button>
      </div>
      <div className="pair">
        {[a, b].map((v, i) => (
          <div key={i}>
            <b>{title(v)}</b>
            <p>{comment(v, track)}</p>
          </div>
        ))}
      </div>
      <small>Based on specifications. No lap times, road tests or inspections included.</small>
    </section>
  )
}

function Slot({ v, change, list }: { v: Car; change: (c: Car) => void; list: Vehicle[] }) {
  const [open, setOpen] = useState(false),
    [manual, setManual] = useState(false)
  function select(c: Car) {
    change({ ...c, price: undefined })
    setOpen(false)
    setManual(false)
  }
  return (
    <article className="panel slot">
      <Photo v={v} />
      <div className="slot-content">
        <div className="service-toolbar">
          <h2>{title(v)}</h2>
          <button type="button" onClick={() => setOpen(!open)}>
            {open ? 'Close' : 'Change vehicle'}
          </button>
        </div>
        <p className="muted">
          {v.year} · {v.trim || v.transmission} · {v.horsepower} HP
        </p>
        <div className="values">
          {[
            v.horsepower + ' HP',
            v.torque + ' Nm',
            v.topSpeed + ' km/h',
            v.acceleration.toLocaleString('en-GB') + ' s',
          ].map((x, i) => (
            <div key={i}>
              <small>{['Power', 'Torque', 'Top speed', '0–100'][i]}</small>
              <b>{x}</b>
            </div>
          ))}
        </div>
        <Market v={v} change={change} />
        {open && (
          <>
            <Finder choose={select} />
            {list.length > 0 && (
              <label>
                From garage
                <select
                  value=""
                  onChange={(e) => {
                    const c = list.find((x) => x.id === Number(e.target.value))
                    if (c) select(c)
                  }}
                >
                  <option value="">Select vehicle</option>
                  {list.map((x) => (
                    <option key={x.id} value={x.id}>
                      {title(x)} · {x.year}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className="secondary" onClick={() => setManual(!manual)}>
              Enter or edit manually
            </button>
            {manual && (
              <VehicleForm
                key={title(v)}
                initial={v}
                save={async (c) => select(c)}
                cancel={() => setManual(false)}
              />
            )}
          </>
        )}
        <details>
          <summary>Add photo or weight</summary>
          <Upload change={(photo) => change({ ...v, photo })} />
          <label>
            Weight (kg)
            <input
              type="number"
              min="100"
              max="10000"
              value={v.weight || ''}
              onChange={(e) => change({ ...v, weight: Number(e.target.value) })}
            />
          </label>
        </details>
      </div>
    </article>
  )
}
function Power({ a, b }: { a: Car; b: Car }) {
  const [value, V] = useState(String(a.horsepower)),
    n = +value
  return (
    <div className="pair">
      <div className="panel">
        <h2>Performance comparison</h2>
        {(['horsepower', 'torque'] as const).map((k) => (
          <div className="bars" key={k}>
            <small>{k === 'horsepower' ? 'Power (HP)' : 'Torque (Nm)'}</small>
            {[a, b].map((v, i) => (
              <div key={i}>
                <span style={{ width: (85 * v[k]) / Math.max(1, a[k], b[k]) + '%' }} />
                {v[k]}
              </div>
            ))}
          </div>
        ))}
        <small>
          ■ {title(a)}　<span style={{ color: '#264767' }}>■ {title(b)}</span>
        </small>
      </div>
      <div className="panel">
        <h2>Power target</h2>
        <p>
          {title(a)} · Current power {a.horsepower} HP
        </p>
        <label>
          Target power (HP)
          <input
            type="number"
            min="1"
            max="5000"
            value={value}
            onChange={(e) => V(e.target.value)}
          />
        </label>
        {n > 0 && n <= 5000 && Number.isInteger(n) && a.horsepower > 0 ? (
          <div className="values">
            <div>
              <small>Power difference</small>
              <b>{n - a.horsepower} HP</b>
            </div>
            <div>
              <small>Change</small>
              <b>
                %
                {((n / a.horsepower - 1) * 100).toLocaleString('en-GB', {
                  maximumFractionDigits: 1,
                })}
              </b>
            </div>
          </div>
        ) : (
          <small>Enter a whole number from 1 to 5,000.</small>
        )}
        <small>Mathematical difference only. Actual engine capability may vary.</small>
      </div>
    </div>
  )
}
export default function Compare({
  vehicles = [],
  token = '',
  onExpired = () => {},
  onGarage = () => {},
}: {
  vehicles?: Vehicle[]
  token?: string
  onExpired?: () => void
  onGarage?: () => void
}) {
  const [a, A] = useState<Car>(picks[0]),
    [b, B] = useState<Car>(picks[2]),
    [own, setOwn] = useState(false)
  const ratio = (v: Car) =>
    v.weight && v.weight >= 100 && v.weight <= 10000
      ? Math.round((v.horsepower * 10000) / v.weight) / 10
      : 0
  const rows: [string, string, number, number, boolean?][] = [
    ['Power', 'HP', a.horsepower, b.horsepower],
    ['Torque', 'Nm', a.torque, b.torque],
    ['Top speed', 'km/h', a.topSpeed, b.topSpeed],
    ['0–100 km/h', 's', a.acceleration, b.acceleration, true],
    ['Power / weight', 'HP/t', ratio(a), ratio(b)],
    ['Displacement', 'L', a.engineDisplacement, b.engineDisplacement],
  ]
  return (
    <section className="versus">
      {token && (
        <div className="actions">
          <button className={own ? 'secondary' : ''} onClick={() => setOwn(false)}>
            Full catalogue
          </button>
          <button className={own ? '' : 'secondary'} onClick={() => setOwn(true)}>
            Garage ranking and analysis
          </button>
        </div>
      )}
      {own ? (
        <PerformanceLab
          vehicles={vehicles}
          token={token}
          onGarage={onGarage}
          onExpired={onExpired}
        />
      ) : (
        <>
          <div className="pair">
            <Slot v={a} change={A} list={vehicles} />
            <Slot v={b} change={B} list={vehicles} />
          </div>
          <Power key={title(a) + a.horsepower} a={a} b={b} />
          <Insights a={a} b={b} />
          <div className="panel duel">
            <div className="duel-row">
              <b>{title(a)}</b>
              <button
                className="secondary"
                onClick={() => {
                  A(b)
                  B(a)
                }}
              >
                Swap
              </button>
              <b>{title(b)}</b>
            </div>
            {rows.map(([k, u, x, y, low]) => {
              const better =
                x && y && x !== y && k !== 'Displacement' ? ((low ? x < y : x > y) ? 1 : 2) : 0
              return (
                <div key={k} className="duel-row">
                  <div className={better === 1 ? 'leader' : ''}>
                    {x ? x.toLocaleString('en-GB') + ' ' + u : '—'}
                    <i style={{ width: (100 * x) / Math.max(1, x, y) + '%' }} />
                  </div>
                  <small>
                    {k}
                    <br />
                    {!x || !y
                      ? 'Missing data'
                      : x === y
                        ? 'Tie'
                        : 'Δ ' +
                          Number(Math.abs(x - y).toFixed(2)).toLocaleString('en-GB') +
                          ' ' +
                          u}
                  </small>
                  <div className={better === 2 ? 'leader' : ''}>
                    {y ? y.toLocaleString('en-GB') + ' ' + u : '—'}
                    <i style={{ width: (100 * y) / Math.max(1, x, y) + '%' }} />
                  </div>
                </div>
              )
            })}
            {[
              ['Fuel', a.fuelType, b.fuelType],
              ['Transmission', a.transmission, b.transmission],
              ['Drivetrain', a.drivetrain, b.drivetrain],
              ['Body', a.body, b.body],
            ].map(([k, x, y]) => (
              <div key={k} className="duel-row">
                <span>{x || '—'}</span>
                <small>{k}</small>
                <span>{y || '—'}</span>
              </div>
            ))}
          </div>
          <small>
            Comparisons stay in this tab. Photos, trim and specifications may vary by model year and
            market.{' '}
            <a
              href="https://www.kaggle.com/datasets/jahaidulislam/car-specification-dataset-1945-2020"
              target="_blank"
              rel="noreferrer"
            >
              Data source
            </a>
          </small>
        </>
      )}
    </section>
  )
}
