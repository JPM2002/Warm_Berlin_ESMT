// ── Core Data Entities ──

export type Tier = "Tier-1" | "Tier-2" | "Tier-3" | "Not viable"
export type ReadinessStatus = "Cold" | "Warm" | "Ready" | "Urgent"
export type EPCRating = "A" | "B" | "C" | "D" | "E" | "F" | "G" | null
export type HeatingType = "gas" | "oil" | "district" | "heat_pump" | "unknown"
export type OwnerType = "individual" | "corporate" | null
export type CoalitionStatus = "Forming" | "Near threshold" | "Qualified" | "Contracting"
export type FundingStatus = "None" | "In progress" | "Secured"
export type LeaseStatus = "None" | "In review" | "Signed intent" | "Signed"
export type BidStatus = "Submitted" | "Shortlisted" | "Won" | "Lost"
export type ProjectScope = "district_heating_connection" | "envelope" | "hvac" | "both"
export type SubscriptionPlan = "Free" | "Pro" | "Premium"
export type VerificationStatus = "Unverified" | "Verified"
export type PipelineStage = "Identified" | "Contacted" | "Meeting booked" | "Contract signed"

export type UserRole = "admin" | "energy_company" | "consultant" | "landlord" | "tenant" | "contractor"

export interface Cluster {
  cluster_id: string
  centroid_lat: number
  centroid_lng: number
  year: number
  grid_size_m: number
  district: string
  annual_heating_kwh: number
  mean_intensity_kwh_m2: number
  heating_spend_est_eur: number
  cost_intensity_eur_m2: number
  epc_f_share: number
  epc_g_share: number
  pre_1919_share: number
  insulation_deficiency_share: number
  corporate_owner_share: number
  building_count: number
  unit_count: number
  infra_cost_est_eur: number
  modeled_profit_horizon_eur: number
  break_even_adoption: number
  tier: Tier
  updated_at: string
}

export interface Building {
  building_id: string
  address_label: string
  lat: number
  lng: number
  year_built: number
  epc_rating: EPCRating
  floor_area_m2: number
  unit_count: number
  heating_type: HeatingType
  annual_heating_kwh: number
  co2_kg_m2: number
  owner_type: OwnerType
  cluster_id: string
  readiness_status: ReadinessStatus
  subsidy_deadline_date: string | null
  estimated_project_budget_eur: number | null
  scope_tags: string[]
  consent_contact_available: boolean
}

export interface Project {
  project_id: string
  building_id: string | null
  coalition_id: string | null
  scope: ProjectScope
  estimated_budget_eur: number
  funding_status: FundingStatus
  lease_status: LeaseStatus
  readiness_status: ReadinessStatus
  subsidy_deadline_date: string | null
  created_by_role: UserRole
  created_at: string
}

export interface Coalition {
  coalition_id: string
  cluster_id: string
  pledged_buildings_count: number
  pledged_units: number
  target_adoption_percent: number
  current_adoption_percent: number
  status: CoalitionStatus
  notes: string
}

export interface Contractor {
  contractor_id: string
  company_name: string
  base_location_lat: number
  base_location_lng: number
  service_districts: string[]
  specialties: string[]
  capacity_units_min: number
  capacity_units_max: number
  min_contract_eur: number
  subscription_plan: SubscriptionPlan
  verification_status: VerificationStatus
  rating: number
}

export interface Bid {
  bid_id: string
  project_id: string
  contractor_id: string
  bid_amount_eur: number
  timeline_months: number
  status: BidStatus
}

export interface Scenario {
  scenario_id: string
  name: string
  horizon_years: number
  margin_eur_per_kwh: number
  infra_cost_base_eur: number
  infra_cost_per_building_eur: number
  adoption_assumption: number | null
  tier_thresholds: {
    tier1_max_adoption: number
    tier2_max_adoption: number
    tier3_max_adoption: number
  }
  discount_rate: number | null
  notes: string
}

export interface ScenarioParams {
  horizon_years: number
  margin_eur_per_kwh: number
  infra_cost_base_eur: number
  infra_cost_per_building_eur: number
  adoption_assumption: number | null
  tier_thresholds: {
    tier1_max_adoption: number
    tier2_max_adoption: number
    tier3_max_adoption: number
  }
  scoring_weights: {
    w_profit: number
    w_adoption: number
    w_density: number
  }
}

export interface Notification {
  id: string
  type: "bid" | "coalition" | "scenario" | "readiness"
  title: string
  message: string
  timestamp: string
  read: boolean
}
