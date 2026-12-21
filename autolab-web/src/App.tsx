import {
  House,
  CalendarDays,
  ChartNoAxesCombined,
  Paintbrush,
  Wrench,
  Wallet,
  LogOut,
  Search,
  Plus,
  ArrowLeft,
  CarFront,
} from 'lucide-react'
import { Home } from './components/Home'
import { startDemo } from './services/demo'
import { parts } from './components/Workshop'
import { norm } from './components/Catalog'
import { Activity } from 'lucide-react'
import Maintenance from './components/Maintenance'
import { resetSamples } from './services/maintenance'

const navigation = [
  ['garage', 'My garage', House],
  ['maintenance', 'Smart care', Activity],
  ['analytics', 'Expenses', Wallet],
  ['calendar', 'Calendar', CalendarDays],
  ['service', 'Workshop', Wrench],
  ['compare', 'Performance', ChartNoAxesCombined],
  ['modifications', 'Customise', Paintbrush],
] as const
import { useState, type FormEvent } from 'react'
import { api, ApiError } from './services/api'
import type { Vehicle, VehicleInput, Entry, EntryInput, Summary } from './types'
import VehicleForm from './components/VehicleForm'
import Landing from './components/Landing'
import ModificationLab from './components/ModificationLab'
import Compare from './components/Compare'
import { Photo } from './components/Catalog'
import ServiceCenter from './components/ServiceCenter'
import AnalyticsLab from './components/AnalyticsLab'
import EntryForm, { categories } from './components/EntryForm'

const money = (n: number) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY' }).format(n)
const name = (v: Vehicle) => v.brand + ' ' + v.model
function errorText(err: unknown) {
  return err instanceof Error ? err.message : 'Unexpected error.'
}

export default function App() {
  const [publicCompare, setPublicCompare] = useState(false)
  const [token, setToken] = useState('')
  const [authVisible, setAuthVisible] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [page, setPage] = useState('garage')
  const [selected, setSelected] = useState<Vehicle | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [vehicleForm, setVehicleForm] = useState<Vehicle | 'new' | null>(null)
  const [entryForm, setEntryForm] = useState<Entry | 'new' | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [activeId, active] = useState(0),
    [tab, T] = useState('parts'),
    [query, Q] = useState(''),
    [search, S] = useState(''),
    [revision, R] = useState(0)
  const current = vehicles.find((c) => c.id === activeId) || vehicles[0]
  function go(x: string, term = '') {
    Q('')
    S(term)
    R((r) => r + 1)
    setVehicleForm(null)
    setSelected(null)
    setEntryForm(null)
    setError('')
    T(x === 'calendar' ? 'plans' : x === 'service' ? 'parts' : x)
    setPage(
      navigation.some(([key]) => key === x)
        ? x
        : x === 'plans' || x === 'add'
          ? 'calendar'
          : 'service',
    )
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function logout() {
    active(0)
    Q('')
    setEmail('')
    setFullName('')
    setAuthVisible(false)
    setToken('')
    setVehicles([])
    setSelected(null)
    setEntries([])
    setSummary(null)
    setVehicleForm(null)
    setEntryForm(null)
    setError('')
    setPage('garage')
    setPassword('')
  }

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && token) {
        logout()
        setAuthVisible(true)
        setAuthMode('login')
      }
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function login(e: FormEvent) {
    e.preventDefault()
    await run(async () => {
      if (authMode === 'register') {
        await api.register(fullName, email, password)
        setAuthMode('login')
      }
      const auth = await api.login(email, password)
      if (!auth.accessToken) throw new Error('The API did not return an access token.')
      const list = await api.vehicles(auth.accessToken)
      setToken(auth.accessToken)
      setVehicles(list)
      setPassword('')
      setPage('garage')
    })
  }

  async function loadGarage(v: Vehicle) {
    const [history, total] = await Promise.all([api.entries(token, v.id), api.summary(token, v.id)])
    setSelected(v)
    setEntries(history)
    setSummary(total)
    setEntryForm(null)
  }

  async function saveVehicle(v: VehicleInput) {
    await run(async () => {
      // The API assigns the owner and ID; the browser only sends vehicle fields.
      if (vehicleForm === 'new') {
        const created = await api.addVehicle(token, v)
        if (created) active(created.id)
      } else if (vehicleForm) await api.updateVehicle(token, vehicleForm.id, v)
      const list = await api.vehicles(token)
      setVehicles(list)
      setVehicleForm(null)
      if (selected) setSelected(list.find((item) => item.id === selected.id) || null)
    })
  }

  async function deleteVehicle(v: Vehicle) {
    if (!window.confirm(name(v) + ' and all related expenses will be removed. Continue?')) return
    await run(async () => {
      await api.deleteVehicle(token, v.id)
      setVehicles(await api.vehicles(token))
      if (selected?.id === v.id) {
        setSelected(null)
        setEntries([])
        setSummary(null)
        setEntryForm(null)
      }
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

  if (!token && publicCompare)
    return (
      <main className="open-compare">
        <div className="service-toolbar">
          <button className="secondary" onClick={() => setPublicCompare(false)}>
            ← AutoLab
          </button>
          <button
            onClick={() => {
              setPublicCompare(false)
              setAuthVisible(true)
              setAuthMode('login')
            }}
          >
            Sign in
          </button>
        </div>
        <p className="eyebrow">Performance lab</p>
        <h1>Compare cars</h1>
        <Compare />
      </main>
    )
  if (!token && !authVisible)
    return (
      <Landing
        onDemo={() => {
          setToken('local-demo')
          resetSamples()
          setVehicles(startDemo())
          go('garage')
        }}
        onCompare={() => setPublicCompare(true)}
        onAuth={(mode) => {
          setAuthMode(mode)
          setPassword('')
          setError('')
          setAuthVisible(true)
        }}
      />
    )

  if (!token)
    return (
      <main className="auth-shell">
        <div className="auth-header">
          <div className="auth-brand">
            <span className="logo-mark">//</span> AutoLab
          </div>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              setAuthVisible(false)
              setPassword('')
              setError('')
            }}
          >
            ← Back to home
          </button>
        </div>
        <div className="auth-layout">
          <div className="auth-intro">
            <p className="eyebrow">Vehicle management</p>
            <h1>
              Know your car.
              <br />
              Track your costs.
            </h1>
            <p>Keep your garage, service history and performance data in one place.</p>
            <span className="auth-version">AUTOLAB / 1.3.0</span>
          </div>
          <form className="panel auth-form" onSubmit={login}>
            <h2>{authMode === 'login' ? 'Sign in to your garage' : 'Create account'}</h2>
            {authMode === 'register' && (
              <label>
                Full name
                <input
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>
            )}
            <label>
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@autolab.example"
              />
            </label>
            <label>
              Password
              <input
                required
                type="password"
                autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                minLength={authMode === 'register' ? 12 : undefined}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {authMode === 'register' && (
              <small>
                Use at least 12 characters with uppercase and lowercase letters, a number and a
                symbol.
              </small>
            )}
            {error && (
              <div role="alert" className="error">
                {error}
              </div>
            )}
            <button disabled={busy}>
              {busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Register'}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login')
                setPassword('')
                setError('')
              }}
            >
              {authMode === 'login' ? 'Create a new account' : 'Back to sign in'}
            </button>
            <small>Local test environment. Use sample details only.</small>
          </form>
        </div>
      </main>
    )

  return (
    <div className="shell">
      <aside>
        <strong className="word">
          <i />
          AutoLab
        </strong>
        <nav aria-label="Main menu">
          {navigation.map(([id, label, Icon]) => (
            <button
              key={id}
              className={page === id ? 'nav active' : 'nav'}
              disabled={busy}
              onClick={() => go(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span>AutoLab / v1.3.0</span>
          <button className="nav" disabled={busy} onClick={logout}>
            <LogOut />
            {token === 'local-demo' ? 'Exit demo' : 'Sign out'}
          </button>
        </div>
      </aside>
      <main className="dashboard">
        <div className="global">
          <div className="find">
            <Search />
            <input
              value={query}
              placeholder="Search vehicles, pages or parts"
              aria-label="Search"
              onChange={(e) => Q(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') Q('')
              }}
            />
            {query.trim() && (
              <div className="results">
                {vehicles
                  .filter((v) => norm(name(v)).includes(norm(query)))
                  .slice(0, 4)
                  .map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        active(v.id)
                        go('garage')
                      }}
                    >
                      {name(v)} · {v.year}
                    </button>
                  ))}
                {navigation
                  .filter(([, label]) => norm(label).includes(norm(query)))
                  .map(([id, label]) => (
                    <button key={id} onClick={() => go(id)}>
                      {label}
                    </button>
                  ))}
                {parts
                  .filter((p) => norm(p.name).includes(norm(query)))
                  .slice(0, 5)
                  .map((p) => (
                    <button key={p.name} onClick={() => go('parts', p.name)}>
                      {p.name}
                    </button>
                  ))}
                <button onClick={() => go('directory', query)}>Find a workshop</button>
              </div>
            )}
          </div>
          <div className="inline">
            <small>
              {token === 'local-demo' ? 'Demo garage · Temporary session' : 'Personal account'}
            </small>
            <b className="avatar">
              {(token === 'local-demo' ? 'E' : email[0] || 'A').toLocaleUpperCase('en')}
            </b>
          </div>
        </div>
        <header className="topbar">
          <div>
            <h1>
              {page === 'compare'
                ? 'Performance lab'
                : navigation.find(([key]) => key === page)?.[1]}
            </h1>
            <p>
              {page === 'garage'
                ? vehicles.length +
                  ' vehicles · ' +
                  new Date().toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : page === 'maintenance'
                  ? 'Track service intervals by mileage and date.'
                  : page === 'compare'
                    ? 'Compare specifications and explore power targets.'
                    : page === 'service'
                      ? 'Inspect parts, find workshops and compare quotes.'
                      : page === 'calendar'
                        ? 'Track service dates, mileage targets and payments.'
                        : page === 'analytics'
                          ? 'Expenses across your garage'
                          : 'Preview paint and parts on your own photo.'}
            </p>
          </div>
          <div className="actions">
            {current && ['garage', 'calendar', 'service', 'maintenance'].includes(page) && (
              <label className="vselect">
                <CarFront />
                <select
                  aria-label="Active vehicle"
                  value={current.id}
                  onChange={(e) => {
                    active(+e.target.value)
                    go(page)
                  }}
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {name(v)} · {v.year}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {page === 'garage' && !vehicleForm && (
              <button
                disabled={busy}
                onClick={() => {
                  setSelected(null)
                  setVehicleForm('new')
                }}
              >
                <Plus />
                Add vehicle
              </button>
            )}
          </div>
        </header>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {busy && (
          <p role="status" className="muted">
            Working…
          </p>
        )}
        {page === 'maintenance' ? (
          current ? (
            <Maintenance key={current.id} car={current} token={token} />
          ) : (
            <section className="panel">
              <h2>Add a vehicle to start tracking maintenance.</h2>
              <button onClick={() => go('garage')}>Open garage</button>
            </section>
          )
        ) : page === 'service' || page === 'calendar' ? (
          <ServiceCenter
            key={revision}
            initial={tab}
            search={search}
            vehicles={current ? [current] : []}
            token={token}
            onGarage={() => setPage('garage')}
            onExpired={() => {
              logout()
              setAuthVisible(true)
              setAuthMode('login')
            }}
          />
        ) : page === 'analytics' ? (
          <AnalyticsLab
            token={token}
            onExpired={() => {
              logout()
              setAuthVisible(true)
              setAuthMode('login')
            }}
          />
        ) : page === 'modifications' ? (
          <ModificationLab
            vehicles={current ? [current, ...vehicles.filter((v) => v.id !== current.id)] : []}
            token={token}
            onExpired={() => {
              logout()
              setAuthVisible(true)
            }}
          />
        ) : page === 'garage' ? (
          <>
            {vehicleForm && (
              <VehicleForm
                key={vehicleForm === 'new' ? 'new' : vehicleForm.id}
                initial={vehicleForm === 'new' ? undefined : vehicleForm}
                save={saveVehicle}
                cancel={() => setVehicleForm(null)}
              />
            )}
            {!vehicleForm &&
              !selected &&
              (current ? (
                <Home
                  key={current.id}
                  token={token}
                  v={current}
                  edit={() => setVehicleForm(current)}
                  remove={() => deleteVehicle(current)}
                  history={() => run(() => loadGarage(current))}
                  go={go}
                />
              ) : (
                <div className="panel empty">
                  <CarFront />
                  <h2>Add your first vehicle</h2>
                  <p>Choose a model from the catalogue or enter your own details.</p>
                  <button onClick={() => setVehicleForm('new')}>Add vehicle</button>
                </div>
              ))}
            {selected && (
              <button className="secondary" onClick={() => go('garage')}>
                <ArrowLeft /> Back to garage
              </button>
            )}
            {selected && (
              <section className="history">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Expenses</p>
                    <h2>{name(selected)}</h2>
                  </div>
                  <button disabled={busy} onClick={() => setEntryForm('new')}>
                    + Add expense
                  </button>
                </div>
                {summary && (
                  <div className="metrics">
                    {(
                      [
                        ['Fuel', summary.fuelCost],
                        ['Maintenance', summary.maintenanceCost],
                        ['Insurance', summary.insuranceCost],
                      ] as const
                    ).map(([label, n]) => (
                      <div key={label} className="metric">
                        <span>{label}</span>
                        <strong>{money(n)}</strong>
                      </div>
                    ))}
                  </div>
                )}
                {entryForm && (
                  <EntryForm
                    key={entryForm === 'new' ? 'new' : entryForm.id}
                    initial={entryForm === 'new' ? undefined : entryForm}
                    save={saveEntry}
                    cancel={() => setEntryForm(null)}
                  />
                )}
                <div className="panel table-wrap">
                  <h3>Service and expense history</h3>
                  {entries.length === 0 ? (
                    <p className="muted">No records yet.</p>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Category</th>
                          <th>Description</th>
                          <th>km</th>
                          <th>Amount</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entries.map((e) => (
                          <tr key={e.id}>
                            <td>{e.date}</td>
                            <td>{categories[e.category]}</td>
                            <td>{e.description}</td>
                            <td>{e.odometer.toLocaleString('en-GB')}</td>
                            <td>{money(e.cost)}</td>
                            <td>
                              <div className="actions">
                                <button
                                  className="secondary"
                                  disabled={busy}
                                  onClick={() => setEntryForm(e)}
                                >
                                  Edit
                                </button>
                                <button
                                  className="danger"
                                  disabled={busy}
                                  onClick={() => {
                                    if (window.confirm('Delete this expense?'))
                                      run(async () => {
                                        await api.deleteEntry(token, selected.id, e.id)
                                        await loadGarage(selected)
                                      })
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </section>
            )}
          </>
        ) : (
          <Compare
            vehicles={vehicles}
            token={token}
            onGarage={() => setPage('garage')}
            onExpired={() => {
              logout()
              setAuthVisible(true)
              setAuthMode('login')
            }}
          />
        )}
      </main>
    </div>
  )
}
