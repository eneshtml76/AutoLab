import { request } from './api'
import catalogue from '../maintenance.json'
import type { Vehicle } from '../types'

export type Rule = {
  lastServiceKm: number
  intervalKm: number
  lastServiceDate: string | null
  intervalMonths: number | null
}
export type Forecast = Rule & {
  code: string
  nextServiceKm: number
  remainingKm: number
  nextServiceDate: string | null
  remainingDays: number | null
  maintenanceScore: number
  urgency: 'Healthy' | 'Upcoming' | 'DueSoon' | 'Due' | 'Overdue'
}
export type Overview = {
  fuel: string
  currentKm: number
  score: number | null
  today: string
  allowed: string[]
  tracked: Forecast[]
}

export const partsByCode = new Map(catalogue.map((p) => [p.code, p]))
const endpoint = (id: number) => '/vehicles/' + id + '/maintenance'

// The sample garage runs without an API. Signed-in accounts always use the server forecast.
const samples = new Map<number, { km: number; rules: Map<string, Rule> }>()
export function resetSamples() {
  samples.clear()
  const rule = (lastServiceKm: number, intervalKm: number): Rule => ({
    lastServiceKm,
    intervalKm,
    lastServiceDate: null,
    intervalMonths: null,
  })
  samples.set(1, {
    km: 91450,
    rules: new Map([
      ['engine-oil', rule(82000, 10000)],
      ['oil-filter', rule(82000, 10000)],
      ['cabin-filter', rule(79800, 12000)],
      [
        'brake-fluid',
        {
          ...rule(80000, 30000),
          lastServiceDate: new Date(Date.now() - 150 * 86400000).toISOString().slice(0, 10),
          intervalMonths: 12,
        },
      ],
    ]),
  })
}
function sample(id: number) {
  if (!samples.has(id)) samples.set(id, { km: id === 2 ? 36420 : 0, rules: new Map() })
  return samples.get(id)!
}
function simulate(code: string, r: Rule, km: number, today: string): Forecast {
  const nextServiceKm = r.lastServiceKm + r.intervalKm
  const remainingKm = nextServiceKm - km
  let ratio = remainingKm / r.intervalKm
  let remainingDays: number | null = null
  let nextServiceDate: string | null = null
  if (r.lastServiceDate && r.intervalMonths) {
    const start = new Date(r.lastServiceDate)
    const end = new Date(start)
    end.setUTCMonth(start.getUTCMonth() + r.intervalMonths + 1, 0)
    end.setUTCDate(Math.min(start.getUTCDate(), end.getUTCDate()))
    nextServiceDate = end.toISOString().slice(0, 10)
    remainingDays = (end.getTime() - Date.parse(today)) / 86400000
    ratio = Math.min(ratio, (remainingDays * 86400000) / (end.getTime() - start.getTime()))
  }
  const days = remainingDays ?? Infinity
  const urgency =
    remainingKm < 0 || days < 0
      ? 'Overdue'
      : remainingKm === 0 || days === 0
        ? 'Due'
        : remainingKm <= 500 || days <= 7
          ? 'DueSoon'
          : remainingKm <= r.intervalKm * 0.15 || days <= 30
            ? 'Upcoming'
            : 'Healthy'
  return {
    ...r,
    code,
    nextServiceKm,
    remainingKm,
    nextServiceDate,
    remainingDays,
    urgency,
    maintenanceScore: Math.round(Math.max(0, ratio) * 1000) / 10,
  }
}

export async function overview(token: string, car: Vehicle): Promise<Overview> {
  if (token !== 'local-demo') return request<Overview>(endpoint(car.id), token)
  const today = new Date().toISOString().slice(0, 10)
  const s = sample(car.id)
  const fuel =
    (
      {
        petrol: 'Petrol',
        gasoline: 'Petrol',
        diesel: 'Diesel',
        electric: 'Electric',
        hybrid: 'Hybrid',
        lpg: 'Lpg',
      } as Record<string, string>
    )[car.fuelType.trim().toLowerCase()] || 'None'
  const allowed = catalogue
    .filter(
      (p) =>
        p.fuels === 'All' ||
        (p.fuels === 'Combustion' && !['Electric', 'None'].includes(fuel)) ||
        (p.fuels === 'Electrified' && ['Electric', 'Hybrid'].includes(fuel)) ||
        p.fuels.split(', ').includes(fuel),
    )
    .map((p) => p.code)
  const tracked = [...s.rules]
    .filter(([c]) => allowed.includes(c))
    .map(([c, r]) => simulate(c, r, s.km, today))
    .sort((a, b) => a.maintenanceScore - b.maintenanceScore)
  return {
    fuel,
    today,
    currentKm: s.km,
    allowed,
    tracked,
    score: tracked[0]?.maintenanceScore ?? null,
  }
}
export async function save(
  token: string,
  id: number,
  currentKm: number,
  code?: string,
  schedule?: Rule,
) {
  if (token !== 'local-demo')
    return request<void>(endpoint(id), token, 'PUT', { currentKm, code, schedule })
  const s = sample(id)
  if (currentKm < s.km) throw Error('Mileage cannot go backwards.')
  s.km = currentKm
  if (code && schedule) s.rules.set(code, schedule)
}
export async function remove(token: string, id: number, code: string) {
  if (token !== 'local-demo') return request<void>(endpoint(id) + '/' + code, token, 'DELETE')
  sample(id).rules.delete(code)
}
