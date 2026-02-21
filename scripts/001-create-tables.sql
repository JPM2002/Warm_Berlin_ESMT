-- Buildings table
CREATE TABLE IF NOT EXISTS buildings (
  building_id TEXT PRIMARY KEY,
  district TEXT NOT NULL,
  postal_code TEXT,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  construction_year INTEGER,
  building_type TEXT,
  num_units INTEGER,
  total_area_m2 DOUBLE PRECISION,
  num_floors INTEGER,
  roof_type TEXT,
  facade_material TEXT,
  window_type TEXT,
  heating_system TEXT,
  heating_age INTEGER,
  insulation_walls TEXT,
  insulation_roof TEXT,
  insulation_basement TEXT,
  ownership_type TEXT,
  epc_rating TEXT,
  epc_date DATE,
  energy_consumption_kwh_m2 DOUBLE PRECISION,
  last_renovation_year INTEGER,
  listed_building BOOLEAN DEFAULT FALSE
);

-- Energy consumption table
CREATE TABLE IF NOT EXISTS energy_consumption (
  consumption_id TEXT PRIMARY KEY,
  building_id TEXT NOT NULL REFERENCES buildings(building_id),
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  heating_kwh DOUBLE PRECISION,
  electricity_kwh DOUBLE PRECISION,
  total_cost_eur DOUBLE PRECISION,
  heating_cost_eur DOUBLE PRECISION,
  outdoor_temp_avg_c DOUBLE PRECISION,
  heating_degree_days DOUBLE PRECISION
);

-- Financial profiles table
CREATE TABLE IF NOT EXISTS financial_profiles (
  profile_id TEXT PRIMARY KEY,
  building_id TEXT NOT NULL REFERENCES buildings(building_id),
  owner_type TEXT,
  num_properties_owned INTEGER,
  annual_rental_income_eur DOUBLE PRECISION,
  existing_mortgage_eur DOUBLE PRECISION,
  credit_rating TEXT,
  max_loan_capacity_eur DOUBLE PRECISION,
  cash_reserves_eur DOUBLE PRECISION,
  age_of_owner INTEGER,
  avg_tenant_income_eur DOUBLE PRECISION,
  avg_rent_eur_m2 DOUBLE PRECISION,
  rent_control_applies BOOLEAN DEFAULT FALSE,
  max_rent_increase_pct DOUBLE PRECISION,
  tenant_hardship_risk TEXT,
  vacancy_rate_pct DOUBLE PRECISION,
  risk_tolerance TEXT
);

-- Contractors table
CREATE TABLE IF NOT EXISTS contractors (
  contractor_id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  specialization TEXT,
  district_served TEXT,
  years_in_business INTEGER,
  num_employees INTEGER,
  avg_rating DOUBLE PRECISION,
  num_reviews INTEGER,
  avg_project_cost_eur DOUBLE PRECISION,
  capacity_projects_year INTEGER,
  current_backlog_months DOUBLE PRECISION,
  kfw_certified BOOLEAN DEFAULT FALSE,
  bafa_certified BOOLEAN DEFAULT FALSE,
  insurance_amount_eur DOUBLE PRECISION,
  warranty_years INTEGER,
  price_level TEXT,
  reliability_score DOUBLE PRECISION,
  quality_score DOUBLE PRECISION,
  communication_score DOUBLE PRECISION
);

-- Retrofit measures table (reference data)
CREATE TABLE IF NOT EXISTS retrofit_measures (
  measure_id TEXT PRIMARY KEY,
  measure_name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  typical_cost_eur_m2 DOUBLE PRECISION,
  labor_percentage DOUBLE PRECISION,
  material_cost_eur_m2 DOUBLE PRECISION,
  expected_savings_pct DOUBLE PRECISION,
  lifespan_years INTEGER,
  kfw_eligible BOOLEAN DEFAULT FALSE,
  bafa_eligible BOOLEAN DEFAULT FALSE,
  kfw_subsidy_rate DOUBLE PRECISION,
  bafa_subsidy_rate DOUBLE PRECISION,
  installation_time_days INTEGER,
  disruption_level TEXT,
  prerequisites TEXT,
  co2_reduction_kg_m2 DOUBLE PRECISION
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_buildings_district ON buildings(district);
CREATE INDEX IF NOT EXISTS idx_buildings_epc ON buildings(epc_rating);
CREATE INDEX IF NOT EXISTS idx_buildings_heating ON buildings(heating_system);
CREATE INDEX IF NOT EXISTS idx_buildings_type ON buildings(building_type);
CREATE INDEX IF NOT EXISTS idx_energy_building ON energy_consumption(building_id);
CREATE INDEX IF NOT EXISTS idx_energy_year_month ON energy_consumption(year, month);
CREATE INDEX IF NOT EXISTS idx_financial_building ON financial_profiles(building_id);
CREATE INDEX IF NOT EXISTS idx_contractors_spec ON contractors(specialization);
