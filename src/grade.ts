import { parse } from '@cortex-js/compute-engine/latex-syntax'
// A rational linear expression is represented by (a*x+b)/d.
type Linear = [bigint, bigint, bigint]
function linear(node: unknown): Linear {
  if (node === 'x') return [1n, 0n, 1n]
  if (typeof node === 'number' && Number.isSafeInteger(node)) return [0n, BigInt(node), 1n]
  if (
    node &&
    typeof node === 'object' &&
    'num' in node &&
    typeof node.num === 'string' &&
    /^-?\d{1,15}(\.\d{1,12})?$/.test(node.num)
  )
    return [0n, BigInt(node.num.replace('.', '')), 10n ** BigInt(node.num.split('.')[1]?.length || 0)]
  if (!Array.isArray(node) || node.length < 2) throw Error()
  const [op, ...args] = node
  const parts = args.map(linear)
  const [a, b, d] = parts[0]
  if (op === 'Delimiter' && parts.length === 1) return parts[0]
  if (op === 'Negate' && parts.length === 1) return [-a, -b, d]
  if (parts.length < 2) throw Error()
  return parts.reduce(([u, v, w], [x, y, z]) => {
    switch (op) {
      case 'Add':
        return [u * z + x * w, v * z + y * w, w * z]
      case 'Subtract':
        return [u * z - x * w, v * z - y * w, w * z]
      case 'Multiply':
      case 'InvisibleOperator':
        if (u * x !== 0n) throw Error()
        return [u * y + v * x, v * y, w * z]
      case 'Divide':
        if (x || !y) throw Error()
        return [u * z, v * z, w * y]
      default:
        throw Error()
    }
  })
}
export function equivalent(value: string, target: string) {
  try {
    if (value.length > 120) return 'invalid'
    const [a, b, d] = linear(parse(value.trim().replace(/^y\s*=/, '')))
    const [x, y, z] = linear(parse(target))
    return a * z === x * d && b * z === y * d ? 'right' : 'wrong'
  } catch {
    return 'invalid'
  }
}
