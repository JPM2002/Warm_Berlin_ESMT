# WarmMeter

**A multi-sided, role-based platform that transforms Berlin's residential heating market data into actionable investment targeting, coalition coordination, and contractor marketplace insights.**

Built as part of an ESMT Berlin project to address the decarbonization challenge in Berlin's residential building stock -- where 67.1% of buildings carry EPC ratings of F or G and the oldest pre-1919 stock averages 246.6 kWh/m² energy intensity.

---

## The Problem

Berlin's residential heating sector consumes **3.63 TWh annually** at an estimated cost of **EUR 435M**, with a mean energy intensity of **183.6 kWh/m²**. District-level averages are too coarse for investment decisions -- micro-clustering at the 500m grid level is required to identify viable deployment zones for district heating connections and retrofit programs.

The market involves multiple stakeholders (energy companies, landlords, tenants, contractors, consultants) who currently operate in silos. WarmMeter bridges these actors through a shared data platform with role-specific views.

## The Solution

WarmMeter is organized around four interconnected modules:

### Module 1 -- Heat Intelligence Dashboard (Energy Companies / Investors)
Turns raw building data into a 500m-grid heatmap of Berlin, classifying each cell into investment tiers based on break-even adoption thresholds. Includes a Scenario Lab for real-time simulation of economic assumptions, and portfolio aggregation tools for deployment planning.

### Module 2 -- Landlord + Tenant Coordination Hub
Enables building-level coalition forming to reach minimum adoption thresholds. Landlords manage building profiles, run ROI and funding matchers, and invite tenants. Tenants access rent protection calculators and sign Green Lease intent agreements.

### Module 3 -- Contractor Marketplace
Surfaces ready projects as ranked leads for contractors, with transparent scoring (no hidden weights). Supports area-based bundling of multiple buildings within a cluster into high-value contracts.

### Module 4 -- Consultant Lead Generator
Identifies high-opportunity buildings by EPC rating and consent status, provides outreach pipeline tracking, and connects consultants to buildings needing energy audits (iSFP).

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| **Framework** | Next.js (App Router) | 16.1 |
| **Runtime** | React | 19.2 |
| **Language** | TypeScript | 5.7 |
| **Styling** | Tailwind CSS | 4.2 |
| **UI Library** | shadcn/ui + Radix UI | 56 components |
| **Icons** | Lucide React | -- |
| **Database** | Neon Serverless PostgreSQL | `@neondatabase/serverless` |
| **Data Fetching** | SWR | Client-side caching + revalidation |
| **Maps** | Leaflet + react-leaflet | CartoDB Voyager tiles |
| **Charts** | Recharts | Bar, line, area, radar, pie |
| **Forms** | React Hook Form + Zod | Schema validation |
| **Analytics** | Vercel Analytics | `@vercel/analytics` |
| **Deployment** | Vercel | Edge-optimized |

---

## Database Schema

Five tables powered by Neon Serverless PostgreSQL, seeded from real dataset CSVs:

### `buildings` -- 10,001 rows
The core entity. Each row represents a residential building in Berlin with full structural and energy characteristics.

| Column | Type | Description |
|---|---|---|
| `building_id` | TEXT (PK) | Unique identifier (e.g., `BLD-000001`) |
| `district` | TEXT | Berlin district (e.g., Mitte, Kreuzberg, Charlottenburg) |
| `postal_code` | TEXT | 5-digit Berlin postal code |
| `address` | TEXT | Street address |
| `latitude` / `longitude` | DOUBLE PRECISION | Geocoordinates for map positioning |
| `construction_year` | INTEGER | Year built (ranges from pre-1900 to 2020s) |
| `building_type` | TEXT | Residential type classification |
| `num_units` | INTEGER | Number of residential units |
| `total_area_m2` | DOUBLE PRECISION | Total heated floor area in m² |
| `num_floors` | INTEGER | Number of stories |
| `roof_type` | TEXT | Flat, pitched, mansard, etc. |
| `facade_material` | TEXT | Brick, concrete, plaster, etc. |
| `window_type` | TEXT | Single, double, triple glazing |
| `heating_system` | TEXT | Gas, oil, district heating, heat pump |
| `heating_age` | INTEGER | Years since heating system installation |
| `insulation_walls` / `insulation_roof` / `insulation_basement` | TEXT | Insulation quality (none, poor, moderate, good) |
| `ownership_type` | TEXT | Individual, corporate, housing_cooperative |
| `epc_rating` | TEXT | Energy Performance Certificate: A through G |
| `epc_date` | DATE | Date of last EPC assessment |
| `energy_consumption_kwh_m2` | DOUBLE PRECISION | Annual energy consumption per m² |
| `last_renovation_year` | INTEGER | Year of most recent renovation |
| `listed_building` | BOOLEAN | Historic monument protection status |

### `financial_profiles` -- 10,001 rows
Owner financial profiles linked to buildings, used for funding eligibility and risk assessment.

| Column | Type | Description |
|---|---|---|
| `profile_id` | TEXT (PK) | Unique identifier |
| `building_id` | TEXT (FK) | References `buildings.building_id` |
| `owner_type` | TEXT | Individual, corporate, institutional |
| `num_properties_owned` | INTEGER | Portfolio size of owner |
| `annual_rental_income_eur` | DOUBLE PRECISION | Gross annual rental income |
| `existing_mortgage_eur` | DOUBLE PRECISION | Outstanding mortgage balance |
| `credit_rating` | TEXT | Creditworthiness classification |
| `max_loan_capacity_eur` | DOUBLE PRECISION | Maximum borrowing capacity |
| `cash_reserves_eur` | DOUBLE PRECISION | Available liquid capital |
| `age_of_owner` | INTEGER | Owner age (for generational analysis) |
| `avg_tenant_income_eur` | DOUBLE PRECISION | Average tenant household income |
| `avg_rent_eur_m2` | DOUBLE PRECISION | Current average rent per m² |
| `rent_control_applies` | BOOLEAN | Whether Mietpreisbremse applies |
| `max_rent_increase_pct` | DOUBLE PRECISION | Legal maximum rent increase percentage |
| `tenant_hardship_risk` | TEXT | Low, medium, high hardship risk |
| `vacancy_rate_pct` | DOUBLE PRECISION | Current vacancy rate |
| `risk_tolerance` | TEXT | Conservative, moderate, aggressive |

### `energy_consumption` -- 120,000 rows (12 months x 10,000 buildings)
Monthly energy consumption records with seasonal heating curves.

| Column | Type | Description |
|---|---|---|
| `consumption_id` | TEXT (PK) | Unique identifier |
| `building_id` | TEXT (FK) | References `buildings.building_id` |
| `year` | INTEGER | Consumption year (2024) |
| `month` | INTEGER | Month (1-12) |
| `heating_kwh` | DOUBLE PRECISION | Monthly heating energy consumption |
| `electricity_kwh` | DOUBLE PRECISION | Monthly electricity consumption |
| `total_cost_eur` | DOUBLE PRECISION | Total monthly energy cost |
| `heating_cost_eur` | DOUBLE PRECISION | Monthly heating cost component |
| `outdoor_temp_avg_c` | DOUBLE PRECISION | Average outdoor temperature |
| `heating_degree_days` | DOUBLE PRECISION | Heating degree days for the month |

### `contractors` -- 20 rows
Verified contractors operating in Berlin's retrofit and district heating market.

| Column | Type | Description |
|---|---|---|
| `contractor_id` | TEXT (PK) | Unique identifier |
| `company_name` | TEXT | Company name |
| `specialization` | TEXT | Heat pump, envelope, district connection, etc. |
| `district_served` | TEXT | Comma-separated districts |
| `years_in_business` | INTEGER | Operating experience |
| `num_employees` | INTEGER | Workforce size |
| `avg_rating` | DOUBLE PRECISION | Customer rating (0-5) |
| `num_reviews` | INTEGER | Total customer reviews |
| `avg_project_cost_eur` | DOUBLE PRECISION | Typical project cost |
| `capacity_projects_year` | INTEGER | Annual project capacity |
| `current_backlog_months` | DOUBLE PRECISION | Current backlog duration |
| `kfw_certified` / `bafa_certified` | BOOLEAN | Government subsidy certifications |
| `insurance_amount_eur` | DOUBLE PRECISION | Insurance coverage |
| `warranty_years` | INTEGER | Warranty period offered |
| `price_level` | TEXT | Budget, mid-range, premium |
| `reliability_score` / `quality_score` / `communication_score` | DOUBLE PRECISION | Performance scores (0-10) |

### `retrofit_measures` -- 25 rows
Reference catalog of available retrofit interventions with cost/savings data.

| Column | Type | Description |
|---|---|---|
| `measure_id` | TEXT (PK) | Unique identifier |
| `measure_name` | TEXT | Intervention name |
| `category` | TEXT | Envelope, HVAC, renewable, etc. |
| `description` | TEXT | Detailed description |
| `typical_cost_eur_m2` | DOUBLE PRECISION | Cost per m² |
| `labor_percentage` | DOUBLE PRECISION | Labor share of total cost |
| `material_cost_eur_m2` | DOUBLE PRECISION | Material cost per m² |
| `expected_savings_pct` | DOUBLE PRECISION | Expected energy savings percentage |
| `lifespan_years` | INTEGER | Expected measure lifespan |
| `kfw_eligible` / `bafa_eligible` | BOOLEAN | Subsidy eligibility |
| `kfw_subsidy_rate` / `bafa_subsidy_rate` | DOUBLE PRECISION | Subsidy rates |
| `installation_time_days` | INTEGER | Typical installation duration |
| `disruption_level` | TEXT | Low, medium, high tenant disruption |
| `prerequisites` | TEXT | Required preconditions |
| `co2_reduction_kg_m2` | DOUBLE PRECISION | CO2 reduction per m² |

---

## Core Calculation Logic

All formulas are transparent, deterministic, and editable in the Scenario Lab. No hidden magic constants.

### Cluster Lifetime Revenue
```
lifetime_revenue_eur = annual_heating_kwh * margin_eur_per_kwh * horizon_years
```

### Infrastructure Cost (scenario-based)
```
infra_cost_eur = infra_cost_base_eur + (infra_cost_per_building_eur * building_count)
```

### Break-even Adoption Threshold
```
break_even_adoption = infra_cost_eur / lifetime_revenue_eur
```
Clamped to [0, 1.5]. Values > 1.0 display "Not viable under current assumptions".

### Modeled Profit at Selected Adoption
```
modeled_profit_eur = (adoption_assumption * lifetime_revenue_eur) - infra_cost_eur
```

### Tier Classification (editable thresholds)
| Tier | Default Threshold | Color |
|---|---|---|
| Tier-1 | break_even_adoption <= 0.40 | Green |
| Tier-2 | break_even_adoption <= 0.50 | Yellow |
| Tier-3 | break_even_adoption <= 0.60 | Orange |
| Not viable | break_even_adoption > 0.60 | Red |

### Viability Score (transparent weighted ranking)
```
score = w_profit * normalize(modeled_profit)
      + w_adoption * normalize(1 - break_even_adoption)
      + w_density * normalize(annual_heating_kwh_per_km2)
```
All weights are user-editable. Normalization ranges (min/max) are derived from the current filtered dataset and displayed in the UI.

### Micro-Clustering Algorithm
Buildings are grouped into 500m grid cells using their geocoordinates:
```sql
cluster_id = FLOOR((latitude - 52.34) / 0.0045) || '_' || FLOOR((longitude - 13.08) / 0.006)
```
Where 0.0045 degrees latitude and 0.006 degrees longitude approximate 500m at Berlin's latitude (52.5N). Only clusters with 3+ buildings are retained.

---

## Default Scenario Parameters

| Parameter | Default Value |
|---|---|
| Horizon years | 20 |
| Margin per kWh | EUR 0.04 |
| Infra cost (base) | EUR 500,000 |
| Infra cost (per building) | EUR 12,000 |
| Adoption assumption | 40% |
| Tier-1 max adoption | 0.40 |
| Tier-2 max adoption | 0.50 |
| Tier-3 max adoption | 0.60 |
| Scoring weights | Profit: 0.4, Adoption: 0.35, Density: 0.25 |

---

## Application Pages

### Public Pages
| Route | Description |
|---|---|
| `/` | Landing page with value propositions for energy companies, landlords/tenants, contractors, and consultants |

### App Pages (authenticated shell with role-based sidebar)
| Route | Module | Description |
|---|---|---|
| `/app/overview` | Heat Intelligence | KPI dashboard with real-time stats from 10,001 buildings, EPC distribution charts, top opportunities |
| `/app/map` | Heat Intelligence | Interactive Leaflet map of Berlin with 500m cluster grid overlay, 5 switchable layers, cluster detail drawer |
| `/app/clusters` | Heat Intelligence | Sortable/filterable table of all clusters with tier badges, export functionality |
| `/app/scenario-lab` | Heat Intelligence | Real-time simulation: adjust 8+ parameters, see instant tier reclassification across all clusters |
| `/app/portfolios` | Heat Intelligence | Portfolio aggregation for identifying corporate-ownership concentration zones |
| `/app/reports` | Heat Intelligence | Report generation interface (export CSV, PDF preview) |
| `/app/hub` | Coalitions | Coalition board with cluster-level pledge progress, nearby eligible clusters |
| `/app/buildings/[id]` | Coalitions | Building detail: upgrade paths, ROI scenarios, tenant rent protection calculator, funding matcher, next-steps wizard |
| `/app/green-lease` | Coalitions | Green Lease tracker across all projects by status |
| `/app/funding-matcher` | Coalitions | Side-by-side funding path comparison with eligibility checklists |
| `/app/marketplace` | Contractor | Ranked project leads with transparent scoring, editable weights, district filters |
| `/app/projects/[id]` | Contractor | Project detail with bid submission, competing bids table |
| `/app/bundles` | Contractor | Auto-generated bundle candidates from clusters with multiple ready projects |
| `/app/consultants/leads` | Consultant | Pipeline funnel, consent-gated lead cards, stage selectors |
| `/app/notifications` | System | Activity feed for bids, coalition thresholds, scenario saves |
| `/app/settings` | System | Saved views, export controls, preferences |
| `/app/admin` | System | Dataset upload, field mapping, scoring/tier configuration |

---

## Roles & Permissions

Six roles with differentiated sidebar navigation and page access:

| Role | Primary Access |
|---|---|
| **Admin** | All modules + dataset management, user management, scoring config |
| **Investor** | Heat Intelligence Dashboard, Scenario Lab, Portfolios, Reports |
| **Landlord** | Coalition Hub, Building profiles, Funding Matcher, Green Lease, Marketplace |
| **Tenant** | Building proposals, Rent Protection Calculator, Green Lease intent |
| **Contractor** | Marketplace, Project leads, Bundles, Bid submission |
| **Consultant** | Lead Generator, Heatmap, Pipeline tracker |

Role switching is available in the app shell header for demo/development purposes.

---

## Map Layers

The interactive Berlin heatmap supports 5 visualization layers, each coloring the 500m grid cells by a different metric:

| Layer | Metric | Color Scale |
|---|---|---|
| Mean Intensity kWh/m² | Average energy consumption per square meter | Green (low) to Red (high) |
| EPC F/G Share | Percentage of buildings rated F or G | Green (low) to Red (high) |
| Break-even Adoption | Minimum adoption rate for infrastructure viability | Green (low) to Red (high) |
| Modeled Profit | Projected profit at current scenario assumptions | Red (negative) to Green (positive) |
| Corporate Owner Share | Percentage of corporate/cooperative ownership | Blue (low) to Green (high) |

---

## Project Structure

```
app/
  layout.tsx                    # Root layout with dark theme, metadata
  page.tsx                      # Public landing page
  api/data/route.ts             # Unified API endpoint for all DB queries
  app/
    layout.tsx                  # Authenticated app shell wrapper
    page.tsx                    # Redirect to /app/overview
    overview/page.tsx           # KPI dashboard
    map/page.tsx                # Interactive Berlin heatmap
    clusters/page.tsx           # Cluster table explorer
    scenario-lab/page.tsx       # Real-time simulation
    portfolios/page.tsx         # Portfolio aggregation
    reports/page.tsx             # Export & reports
    hub/page.tsx                # Coalition board
    buildings/[id]/page.tsx     # Building detail
    green-lease/page.tsx        # Lease tracker
    funding-matcher/page.tsx    # Funding path comparison
    marketplace/page.tsx        # Contractor leads
    projects/[id]/page.tsx      # Project detail + bids
    bundles/page.tsx            # Area-based bundles
    consultants/leads/page.tsx  # Consultant pipeline
    notifications/page.tsx      # Activity feed
    settings/page.tsx           # User preferences
    admin/page.tsx              # Dataset management

components/
  app-shell.tsx                 # Role-based sidebar navigation + top bar
  berlin-map.tsx                # Leaflet map component (SSR-safe)
  kpi-card.tsx                  # Reusable KPI metric card
  tier-badge.tsx                # Tier + readiness status badges

lib/
  db.ts                         # Neon database access layer (all SQL queries)
  types.ts                      # TypeScript type definitions
  mock-data.ts                  # Mock data for entities without DB tables
  calculations.ts               # Transparent financial calculation functions
  role-context.tsx              # React context for role-based access

hooks/
  use-data.ts                   # SWR hooks for all API endpoints

scripts/
  001-create-tables.sql         # Database schema migration
  002-seed-data.js              # Data seeding from CSV blob URLs
  003-seed-small.js             # Contractors + retrofit measures seeding
  004-seed-buildings.js         # Buildings table seeding
  data/                         # Local CSV copies for reference
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- A Neon PostgreSQL database with `DATABASE_URL` environment variable set

### Installation
```bash
# Clone the repository
git clone https://github.com/JPM2002/Warm_Berlin_ESMT.git
cd Warm_Berlin_ESMT

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env.local
# Add your DATABASE_URL from Neon

# Run database migrations
# Execute scripts/001-create-tables.sql against your Neon database

# Start development server
pnpm dev
```

### Database Seeding
The database is seeded from 5 CSV datasets:
1. `buildings.csv` -- 10,001 Berlin residential buildings
2. `financial_profiles.csv` -- 10,001 owner financial profiles
3. `energy_consumption.csv` -- 120,000 monthly energy records
4. `contractors.csv` -- 20 verified Berlin contractors
5. `retrofit_measures.csv` -- 25 retrofit intervention types

Seeding scripts are in the `/scripts` directory. For large datasets (energy_consumption), direct CSV import via the Neon Console is recommended.

---

## Key Data Values (2024 Berlin Residential Heating)

| Metric | Value | Source |
|---|---|---|
| Annual heating consumption | 3.63 TWh | Provided dataset |
| Annual heating spend | EUR 435M | Derived (consumption x EUR 0.12/kWh) |
| Mean energy intensity | 183.6 kWh/m² | Dataset average |
| EPC F/G share | 67.1% | Dataset distribution |
| Pre-1919 stock intensity | 246.6 kWh/m² | Dataset subset average |
| District heating connection cost | ~EUR 12,000/building | Retrofit measures reference |
| Expected savings (district heating) | ~25% | Retrofit measures reference |
| CO2 reduction (district heating) | ~18 kg/m² | Retrofit measures reference |
| Buildings in database | 10,001 | Seeded from CSV |
| Berlin districts covered | 12 | Dataset geographic coverage |
| Micro-clusters generated | ~350+ | 500m grid aggregation (3+ buildings) |

---

## Disclaimer

All economics presented in this platform are estimates for decision support purposes. Actual costs, savings, and returns will vary based on building-specific conditions, contractor pricing, regulatory changes, and market dynamics. Verify all figures with engineering assessments and regulatory review before making investment decisions.

Data source: Provided dataset (2024). No external data feeds are connected.

---

## License

This project was built as part of ESMT Berlin coursework. See repository for license details.
