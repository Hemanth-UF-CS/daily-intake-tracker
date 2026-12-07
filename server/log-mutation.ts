type Method = 'POST' | 'PATCH' | 'DELETE'

type LogMutation =
  | { method: 'POST'; userId?: string; foodId: string; date: string; quantity: number }
  | { method: 'PATCH'; userId?: string; id: string; quantity: number }
  | { method: 'DELETE'; userId?: string; id: string }

function identifier(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function calendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export async function readLogMutation(request: Request, method: Method): Promise<LogMutation | null> {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return null
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null
  const { userId, foodId, date, quantity, id } = payload as Record<string, unknown>
  if (userId !== undefined && !identifier(userId)) return null
  if (method === 'DELETE') {
    return identifier(id) ? { method, id, userId } : null
  }
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) return null
  if (method === 'PATCH') {
    return identifier(id) ? { method, id, quantity, userId } : null
  }
  if (!identifier(foodId) || !calendarDate(date) || quantity <= 0) return null
  return { method, foodId, date, quantity, userId }
}
