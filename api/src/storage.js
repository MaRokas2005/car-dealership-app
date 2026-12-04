const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'autosalonas.json');
const SEED_FILE = path.join(__dirname, '..', 'data', 'seed.json');

function resetData() {
    fs.copyFileSync(SEED_FILE, DATA_FILE);
}

module.exports = { resetData };
