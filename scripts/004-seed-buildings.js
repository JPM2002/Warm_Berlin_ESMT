import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

function parseCSV(text) {
  const lines = text.trim().split('\n');
  const headers = lines[0].split(',');
  return lines.slice(1).map(line => {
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

async function seedBuildings() {
  console.log('=== Fetching buildings CSV ===');
  const res = await fetch('https://blobs.vusercontent.net/blob/buildings-lAQCKCRShz66yMRr7RAYaOkowKkraj.csv');
  const text = await res.text();
  const rows = parseCSV(text);
  console.log(`Parsed ${rows.length} buildings`);

  const BATCH = 200;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const valuesClauses = [];
    const params = [];
    batch.forEach((r, idx) => {
      const offset = idx * 25;
      valuesClauses.push(`(${Array.from({length: 25}, (_, j) => `$${offset + j + 1}`).join(',')})`);
      params.push(
        r.building_id, r.district, r.postal_code, r.address,
        parseFloat(r.latitude), parseFloat(r.longitude),
        parseInt(r.construction_year), r.building_type,
        parseInt(r.num_units), parseFloat(r.total_area_m2),
        parseInt(r.num_floors), r.roof_type, r.facade_material,
        r.window_type, r.heating_system, parseInt(r.heating_age),
        r.insulation_walls, r.insulation_roof, r.insulation_basement,
        r.ownership_type, r.epc_rating, r.epc_date,
        parseFloat(r.energy_consumption_kwh_m2),
        r.last_renovation_year ? parseInt(r.last_renovation_year) : null,
        r.listed_building === 'True' || r.listed_building === 'true'
      );
    });
    await sql.query(
      `INSERT INTO buildings (building_id,district,postal_code,address,latitude,longitude,construction_year,building_type,num_units,total_area_m2,num_floors,roof_type,facade_material,window_type,heating_system,heating_age,insulation_walls,insulation_roof,insulation_basement,ownership_type,epc_rating,epc_date,energy_consumption_kwh_m2,last_renovation_year,listed_building) VALUES ${valuesClauses.join(',')} ON CONFLICT (building_id) DO NOTHING`,
      params
    );
    console.log(`Buildings batch ${Math.floor(i/BATCH)+1}/${Math.ceil(rows.length/BATCH)} done`);
  }
  console.log('Buildings seeded!');
}

seedBuildings().catch(e => { console.error(e); process.exit(1); });
