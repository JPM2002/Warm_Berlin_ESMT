import type { Cluster, ScenarioParams, Tier } from "./types"

export function lifetimeRevenue(annualKwh: number, marginPerKwh: number, horizonYears: number): number {
  return annualKwh * marginPerKwh * horizonYears
}

export function infraCost(baseCost: number, perBuildingCost: number, buildingCount: number): number {
  return baseCost + perBuildingCost * buildingCount
}

export function breakEvenAdoption(infraCostEur: number, lifetimeRevenueEur: number): number {
  if (lifetimeRevenueEur === 0) return 1.5
  return Math.min(Math.max(infraCostEur / lifetimeRevenueEur, 0), 1.5)
}

export function modeledProfit(adoptionAssumption: number, lifetimeRevenueEur: number, infraCostEur: number): number {
  return adoptionAssumption * lifetimeRevenueEur - infraCostEur
}

export function classifyTier(
  breakEven: number,
  thresholds: { tier1_max_adoption: number; tier2_max_adoption: number; tier3_max_adoption: number }
): Tier {
  if (breakEven <= thresholds.tier1_max_adoption) return "Tier-1"
  if (breakEven <= thresholds.tier2_max_adoption) return "Tier-2"
  if (breakEven <= thresholds.tier3_max_adoption) return "Tier-3"
  return "Not viable"
}

export function recomputeCluster(cluster: Cluster, params: ScenarioParams): Cluster {
  const rev = lifetimeRevenue(cluster.annual_heating_kwh, params.margin_eur_per_kwh, params.horizon_years)
  const cost = infraCost(params.infra_cost_base_eur, params.infra_cost_per_building_eur, cluster.building_count)
  const be = breakEvenAdoption(cost, rev)
  const adoption = params.adoption_assumption ?? be
  const profit = modeledProfit(adoption, rev, cost)
  const tier = classifyTier(be, params.tier_thresholds)

  return {
    ...cluster,
    infra_cost_est_eur: Math.round(cost),
    modeled_profit_horizon_eur: Math.round(profit),
    break_even_adoption: Math.round(be * 1000) / 1000,
    tier
  }
}

export function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0
  return (value - min) / (max - min)
}

export function viabilityScore(
  cluster: Cluster,
  allClusters: Cluster[],
  weights: { w_profit: number; w_adoption: number; w_density: number }
): number {
  const profits = allClusters.map(c => c.modeled_profit_horizon_eur)
  const adoptions = allClusters.map(c => 1 - c.break_even_adoption)
  const densities = allClusters.map(c => c.annual_heating_kwh)

  const pMin = Math.min(...profits), pMax = Math.max(...profits)
  const aMin = Math.min(...adoptions), aMax = Math.max(...adoptions)
  const dMin = Math.min(...densities), dMax = Math.max(...densities)

  return (
    weights.w_profit * normalize(cluster.modeled_profit_horizon_eur, pMin, pMax) +
    weights.w_adoption * normalize(1 - cluster.break_even_adoption, aMin, aMax) +
    weights.w_density * normalize(cluster.annual_heating_kwh, dMin, dMax)
  )
}

export function formatEur(value: number): string {
  if (Math.abs(value) >= 1e9) return `${(value / 1e9).toFixed(1)}B`
  if (Math.abs(value) >= 1e6) return `${(value / 1e6).toFixed(1)}M`
  if (Math.abs(value) >= 1e3) return `${(value / 1e3).toFixed(0)}K`
  return value.toFixed(0)
}

export function formatKwh(value: number): string {
  if (value >= 1e12) return `${(value / 1e12).toFixed(2)} TWh`
  if (value >= 1e9) return `${(value / 1e9).toFixed(1)} GWh`
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)} MWh`
  if (value >= 1e3) return `${(value / 1e3).toFixed(0)} kWh`
  return `${value.toFixed(0)} Wh`
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}
