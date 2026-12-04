import fs from 'fs';
import path from 'path';
import { validate } from '../src/validation.js';
import { resetData } from '../src/storage.js';

const seed = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'data', 'seed.json'), 'utf-8'));
const errors = validate('document', seed);
if (errors) {
    console.error('data/seed.json neatitinka schemos:');
    errors.forEach((e) => console.error(`  ${e.field}: ${e.message}`));
    process.exit(1);
}

resetData();
console.log('Duomenys atkurti iš data/seed.json');
