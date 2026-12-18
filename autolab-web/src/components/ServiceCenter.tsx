import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../services/api'
import type { Vehicle, ServicePlan, ServicePlanInput } from '../types'

export const formatTry = (n:number) => n.toLocaleString('tr-TR',{style:'currency',currency:'TRY'})
export const today = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-') }
const emptyPlan = ():ServicePlanInput => ({ title:'',workshop:'',dueDate:today(),dueOdometer:null,partsCost:0,laborCost:0 })

function Plans({vehicle,token,onExpired}:{vehicle:Vehicle;token:string;onExpired:()=>void}) {
  const [plans,setPlans]=useState<ServicePlan[]>([])
  const [draft,setDraft]=useState(emptyPlan)
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [mileage,setMileage]=useState('')
  const [completing,setCompleting]=useState<ServicePlan|null>(null)
  const [actual,setActual]=useState({date:today(),actualCost:0,odometer:0})
  const [show,setShow]=useState(false)
  function fail(e:unknown) { if(e instanceof ApiError && e.status===401) onExpired(); else setError(e instanceof Error?e.message:'İşlem başarısız.') }
  useEffect(()=>{let ignore=false;api.plans(token,vehicle.id).then(v=>{if(!ignore)setPlans(v)}).catch(e=>{if(!ignore)fail(e)}).finally(()=>{if(!ignore)setLoading(false)});return()=>{ignore=true}},[token,vehicle.id])
  async function run(fn:()=>Promise<void>) {setBusy(true);setError('');try{await fn();setPlans(await api.plans(token,vehicle.id))}catch(e){fail(e)}finally{setBusy(false)}}
  async function add(e:FormEvent){e.preventDefault();await run(async()=>{await api.addPlan(token,vehicle.id,draft);setDraft(emptyPlan());setShow(false)})}
  const pending=plans.filter(p=>!p.completed)
  const due=(p:ServicePlan)=>p.dueDate<=today() || (mileage!=='' && p.dueOdometer!==null && Number(mileage)>=p.dueOdometer)
  return <section>
    <div className="metrics"><div className="metric"><span>Bekleyen bakım</span><strong>{pending.length}</strong></div><div className="metric"><span>Vadesi gelen</span><strong>{pending.filter(due).length}</strong></div><div className="metric"><span>Planlanan toplam</span><strong>{formatTry(pending.reduce((n,p)=>n+p.estimatedTotal,0))}</strong></div></div>
    <div className="panel service-toolbar"><label>Güncel kilometre (isteğe bağlı)<input type="number" min={0} max={10000000} value={mileage} onChange={e=>setMileage(e.target.value)} placeholder="Km hatırlatmaları için gir"/></label><button disabled={busy||loading} onClick={()=>setShow(!show)}>{show?'Formu kapat':'+ Servis planı'}</button></div>
    <p className="muted">Hatırlatmalar tarih veya girdiğin kilometreye göre bu ekranda gösterilir. Fiyatları kendi servis teklifinden gir; canlı fiyat veya gerçek randevu rezervasyonu değildir.</p>
    {error&&<div className="error" role="alert">{error}</div>}
    {show&&<form className="panel form-grid" onSubmit={add}>
      <label>Bakım / işlem<input required maxLength={100} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="Örn. Yağ ve filtre değişimi"/></label>
      <label>Servis adı<input maxLength={100} value={draft.workshop} onChange={e=>setDraft({...draft,workshop:e.target.value})}/></label>
      <label>Planlanan tarih<input required type="date" value={draft.dueDate} onChange={e=>setDraft({...draft,dueDate:e.target.value})}/></label>
      <label>Hedef kilometre<input type="number" min={0} max={10000000} step={1} value={draft.dueOdometer??''} onChange={e=>setDraft({...draft,dueOdometer:e.target.value===''?null:Number(e.target.value)})}/></label>
      <label>Parça teklifi (₺)<input required type="number" min={0} max={100000000} step=".01" value={draft.partsCost} onChange={e=>setDraft({...draft,partsCost:Number(e.target.value)})}/></label>
      <label>İşçilik teklifi (₺)<input required type="number" min={0} max={100000000} step=".01" value={draft.laborCost} onChange={e=>setDraft({...draft,laborCost:Number(e.target.value)})}/></label>
      <div className="wide service-toolbar"><strong>Toplam: {formatTry(draft.partsCost+draft.laborCost)}</strong><button disabled={busy}>Planı kaydet</button></div>
    </form>}
    {completing&&<form className="panel form-grid" onSubmit={e=>{e.preventDefault();run(async()=>{await api.completePlan(token,vehicle.id,completing.id,actual);setCompleting(null)})}}>
      <h2 className="wide">{completing.title} — tamamla</h2>
      <label>Tamamlanma tarihi<input required type="date" value={actual.date} onChange={e=>setActual({...actual,date:e.target.value})}/></label>
      <label>Ödenen toplam (₺)<input required type="number" min={0} max={100000000} step=".01" value={actual.actualCost} onChange={e=>setActual({...actual,actualCost:Number(e.target.value)})}/></label>
      <label>Servisteki kilometre<input required type="number" min={0} max={10000000} step={1} value={actual.odometer} onChange={e=>setActual({...actual,odometer:Number(e.target.value)})}/></label>
      <small>Gerçek maliyet garaj giderlerine bir kez kaydedilir.</small>
      <div className="wide actions"><button disabled={busy}>Tamamla ve gideri kaydet</button><button type="button" className="secondary" disabled={busy} onClick={()=>setCompleting(null)}>Vazgeç</button></div>
    </form>}
    <div className="service-list">{loading?<p role="status">Yükleniyor…</p>:!plans.length?<div className="panel empty"><h3>Henüz servis planı yok</h3><p>Bir sonraki bakımını planla.</p></div>:plans.map(p=><article className="panel service-card" key={p.id}>
      <div className="service-toolbar"><h3>{p.title}</h3><span className={'service-status '+(p.completed?'complete':due(p)?'overdue':'')}>{p.completed?'Tamamlandı':due(p)?'Bakım zamanı':'Planlandı'}</span></div>
      <p className="muted">{p.workshop||'Servis belirtilmedi'} · {p.dueDate}{p.dueOdometer!==null?' · '+p.dueOdometer.toLocaleString('tr-TR')+' km':''}</p>
      <div className="service-costs"><span>Parça <strong>{formatTry(p.partsCost)}</strong></span><span>İşçilik <strong>{formatTry(p.laborCost)}</strong></span><span>Teklif toplamı <strong>{formatTry(p.estimatedTotal)}</strong></span></div>
      {!p.completed&&<div className="actions"><button disabled={busy} onClick={()=>{setCompleting(p);setActual({date:today(),actualCost:p.estimatedTotal,odometer:Number(mileage)||0})}}>Tamamla</button><button className="danger" disabled={busy} onClick={()=>{if(window.confirm('Bu plan silinsin mi?'))run(async()=>{await api.deletePlan(token,vehicle.id,p.id);if(completing?.id===p.id)setCompleting(null)})}}>Sil</button></div>}
    </article>)}</div>
  </section>
}
export default function ServiceCenter({vehicles,token,onExpired,onGarage}:{vehicles:Vehicle[];token:string;onExpired:()=>void;onGarage:()=>void}) {
  const [id,setId]=useState(vehicles[0]?.id??0)
  const vehicle=vehicles.find(v=>v.id===id)
  if(!vehicle)return <div className="panel empty"><h2>Önce bir araç ekle</h2><button onClick={onGarage}>Garaja dön</button></div>
  return <><div className="panel service-toolbar"><label>Araç<select value={id} onChange={e=>setId(Number(e.target.value))}>{vehicles.map(v=><option value={v.id} key={v.id}>{v.brand} {v.model} · {v.year}</option>)}</select></label></div><Plans key={id} vehicle={vehicle} token={token} onExpired={onExpired}/></>
}
