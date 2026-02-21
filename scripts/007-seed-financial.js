import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);

try {
  const existing = await sql`SELECT COUNT(*)::int as c FROM financial_profiles`;
  const offset = existing[0].c;
  console.log('Already have', offset, 'rows, fetching CSV...');

  const r = await fetch('https://blobs.vusercontent.net/blob/financial_profiles-9NP526b0o2WuOwJ787uL95RBIIzlRW.csv');
  const t = await r.text();
  const lines = t.trim().split('\n').slice(1); // skip header
  console.log('Total CSV rows:', lines.length);

  // Only process next 2000 rows starting from offset
  const chunk = lines.slice(offset, offset + 2000);
  console.log('Processing chunk:', offset, 'to', offset + chunk.length);

  let done = 0;
  for (const line of chunk) {
    const v = line.split(',');
    await sql`INSERT INTO financial_profiles 
      (profile_id, building_id, owner_type, num_properties_owned, annual_rental_income_eur, existing_mortgage_eur, credit_rating, max_loan_capacity_eur, cash_reserves_eur, age_of_owner, avg_tenant_income_eur, avg_rent_eur_m2, rent_control_applies, max_rent_increase_pct, tenant_hardship_risk, vacancy_rate_pct, risk_tolerance)
      VALUES (${v[0]}, ${v[1]}, ${v[2]}, ${parseInt(v[3])}, ${parseFloat(v[4])}, ${parseFloat(v[5])}, ${v[6]}, ${parseFloat(v[7])}, ${parseFloat(v[8])}, ${parseInt(v[9])}, ${parseFloat(v[10])}, ${parseFloat(v[11])}, ${v[12] === 'True'}, ${parseFloat(v[13])}, ${v[14]}, ${parseFloat(v[15])}, ${v[16]?.trim()})
      ON CONFLICT (profile_id) DO NOTHING`;
    done++;
    if (done % 500 === 0) console.log('Inserted', done);
  }
  
  const final = await sql`SELECT COUNT(*)::int as c FROM financial_profiles`;
  console.log('Done! Total rows now:', final[0].c);
} catch (e) {
  console.error('Error:', e.message);
}
