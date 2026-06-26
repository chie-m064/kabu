import { FinancialPeriod } from './supabase'

export function calcMetrics(period: FinancialPeriod, prev?: FinancialPeriod) {
  const pct = (n: number | null, d: number | null) =>
    n != null && d != null && d !== 0 ? (n / d) * 100 : null

  const growth = (curr: number | null, prev: number | null) =>
    curr != null && prev != null && prev !== 0 ? ((curr / prev) - 1) * 100 : null

  const operatingMargin = pct(period.operating_income, period.revenue)
  const roe = pct(period.net_income, period.equity)
  const equityRatio = pct(period.equity, period.total_assets)
  const revenueGrowth = growth(period.revenue, prev?.revenue ?? null)
  const epsGrowth = growth(period.eps, prev?.eps ?? null)
  const grossMargin = pct(period.gross_profit ?? (
    period.revenue != null && period.cost_of_sales != null
      ? period.revenue - period.cost_of_sales
      : null
  ), period.revenue)
  const sgaRate = pct(period.sga_expenses, period.revenue)
  const costRate = pct(period.cost_of_sales, period.revenue)

  // Variable/fixed cost breakdown
  const variableCost = period.cost_of_sales ?? 0
  const fixedCost = (period.personnel_expenses ?? 0) +
    (period.rent_expenses ?? 0) +
    (period.depreciation ?? 0) +
    (period.other_sga ?? 0)
  const semiFix = period.advertising_expenses ?? 0

  const totalCost = variableCost + fixedCost + semiFix
  const variableRate = period.revenue ? variableCost / period.revenue : null
  const breakeven = variableRate != null && variableRate < 1
    ? fixedCost / (1 - variableRate)
    : null
  const safetyMargin = breakeven != null && period.revenue
    ? ((period.revenue - breakeven) / period.revenue) * 100
    : null

  const laborDistribution = period.gross_profit && period.personnel_expenses
    ? (period.personnel_expenses / period.gross_profit) * 100
    : null

  return {
    operatingMargin,
    roe,
    equityRatio,
    revenueGrowth,
    epsGrowth,
    grossMargin,
    sgaRate,
    costRate,
    variableCost,
    fixedCost,
    semiFix,
    totalCost,
    variableRate,
    breakeven,
    safetyMargin,
    laborDistribution,
  }
}
