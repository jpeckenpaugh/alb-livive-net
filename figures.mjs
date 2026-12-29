// Localized figure helpers. Raw values stay in facts.json; rounding and
// formatting happen here with the active locale at display and narration time.

export const rounded = n => Number(n.toPrecision(2))

function numberFormat(locale, n, grouping = true) {
  return new Intl.NumberFormat(locale, {useGrouping: grouping}).format(n)
}

function unitFor(ctx, unitKey, count) {
  const unit = ctx.unit(unitKey)
  if (unit && typeof unit === 'object') {
    // Intl plural rules are used when available; one/other covers the packs.
    let category = 'other'
    if (count === 1) category = 'one'
    else if (ctx.plural) {
      try { category = ctx.plural.select(count) === 'one' ? 'one' : 'other' } catch {}
    }
    return category === 'one' ? unit.one : unit.other
  }
  return String(unit)
}

export function quantity(n, unitKey, ctx) {
  const value = numberFormat(ctx.locale, n)
  if (Math.abs(n) < 1e6) {
    const unit = unitFor(ctx, unitKey, n)
    return ctx.t('figures.plain', {value, unit})
  }
  const millions = n / 1e6
  const unit = unitFor(ctx, unitKey, 2)
  if (millions === 1) return ctx.t('figures.millionOne', {unit})
  return ctx.t('figures.millionMany', {
    millions: numberFormat(ctx.locale, millions),
    unit
  })
}

export function approximate(n, unitKey, ctx) {
  return ctx.t('figures.approximate', {
    value: quantity(rounded(n), unitKey, ctx)
  })
}

// A quiz threshold must never equal the estimate shown in the explanation,
// and raw and rounded figures must fall on the same side of the threshold.
export function thresholdFor(n) {
  const estimate = rounded(n)
  const base = 10 ** Math.floor(Math.log10(estimate))
  return estimate === 2 * base ? base : 2 * base
}

export function comparison(n, unitKey, ctx) {
  const estimate = rounded(n)
  const threshold = thresholdFor(n)
  const thresholdText = quantity(threshold, unitKey, ctx)
  const exactText = quantity(estimate, unitKey, ctx)
  const approximateText = ctx.t('figures.approximate', {value: exactText})
  return {
    estimate,
    threshold,
    thresholdText,
    exactText,
    approximateText,
    truthMore: n > threshold
  }
}
