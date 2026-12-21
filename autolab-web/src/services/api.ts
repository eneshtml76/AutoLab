import { demo } from './demo'
import type {
  Vehicle,
  VehicleInput,
  Entry,
  EntryInput,
  Summary,
  Comparison,
  PerformanceInput,
  PerformanceResult,
  ServicePlanInput,
  ServicePlan,
  Analytics,
} from '../types'
import type { ModData } from '../components/ModificationLab'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export async function request<T>(
  path: string,
  token?: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  if (token === 'local-demo') return demo(path, method, body) as T
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch('/api' + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    let message =
      res.status === 401
        ? 'Invalid session or credentials.'
        : res.status === 429
          ? 'Too many requests. Try again shortly.'
          : res.status === 404
            ? 'Record not found.'
            : 'Request failed: ' + res.status
    try {
      const data = await res.json()
      if (Array.isArray(data))
        message =
          data
            .map((x) => x.description)
            .filter(Boolean)
            .join(' ') || message
      else if (data.errors) message = Object.values(data.errors).flat().join(' ') || message
      else if (typeof data.message === 'string') message = data.message
    } catch {
      /* Keep the HTTP status for non-JSON responses */
    }
    throw new ApiError(res.status, message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  plans: (t: string, id: number) => request<ServicePlan[]>('/vehicles/' + id + '/service-plans', t),
  addPlan: (t: string, id: number, body: ServicePlanInput) =>
    request<ServicePlan>('/vehicles/' + id + '/service-plans', t, 'POST', body),
  completePlan: (
    t: string,
    id: number,
    plan: number,
    body: { date: string; actualCost: number; odometer: number },
  ) => request<void>('/vehicles/' + id + '/service-plans/' + plan + '/complete', t, 'POST', body),
  deletePlan: (t: string, id: number, plan: number) =>
    request<void>('/vehicles/' + id + '/service-plans/' + plan, t, 'DELETE'),
  analytics: (t: string, year: number) => request<Analytics>('/analytics?year=' + year, t),

  performance: (t: string, body: PerformanceInput) =>
    request<PerformanceResult>('/performance/compare', t, 'POST', body),
  modifications: (t: string, id: number) =>
    request<ModData>('/vehicles/' + id + '/modifications', t),
  saveModifications: (t: string, id: number, body: { color: string; partIds: string[] }) =>
    request('/vehicles/' + id + '/modifications', t, 'PUT', body),
  register: (fullName: string, email: string, password: string) =>
    request('/auth/register', undefined, 'POST', { fullName, email, password }),
  login: (email: string, password: string) =>
    request<{ accessToken: string }>('/auth/login', undefined, 'POST', { email, password }),
  vehicles: (t: string) => request<Vehicle[]>('/vehicles', t),
  addVehicle: (t: string, v: VehicleInput) => request<Vehicle>('/vehicles', t, 'POST', v),
  updateVehicle: (t: string, id: number, v: VehicleInput) =>
    request<void>('/vehicles/' + id, t, 'PUT', v),
  deleteVehicle: (t: string, id: number) => request<void>('/vehicles/' + id, t, 'DELETE'),
  entries: (t: string, id: number) => request<Entry[]>('/vehicles/' + id + '/garage', t),
  summary: (t: string, id: number) => request<Summary>('/vehicles/' + id + '/garage/summary', t),
  addEntry: (t: string, id: number, e: EntryInput) =>
    request<Entry>('/vehicles/' + id + '/garage', t, 'POST', e),
  updateEntry: (t: string, id: number, entryId: number, e: EntryInput) =>
    request<void>('/vehicles/' + id + '/garage/' + entryId, t, 'PUT', e),
  deleteEntry: (t: string, id: number, entryId: number) =>
    request<void>('/vehicles/' + id + '/garage/' + entryId, t, 'DELETE'),
  compare: (t: string, a: number, b: number) =>
    request<Comparison>('/vehicles/compare?firstId=' + a + '&secondId=' + b, t),
}
