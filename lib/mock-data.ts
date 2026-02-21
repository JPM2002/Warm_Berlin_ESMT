import type {
  Cluster, Building, Project, Coalition, Contractor, Bid, Scenario, Notification
} from "./types"

const DISTRICTS = [
  "Mitte", "Friedrichshain-Kreuzberg", "Pankow", "Charlottenburg-Wilmersdorf",
  "Spandau", "Steglitz-Zehlendorf", "Tempelhof-Schoneberg", "Neukolln",
  "Treptow-Kopenick", "Marzahn-Hellersdorf", "Lichtenberg", "Reinickendorf"
]

// Berlin center approx: lat 52.52, lng 13.405
function clusterCoords(row: number, col: number) {
  return {
    lat: 52.44 + row * 0.0045,
    lng: 13.30 + col * 0.006
  }
}

export const DEFAULT_SCENARIO: Scenario = {
  scenario_id: "baseline-2024",
  name: "Baseline 2024",
  horizon_years: 20,
  margin_eur_per_kwh: 0.025,
  infra_cost_base_eur: 500000,
  infra_cost_per_building_eur: 12000,
  adoption_assumption: 0.40,
  tier_thresholds: {
    tier1_max_adoption: 0.40,
    tier2_max_adoption: 0.50,
    tier3_max_adoption: 0.60
  },
  discount_rate: null,
  notes: "Default baseline scenario for Berlin 2024 heating market analysis."
}

function computeClusterMetrics(
  base: Partial<Cluster>,
  scenario: Scenario
): Pick<Cluster, "infra_cost_est_eur" | "modeled_profit_horizon_eur" | "break_even_adoption" | "tier"> {
  const buildingCount = base.building_count || 10
  const annualKwh = base.annual_heating_kwh || 1000000
  const infraCost = scenario.infra_cost_base_eur + scenario.infra_cost_per_building_eur * buildingCount
  const lifetimeRevenue = annualKwh * scenario.margin_eur_per_kwh * scenario.horizon_years
  const breakEven = Math.min(Math.max(infraCost / lifetimeRevenue, 0), 1.5)
  const adoption = scenario.adoption_assumption ?? breakEven
  const profit = adoption * lifetimeRevenue - infraCost

  let tier: Cluster["tier"] = "Not viable"
  if (breakEven <= scenario.tier_thresholds.tier1_max_adoption) tier = "Tier-1"
  else if (breakEven <= scenario.tier_thresholds.tier2_max_adoption) tier = "Tier-2"
  else if (breakEven <= scenario.tier_thresholds.tier3_max_adoption) tier = "Tier-3"

  return {
    infra_cost_est_eur: Math.round(infraCost),
    modeled_profit_horizon_eur: Math.round(profit),
    break_even_adoption: Math.round(breakEven * 1000) / 1000,
    tier
  }
}

function seededRandom(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
    return s / 2147483647
  }
}

export function generateClusters(scenario: Scenario = DEFAULT_SCENARIO): Cluster[] {
  const clusters: Cluster[] = []
  const rand = seededRandom(42)

  for (let row = 0; row < 20; row++) {
    for (let col = 0; col < 15; col++) {
      const coords = clusterCoords(row, col)
      const districtIndex = Math.floor(rand() * DISTRICTS.length)
      const buildingCount = Math.floor(rand() * 45) + 5
      const unitCount = buildingCount * (Math.floor(rand() * 12) + 4)
      const annualKwh = (rand() * 8000000 + 500000)
      const intensity = rand() * 200 + 100
      const costIntensity = rand() * 15 + 15
      const epcF = rand() * 0.5 + 0.1
      const epcG = rand() * 0.4
      const pre1919 = rand() * 0.6
      const insulationDef = rand() * 0.7 + 0.1
      const corpOwner = rand() * 0.8

      const base: Partial<Cluster> = {
        cluster_id: `${row}_${col}`,
        centroid_lat: coords.lat,
        centroid_lng: coords.lng,
        year: 2024,
        grid_size_m: 500,
        district: DISTRICTS[districtIndex],
        annual_heating_kwh: Math.round(annualKwh),
        mean_intensity_kwh_m2: Math.round(intensity * 10) / 10,
        heating_spend_est_eur: Math.round(annualKwh * 0.12),
        cost_intensity_eur_m2: Math.round(costIntensity * 100) / 100,
        epc_f_share: Math.round(epcF * 100) / 100,
        epc_g_share: Math.round(epcG * 100) / 100,
        pre_1919_share: Math.round(pre1919 * 100) / 100,
        insulation_deficiency_share: Math.round(insulationDef * 100) / 100,
        corporate_owner_share: Math.round(corpOwner * 100) / 100,
        building_count: buildingCount,
        unit_count: unitCount,
        updated_at: "2024-12-15T10:00:00Z"
      }

      const computed = computeClusterMetrics(base, scenario)
      clusters.push({ ...base, ...computed } as Cluster)
    }
  }
  return clusters
}

const EPC_RATINGS: Building["epc_rating"][] = ["A", "B", "C", "D", "E", "F", "G"]
const HEATING_TYPES: Building["heating_type"][] = ["gas", "oil", "district", "heat_pump", "unknown"]
const READINESS: Building["readiness_status"][] = ["Cold", "Warm", "Ready", "Urgent"]

export function generateBuildings(clusters: Cluster[]): Building[] {
  const buildings: Building[] = []
  const rand = seededRandom(123)
  const subset = clusters.slice(0, 30)

  for (const cluster of subset) {
    const count = Math.min(cluster.building_count, 5)
    for (let i = 0; i < count; i++) {
      const yearBuilt = Math.floor(rand() * 130) + 1890
      const epcIdx = yearBuilt < 1950 ? Math.floor(rand() * 3) + 4 : Math.floor(rand() * 7)
      const htIdx = Math.floor(rand() * HEATING_TYPES.length)
      const readIdx = Math.floor(rand() * READINESS.length)
      const floorArea = Math.floor(rand() * 2000) + 300
      const units = Math.floor(rand() * 20) + 2

      buildings.push({
        building_id: `bld-${cluster.cluster_id}-${i}`,
        address_label: `${DISTRICTS[Math.floor(rand() * DISTRICTS.length)]}str. ${Math.floor(rand() * 200) + 1}`,
        lat: cluster.centroid_lat + (rand() - 0.5) * 0.004,
        lng: cluster.centroid_lng + (rand() - 0.5) * 0.005,
        year_built: yearBuilt,
        epc_rating: EPC_RATINGS[epcIdx],
        floor_area_m2: floorArea,
        unit_count: units,
        heating_type: HEATING_TYPES[htIdx],
        annual_heating_kwh: Math.round(floorArea * (rand() * 150 + 100)),
        co2_kg_m2: Math.round((rand() * 40 + 10) * 10) / 10,
        owner_type: rand() > 0.5 ? "corporate" : "individual",
        cluster_id: cluster.cluster_id,
        readiness_status: READINESS[readIdx],
        subsidy_deadline_date: rand() > 0.6 ? "2025-06-30" : null,
        estimated_project_budget_eur: Math.round((rand() * 80000 + 10000)),
        scope_tags: rand() > 0.5 ? ["district_heating_connection"] : ["envelope", "hvac"],
        consent_contact_available: rand() > 0.4
      })
    }
  }
  return buildings
}

export function generateProjects(buildings: Building[]): Project[] {
  const rand = seededRandom(456)
  const SCOPES: Project["scope"][] = ["district_heating_connection", "envelope", "hvac", "both"]
  const FUNDING: Project["funding_status"][] = ["None", "In progress", "Secured"]
  const LEASE: Project["lease_status"][] = ["None", "In review", "Signed intent", "Signed"]
  const ROLES: Project["created_by_role"][] = ["landlord", "energy_company", "consultant"]

  return buildings.slice(0, 40).map((b, i) => ({
    project_id: `prj-${i}`,
    building_id: b.building_id,
    coalition_id: rand() > 0.5 ? `coal-${Math.floor(rand() * 10)}` : null,
    scope: SCOPES[Math.floor(rand() * SCOPES.length)],
    estimated_budget_eur: b.estimated_project_budget_eur || Math.round(rand() * 60000 + 10000),
    funding_status: FUNDING[Math.floor(rand() * FUNDING.length)],
    lease_status: LEASE[Math.floor(rand() * LEASE.length)],
    readiness_status: b.readiness_status,
    subsidy_deadline_date: b.subsidy_deadline_date,
    created_by_role: ROLES[Math.floor(rand() * ROLES.length)],
    created_at: "2024-11-01T08:00:00Z"
  }))
}

export function generateCoalitions(clusters: Cluster[]): Coalition[] {
  const rand = seededRandom(789)
  const STATUS: Coalition["status"][] = ["Forming", "Near threshold", "Qualified", "Contracting"]

  return clusters.slice(0, 15).map((c, i) => {
    const target = 0.3 + rand() * 0.3
    const current = rand() * target * 1.2
    let status: Coalition["status"] = "Forming"
    if (current >= target) status = "Contracting"
    else if (current >= target * 0.8) status = "Near threshold"
    else if (current >= target * 0.5) status = "Qualified"

    return {
      coalition_id: `coal-${i}`,
      cluster_id: c.cluster_id,
      pledged_buildings_count: Math.floor(rand() * 15) + 2,
      pledged_units: Math.floor(rand() * 100) + 10,
      target_adoption_percent: Math.round(target * 100) / 100,
      current_adoption_percent: Math.round(current * 100) / 100,
      status,
      notes: `Coalition for ${c.district} micro-cluster ${c.cluster_id}.`
    }
  })
}

export function generateContractors(): Contractor[] {
  const rand = seededRandom(101)
  const NAMES = [
    "BerlinWarm GmbH", "GreenHeat Solutions", "Warmewende AG", "EcoRetrofit Berlin",
    "HeatConnect Pro", "Berliner Sanierung", "KlimaBau", "ThermoTech Berlin",
    "EnergieWerk Berlin", "UrbanHeat Systems"
  ]
  const SPECS = ["heat_pump", "envelope", "district_connection", "hvac", "insulation", "solar_thermal"]
  const PLANS: Contractor["subscription_plan"][] = ["Free", "Pro", "Premium"]

  return NAMES.map((name, i) => ({
    contractor_id: `ctr-${i}`,
    company_name: name,
    base_location_lat: 52.48 + rand() * 0.1,
    base_location_lng: 13.32 + rand() * 0.15,
    service_districts: DISTRICTS.slice(0, Math.floor(rand() * 6) + 2),
    specialties: SPECS.filter(() => rand() > 0.5).slice(0, 3),
    capacity_units_min: Math.floor(rand() * 10) + 5,
    capacity_units_max: Math.floor(rand() * 50) + 20,
    min_contract_eur: Math.floor(rand() * 40000) + 10000,
    subscription_plan: PLANS[Math.floor(rand() * PLANS.length)],
    verification_status: rand() > 0.3 ? "Verified" : "Unverified",
    rating: Math.round((rand() * 2 + 3) * 10) / 10
  }))
}

export function generateBids(projects: Project[], contractors: Contractor[]): Bid[] {
  const rand = seededRandom(202)
  const STATUS: Bid["status"][] = ["Submitted", "Shortlisted", "Won", "Lost"]

  const bids: Bid[] = []
  for (const p of projects.slice(0, 20)) {
    const numBids = Math.floor(rand() * 3) + 1
    for (let i = 0; i < numBids; i++) {
      const ctr = contractors[Math.floor(rand() * contractors.length)]
      bids.push({
        bid_id: `bid-${bids.length}`,
        project_id: p.project_id,
        contractor_id: ctr.contractor_id,
        bid_amount_eur: Math.round(p.estimated_budget_eur * (0.8 + rand() * 0.4)),
        timeline_months: Math.floor(rand() * 12) + 3,
        status: STATUS[Math.floor(rand() * STATUS.length)]
      })
    }
  }
  return bids
}

export function generateNotifications(): Notification[] {
  return [
    { id: "n1", type: "bid", title: "New bid received", message: "BerlinWarm GmbH submitted a bid for Project PRJ-3", timestamp: "2024-12-14T14:30:00Z", read: false },
    { id: "n2", type: "coalition", title: "Coalition threshold reached", message: "Coalition in Mitte cluster 5_7 reached 80% of target adoption", timestamp: "2024-12-14T10:00:00Z", read: false },
    { id: "n3", type: "scenario", title: "Scenario saved", message: "Your scenario 'Aggressive 2025' was saved successfully", timestamp: "2024-12-13T16:45:00Z", read: true },
    { id: "n4", type: "readiness", title: "Building marked Ready", message: "Building at Mittestr. 42 was marked as Ready for project initiation", timestamp: "2024-12-13T09:00:00Z", read: true },
    { id: "n5", type: "bid", title: "Bid shortlisted", message: "Your bid for Project PRJ-7 has been shortlisted", timestamp: "2024-12-12T11:20:00Z", read: true },
  ]
}

// Pre-generate all data
const _clusters = generateClusters()
const _buildings = generateBuildings(_clusters)
const _projects = generateProjects(_buildings)
const _coalitions = generateCoalitions(_clusters)
const _contractors = generateContractors()
const _bids = generateBids(_projects, _contractors)
const _notifications = generateNotifications()

export const mockData = {
  clusters: _clusters,
  buildings: _buildings,
  projects: _projects,
  coalitions: _coalitions,
  contractors: _contractors,
  bids: _bids,
  notifications: _notifications,
  scenario: DEFAULT_SCENARIO
}
