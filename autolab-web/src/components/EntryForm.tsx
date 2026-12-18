import { useState, type FormEvent } from 'react'
import type { EntryInput, Category } from '../types'
export const categories: Record<Category, string> = {
  Fuel: 'Yakıt',
  Maintenance: 'Bakım',
  Insurance: 'Sigorta',
}
export default function EntryForm({
  initial,
  save,
  cancel,
}: {
  initial?: EntryInput
  save: (e: EntryInput) => Promise<void>
  cancel: () => void
}) {
  const [entry, setEntry] = useState<EntryInput>(
    initial || {
      category: 'Fuel',
      description: '',
      date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10),
      cost: 0,
      odometer: 0,
    },
  )
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await save(entry)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2 className="wide">{initial ? 'Kaydı düzenle' : 'Gider kaydı ekle'}</h2>
      <label>
        Kategori
        <select
          value={entry.category}
          onChange={(e) => setEntry({ ...entry, category: e.target.value as Category })}
        >
          {Object.entries(categories).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Tarih
        <input
          required
          type="date"
          value={entry.date}
          onChange={(e) => setEntry({ ...entry, date: e.target.value })}
        />
      </label>
      <label className="wide">
        Açıklama
        <input
          required
          maxLength={250}
          value={entry.description}
          onChange={(e) => setEntry({ ...entry, description: e.target.value })}
        />
      </label>
      <label>
        Tutar (₺)
        <input
          required
          type="number"
          min={0}
          max={100000000}
          step="0.01"
          value={entry.cost}
          onChange={(e) => setEntry({ ...entry, cost: Number(e.target.value) })}
        />
      </label>
      <label>
        Kilometre
        <input
          required
          type="number"
          min={0}
          max={10000000}
          value={entry.odometer}
          onChange={(e) => setEntry({ ...entry, odometer: Number(e.target.value) })}
        />
      </label>
      <div className="wide actions">
        <button disabled={busy}>Kaydet</button>
        <button className="secondary" type="button" onClick={cancel}>
          İptal
        </button>
      </div>
    </form>
  )
}
