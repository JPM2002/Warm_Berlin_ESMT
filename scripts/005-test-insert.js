import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function main() {
  try {
    console.log('Testing connection...');
    const result = await sql`SELECT COUNT(*) as cnt FROM contractors`;
    console.log('Contractors count:', result[0].cnt);

    console.log('Fetching buildings CSV...');
    const res = await fetch('https://blobs.vusercontent.net/blob/buildings-lAQCKCRShz66yMRr7RAYaOkowKkraj.csv');
    const text = await res.text();
    const lines = text.trim().split('\n');
    console.log('Total CSV lines:', lines.length);
    console.log('Header:', lines[0].substring(0, 200));
    console.log('First row:', lines[1].substring(0, 200));
    
    // Parse just the first row
    const headers = lines[0].split(',').map(h => h.trim());
    console.log('Columns:', headers.length, headers.join(' | '));
    
    // Try inserting just one row
    const vals = [];
    let current = '';
    let inQuotes = false;
    for (const char of lines[1]) {
      if (char === '"') { inQuotes = !inQuotes; }
      else if (char === ',' && !inQuotes) { vals.push(current.trim()); current = ''; }
      else { current += char; }
    }
    vals.push(current.trim());
    console.log('Parsed values count:', vals.length);
    console.log('Values:', vals.slice(0, 5).join(' | '));

    const r = {};
    headers.forEach((h, i) => { r[h] = vals[i] || ''; });
    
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
    
    console.log('Inserting test building:', r.building_id, r.district);
    
    await sql`INSERT INTO buildings (building_id,district,postal_code,address,latitude,longitude,construction_year,building_type,num_units,total_area_m2,num_floors,roof_type,facade_material,window_type,heating_system,heating_age,insulation_walls,insulation_roof,insulation_basement,ownership_type,epc_rating,epc_date,energy_consumption_kwh_m2,last_renovation_year,listed_building) VALUES (${r.building_id},${r.district},${r.postal_code},${r.address},${lat},${lng},${cyear},${r.building_type},${units},${area},${floors},${r.roof_type},${r.facade_material},${r.window_type},${r.heating_system},${hage},${r.insulation_walls},${r.insulation_roof},${r.insulation_basement},${r.ownership_type},${r.epc_rating},${r.epc_date},${ekwh},${lreno},${listed}) ON CONFLICT (building_id) DO NOTHING`;
    
    console.log('Test insert SUCCESS!');
    const count = await sql`SELECT COUNT(*) as cnt FROM buildings`;
    console.log('Buildings count:', count[0].cnt);
  } catch(e) {
    console.error('ERROR:', e.message);
    console.error('STACK:', e.stack);
  }
}

main();
