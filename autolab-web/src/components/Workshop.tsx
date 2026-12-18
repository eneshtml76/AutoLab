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

const groups = [
  {
    icon: Droplets,
    name: 'Yağ ve sıvılar',
    items:
      'Motor yağı|Fren hidroliği|Antifriz ve soğutma sıvısı|Direksiyon hidroliği|Cam suyu|Diferansiyel yağı|Transfer kutusu yağı',
  },
  {
    icon: Wind,
    name: 'Filtreler',
    items:
      'Yağ filtresi|Hava filtresi|Polen filtresi|Yakıt filtresi|Şanzıman filtresi|LPG filtresi|Partikül filtresi',
  },
  {
    icon: Link2,
    name: 'Motor ve triger',
    items:
      'Triger zinciri|Triger kayışı|Zincir gergisi ve kızaklar|V kayışı|Gergi rulmanı|Devirdaim pompası|Supap ayarı|Motor takozu|Karter contası|Turbo|EGR valfi|Enjektörler|Gaz kelebeği',
  },
  {
    icon: Disc3,
    name: 'Fren ve lastik',
    items:
      'Fren balatası|Arka fren balatası|Ön fren diski|Arka fren diski|Fren hortumu|Fren kaliperi|El freni|ABS sensörü|Lastik diş derinliği|Lastik basıncı|Rot balans|Lastik değişimi|Stepne',
  },
  {
    icon: Settings2,
    name: 'Şanzıman ve aktarma',
    items:
      'Manuel şanzıman yağı|Otomatik şanzıman yağı|CVT yağı|Çift kavrama yağı|Debriyaj seti|Volan|Aks körüğü|Şaft|Diferansiyel',
  },
  {
    icon: BatteryCharging,
    name: 'Elektrik ve ateşleme',
    items:
      '12 V akü|Buji|Ateşleme bobini|Kızdırma bujisi|Alternatör|Marş motoru|Far ayarı|Stop lambası|Sigorta kutusu|Arıza kodu taraması',
  },
  {
    icon: CarFront,
    name: 'Süspansiyon ve direksiyon',
    items:
      'Amortisör|Amortisör takozu|Salıncak burcu|Rot başı|Rotil|Z rot|Teker rulmanı|Direksiyon kutusu|Yaylar',
  },
  {
    icon: Fan,
    name: 'Klima ve soğutma',
    items:
      'Klima gazı ve kaçak testi|Klima kompresörü|Radyatör|Termostat|Soğutma fanı|Soğutma hortumları|Kalorifer peteği',
  },
  {
    icon: PlugZap,
    name: 'Elektrikli ve hibrit',
    items:
      'Çekiş bataryası kontrolü|Batarya soğutma sistemi|Şarj soketi|İnvertör soğutma sıvısı|Redüktör yağı|Şarj kablosu',
  },
  {
    icon: ShieldCheck,
    name: 'Gövde ve güvenlik',
    items:
      'Silecekler|Emniyet kemeri|Hava yastığı ikazı|Ön cam|Kapı fitilleri|Egzoz hattı|Katalitik konvertör|Alt gövde ve pas|Park sensörü|Araç muayenesi',
  },
]
const details: Record<string, string> = {
  'Triger zinciri':
    'Zincir, gergi ve kızak kontrolünü birlikte sor. Zincir ve kayış farklı sistemlerdir. Motor kodunu doğrula.',
  'Triger kayışı':
    'Aracın kayışlıysa üreticinin yıl ve kilometre sınırını kontrol et. Gergi ve pompa teklifini ayrı iste.',
  'Yağ filtresi': 'Motor koduna uygun filtre referansı ile conta ve işçilik bedelini teyit et.',
  'Motor yağı': 'Kılavuzdaki viskozite, üretici onayı ve dolum miktarını servise bildir.',
  'Fren balatası': 'Ön ve arka balata ile disk ölçümlerini ayrı iste.',
  'CVT yağı': 'Şanzıman koduna uygun sıvı standardını ve değişim yöntemini teyit et.',
}
export const parts = groups.flatMap((g) =>
  g.items.split('|').map((name) => ({ ...g, group: g.name, name })),
)
export const dateTR = (s: string) => s.slice(0, 10).split('-').reverse().join('.')
export const tryMoney = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' ₺'
export function PartsBoard({
  v,
  plans,
  history,
  choose,
  initial,
}: {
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
  const list = parts.map((p) => ({
    ...p,
    plan: plans.find((x) => !x.completed && x.title === p.name),
    last: history.find((x) => x.description === p.name),
  }))
  const top = [
    'Motor yağı',
    'Yağ filtresi',
    'Hava filtresi',
    'Polen filtresi',
    'Triger zinciri',
    'Triger kayışı',
    'Fren balatası',
    'CVT yağı',
    '12 V akü',
    'Antifriz ve soğutma sıvısı',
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
            '\nServiste kontrol edilecekler\n' +
            checks.map((x) => '[ ] ' + x + '   Parça ____ TL    İşçilik ____ TL').join('\n'),
        ],
        { type: 'text/plain;charset=utf-8' },
      ),
    )
    a.download = 'Sanayi-kontrol-listesi.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="panel board">
      <div className="split">
        <div>
          <h2>Parça ve bakım takibi</h2>
          <small>
            {parts.length} kontrol kalemi · {groups.length} grup
          </small>
        </div>
        <button disabled={!checks.length} onClick={download}>
          Listeyi indir ({checks.length})
        </button>
      </div>
      <div className="toolrow">
        <label className="find">
          <Search />
          <input
            placeholder="Yağ filtresi, triger zinciri…"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <select aria-label="Parça grubu" value={group} onChange={(e) => G(e.target.value)}>
          <option value="">Tüm gruplar</option>
          {groups.map((g) => (
            <option key={g.name}>{g.name}</option>
          ))}
        </select>
        <select aria-label="Takip durumu" value={filter} onChange={(e) => F(e.target.value)}>
          <option value="">Tüm durumlar</option>
          <option value="plan">Planlandı</option>
          <option value="history">Bakım yapıldı</option>
          <option value="check">Seçtiklerim</option>
        </select>
      </div>
      <p className="notice">
        Genel kontrol listesi. Aracın motoruna uygun parçaları ve bakım aralığını üretici kılavuzundan
        doğrula. Son kayıtlar aynı adlı bakım giderlerinden gelir.
      </p>
      <div className="partline th">
        <span>İşlem / parça</span>
        <span>Son bakım</span>
        <span>Sonraki kontrol</span>
        <span />
      </div>
      {filtered.slice(0, limitFor(q, group, filter)).map((p) => (
        <div className="partline" key={p.name}>
          <div className="inline">
            <button
              aria-label={p.name + ' listeye ekle'}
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
                  {p.last.odometer.toLocaleString('tr-TR')} km · {tryMoney(p.last.cost)}
                </small>
              </>
            ) : (
              <small>Kayıt yok</small>
            )}
          </div>
          <div>
            {p.plan ? (
              <>
                <b>{dateTR(p.plan.dueDate)}</b>
                <small>
                  {p.plan.dueOdometer != null
                    ? p.plan.dueOdometer.toLocaleString('tr-TR') + ' km'
                    : 'Planlandı'}
                </small>
              </>
            ) : (
              <small>Planlanmadı</small>
            )}
          </div>
          <button className="soft" onClick={() => choose(p.name)}>
            {p.plan ? (
              'Planı gör'
            ) : (
              <>
                Planla <Plus />
              </>
            )}
          </button>
          {details[p.name] && (q || group) && <small className="wide">{details[p.name]}</small>}
        </div>
      ))}
      {!filtered.length && <p>Bu filtrelerle eşleşen parça yok.</p>}
      {filtered.length > limitFor(q, group, filter) && (
        <button
          className="secondary"
          onClick={() => {
            setMode('all')
            setAll(true)
          }}
        >
          Tüm kalemleri göster ({filtered.length})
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
    'Genel bakım',
    '',
    'https://www.bozkurtotobcs.com/',
  ],
  [
    'Torcar Bosch Car',
    'Bornova',
    'Ankara Cad. 80A',
    'Oto servis',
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
  ['Nissan Borovalı', 'Bayraklı', 'Mansuroğlu Mah. Ankara Cad. No 85', 'Nissan', '0232 700 19 93', bor],
]
const maps = (q: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q)
export function Directory({ choose, initial }: { initial: string; choose?: (name: string) => void }) {
  const [q, Q] = useState(initial),
    [loc, L] = useState('İzmir'),
    [type, T] = useState('Oto servis')
  const results = directory.filter((row) => norm(row.slice(0, 5).join(' ')).includes(norm(q)))
  return (
    <>
      <div className="panel">
        <h2>Sanayi listesi</h2>
        <p className="muted">
          İzmir'den seçili servisler. Gitmeden önce adresi ve hizmeti işletmeyle teyit et.
        </p>
        <label className="find">
          <Search />
          <input
            placeholder="Servis, marka veya ilçe ara"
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
                  Harita <ArrowUpRight />
                </a>
                <a href={url} target="_blank" rel="noreferrer">
                  Kaynak
                </a>
              </div>
              {choose && (
                <button className="soft" onClick={() => choose(name)}>
                  Bakım planı oluştur <ChevronRight />
                </button>
              )}
            </article>
          ))}
        </div>
        {!results.length && <p>Listede eşleşme yok. Aşağıdan haritada arayabilirsin.</p>}
      </div>
      <section className="panel">
        <h2>Diğer bölgelerde servis ara</h2>
        <div className="toolrow">
          <input aria-label="İl ve ilçe" value={loc} onChange={(e) => L(e.target.value)} />
          <select aria-label="Uzmanlık" value={type} onChange={(e) => T(e.target.value)}>
            {[
              'Oto servis',
              'Oto elektrik',
              'Yağ ve filtre değişimi',
              'Oto lastik',
              'Rot balans',
              'Şanzıman',
              'Fren',
              'Kaporta boya',
              'Oto klima',
              'Sanayi sitesi',
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <a className="actionlink" target="_blank" rel="noreferrer" href={maps(loc + ' ' + type)}>
            Haritada ara <ArrowUpRight />
          </a>
        </div>
      </section>
    </>
  )
}
