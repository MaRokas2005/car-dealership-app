const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'autosalonas.json');
const SEED_FILE = path.join(__dirname, '..', 'data', 'seed.json');

function resetData() {
    fs.copyFileSync(SEED_FILE, DATA_FILE);
}

function readData() {
    if (!fs.existsSync(DATA_FILE)) {
        resetData();
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

function writeData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

module.exports = { readData, writeData, resetData };
