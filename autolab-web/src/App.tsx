import { useState, type FormEvent } from 'react'
import { api, ApiError } from './services/api'
import type { Vehicle, VehicleInput, Entry, EntryInput, Summary, Comparison } from './types'
import VehicleForm from './components/VehicleForm'
import Landing from './components/Landing'
import ModificationLab from './components/ModificationLab'
import EntryForm, { categories } from './components/EntryForm'

const money = (n: number) => new Intl.NumberFormat('tr-TR', {style:'currency',currency:'TRY'}).format(n)
const name = (v: Vehicle) => v.brand + ' ' + v.model
function errorText(err: unknown) { return err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu.' }

export default function App() {
  const [token, setToken] = useState('')
  const [authVisible, setAuthVisible] = useState(false)
  const [authMode, setAuthMode] = useState<'login'|'register'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [page, setPage] = useState<'garage'|'compare'|'modifications'>('garage')
  const [selected, setSelected] = useState<Vehicle | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [vehicleForm, setVehicleForm] = useState<Vehicle | 'new' | null>(null)
  const [entryForm, setEntryForm] = useState<Entry | 'new' | null>(null)
  const [firstId, setFirstId] = useState('')
  const [secondId, setSecondId] = useState('')
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function logout() {
    setAuthVisible(false); setToken(''); setVehicles([]); setSelected(null); setEntries([]); setSummary(null)
    setVehicleForm(null); setEntryForm(null); setComparison(null); setFirstId(''); setSecondId(''); setError(''); setPage('garage'); setPassword('')
  }

  async function run(task: () => Promise<void>) {
    setBusy(true); setError('')
    try { await task() }
    catch (err) {
      if (err instanceof ApiError && err.status === 401 && token) { logout(); setAuthVisible(true); setAuthMode('login') }
      setError(errorText(err))
    } finally { setBusy(false) }
  }

  async function login(e: FormEvent) {
    e.preventDefault()
    await run(async () => {
      if (authMode === 'register') {
        await api.register(fullName, email, password)
        setAuthMode('login')
      }
      const auth = await api.login(email, password)
      if (!auth.accessToken) throw new Error('API erişim tokenı göndermedi.')
      const list = await api.vehicles(auth.accessToken)
      setToken(auth.accessToken); setVehicles(list); setPassword(''); setPage('garage')
    })
  }

  async function loadGarage(v: Vehicle) {
    const [history, total] = await Promise.all([api.entries(token, v.id), api.summary(token, v.id)])
    setSelected(v); setEntries(history); setSummary(total); setEntryForm(null)
  }

  async function saveVehicle(v: VehicleInput) {
    await run(async () => {
      // The API assigns the owner and ID; the browser only sends vehicle fields.
      if (vehicleForm === 'new') await api.addVehicle(token, v)
      else if (vehicleForm) await api.updateVehicle(token, vehicleForm.id, v)
      const list = await api.vehicles(token)
      setVehicles(list); setVehicleForm(null); setComparison(null)
      if (selected) setSelected(list.find(item=>item.id===selected.id) || null)
    })
  }

  async function deleteVehicle(v: Vehicle) {
    if (!window.confirm(name(v) + ' ve tüm gider geçmişi silinsin mi?')) return
    await run(async () => {
      await api.deleteVehicle(token, v.id)
      setVehicles(await api.vehicles(token))
      if (selected?.id === v.id) { setSelected(null); setEntries([]); setSummary(null); setEntryForm(null) }
      setComparison(null); setFirstId(''); setSecondId('')
    })
  }

  async function saveEntry(e: EntryInput) {
    if (!selected) return
    await run(async () => {
      if (entryForm === 'new') await api.addEntry(token, selected.id, e)
      else if (entryForm) await api.updateEntry(token, selected.id, entryForm.id, e)
      await loadGarage(selected)
    })
  }

  if (!token && !authVisible) return <Landing onAuth={mode => {
    setAuthMode(mode); setPassword(''); setError(''); setAuthVisible(true)
  }} />

  if (!token) return (
    <main className="auth-shell">
      <div className="auth-header"><div className="auth-brand"><span className="logo-mark">//</span> AutoLab</div><button className="secondary" disabled={busy} onClick={()=>{setAuthVisible(false);setPassword('');setError('')}}>← Ana sayfaya dön</button></div>
      <div className="auth-layout">
        <div className="auth-intro"><p className="eyebrow">Otomobil yönetimi</p><h1>Aracını tanı.<br/>Giderlerini yönet.</h1><p>Garajını, bakım geçmişini ve araç performansını tek bir yerde takip et.</p><span className="auth-version">AUTOLAB / 0.4 GELİŞTİRME SÜRÜMÜ</span></div>
        <form className="panel auth-form" onSubmit={login}>
          <h2>{authMode === 'login' ? 'Garajına giriş yap' : 'Hesap oluştur'}</h2>
          {authMode === 'register' && <label>Ad soyad<input required autoComplete="name" maxLength={100} value={fullName} onChange={e=>setFullName(e.target.value)}/></label>}
          <label>E-posta<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="ornek@autolab.example"/></label>
          <label>Şifre<input required type="password" autoComplete={authMode==='register'?'new-password':'current-password'} minLength={authMode==='register'?12:undefined} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></label>
          {authMode==='register' && <small>En az 12 karakter; büyük/küçük harf, rakam ve özel karakter.</small>}
          {error && <div role="alert" className="error">{error}</div>}
          <button disabled={busy}>{busy?'Bekleniyor…':authMode==='login'?'Giriş yap':'Kayıt ol'}</button>
          <button type="button" className="secondary" disabled={busy} onClick={()=>{setAuthMode(authMode==='login'?'register':'login');setPassword('');setError('')}}>{authMode==='login'?'Yeni hesap oluştur':'Giriş ekranına dön'}</button>
          <small>Yerel test ortamı. Gerçek kişisel bilgilerini kullanma.</small>
        </form>
      </div>
    </main>
  )

  return <div className="shell">
    <aside><div className="brand"><span className="logo-mark">//</span> AutoLab</div>
      <nav aria-label="Ana menü">
        <button className={page==='garage'?'nav active':'nav'} disabled={busy} onClick={()=>{setPage('garage');setError('')}}>Garajım</button>
        <button className={page==='compare'?'nav active':'nav'} disabled={busy} onClick={()=>{setPage('compare');setError('')}}>Performans karşılaştırma</button>
      <button className={page==='modifications'?'nav active':'nav'} disabled={busy} onClick={()=>{setPage('modifications');setError('')}}>Modifiye laboratuvarı</button>
      </nav>
      <div className="sidebar-bottom"><span>v0.5 · Yerel geliştirme</span><button className="secondary" disabled={busy} onClick={logout}>Çıkış yap</button></div>
    </aside>
    <main className="dashboard">
      <header className="topbar"><div><p className="eyebrow">Kişisel otomobil yönetimi</p><h1>{page==='garage'?'Garajım':page==='compare'?'Performans laboratuvarı':'Modifiye laboratuvarı'}</h1></div>{page==='garage' && <button disabled={busy} onClick={()=>setVehicleForm('new')}>+ Araç ekle</button>}</header>
      {error && <div className="error" role="alert">{error}</div>}
      {busy && <p role="status" className="muted">İşlem yapılıyor…</p>}
      {page==='modifications' ? <ModificationLab vehicles={vehicles} token={token} onExpired={()=>{logout();setAuthVisible(true)}}/> : page==='garage' ? <>
        <div className="metrics"><div className="metric"><span>Garajdaki araç</span><strong>{vehicles.length}</strong></div><div className="metric"><span>Seçili araç</span><strong className="metric-name">{selected?name(selected):'—'}</strong></div><div className="metric"><span>Seçili araç toplam gideri</span><strong>{summary?money(summary.totalCost):'—'}</strong></div></div>
        {vehicleForm && <VehicleForm key={vehicleForm==='new'?'new':vehicleForm.id} initial={vehicleForm==='new'?undefined:vehicleForm} save={saveVehicle} cancel={()=>setVehicleForm(null)}/>}
        <h2>Araçlarım</h2>
        {vehicles.length===0 ? <div className="panel empty"><h3>Garajın henüz boş</h3><p>İlk aracını ekleyerek bakım ve giderlerini yönetmeye başla.</p><button onClick={()=>setVehicleForm('new')}>İlk aracı ekle</button></div> :
          <div className="car-grid">{vehicles.map(v=><article key={v.id} className={'panel car '+(selected?.id===v.id?'selected':'')}><div className="car-top"><span className="year">{v.year}</span><span className="muted">{v.fuelType}</span></div><h3>{name(v)}</h3><p className="muted">{v.engineDisplacement} L · {v.transmission} · {v.drivetrain}</p><div className="specs"><div><strong>{v.horsepower}</strong><small>HP</small></div><div><strong>{v.torque}</strong><small>Nm</small></div><div><strong>{v.topSpeed}</strong><small>km/h</small></div></div><div className="actions"><button disabled={busy} onClick={()=>run(()=>loadGarage(v))}>Geçmiş</button><button className="secondary" disabled={busy} onClick={()=>setVehicleForm(v)}>Düzenle</button><button className="danger" disabled={busy} onClick={()=>deleteVehicle(v)}>Sil</button></div></article>)}</div>}
        {selected && <section className="history"><div className="section-head"><div><p className="eyebrow">Araç giderleri</p><h2>{name(selected)}</h2></div><button disabled={busy} onClick={()=>setEntryForm('new')}>+ Gider ekle</button></div>
          {summary && <div className="metrics">{([['Yakıt',summary.fuelCost],['Bakım',summary.maintenanceCost],['Sigorta',summary.insuranceCost]] as const).map(([label,n])=><div key={label} className="metric"><span>{label}</span><strong>{money(n)}</strong></div>)}</div>}
          {entryForm && <EntryForm key={entryForm==='new'?'new':entryForm.id} initial={entryForm==='new'?undefined:entryForm} save={saveEntry} cancel={()=>setEntryForm(null)}/>}
          <div className="panel table-wrap"><h3>Servis ve gider geçmişi</h3>{entries.length===0?<p className="muted">Henüz bir kayıt yok.</p>:<table><thead><tr><th>Tarih</th><th>Kategori</th><th>Açıklama</th><th>Km</th><th>Tutar</th><th>İşlem</th></tr></thead><tbody>{entries.map(e=><tr key={e.id}><td>{e.date}</td><td>{categories[e.category]}</td><td>{e.description}</td><td>{e.odometer.toLocaleString('tr-TR')}</td><td>{money(e.cost)}</td><td><div className="actions"><button className="secondary" disabled={busy} onClick={()=>setEntryForm(e)}>Düzenle</button><button className="danger" disabled={busy} onClick={()=>{if(window.confirm('Bu gider silinsin mi?')) run(async()=>{await api.deleteEntry(token,selected.id,e.id);await loadGarage(selected)})}}>Sil</button></div></td></tr>)}</tbody></table>}</div>
        </section>}
      </> : <section>
        {vehicles.length<2?<div className="panel empty"><h2>En az iki araç gerekli</h2><p>Karşılaştırmak için garajına iki araç ekle.</p><button onClick={()=>setPage('garage')}>Garaja dön</button></div>:<form className="panel form-grid" onSubmit={e=>{e.preventDefault();if(firstId===secondId){setError('İki farklı araç seç.');return}run(async()=>setComparison(await api.compare(token,Number(firstId),Number(secondId))))}}><label>Birinci araç<select required value={firstId} onChange={e=>{setFirstId(e.target.value);setComparison(null)}}><option value="">Araç seç</option>{vehicles.map(v=><option key={v.id} value={v.id}>{name(v)}</option>)}</select></label><label>İkinci araç<select required value={secondId} onChange={e=>{setSecondId(e.target.value);setComparison(null)}}><option value="">Araç seç</option>{vehicles.map(v=><option key={v.id} value={v.id}>{name(v)}</option>)}</select></label><button className="wide" disabled={busy}>Karşılaştır</button></form>}
        {comparison && <div className="panel"><div className="compare-title"><h2>{name(comparison.first)}</h2><span>vs</span><h2>{name(comparison.second)}</h2></div>{([['Beygir (HP)',comparison.first.horsepower,comparison.second.horsepower],['Tork (Nm)',comparison.first.torque,comparison.second.torque],['Maks. hız (km/h)',comparison.first.topSpeed,comparison.second.topSpeed],['0–100 (sn)',comparison.first.acceleration,comparison.second.acceleration]] as const).map(([label,a,b])=><div key={label} className="compare-row"><span>{a}</span><span>{label}</span><span>{b}</span></div>)}<p className="muted">Girilen araç özellikleri esas alınır; ölçüm veya modifikasyon simülasyonu değildir.</p></div>}
      </section>}
    </main>
  </div>
}
