import { Photo, Upload, Finder } from './Catalog'
import { useState, type FormEvent } from 'react'
import type { VehicleInput } from '../types'
const empty: VehicleInput = {
  brand: '',
  model: '',
  year: 2017,
  horsepower: 0,
  torque: 0,
  topSpeed: 0,
  engineDisplacement: 0,
  acceleration: 0,
  fuelType: '',
  transmission: '',
  drivetrain: '',
}
export default function VehicleForm({
  initial,
  save,
  cancel,
}: {
  initial?: VehicleInput
  save: (v: VehicleInput) => Promise<void>
  cancel: () => void
}) {
  const [v, setV] = useState<VehicleInput>(initial || empty)
  const [busy, setBusy] = useState(false)
  const num = (key: keyof VehicleInput, label: string, min: number, max: number, step = 1) => (
    <label>
      {label}
      <input
        required
        type="number"
        min={min}
        max={max}
        step={step}
        value={v[key] ?? ''}
        onChange={(e) => setV({ ...v, [key]: Number(e.target.value) })}
      />
    </label>
  )
  const str = (key: keyof VehicleInput, label: string, maxLength = 100) => (
    <label>
      {label}
      <input
        required
        maxLength={maxLength}
        value={v[key] ?? ''}
        onChange={(e) => setV({ ...v, [key]: e.target.value })}
      />
    </label>
  )
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await save(v)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2 className="wide">{initial ? 'Edit vehicle' : 'Add vehicle'}</h2>
      <div className="wide photoedit">
        <div>
          <Photo v={v} />
          <Upload change={(photo) => setV({ ...v, photo })} />
        </div>
        <div>
          <h3>Choose from catalogue</h3>
          <Finder choose={(car) => setV({ ...car, photo: v.photo })} />
          <small>Fill missing specifications before saving. Hide your registration plate.</small>
        </div>
      </div>
      {str('brand', 'Make', 50)}
      {str('model', 'Model')}
      {num('year', 'Model year', 1886, 2100)}
      {num('horsepower', 'Power (HP)', 1, 5000)}
      {num('torque', 'Torque (Nm)', 1, 10000)}
      {num('topSpeed', 'Top speed (km/h)', 1, 1000)}
      {num('engineDisplacement', 'Displacement (L)', 0, 30, 0.1)}
      {num('acceleration', '0–100 (s)', 0.1, 100, 0.1)}
      <label>
        Fuel
        <input
          required
          list="fuels"
          maxLength={50}
          value={v.fuelType}
          onChange={(e) => setV({ ...v, fuelType: e.target.value })}
        />
        <datalist id="fuels">
          {['Petrol', 'Diesel', 'Hybrid', 'Electric', 'LPG'].map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
      </label>
      {str('transmission', 'Transmission')}
      {str('drivetrain', 'Drivetrain')}
      <div className="wide actions">
        <button disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="secondary" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
