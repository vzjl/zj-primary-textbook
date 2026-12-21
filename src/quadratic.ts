export function features(a: number, b: number, c: number) {
  const t = a ? -b / (2 * a) : 0,
    d = b * b - 4 * a * c
  const roots = !a
    ? b
      ? [-c / b]
      : []
    : d < 0
      ? []
      : d === 0
        ? [t]
        : [t - Math.sqrt(d) / Math.abs(2 * a), t + Math.sqrt(d) / Math.abs(2 * a)]
  return { t, top: a * t * t + b * t + c, roots }
}
