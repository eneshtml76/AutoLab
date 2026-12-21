import { picks } from '../components/Catalog'
import type { Vehicle, Entry, ServicePlan, PerformanceInput, PerformanceMetric } from '../types'

const day = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
let cars: Vehicle[] = [],
  entries: Entry[] = [],
  plans: ServicePlan[] = [],
  seq = 100
const mods = new Map<number, { color: string; partIds: string[] }>()
export function startDemo() {
  mods.clear()
  cars = [picks[0], picks[2]].map((v, i) => ({ ...v, id: i + 1 }))
  entries = [
    {
      id: 1,
      vehicleId: 1,
      category: 'Fuel',
      description: 'Petrol',
      cost: 3200,
      date: day(-1),
      odometer: 91450,
    },
    {
      id: 2,
      vehicleId: 1,
      category: 'Maintenance',
      description: 'Air filter',
      cost: 1650,
      date: day(-9),
      odometer: 90800,
    },
    {
      id: 3,
      vehicleId: 2,
      category: 'Fuel',
      description: 'Petrol',
      cost: 2400,
      date: day(),
      odometer: 36420,
    },
  ]
  plans = ['Engine oil', 'Oil filter', 'Front brake pads'].map((title, i) => ({
    title,
    id: i + 1,
    vehicleId: 1,
    workshop: '',
    dueDate: day([8, 8, 35][i]),
    dueOdometer: [92000, 92000, 95000][i],
    partsCost: [2100, 350, 2650][i],
    laborCost: 400,
    estimatedTotal: [2500, 750, 3050][i],
    completed: false,
  }))
  return [...cars]
}
function compare(b: PerformanceInput) {
  const first = cars.find((c) => c.id === b.firstId)!,
    second = cars.find((c) => c.id === b.secondId)!
  const metrics: PerformanceMetric[] = []
  function add(
    key: string,
    label: string,
    unit: string,
    x: number | null,
    y: number | null,
    low = false,
  ) {
    metrics.push({
      key,
      label,
      unit,
      first: x,
      second: y,
      lowerIsBetter: low,
      winner:
        x == null || y == null
          ? 'unknown'
          : x === y
            ? 'tie'
            : (low ? x < y : x > y)
              ? 'first'
              : 'second',
    })
  }
  add('power', 'Power', 'HP', first.horsepower, second.horsepower)
  add('torque', 'Torque', 'Nm', first.torque, second.torque)
  add('speed', 'Top speed', 'km/h', first.topSpeed, second.topSpeed)
  add('acc', '0–100', 's', first.acceleration, second.acceleration, true)
  for (const k of ['horsepower', 'torque'] as const)
    add(
      k + 'Weight',
      k === 'torque' ? 'Torque / weight' : 'Power / weight',
      k === 'torque' ? 'Nm/t' : 'HP/t',
      b.firstWeightKg ? (first[k] * 1000) / b.firstWeightKg : null,
      b.secondWeightKg ? (second[k] * 1000) / b.secondWeightKg : null,
    )
  return { first, second, metrics }
}
// This in-memory adapter is only used by the explicit demo button.
export function demo(path: string, method: string, body: unknown): unknown {
  const [, base, key, area, item, action] = path.split('/'),
    id = +key
  const local = entries.filter((e) => e.vehicleId === id)
  const sum = (list: Entry[]) => Math.round(list.reduce((n, e) => n + e.cost, 0) * 100) / 100
  if (base === 'performance') return compare(body as PerformanceInput)
  if (base.startsWith('analytics')) {
    const year = Number(path.split('=')[1]),
      list = entries.filter((e) => +e.date.slice(0, 4) === year)
    return {
      year,
      count: list.length,
      total: sum(list),
      currency: 'TRY',
      months: Array.from({ length: 12 }, (_, i) => ({
        month: i + 1,
        total: sum(list.filter((e) => +e.date.slice(5, 7) === i + 1)),
      })),
      categories: ['Fuel', 'Maintenance', 'Insurance'].map((category) => ({
        category,
        total: sum(list.filter((e) => e.category === category)),
      })),
      vehicles: cars.map((c) => ({
        name: c.brand + ' ' + c.model,
        total: sum(list.filter((e) => e.vehicleId === c.id)),
      })),
    }
  }
  if (area === 'garage') {
    if (item === 'summary')
      return {
        totalCost: sum(local),
        fuelCost: sum(local.filter((e) => e.category === 'Fuel')),
        insuranceCost: sum(local.filter((e) => e.category === 'Insurance')),
        maintenanceCost: sum(local.filter((e) => e.category === 'Maintenance')),
        entryCount: local.length,
        currency: 'TRY',
      }
    if (method === 'GET') return local.sort((a, b) => b.date.localeCompare(a.date))
    if (method === 'DELETE') entries = entries.filter((e) => e.id !== +item)
    else if (method === 'POST') entries.push({ ...(body as Entry), id: seq++, vehicleId: id })
    else entries = entries.map((e) => (e.id === +item ? { ...e, ...(body as Entry) } : e))
    return
  }
  if (area === 'service-plans') {
    if (method === 'GET')
      return plans
        .filter((p) => p.vehicleId === id)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    if (method === 'DELETE') plans = plans.filter((p) => p.id !== +item)
    else if (action === 'complete') {
      const p = plans.find((p) => p.id === +item && !p.completed)
      if (!p) throw Error('Service already completed.')
      const a = body as { actualCost: number; date: string; odometer: number }
      entries.push({
        description: p.title,
        category: 'Maintenance',
        vehicleId: id,
        id: seq++,
        cost: a.actualCost,
        date: a.date,
        odometer: a.odometer,
      })
      p.completed = true
    } else {
      const p = body as ServicePlan
      plans.push({
        ...p,
        completed: false,
        vehicleId: id,
        id: seq++,
        estimatedTotal: p.partsCost + p.laborCost,
      })
    }
    return
  }
  if (area === 'modifications') {
    if (method === 'PUT') mods.set(id, body as { color: string; partIds: string[] })
    return {
      saved: mods.has(id),
      color: '#76243b',
      partIds: [],
      ...mods.get(id),
      catalog: cars.find((c) => c.id === id)?.model.includes('FC5')
        ? [
            {
              category: 'Wheels',
              visual: 'silver',
              name: 'Used 17-inch J7 ET40 wheel set',
              minPrice: 20400,
              maxPrice: 20400,
              id: 'j7',
              note: 'Confirm fit and availability.',
              source: 'Arslan Wheels',
              sourceUrl:
                'https://www.arslanjantlastik.com/index.php/urun/5x1143-17-inc-j7-et40-honda-civic-fc5-jant-takimi-cjars511431763',
            },
          ]
        : [],
      priceDate: '17.12.2026',
    }
  }
  if (method === 'GET') return [...cars]
  if (method === 'DELETE') {
    cars = cars.filter((c) => c.id !== id)
    entries = entries.filter((e) => e.vehicleId !== id)
    plans = plans.filter((p) => p.vehicleId !== id)
  } else if (method === 'POST') {
    const car = { ...(body as Vehicle), id: seq++ }
    cars.push(car)
    return car
  } else cars = cars.map((c) => (c.id === id ? { ...(body as Vehicle), id } : c))
}
