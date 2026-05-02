export const safeDivide = (numerator, denominator) => {
  if (!denominator) {
    return 0
  }

  return numerator / denominator
}

export const toFixedNumber = (value, precision = 2) =>
  Number((value ?? 0).toFixed(precision))
