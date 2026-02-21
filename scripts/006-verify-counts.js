import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);

const b = await sql`SELECT COUNT(*)::int as count FROM buildings`;
console.log('buildings:', b[0].count, 'rows');
const e = await sql`SELECT COUNT(*)::int as count FROM energy_consumption`;
console.log('energy_consumption:', e[0].count, 'rows');
const f = await sql`SELECT COUNT(*)::int as count FROM financial_profiles`;
console.log('financial_profiles:', f[0].count, 'rows');
const c = await sql`SELECT COUNT(*)::int as count FROM contractors`;
console.log('contractors:', c[0].count, 'rows');
const r = await sql`SELECT COUNT(*)::int as count FROM retrofit_measures`;
console.log('retrofit_measures:', r[0].count, 'rows');
