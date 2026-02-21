import { readdirSync, existsSync } from 'fs';

console.log('CWD:', process.cwd());
console.log('/home/user contents:', readdirSync('/home/user'));

const paths = [
  '/vercel/share/v0-project/scripts/data',
  '/home/user/scripts/data',
  './scripts/data',
  '/vercel/share/v0-project/scripts',
];

for (const p of paths) {
  console.log(`\n${p} exists:`, existsSync(p));
  if (existsSync(p)) {
    try { console.log('  contents:', readdirSync(p)); } catch(e) { console.log('  error:', e.message); }
  }
}
