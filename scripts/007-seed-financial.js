import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);
const URL = 'https://blobs.vusercontent.net/blob/financial_profiles-9NP526b0o2WuOwJ787uL95RBIIzlRW.csv';

const resp = await fetch(URL);
const text = await resp.text();
const lines = text.trim().split('\n');
const headers = lines[0].split(',');
console.log('Total rows:', lines.length - 1, 'Headers:', headers.join(', '));

// Skip header, parse all rows
const rows = lines.slice(1).map(line => {
  const vals = line.split(',');
  return {
    profile_id: vals[0],
    building_id: vals[1],
    owner_type: vals[2],
    num_properties_owned: parseInt(vals[3]),
    annual_rental_income_eur: parseFloat(vals[4]),
    existing_mortgage_eur: parseFloat(vals[5]),
    credit_rating: vals[6],
    max_loan_capacity_eur: parseFloat(vals[7]),
    cash_reserves_eur: parseFloat(vals[8]),
    age_of_owner: parseInt(vals[9]),
    avg_tenant_income_eur: parseFloat(vals[10]),
    avg_rent_eur_m2: parseFloat(vals[11]),
    rent_control_applies: vals[12] === 'True',
    max_rent_increase_pct: parseFloat(vals[13]),
    tenant_hardship_risk: vals[14],
    vacancy_rate_pct: parseFloat(vals[15]),
    risk_tolerance: vals[16]?.trim()
  };
});

// Insert one row at a time, skip existing via ON CONFLICT
let inserted = 0;
const CONCURRENCY = 10;

for (let i = 0; i < rows.length; i += CONCURRENCY) {
  const batch = rows.slice(i, i + CONCURRENCY);
  await Promise.all(batch.map(r =>
    sql`INSERT INTO financial_profiles (profile_id,building_id,owner_type,num_properties_owned,annual_rental_income_eur,existing_mortgage_eur,credit_rating,max_loan_capacity_eur,cash_reserves_eur,age_of_owner,avg_tenant_income_eur,avg_rent_eur_m2,rent_control_applies,max_rent_increase_pct,tenant_hardship_risk,vacancy_rate_pct,risk_tolerance)
    VALUES (${r.profile_id},${r.building_id},${r.owner_type},${r.num_properties_owned},${r.annual_rental_income_eur},${r.existing_mortgage_eur},${r.credit_rating},${r.max_loan_capacity_eur},${r.cash_reserves_eur},${r.age_of_owner},${r.avg_tenant_income_eur},${r.avg_rent_eur_m2},${r.rent_control_applies},${r.max_rent_increase_pct},${r.tenant_hardship_risk},${r.vacancy_rate_pct},${r.risk_tolerance})
    ON CONFLICT (profile_id) DO NOTHING`
  ));
  inserted += batch.length;
  if (inserted % 1000 === 0) console.log(`Inserted ${inserted}/${rows.length}`);
}

console.log('Done! Total financial_profiles inserted:', inserted);
