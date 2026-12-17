import { useState, type FormEvent } from 'react'
import type { VehicleInput } from '../types'
const empty: VehicleInput = { brand: '', model: '', year: 2017, horsepower: 125, torque: 152, topSpeed: 196, engineDisplacement: 1.6, acceleration: 11.6, fuelType: 'Benzin', transmission: 'Otomatik', drivetrain: 'Önden çekiş' }
export default function VehicleForm({ initial, save, cancel }: {initial?: VehicleInput; save: (v: VehicleInput) => Promise<void>; cancel: () => void}) {
  const [v, setV] = useState<VehicleInput>(initial || empty)
  const [busy, setBusy] = useState(false)
  const num = (key: keyof VehicleInput, label: string, min: number, max: number, step = 1) => <label>{label}<input required type="number" min={min} max={max} step={step} value={v[key]} onChange={e => setV({...v, [key]: Number(e.target.value)})}/></label>
  const str = (key: keyof VehicleInput, label: string, maxLength = 100) => <label>{label}<input required maxLength={maxLength} value={v[key]} onChange={e => setV({...v, [key]: e.target.value})}/></label>
  async function submit(e: FormEvent) { e.preventDefault(); setBusy(true); try { await save(v) } finally { setBusy(false) } }
  return <form className="panel form-grid" onSubmit={submit}>
    <h2 className="wide">{initial ? 'Aracı düzenle' : 'Yeni araç ekle'}</h2>
    {str('brand','Marka',50)}{str('model','Model')}{num('year','Model yılı',1886,2100)}{num('horsepower','Beygir (HP)',1,5000)}{num('torque','Tork (Nm)',1,10000)}{num('topSpeed','Maks. hız (km/h)',1,1000)}{num('engineDisplacement','Motor hacmi (L)',0,30,0.1)}{num('acceleration','0–100 (sn)',0.1,100,0.1)}{str('fuelType','Yakıt')}{str('transmission','Şanzıman')}{str('drivetrain','Çekiş')}
    <div className="wide actions"><button disabled={busy}>{busy?'Kaydediliyor…':'Kaydet'}</button><button type="button" className="secondary" onClick={cancel}>İptal</button></div>
  </form>
}
