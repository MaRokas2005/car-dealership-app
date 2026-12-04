const express = require('express');
const { sendError } = require('./src/helpers');
const { validate } = require('./src/validation');
const { readData } = require('./src/storage');

const startupErrors = validate('document', readData());
if (startupErrors) {
    console.error('Duomenų failas data/autosalonas.json neatitinka schemos:');
    startupErrors.forEach((e) => console.error(`  ${e.field}: ${e.message}`));
    console.error('Pataisykite failą arba paleiskite "npm run reset".');
    process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use('/api', (req, res, next) => {
    if (!req.accepts('application/json')) {
        return sendError(res, 406, 'Serveris grąžina tik application/json (patikrinkite Accept antraštę)');
    }
    if (['POST', 'PUT'].includes(req.method) && req.is('application/json') === false) {
        return sendError(res, 415, 'Užklausos kūnas turi būti application/json (patikrinkite Content-Type antraštę)');
    }
    next();
});

app.use(express.json());

app.use('/api', (req, res, next) => {
    if (['POST', 'PUT'].includes(req.method)) {
        const body = req.body;
        if (typeof body !== 'object' || body === null || Array.isArray(body)) {
            return sendError(res, 400, 'Užklausos kūnas turi būti JSON objektas');
        }
    }
    next();
});

app.get('/api', (req, res) => {
    res.json({
        name: 'Autosalono REST API',
        resources: ['/api/salonas', '/api/automobiliai', '/api/darbuotojai', '/api/pasiulymai']
    });
});

app.use('/api/salonas', require('./src/routes/salon'));
app.use('/api/automobiliai', require('./src/routes/cars'));
app.use('/api/darbuotojai', require('./src/routes/employees'));
app.use('/api/pasiulymai', require('./src/routes/offers'));

app.use((req, res) => {
    sendError(res, 404, `Maršrutas ${req.method} ${req.path} nerastas`);
});

app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return sendError(res, 400, 'Neteisingas JSON formatas');
    }
    console.error(err);
    sendError(res, 500, 'Vidinė serverio klaida');
});

app.listen(PORT, () => {
    console.log(`Serveris veikia: http://localhost:${PORT}/api`);
});
