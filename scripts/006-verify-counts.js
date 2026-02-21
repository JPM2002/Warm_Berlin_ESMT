import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);

const tables = ['buildings', 'energy_consumption', 'financial_profiles', 'contractors', 'retrofit_measures'];
for (const t of tables) {
  const result = await sql`SELECT COUNT(*)::int as count FROM ${sql(t)}`;
  console.log(`${t}: ${result[0].count} rows`);
}
