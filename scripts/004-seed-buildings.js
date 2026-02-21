import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

function parseCSV(text) {
  const lines = text.trim().split('\n');
  const headers = lines[0].split(',');
  return lines.slice(1).filter(l => l.trim()).map(line => {
    const vals = [];
    let current = '';
    let inQuotes = false;
    for (const char of line) {
      if (char === '"') { inQuotes = !inQuotes; }
      else if (char === ',' && !inQuotes) { vals.push(current.trim()); current = ''; }
      else { current += char; }
    }
    vals.push(current.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h.trim()] = vals[i] || ''; });
    return obj;
  });
}

function insertBuilding(r) {
  const lat = parseFloat(r.latitude) || 0;
  const lng = parseFloat(r.longitude) || 0;
  const cyear = parseInt(r.construction_year) || 0;
  const units = parseInt(r.num_units) || 0;
  const area = parseFloat(r.total_area_m2) || 0;
  const floors = parseInt(r.num_floors) || 0;
  const hage = parseInt(r.heating_age) || 0;
  const ekwh = parseFloat(r.energy_consumption_kwh_m2) || 0;
  const lreno = r.last_renovation_year ? parseInt(r.last_renovation_year) : null;
  const listed = r.listed_building === 'True' || r.listed_building === 'true';

  return sql`INSERT INTO buildings (building_id,district,postal_code,address,latitude,longitude,construction_year,building_type,num_units,total_area_m2,num_floors,roof_type,facade_material,window_type,heating_system,heating_age,insulation_walls,insulation_roof,insulation_basement,ownership_type,epc_rating,epc_date,energy_consumption_kwh_m2,last_renovation_year,listed_building) VALUES (${r.building_id},${r.district},${r.postal_code},${r.address},${lat},${lng},${cyear},${r.building_type},${units},${area},${floors},${r.roof_type},${r.facade_material},${r.window_type},${r.heating_system},${hage},${r.insulation_walls},${r.insulation_roof},${r.insulation_basement},${r.ownership_type},${r.epc_rating},${r.epc_date},${ekwh},${lreno},${listed}) ON CONFLICT (building_id) DO NOTHING`;
}

async function seedBuildings() {
  console.log('=== Fetching buildings CSV ===');
  const res = await fetch('https://blobs.vusercontent.net/blob/buildings-lAQCKCRShz66yMRr7RAYaOkowKkraj.csv');
  const text = await res.text();
  const rows = parseCSV(text);
  console.log(`Parsed ${rows.length} buildings`);

  // Send 25 concurrent requests at a time
  const CONCURRENCY = 25;
  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    const batch = rows.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(r => insertBuilding(r)));
    if ((i + CONCURRENCY) % 500 < CONCURRENCY) {
      console.log(`Buildings: ${Math.min(i + CONCURRENCY, rows.length)}/${rows.length}`);
    }
  }
  console.log('Buildings seeded!');
}

seedBuildings().catch(e => { console.error('ERROR:', e.message, e.stack); process.exit(1); });
