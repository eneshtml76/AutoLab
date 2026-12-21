import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../services/api'
import type { Vehicle, PerformanceResult, PerformanceMetric } from '../types'

const label = (v: Vehicle) => v.brand + ' ' + v.model
const format = (n: number | null) =>
  n === null ? '—' : n.toLocaleString('en-GB', { maximumFractionDigits: 2 })

function MetricChart({
  metric,
  first,
  second,
}: {
  metric: PerformanceMetric
  first: string
  second: string
}) {
  const max = Math.max(metric.first ?? 0, metric.second ?? 0, 1)
  const description =
    metric.winner === 'tie'
      ? 'Tie'
      : metric.winner === 'unknown'
        ? 'Missing weight'
        : (metric.winner === 'first' ? first : second) + ' ahead'
  return (
    <article className="perf-metric">
      <div className="perf-metric-head">
        <h3>{metric.label}</h3>
        <span className="muted">{description}</span>
      </div>
      {(
        [
          ['first', metric.first, first],
          ['second', metric.second, second],
        ] as const
      ).map(([side, value, name]) => (
        <div className="perf-bar-row" key={side}>
          <span className="perf-bar-label" title={name}>
            {name}
          </span>
          <div className="perf-track" aria-hidden="true">
            <div
              className={'perf-fill ' + side}
              style={{ width: (value === null ? 0 : (value / max) * 100) + '%' }}
            />
          </div>
          <strong>
            {format(value)} {value !== null && metric.unit}
          </strong>
        </div>
      ))}
      <small>
        {metric.lowerIsBetter
          ? 'Shorter times lead.'
          : metric.key.endsWith('Weight')
            ? 'Value per tonne.'
            : 'Higher values lead.'}
      </small>
    </article>
  )
}

export default function PerformanceLab({
  vehicles,
  token,
  onGarage,
  onExpired,
}: {
  vehicles: Vehicle[]
  token: string
  onGarage: () => void
  onExpired: () => void
}) {
  const [firstId, setFirstId] = useState(String(vehicles[0]?.id ?? ''))
  const [secondId, setSecondId] = useState(String(vehicles[1]?.id ?? ''))
  const [firstWeight, setFirstWeight] = useState('')
  const [secondWeight, setSecondWeight] = useState('')
  const [result, setResult] = useState<PerformanceResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rank, setRank] = useState<'horsepower' | 'torque' | 'topSpeed' | 'acceleration'>(
    'horsepower',
  )
  const sorted = [...vehicles].sort((a, b) =>
    rank === 'acceleration' ? a[rank] - b[rank] : b[rank] - a[rank],
  )

  async function compare(e: FormEvent) {
    e.preventDefault()
    setResult(null)
    setError('')
    if (firstId === secondId) {
      setError('Select two different vehicles.')
      return
    }
    setBusy(true)
    try {
      setResult(
        await api.performance(token, {
          firstId: Number(firstId),
          secondId: Number(secondId),
          firstWeightKg: firstWeight === '' ? null : Number(firstWeight),
          secondWeightKg: secondWeight === '' ? null : Number(secondWeight),
        }),
      )
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onExpired()
      else setError(err instanceof Error ? err.message : 'Comparison failed.')
    } finally {
      setBusy(false)
    }
  }

  if (vehicles.length < 2)
    return (
      <div className="panel empty">
        <h2>Two vehicles required</h2>
        <p>Add two vehicles to compare them.</p>
        <button onClick={onGarage}>Back to garage</button>
      </div>
    )
  return (
    <section className="performance-lab">
      <p className="muted">
        Compare your vehicles. Enter weights to calculate power and torque per tonne.
      </p>
      <form className="panel" onSubmit={compare}>
        <div className="perf-select-grid">
          <div className="perf-select-card first">
            <label>
              First vehicle
              <select
                disabled={busy}
                required
                value={firstId}
                onChange={(e) => {
                  setFirstId(e.target.value)
                  setFirstWeight('')
                  setResult(null)
                }}
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {label(v)} · {v.year}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Kerb weight (kg), optional
              <input
                disabled={busy}
                type="number"
                min={100}
                max={10000}
                step={1}
                value={firstWeight}
                placeholder="e.g. 1300"
                onChange={(e) => {
                  setFirstWeight(e.target.value)
                  setResult(null)
                }}
              />
            </label>
          </div>
          <div className="perf-select-card second">
            <label>
              Second vehicle
              <select
                disabled={busy}
                required
                value={secondId}
                onChange={(e) => {
                  setSecondId(e.target.value)
                  setSecondWeight('')
                  setResult(null)
                }}
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {label(v)} · {v.year}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Kerb weight (kg), optional
              <input
                disabled={busy}
                type="number"
                min={100}
                max={10000}
                step={1}
                value={secondWeight}
                placeholder="e.g. 1500"
                onChange={(e) => {
                  setSecondWeight(e.target.value)
                  setResult(null)
                }}
              />
            </label>
          </div>
        </div>
        <div className="perf-actions">
          <small>Use the same weight standard for both vehicles. Weights are temporary.</small>
          <button disabled={busy}>{busy ? 'Calculating…' : 'Compare'}</button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
      {result && (
        <>
          <div className="perf-result-header">
            <div>
              <span className="perf-dot first" />
              <h2>{label(result.first)}</h2>
              <p className="muted">
                {result.first.year} · {result.first.engineDisplacement} L ·{' '}
                {result.first.drivetrain}
              </p>
            </div>
            <span className="muted">vs</span>
            <div>
              <span className="perf-dot second" />
              <h2>{label(result.second)}</h2>
              <p className="muted">
                {result.second.year} · {result.second.engineDisplacement} L ·{' '}
                {result.second.drivetrain}
              </p>
            </div>
          </div>
          <div className="perf-metric-grid">
            {result.metrics.map((metric) => (
              <MetricChart
                key={metric.key}
                metric={metric}
                first={label(result.first)}
                second={label(result.second)}
              />
            ))}
          </div>
          <p className="muted perf-note">
            Based on supplied figures. Each metric is independent. Results are not verified road or
            dyno tests.
          </p>
        </>
      )}
      <div className="panel table-wrap">
        <div className="section-head">
          <h2>Garage ranking</h2>
          <label>
            Sort
            <select value={rank} onChange={(e) => setRank(e.target.value as typeof rank)}>
              <option value="horsepower">Engine power</option>
              <option value="torque">Torque</option>
              <option value="topSpeed">Maximum speed</option>
              <option value="acceleration">0–100 km/h</option>
            </select>
          </label>
        </div>
        <table>
          <thead>
            <tr>
              <th>Vehicle</th>
              <th>HP</th>
              <th>Nm</th>
              <th>km/h</th>
              <th>0–100 (s)</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((v) => (
              <tr key={v.id}>
                <td>
                  {label(v)} · {v.year}
                </td>
                <td>{v.horsepower}</td>
                <td>{v.torque}</td>
                <td>{v.topSpeed}</td>
                <td>{v.acceleration}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
