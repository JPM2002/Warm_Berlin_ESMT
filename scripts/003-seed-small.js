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

async function main() {
  console.log('=== Seeding contractors ===');
  const contractorsCsv = await fetchCSV('https://blobs.vusercontent.net/blob/contractors-J065C0ZAmvLRhwmyDrYmkcw2DxfuLt.csv');
  const contractors = parseCSV(contractorsCsv);
  console.log(`Parsed ${contractors.length} contractors`);

  for (const r of contractors) {
    await sql`INSERT INTO contractors (contractor_id,company_name,specialization,district_served,years_in_business,num_employees,avg_rating,num_reviews,avg_project_cost_eur,capacity_projects_year,current_backlog_months,kfw_certified,bafa_certified,insurance_amount_eur,warranty_years,price_level,reliability_score,quality_score,communication_score)
    VALUES (${val(r.contractor_id)},${val(r.company_name)},${val(r.specialization)},${val(r.district_served)},${val(r.years_in_business,'int')},${val(r.num_employees,'int')},${val(r.avg_rating,'float')},${val(r.num_reviews,'int')},${val(r.avg_project_cost_eur,'float')},${val(r.capacity_projects_year,'int')},${val(r.current_backlog_months,'float')},${val(r.kfw_certified,'bool')},${val(r.bafa_certified,'bool')},${val(r.insurance_amount_eur,'float')},${val(r.warranty_years,'int')},${val(r.price_level)},${val(r.reliability_score,'float')},${val(r.quality_score,'float')},${val(r.communication_score,'float')})
    ON CONFLICT (contractor_id) DO NOTHING`;
  }
  console.log('Contractors done!');

  console.log('=== Seeding retrofit measures ===');
  const retrofitCsv = await fetchCSV('https://blobs.vusercontent.net/blob/retrofit_measures-STL266CPJaCCiFCIE73smVklmHhVCb.csv');
  const retrofits = parseCSV(retrofitCsv);
  console.log(`Parsed ${retrofits.length} measures`);

  for (const r of retrofits) {
    await sql`INSERT INTO retrofit_measures (measure_id,measure_name,category,description,typical_cost_eur_m2,labor_percentage,material_cost_eur_m2,expected_savings_pct,lifespan_years,kfw_eligible,bafa_eligible,kfw_subsidy_rate,bafa_subsidy_rate,installation_time_days,disruption_level,prerequisites,co2_reduction_kg_m2)
    VALUES (${val(r.measure_id)},${val(r.measure_name)},${val(r.category)},${val(r.description)},${val(r.typical_cost_eur_m2,'float')},${val(r.labor_percentage,'float')},${val(r.material_cost_eur_m2,'float')},${val(r.expected_savings_pct,'float')},${val(r.lifespan_years,'int')},${val(r.kfw_eligible,'bool')},${val(r.bafa_eligible,'bool')},${val(r.kfw_subsidy_rate,'float')},${val(r.bafa_subsidy_rate,'float')},${val(r.installation_time_days,'int')},${val(r.disruption_level)},${val(r.prerequisites)},${val(r.co2_reduction_kg_m2,'float')})
    ON CONFLICT (measure_id) DO NOTHING`;
  }
  console.log('Retrofit measures done!');

  console.log('All small tables seeded!');
}

main().catch(err => { console.error('Error:', err); process.exit(1); });
