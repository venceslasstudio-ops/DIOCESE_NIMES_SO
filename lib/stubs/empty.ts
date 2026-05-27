/**
 * Empty stub module — aliased via webpack `resolve.alias` pour des packages
 * inutiles au runtime Worker mais tirés transitivement (prettier via
 * @react-email/render, etc.). Réduit la taille du bundle final.
 */

const identity = <T>(x: T): T => x
const noopAsync = <T>(x: T): Promise<T> => Promise.resolve(x)
const noop = (): undefined => undefined

const stub = new Proxy(
  {},
  {
    get: (_target, prop: string | symbol) => {
      if (prop === '__esModule') return true
      if (prop === 'default') return stub
      if (typeof prop === 'symbol') return undefined
      return identity
    },
  },
)

export default stub
export const format = identity
export const formatAsync = noopAsync
export const __noop = noop
