import { useEffect, useState } from 'react'
import { api, ApiError } from '../services/api'
import type { Analytics } from '../types'
import { formatTry } from './ServiceCenter'

const categories: Record<string, string> = {
  Fuel: 'Fuel',
  Maintenance: 'Maintenance',
  Insurance: 'Insurance',
}
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export default function AnalyticsLab({
  token,
  onExpired,
}: {
  token: string
  onExpired: () => void
}) {
  const [year, setYear] = useState(new Date().getFullYear())
  const [data, setData] = useState<Analytics | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError('')
    setData(null)
    api
      .analytics(token, year)
      .then((d) => {
        if (!ignore) setData(d)
      })
      .catch((e) => {
        if (ignore) return
        if (e instanceof ApiError && e.status === 401) onExpired()
        else setError(e instanceof Error ? e.message : 'Could not load')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [token, year])
  const max = Math.max(1, ...(data?.months.map((m) => m.total) ?? []))
  return (
    <section>
      <div className="panel service-toolbar">
        <div>
          <h2>Annual expenses</h2>
          <small>Recorded expenses only. Pending quotes are excluded.</small>
        </div>
        <label>
          Year
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>
      {loading && <p role="status">Loading…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {data && (
        <>
          <div className="metrics">
            <div className="metric">
              <span>Annual total</span>
              <strong>{formatTry(data.total)}</strong>
            </div>
            <div className="metric">
              <span>Monthly average (12 months)</span>
              <strong>{formatTry(data.total / 12)}</strong>
            </div>
            <div className="metric">
              <span>Expense records</span>
              <strong>{data.count}</strong>
            </div>
          </div>
          <div className="panel">
            <h2>Spending by month</h2>
            <div className="analytics-chart">
              {data.months.map((m) => (
                <div className="analytics-column" key={m.month}>
                  <span className="analytics-value">
                    {m.total.toLocaleString('en-GB', { maximumFractionDigits: 0 })}₺
                  </span>
                  <div className="analytics-track">
                    <div
                      className="analytics-bar"
                      style={{ height: (m.total / max) * 100 + '%' }}
                    />
                  </div>
                  <small>{months[m.month - 1]}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="perf-metric-grid">
            <div className="panel">
              <h2>Categories</h2>
              {data.categories.map((c) => (
                <div className="analytics-row" key={c.category}>
                  <span>{categories[c.category]}</span>
                  <strong>{formatTry(c.total)}</strong>
                  <div className="perf-track">
                    <div
                      className="perf-fill"
                      style={{ width: (data.total ? (c.total / data.total) * 100 : 0) + '%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="panel">
              <h2>Spending by vehicle</h2>
              {data.vehicles.length ? (
                data.vehicles.map((v) => (
                  <div className="analytics-row" key={v.id}>
                    <span>{v.name}</span>
                    <strong>{formatTry(v.total)}</strong>
                    <div className="perf-track">
                      <div
                        className="perf-fill second"
                        style={{ width: (data.total ? (v.total / data.total) * 100 : 0) + '%' }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted">No vehicles yet.</p>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
