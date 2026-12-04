// Merges data/raw/page-*.json into public/data/restaurants.json.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { mergePages } from './lib/parse.mjs';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const files = readdirSync('data/raw').filter((f) => /^page-\d+\.json$/.test(f)).sort();
if (files.length === 0) {
  console.error('No data/raw/page-*.json files. Run scripts/extract-listing.js first.');
  process.exit(1);
}

const { restaurants, warnings } = mergePages(
  files.map((f) => read(`data/raw/${f}`)),
  read('data/overrides.json'),
  read('data/expected-counts.json'),
);
writeFileSync('public/data/restaurants.json', JSON.stringify(restaurants, null, 2) + '\n');

const counts = Object.groupBy(restaurants, (r) => r.category);
console.log(`Total: ${restaurants.length} restaurants from ${files.length} pages`);
for (const [cat, list] of Object.entries(counts)) console.log(`  ${cat}: ${list.length}`);
for (const w of warnings) console.warn(`WARNING ${w}`);
