const fs = require('fs');
const path = require('path');
const { validate } = require('../src/validation');
const { resetData } = require('../src/storage');

const seed = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'seed.json'), 'utf-8'));
const errors = validate('document', seed);
if (errors) {
    console.error('data/seed.json neatitinka schemos:');
    errors.forEach((e) => console.error(`  ${e.field}: ${e.message}`));
    process.exit(1);
}

resetData();
console.log('Duomenys atkurti iš data/seed.json');
