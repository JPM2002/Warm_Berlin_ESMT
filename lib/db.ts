import { neon } from "@neondatabase/serverless"
import type {
  Cluster,
  Building,
  Contractor,
  Tier,
  EPCRating,
  HeatingType,
  OwnerType,
  ReadinessStatus,
} from "./types"
import { DEFAULT_SCENARIO } from "./mock-data"

const sql = neon(process.env.DATABASE_URL!)

// ── Helpers ──

function classifyHeatingType(system: string | null): HeatingType {
  if (!system) return "unknown"
  const s = system.toLowerCase()
  if (s.includes("gas")) return "gas"
  if (s.includes("oil")) return "oil"
  if (s.includes("district")) return "district"
  if (s.includes("heat") && s.includes("pump")) return "heat_pump"
  return "unknown"
}

function classifyReadiness(
  heatingAge: number | null,
  epc: string | null,
  constructionYear: number | null
): ReadinessStatus {
  const score =
    (heatingAge && heatingAge > 20 ? 2 : heatingAge && heatingAge > 10 ? 1 : 0) +
    (epc === "F" || epc === "G" ? 2 : epc === "D" || epc === "E" ? 1 : 0) +
    (constructionYear && constructionYear < 1950 ? 1 : 0)
  if (score >= 4) return "Urgent"
  if (score >= 3) return "Ready"
  if (score >= 2) return "Warm"
  return "Cold"
}

// ── Overview Stats ──

export interface OverviewStats {
  totalBuildings: number
  totalUnits: number
  totalArea: number
  avgEnergyIntensity: number
  avgConstructionYear: number
  districtCount: number
  epcDistribution: Record<string, number>
  heatingSystemDistribution: Record<string, number>
  buildingsByDistrict: { district: string; count: number }[]
}

export async function getOverviewStats(): Promise<OverviewStats> {
  const [general, epcDist, heatingDist, districtDist] = await Promise.all([
    sql`SELECT
      COUNT(*)::int as total_buildings,
      COALESCE(SUM(num_units), 0)::int as total_units,
      COALESCE(SUM(total_area_m2), 0)::float as total_area,
      COALESCE(AVG(energy_consumption_kwh_m2), 0)::float as avg_energy_intensity,
      COALESCE(AVG(construction_year), 0)::int as avg_construction_year,
      COUNT(DISTINCT district)::int as district_count
    FROM buildings`,
    sql`SELECT epc_rating, COUNT(*)::int as count FROM buildings WHERE epc_rating IS NOT NULL GROUP BY epc_rating ORDER BY epc_rating`,
    sql`SELECT heating_system, COUNT(*)::int as count FROM buildings WHERE heating_system IS NOT NULL GROUP BY heating_system ORDER BY count DESC`,
    sql`SELECT district, COUNT(*)::int as count FROM buildings GROUP BY district ORDER BY count DESC`,
  ])

  const epcDistribution: Record<string, number> = {}
  for (const row of epcDist) epcDistribution[row.epc_rating] = row.count

  const heatingSystemDistribution: Record<string, number> = {}
  for (const row of heatingDist) heatingSystemDistribution[row.heating_system] = row.count

  return {
    totalBuildings: general[0].total_buildings,
    totalUnits: general[0].total_units,
    totalArea: general[0].total_area,
    avgEnergyIntensity: general[0].avg_energy_intensity,
    avgConstructionYear: general[0].avg_construction_year,
    districtCount: general[0].district_count,
    epcDistribution,
    heatingSystemDistribution,
    buildingsByDistrict: districtDist.map((r: { district: string; count: number }) => ({
      district: r.district,
      count: r.count,
    })),
  }
}

// ── Clusters (aggregated from real buildings) ──

export async function getClusters(): Promise<Cluster[]> {
  // Grid buildings into ~500m clusters based on lat/lng
  // ~0.0045 deg lat ≈ 500m, ~0.006 deg lng ≈ 500m at Berlin's latitude
  const rows = await sql`
    SELECT
      CONCAT(FLOOR((latitude - 52.34) / 0.0045)::int, '_', FLOOR((longitude - 13.08) / 0.006)::int) as cluster_id,
      AVG(latitude) as centroid_lat,
      AVG(longitude) as centroid_lng,
      (array_agg(district ORDER BY district))[1] as district,
      COUNT(*)::int as building_count,
      COALESCE(SUM(num_units), 0)::int as unit_count,
      COALESCE(SUM(energy_consumption_kwh_m2 * total_area_m2), 0)::float as annual_heating_kwh,
      COALESCE(AVG(energy_consumption_kwh_m2), 0)::float as mean_intensity_kwh_m2,
      COALESCE(SUM(energy_consumption_kwh_m2 * total_area_m2 * 0.12), 0)::float as heating_spend_est_eur,
      COALESCE(AVG(energy_consumption_kwh_m2 * 0.12), 0)::float as cost_intensity_eur_m2,
      COALESCE(AVG(CASE WHEN epc_rating = 'F' THEN 1.0 ELSE 0.0 END), 0)::float as epc_f_share,
      COALESCE(AVG(CASE WHEN epc_rating = 'G' THEN 1.0 ELSE 0.0 END), 0)::float as epc_g_share,
      COALESCE(AVG(CASE WHEN construction_year < 1919 THEN 1.0 ELSE 0.0 END), 0)::float as pre_1919_share,
      COALESCE(AVG(CASE WHEN insulation_walls = 'none' OR insulation_walls = 'poor' THEN 1.0 ELSE 0.0 END), 0)::float as insulation_deficiency_share,
      COALESCE(AVG(CASE WHEN ownership_type = 'corporate' OR ownership_type = 'housing_cooperative' THEN 1.0 ELSE 0.0 END), 0)::float as corporate_owner_share
    FROM buildings
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL
    GROUP BY FLOOR((latitude - 52.34) / 0.0045)::int, FLOOR((longitude - 13.08) / 0.006)::int
    HAVING COUNT(*) >= 3
    ORDER BY annual_heating_kwh DESC
  `

  const scenario = DEFAULT_SCENARIO

  return rows.map((r: Record<string, unknown>) => {
    const buildingCount = r.building_count as number
    const annualKwh = r.annual_heating_kwh as number
    const infraCost = scenario.infra_cost_base_eur + scenario.infra_cost_per_building_eur * buildingCount
    const lifetimeRevenue = annualKwh * scenario.margin_eur_per_kwh * scenario.horizon_years
    const breakEven = lifetimeRevenue > 0 ? Math.min(Math.max(infraCost / lifetimeRevenue, 0), 1.5) : 1.5
    const adoption = scenario.adoption_assumption ?? breakEven
    const profit = adoption * lifetimeRevenue - infraCost

    let tier: Tier = "Not viable"
    if (breakEven <= scenario.tier_thresholds.tier1_max_adoption) tier = "Tier-1"
    else if (breakEven <= scenario.tier_thresholds.tier2_max_adoption) tier = "Tier-2"
    else if (breakEven <= scenario.tier_thresholds.tier3_max_adoption) tier = "Tier-3"

    return {
      cluster_id: r.cluster_id as string,
      centroid_lat: r.centroid_lat as number,
      centroid_lng: r.centroid_lng as number,
      year: 2024,
      grid_size_m: 500,
      district: r.district as string,
      annual_heating_kwh: Math.round(annualKwh),
      mean_intensity_kwh_m2: Math.round((r.mean_intensity_kwh_m2 as number) * 10) / 10,
      heating_spend_est_eur: Math.round(r.heating_spend_est_eur as number),
      cost_intensity_eur_m2: Math.round((r.cost_intensity_eur_m2 as number) * 100) / 100,
      epc_f_share: Math.round((r.epc_f_share as number) * 100) / 100,
      epc_g_share: Math.round((r.epc_g_share as number) * 100) / 100,
      pre_1919_share: Math.round((r.pre_1919_share as number) * 100) / 100,
      insulation_deficiency_share: Math.round((r.insulation_deficiency_share as number) * 100) / 100,
      corporate_owner_share: Math.round((r.corporate_owner_share as number) * 100) / 100,
      building_count: buildingCount,
      unit_count: r.unit_count as number,
      infra_cost_est_eur: Math.round(infraCost),
      modeled_profit_horizon_eur: Math.round(profit),
      break_even_adoption: Math.round(breakEven * 1000) / 1000,
      tier,
      updated_at: new Date().toISOString(),
    } satisfies Cluster
  })
}

// ── Buildings ──

export async function getBuildings(options?: {
  district?: string
  limit?: number
  offset?: number
  clusterId?: string
}): Promise<Building[]> {
  const limit = options?.limit ?? 100
  const offset = options?.offset ?? 0

  let rows
  if (options?.district) {
    rows = await sql`
      SELECT * FROM buildings WHERE district = ${options.district}
      ORDER BY building_id LIMIT ${limit} OFFSET ${offset}
    `
  } else if (options?.clusterId) {
    // Reverse-map cluster_id to lat/lng grid
    const parts = options.clusterId.split("_")
    const gridRow = parseInt(parts[0])
    const gridCol = parseInt(parts[1])
    const latMin = 52.34 + gridRow * 0.0045
    const latMax = latMin + 0.0045
    const lngMin = 13.08 + gridCol * 0.006
    const lngMax = lngMin + 0.006

    rows = await sql`
      SELECT * FROM buildings
      WHERE latitude >= ${latMin} AND latitude < ${latMax}
        AND longitude >= ${lngMin} AND longitude < ${lngMax}
      ORDER BY building_id LIMIT ${limit} OFFSET ${offset}
    `
  } else {
    rows = await sql`
      SELECT * FROM buildings ORDER BY building_id LIMIT ${limit} OFFSET ${offset}
    `
  }

  return rows.map(mapRowToBuilding)
}

export async function getBuildingById(id: string): Promise<Building | null> {
  const rows = await sql`SELECT * FROM buildings WHERE building_id = ${id}`
  if (rows.length === 0) return null
  return mapRowToBuilding(rows[0])
}

function mapRowToBuilding(r: Record<string, unknown>): Building {
  const gridRow = r.latitude ? Math.floor(((r.latitude as number) - 52.34) / 0.0045) : 0
  const gridCol = r.longitude ? Math.floor(((r.longitude as number) - 13.08) / 0.006) : 0
  const clusterId = `${gridRow}_${gridCol}`

  return {
    building_id: r.building_id as string,
    address_label: r.address as string,
    lat: r.latitude as number,
    lng: r.longitude as number,
    year_built: r.construction_year as number,
    epc_rating: (r.epc_rating as EPCRating) || null,
    floor_area_m2: r.total_area_m2 as number,
    unit_count: r.num_units as number,
    heating_type: classifyHeatingType(r.heating_system as string),
    annual_heating_kwh: Math.round(
      (r.energy_consumption_kwh_m2 as number) * (r.total_area_m2 as number)
    ),
    co2_kg_m2: Math.round(((r.energy_consumption_kwh_m2 as number) * 0.2) * 10) / 10,
    owner_type: (r.ownership_type === "corporate" || r.ownership_type === "housing_cooperative"
      ? "corporate"
      : "individual") as OwnerType,
    cluster_id: clusterId,
    readiness_status: classifyReadiness(
      r.heating_age as number | null,
      r.epc_rating as string | null,
      r.construction_year as number | null
    ),
    subsidy_deadline_date: (r.epc_rating === "F" || r.epc_rating === "G") ? "2025-12-31" : null,
    estimated_project_budget_eur: Math.round(
      (r.total_area_m2 as number) * 150
    ),
    scope_tags: r.heating_system?.toString().includes("gas") || r.heating_system?.toString().includes("oil")
      ? ["district_heating_connection", "hvac"]
      : ["envelope"],
    consent_contact_available: (r.ownership_type as string) === "corporate",
  }
}

// ── Contractors ──

export async function getContractors(): Promise<Contractor[]> {
  const rows = await sql`SELECT * FROM contractors ORDER BY avg_rating DESC`
  return rows.map((r: Record<string, unknown>) => ({
    contractor_id: r.contractor_id as string,
    company_name: r.company_name as string,
    base_location_lat: 52.52,
    base_location_lng: 13.405,
    service_districts: (r.district_served as string)?.split(",").map(s => s.trim()) ?? [],
    specialties: [(r.specialization as string) ?? "general"],
    capacity_units_min: Math.max(1, Math.floor((r.capacity_projects_year as number) * 0.3)),
    capacity_units_max: r.capacity_projects_year as number,
    min_contract_eur: r.avg_project_cost_eur as number,
    subscription_plan: (r.kfw_certified as boolean) ? "Premium" as const : "Free" as const,
    verification_status: ((r.kfw_certified as boolean) || (r.bafa_certified as boolean) ? "Verified" : "Unverified") as const,
    rating: r.avg_rating as number,
  }))
}

// ── Financial Profile for a Building ──

export async function getFinancialProfile(buildingId: string) {
  const rows = await sql`
    SELECT * FROM financial_profiles WHERE building_id = ${buildingId} LIMIT 1
  `
  if (rows.length === 0) return null
  return rows[0]
}

// ── Energy Consumption for a Building ──

export async function getEnergyConsumption(buildingId: string) {
  const rows = await sql`
    SELECT * FROM energy_consumption
    WHERE building_id = ${buildingId}
    ORDER BY year DESC, month ASC
  `
  return rows
}

// ── Retrofit Measures ──

export async function getRetrofitMeasures() {
  const rows = await sql`SELECT * FROM retrofit_measures ORDER BY expected_savings_pct DESC`
  return rows
}

// ── District Summary ──

export async function getDistrictSummary() {
  const rows = await sql`
    SELECT
      district,
      COUNT(*)::int as building_count,
      COALESCE(SUM(num_units), 0)::int as total_units,
      COALESCE(AVG(energy_consumption_kwh_m2), 0)::float as avg_energy_intensity,
      COALESCE(AVG(construction_year), 0)::int as avg_construction_year,
      COALESCE(SUM(total_area_m2), 0)::float as total_area,
      COALESCE(AVG(CASE WHEN epc_rating IN ('F','G') THEN 1.0 ELSE 0.0 END), 0)::float as epc_fg_share
    FROM buildings
    GROUP BY district
    ORDER BY building_count DESC
  `
  return rows
}
