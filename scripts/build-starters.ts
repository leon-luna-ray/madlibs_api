import { writeFileSync } from 'node:fs';
import starters from '../stories/starters.json' with { type: 'json' };
import { startersSql } from './starters-sql.ts';

writeFileSync('migrations/0002_starters.sql', startersSql(starters));
console.log(`Wrote ${starters.length} starter stories`);
