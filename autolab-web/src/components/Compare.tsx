import { useState } from 'react'
import { norm, Photo, Finder, Upload, title, picks, type Car } from './Catalog'
import type { Vehicle } from '../types'
import VehicleForm from './VehicleForm'
import PerformanceLab from './PerformanceLab'

const money = (n: number) => n.toLocaleString('tr-TR') + ' TL'
function example(c: Car) {
  const name = norm(title(c))
  if (c.year === 2017 && name.startsWith('hondacivic') && c.engineDisplacement === 1.6)
    return {
      price: 1320000,
      desc: 'Civic Eco Executive · otomatik · 180.000 km · 12.12.2026',
      url: 'https://www.arabam.com/ikinci-el/otomobil/honda-civic-1-6-i-vtec-eco-executive',
    }
  if (c.year === 2013 && name.startsWith('hyundaiix35') && c.engineDisplacement === 1.6)
    return /manuel|manual/i.test(c.transmission)
      ? {
          price: 919000,
          desc: 'ix35 Style Plus · manuel · 205.000 km · 17.12.2026',
          url: 'https://www.arabam.com/ilan/galeriden-satilik-hyundai-ix35-1-6-gdi-style-plus/2013-model-hyundai-ix35-205-bin-km-de-cam-tavan-4-koltuk-isitma/46306436',
        }
      : {
          price: 1300000,
          desc: 'ix35 Elite · otomatik · 107.000 km · 17.12.2026',
          url: 'https://www.arabam.com/ilan/sahibinden-satilik-hyundai-ix35-1-6-gdi-elite/sahibinden-hyundai-ix35-1-6-gdi-4x2-elite-otomatik-2013-model/46311440',
        }
  if (c.year === 2017 && name.startsWith('renaultmegane') && c.engineDisplacement === 1.5)
    return {
      price: 1170000,
      desc: 'Megane dCi Icon EDC · 182.000 km · 09.12.2026',
      url: 'https://www.arabam.com/ilan/sahibinden-satilik-renault-megane-1-5-dci-icon/sahibinden-renault-megane-1-5-dci-icon-edc-2017-model/46173114',
    }
}
const price = (v: Car) => v.price ?? example(v)?.price ?? 0
function Market({ v, change }: { v: Car; change: (c: Car) => void }) {
  const ad = example(v)
  return (
    <div className="market">
      <strong>{price(v) ? money(price(v)) : 'Fiyat girilmedi'}</strong>
      <small>
        {v.price
          ? 'Senin girdiğin tutar'
          : ad
            ? 'Örnek ilan · ' + ad.desc
            : 'Bu sürüm için kayıtlı ilan yok.'}{' '}
        {ad && (
          <a href={ad.url} target="_blank" rel="noreferrer">
            Arabam ↗
          </a>
        )}
      </small>
      <details>
        <summary>İlan fiyatı gir</summary>
        <label>
          Fiyat (TL)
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
        <small>Örneğe dönmek için alanı boşalt.</small>
      </details>
    </div>
  )
}
function comment(c: Car, track: boolean) {
  const name = norm(title(c)),
    auto = /otomatik|automatic|cvt|dsg|edc|dct|pdk|tek vites/i.test(c.transmission)
  const suv = /suv|crossover/i.test(c.body || '') || name.startsWith('hyundaiix35')
  const sporty = /^bmwm3|^mercedesbenzc63|^porsche911|^nissangtr|^toyotasupra|^volkswagengolfgti/.test(
    name,
  )
  if (!track) {
    const body = suv
      ? 'Yüksek oturma konumu ve kolay iniş biniş aile kullanımında avantaj.'
      : name.startsWith('hondacivicfc5')
        ? 'Sedan gövdesi ve ayrı bagajı, aileyle uzun yola uygun.'
        : /hatchback/i.test(c.body || '') || name.startsWith('volkswagengolf')
          ? 'Geniş açılan arka kapak yük taşımayı kolaylaştırır.'
          : sporty
            ? 'Günlük kullanımda lastik maliyetini ve süspansiyon sertliğini hesaba kat.'
            : /elektrik/i.test(c.fuelType)
              ? 'Günlük kullanımda düzenli şarj imkânı önemli.'
              : c.torque
                ? 'Motorun ' + c.torque + ' Nm torku var. Ara hızlanma, şanzıman oranlarına da bağlı.'
                : 'Şehir içinde görüş açılarını ve dönüş çapını dene.'
    return (
      body +
      ' ' +
      (auto
        ? c.transmission + ' ile dur-kalkta debriyaj kullanmazsın.'
        : /manuel|manual/i.test(c.transmission)
          ? 'Manuel vites yoğun trafikte yorabilir.'
          : 'Şanzıman tipini kontrol et.')
    )
  }
  const focus = suv
    ? 'Yüksek gövde, hızlı yön değişimlerinde daha fazla yatabilir. Önceliği günlük kullanım.'
    : sporty
      ? 'Sportif karakteri pist günleri için iyi bir başlangıç.'
      : c.acceleration > 8
        ? 'Hızlanma verisi günlük kullanıma daha yakın.'
        : c.acceleration > 0 && c.acceleration <= 5
          ? 'Düzlükte güçlü bir aday.'
          : 'Pist uygunluğunu sadece motor gücünden çıkarmak zor.'
  const detail =
    c.weight && c.weight >= 100 && c.weight <= 10000
      ? Math.round((c.horsepower * 1000) / c.weight) + ' HP/ton güç sunuyor.'
      : c.acceleration
        ? '0–100 km/sa süresi ' + c.acceleration.toLocaleString('tr-TR') + ' sn.'
        : 'Güç/ağırlık için ağırlığı gir.'
  return (
    focus +
    ' ' +
    detail +
    ' ' +
    (/önden|front/i.test(c.drivetrain)
      ? 'Viraj çıkışında ön lastikler hem çekişi hem yönlendirmeyi üstlenir.'
      : /arkadan|rear/i.test(c.drivetrain)
        ? 'Viraj çıkışında arka lastiklerin tutuşu önemli.'
        : 'Tekrarlı turlarda fren ve soğutma kapasitesini kontrol et.')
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
          <small>FİYAT FARKI</small>
          <h2>{x && y ? (gap ? money(gap) : 'Fiyatlar eşit') : 'İki fiyat gerekli'}</h2>
        </div>
        <strong>
          {x && y && gap
            ? title(x < y ? a : b) +
              ' yaklaşık %' +
              ((100 * gap) / Math.max(x, y)).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) +
              ' daha ucuz.'
            : !x || !y
              ? 'Eksik ilan tutarını araç kartından gir.'
              : ''}
        </strong>
      </div>
      <small>
        İlanlar tarihli örneklerdir. Donanım, kilometre ve kondisyon farklı olabilir. Tutarlar canlı
        piyasa ortalaması veya gerçekleşen satış fiyatı göstermez.
      </small>
      <div className="actions">
        <button className={track ? 'secondary' : ''} onClick={() => setTrack(false)}>
          Günlük kullanım
        </button>
        <button className={track ? '' : 'secondary'} onClick={() => setTrack(true)}>
          Pist günü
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
      <small>
        Teknik verilere dayalı kısa yorum. Tur zamanı, yol testi ve ekspertiz verisi içermez.
      </small>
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
            {open ? 'Kapat' : 'Araç değiştir'}
          </button>
        </div>
        <p className="muted">
          {v.year} · {v.trim || v.transmission} · {v.horsepower} HP
        </p>
        <div className="values">
          {[
            v.horsepower + ' HP',
            v.torque + ' Nm',
            v.topSpeed + ' km/sa',
            v.acceleration.toLocaleString('tr-TR') + ' sn',
          ].map((x, i) => (
            <div key={i}>
              <small>{['Güç', 'Tork', 'Azami hız', '0–100'][i]}</small>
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
                Garajdan seç
                <select
                  value=""
                  onChange={(e) => {
                    const c = list.find((x) => x.id === Number(e.target.value))
                    if (c) select(c)
                  }}
                >
                  <option value="">Araç seç</option>
                  {list.map((x) => (
                    <option key={x.id} value={x.id}>
                      {title(x)} · {x.year}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className="secondary" onClick={() => setManual(!manual)}>
              Elle gir veya düzenle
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
          <summary>Fotoğraf veya ağırlık ekle</summary>
          <Upload change={(photo) => change({ ...v, photo })} />
          <label>
            Ağırlık (kg)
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
        <h2>Performans karşılaştırması</h2>
        {(['horsepower', 'torque'] as const).map((k) => (
          <div className="bars" key={k}>
            <small>{k === 'horsepower' ? 'Güç (HP)' : 'Tork (Nm)'}</small>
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
        <h2>Güç simülasyonu</h2>
        <p>
          {title(a)} · Mevcut güç {a.horsepower} HP
        </p>
        <label>
          Hedef güç (HP)
          <input type="number" min="1" max="5000" value={value} onChange={(e) => V(e.target.value)} />
        </label>
        {n > 0 && n <= 5000 && Number.isInteger(n) && a.horsepower > 0 ? (
          <div className="values">
            <div>
              <small>Güç farkı</small>
              <b>{n - a.horsepower} HP</b>
            </div>
            <div>
              <small>Değişim</small>
              <b>
                %{((n / a.horsepower - 1) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}
              </b>
            </div>
          </div>
        ) : (
          <small>1–5000 arasında tam sayı gir.</small>
        )}
        <small>Hedefe göre matematiksel fark. Motorun bu güce ulaşacağını göstermez.</small>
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
    ['Güç', 'HP', a.horsepower, b.horsepower],
    ['Tork', 'Nm', a.torque, b.torque],
    ['Son hız', 'km/h', a.topSpeed, b.topSpeed],
    ['0–100 km/h', 'sn', a.acceleration, b.acceleration, true],
    ['Güç / ağırlık', 'HP/t', ratio(a), ratio(b)],
    ['Motor hacmi', 'L', a.engineDisplacement, b.engineDisplacement],
  ]
  return (
    <section className="versus">
      {token && (
        <div className="actions">
          <button className={own ? 'secondary' : ''} onClick={() => setOwn(false)}>
            Tüm katalog
          </button>
          <button className={own ? '' : 'secondary'} onClick={() => setOwn(true)}>
            Garaj sıralaması ve analiz
          </button>
        </div>
      )}
      {own ? (
        <PerformanceLab vehicles={vehicles} token={token} onGarage={onGarage} onExpired={onExpired} />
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
                Yer değiştir
              </button>
              <b>{title(b)}</b>
            </div>
            {rows.map(([k, u, x, y, low]) => {
              const better =
                x && y && x !== y && k !== 'Motor hacmi' ? ((low ? x < y : x > y) ? 1 : 2) : 0
              return (
                <div key={k} className="duel-row">
                  <div className={better === 1 ? 'leader' : ''}>
                    {x ? x.toLocaleString('tr-TR') + ' ' + u : '—'}
                    <i style={{ width: (100 * x) / Math.max(1, x, y) + '%' }} />
                  </div>
                  <small>
                    {k}
                    <br />
                    {!x || !y
                      ? 'Eksik veri'
                      : x === y
                        ? 'Eşit'
                        : 'Δ ' + Number(Math.abs(x - y).toFixed(2)).toLocaleString('tr-TR') + ' ' + u}
                  </small>
                  <div className={better === 2 ? 'leader' : ''}>
                    {y ? y.toLocaleString('tr-TR') + ' ' + u : '—'}
                    <i style={{ width: (100 * y) / Math.max(1, x, y) + '%' }} />
                  </div>
                </div>
              )
            })}
            {[
              ['Yakıt', a.fuelType, b.fuelType],
              ['Şanzıman', a.transmission, b.transmission],
              ['Çekiş', a.drivetrain, b.drivetrain],
              ['Kasa', a.body, b.body],
            ].map(([k, x, y]) => (
              <div key={k} className="duel-row">
                <span>{x || '—'}</span>
                <small>{k}</small>
                <span>{y || '—'}</span>
              </div>
            ))}
          </div>
          <small>
            Katalog karşılaştırmaları bu sekmede kalır. Fotoğraflar farklı yıl veya donanım gösterebilir.
            Teknik değerler pazara ve donanıma göre değişebilir.{' '}
            <a
              href="https://www.kaggle.com/datasets/jahaidulislam/car-specification-dataset-1945-2020"
              target="_blank"
              rel="noreferrer"
            >
              Veri kaynağı
            </a>
          </small>
        </>
      )}
    </section>
  )
}
