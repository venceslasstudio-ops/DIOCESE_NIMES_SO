// Convertit un document Payload en structure serializable Server → Client.
// Next.js refuse Date / Buffer / undefined / Map / Set en props RSC.
// On normalise : Date → ISO string, Buffer → base64, undefined → null,
// Map/Set → Array, on traverse arrays + plain objects récursivement.

export type Serialized<T> = T extends Date
  ? string
  : T extends Buffer
    ? string
    : T extends (infer U)[]
      ? Serialized<U>[]
      : T extends object
        ? { [K in keyof T]: Serialized<T[K]> }
        : T extends undefined
          ? null
          : T

const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  if (v === null || typeof v !== 'object') return false
  const proto: unknown = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

export function serializeForClient<T>(value: T): Serialized<T> {
  return _serialize(value, new Set()) as Serialized<T>
}

function _serialize(value: unknown, visited: Set<unknown>): unknown {
  if (value === undefined) return null
  if (value === null) return null
  if (typeof value !== 'object') return value
  if (visited.has(value)) return '[Circular]'
  if (value instanceof Date) return value.toISOString()
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) {
    return value.toString('base64')
  }
  visited.add(value)
  if (Array.isArray(value)) return value.map((v) => _serialize(v, visited))
  if (value instanceof Map) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return Array.from(value.entries()).map(([k, v]) => [k, _serialize(v, visited)])
  }
  if (value instanceof Set) return Array.from(value).map((v) => _serialize(v, visited))
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(value)) {
      out[k] = _serialize(value[k], visited)
    }
    return out
  }
  return value
}
