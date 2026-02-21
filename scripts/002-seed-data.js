import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function fetchCSV(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return await res.text();
}

function parseCSV(content) {
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const values = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === ',' && !inQuotes) { values.push(current.trim()); current = ''; }
      else { current += ch; }
    }
    values.push(current.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h] = values[i] ?? ''; });
    return obj;
  });
}

function val(v, type = 'text') {
  if (v === undefined || v === null || v === '') return null;
  if (type === 'int') { const n = parseInt(v, 10); return isNaN(n) ? null : n; }
  if (type === 'float') { const n = parseFloat(v); return isNaN(n) ? null : n; }
  if (type === 'bool') return v === 'TRUE' || v === 'true' || v === '1' || v === 'True';
  return v;
}

const URLS = {
  buildings: 'https://blobs.vusercontent.net/blob/buildings-lAQCKCRShz66yMRr7RAYaOkowKkraj.csv',
  financial: 'https://blobs.vusercontent.net/blob/financial_profiles-9NP526b0o2WuOwJ787uL95RBIIzlRW.csv',
  contractors: 'https://blobs.vusercontent.net/blob/contractors-J065C0ZAmvLRhwmyDrYmkcw2DxfuLt.csv',
  retrofit: 'https://blobs.vusercontent.net/blob/retrofit_measures-STL266CPJaCCiFCIE73smVklmHhVCb.csv',
  energy: 'https://blobs.vusercontent.net/blob/energy_consumption-jTPjHyfmQYicXueqYDIlrRaVElQO8o.csv',
};

async function seedBuildings() {
  console.log('Fetching buildings CSV...');
  const csv = await fetchCSV(URLS.buildings);
  const data = parseCSV(csv);
  console.log(`  Parsed ${data.length} buildings`);

  const BATCH = 200;
  for (let i = 0; i < data.length; i += BATCH) {
    const batch = data.slice(i, i + BATCH);
    const valuesClauses = [];
    const params = [];
    let paramIdx = 1;

    for (const r of batch) {
      const placeholders = [];
      const vals = [
        val(r.building_id), val(r.district), val(r.postal_code), val(r.address),
        val(r.latitude, 'float'), val(r.longitude, 'float'), val(r.construction_year, 'int'),
        val(r.building_type), val(r.num_units, 'int'), val(r.total_area_m2, 'float'),
        val(r.num_floors, 'int'), val(r.roof_type), val(r.facade_material), val(r.window_type),
        val(r.heating_system), val(r.heating_age, 'int'), val(r.insulation_walls),
        val(r.insulation_roof), val(r.insulation_basement), val(r.ownership_type),
        val(r.epc_rating), val(r.epc_date), val(r.energy_consumption_kwh_m2, 'float'),
        val(r.last_renovation_year, 'int'), val(r.listed_building, 'bool')
      ];
      for (const v of vals) {
        placeholders.push(`$${paramIdx++}`);
        params.push(v);
      }
      valuesClauses.push(`(${placeholders.join(',')})`);
    }

    await sql.query(`INSERT INTO buildings (building_id,district,postal_code,address,latitude,longitude,construction_year,building_type,num_units,total_area_m2,num_floors,roof_type,facade_material,window_type,heating_system,heating_age,insulation_walls,insulation_roof,insulation_basement,ownership_type,epc_rating,epc_date,energy_consumption_kwh_m2,last_renovation_year,listed_building) VALUES ${valuesClauses.join(',')} ON CONFLICT (building_id) DO NOTHING`, params);

    if ((i / BATCH) % 10 === 0) console.log(`  Buildings: ${Math.min(i + BATCH, data.length)}/${data.length}`);
  }
  console.log('  Buildings done.');
}

async function seedFinancialProfiles() {
  console.log('Fetching financial profiles CSV...');
  const csv = await fetchCSV(URLS.financial);
  const data = parseCSV(csv);
  console.log(`  Parsed ${data.length} profiles`);

  const BATCH = 200;
  for (let i = 0; i < data.length; i += BATCH) {
    const batch = data.slice(i, i + BATCH);
    const valuesClauses = [];
    const params = [];
    let paramIdx = 1;

    for (const r of batch) {
      const placeholders = [];
      const vals = [
        val(r.profile_id), val(r.building_id), val(r.owner_type),
        val(r.num_properties_owned, 'int'), val(r.annual_rental_income_eur, 'float'),
        val(r.existing_mortgage_eur, 'float'), val(r.credit_rating),
        val(r.max_loan_capacity_eur, 'float'), val(r.cash_reserves_eur, 'float'),
        val(r.age_of_owner, 'int'), val(r.avg_tenant_income_eur, 'float'),
        val(r.avg_rent_eur_m2, 'float'), val(r.rent_control_applies, 'bool'),
        val(r.max_rent_increase_pct, 'float'), val(r.tenant_hardship_risk),
        val(r.vacancy_rate_pct, 'float'), val(r.risk_tolerance)
      ];
      for (const v of vals) {
        placeholders.push(`$${paramIdx++}`);
        params.push(v);
      }
      valuesClauses.push(`(${placeholders.join(',')})`);
    }

    await sql.query(`INSERT INTO financial_profiles (profile_id,building_id,owner_type,num_properties_owned,annual_rental_income_eur,existing_mortgage_eur,credit_rating,max_loan_capacity_eur,cash_reserves_eur,age_of_owner,avg_tenant_income_eur,avg_rent_eur_m2,rent_control_applies,max_rent_increase_pct,tenant_hardship_risk,vacancy_rate_pct,risk_tolerance) VALUES ${valuesClauses.join(',')} ON CONFLICT (profile_id) DO NOTHING`, params);
  }
  console.log('  Financial profiles done.');
}

async function seedContractors() {
  console.log('Fetching contractors CSV...');
  const csv = await fetchCSV(URLS.contractors);
  const data = parseCSV(csv);
  console.log(`  Parsed ${data.length} contractors`);

  const BATCH = 50;
  for (let i = 0; i < data.length; i += BATCH) {
    const batch = data.slice(i, i + BATCH);
    const valuesClauses = [];
    const params = [];
    let paramIdx = 1;

    for (const r of batch) {
      const placeholders = [];
      const vals = [
        val(r.contractor_id), val(r.company_name), val(r.specialization),
        val(r.district_served), val(r.years_in_business, 'int'),
        val(r.num_employees, 'int'), val(r.avg_rating, 'float'),
        val(r.num_reviews, 'int'), val(r.avg_project_cost_eur, 'float'),
        val(r.capacity_projects_year, 'int'), val(r.current_backlog_months, 'float'),
        val(r.kfw_certified, 'bool'), val(r.bafa_certified, 'bool'),
        val(r.insurance_amount_eur, 'float'), val(r.warranty_years, 'int'),
        val(r.price_level), val(r.reliability_score, 'float'),
        val(r.quality_score, 'float'), val(r.communication_score, 'float')
      ];
      for (const v of vals) {
        placeholders.push(`$${paramIdx++}`);
        params.push(v);
      }
      valuesClauses.push(`(${placeholders.join(',')})`);
    }

    await sql.query(`INSERT INTO contractors (contractor_id,company_name,specialization,district_served,years_in_business,num_employees,avg_rating,num_reviews,avg_project_cost_eur,capacity_projects_year,current_backlog_months,kfw_certified,bafa_certified,insurance_amount_eur,warranty_years,price_level,reliability_score,quality_score,communication_score) VALUES ${valuesClauses.join(',')} ON CONFLICT (contractor_id) DO NOTHING`, params);
  }
  console.log('  Contractors done.');
}

async function seedRetrofitMeasures() {
  console.log('Fetching retrofit measures CSV...');
  const csv = await fetchCSV(URLS.retrofit);
  const data = parseCSV(csv);
  console.log(`  Parsed ${data.length} measures`);

  const valuesClauses = [];
  const params = [];
  let paramIdx = 1;

  for (const r of data) {
    const placeholders = [];
    const vals = [
      val(r.measure_id), val(r.measure_name), val(r.category), val(r.description),
      val(r.typical_cost_eur_m2, 'float'), val(r.labor_percentage, 'float'),
      val(r.material_cost_eur_m2, 'float'), val(r.expected_savings_pct, 'float'),
      val(r.lifespan_years, 'int'), val(r.kfw_eligible, 'bool'),
      val(r.bafa_eligible, 'bool'), val(r.kfw_subsidy_rate, 'float'),
      val(r.bafa_subsidy_rate, 'float'), val(r.installation_time_days, 'int'),
      val(r.disruption_level), val(r.prerequisites), val(r.co2_reduction_kg_m2, 'float')
    ];
    for (const v of vals) {
      placeholders.push(`$${paramIdx++}`);
      params.push(v);
    }
    valuesClauses.push(`(${placeholders.join(',')})`);
  }

  await sql.query(`INSERT INTO retrofit_measures (measure_id,measure_name,category,description,typical_cost_eur_m2,labor_percentage,material_cost_eur_m2,expected_savings_pct,lifespan_years,kfw_eligible,bafa_eligible,kfw_subsidy_rate,bafa_subsidy_rate,installation_time_days,disruption_level,prerequisites,co2_reduction_kg_m2) VALUES ${valuesClauses.join(',')} ON CONFLICT (measure_id) DO NOTHING`, params);
  console.log('  Retrofit measures done.');
}

async function seedEnergyConsumption() {
  console.log('Fetching energy consumption CSV (large)...');
  const csv = await fetchCSV(URLS.energy);
  const data = parseCSV(csv);
  console.log(`  Parsed ${data.length} records`);

  const BATCH = 500;
  for (let i = 0; i < data.length; i += BATCH) {
    const batch = data.slice(i, i + BATCH);
    const valuesClauses = [];
    const params = [];
    let paramIdx = 1;

    for (const r of batch) {
      const placeholders = [];
      const vals = [
        val(r.consumption_id), val(r.building_id), val(r.year, 'int'),
        val(r.month, 'int'), val(r.heating_kwh, 'float'),
        val(r.electricity_kwh, 'float'), val(r.total_cost_eur, 'float'),
        val(r.heating_cost_eur, 'float'), val(r.outdoor_temp_avg_c, 'float'),
        val(r.heating_degree_days, 'float')
      ];
      for (const v of vals) {
        placeholders.push(`$${paramIdx++}`);
        params.push(v);
      }
      valuesClauses.push(`(${placeholders.join(',')})`);
    }

    await sql.query(`INSERT INTO energy_consumption (consumption_id,building_id,year,month,heating_kwh,electricity_kwh,total_cost_eur,heating_cost_eur,outdoor_temp_avg_c,heating_degree_days) VALUES ${valuesClauses.join(',')} ON CONFLICT (consumption_id) DO NOTHING`, params);

    if ((i / BATCH) % 40 === 0) console.log(`  Energy: ${Math.min(i + BATCH, data.length)}/${data.length}`);
  }
  console.log('  Energy consumption done.');
}

async function main() {
  console.log('Starting seed...');
  await seedContractors();
  await seedRetrofitMeasures();
  await seedBuildings();
  await seedFinancialProfiles();
  await seedEnergyConsumption();
  console.log('All seeding complete!');
}

main().catch(err => { console.error('Seed error:', err); process.exit(1); });
