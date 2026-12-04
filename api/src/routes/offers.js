const express = require('express');
const { readData } = require('../storage');
const { sendError, validateBody, saveDocument, nextId, rejectKeyChange } = require('../helpers');

const router = express.Router();

// JSON Schema cannot check that the referenced car and employee exist (XSD did it with key/keyref).
function findMissingReferences(data, offer) {
    const errors = [];
    if (!data.autosalonas.automobiliai.some((a) => a.vin === offer.automobilis)) {
        errors.push({ field: 'automobilis', message: `automobilis su VIN ${offer.automobilis} neegzistuoja` });
    }
    if (!data.autosalonas.darbuotojai.some((d) => d.id === offer.darbuotojas)) {
        errors.push({ field: 'darbuotojas', message: `darbuotojas su ID ${offer.darbuotojas} neegzistuoja` });
    }
    return errors;
}

function checkReferences(res, data, offer) {
    const errors = findMissingReferences(data, offer);
    if (errors.length > 0) {
        sendError(res, 400, 'Pasiūlymas nurodo neegzistuojančius įrašus', { details: errors });
        return false;
    }
    return true;
}

router.get('/', (req, res) => {
    res.json(readData().autosalonas.pasiulymai);
});

router.get('/:id', (req, res) => {
    const offer = readData().autosalonas.pasiulymai.find((p) => p.id === req.params.id);
    if (!offer) return sendError(res, 404, `Pasiūlymas su ID ${req.params.id} nerastas`);
    res.json(offer);
});

router.post('/', (req, res) => {
    if ('id' in req.body) return sendError(res, 400, 'Lauko „id“ nurodyti negalima - jį priskiria serveris');

    const data = readData();
    const offers = data.autosalonas.pasiulymai;
    const offer = { id: nextId(offers, 'P'), ...req.body };
    if (!validateBody(res, 'offer', offer)) return;
    if (!checkReferences(res, data, offer)) return;

    offers.push(offer);
    if (!saveDocument(res, data)) return;
    res.status(201).location(`/api/pasiulymai/${offer.id}`).json(offer);
});

router.put('/:id', (req, res) => {
    const { id } = req.params;
    if (rejectKeyChange(res, req.body, 'id', id)) return;

    const data = readData();
    const offers = data.autosalonas.pasiulymai;
    const index = offers.findIndex((p) => p.id === id);
    if (index === -1) return sendError(res, 404, `Pasiūlymas su ID ${id} nerastas`);

    const offer = { id, ...req.body };
    if (!validateBody(res, 'offer', offer)) return;
    if (!checkReferences(res, data, offer)) return;

    offers[index] = offer;
    if (!saveDocument(res, data)) return;
    res.json(offer);
});

router.delete('/:id', (req, res) => {
    const { id } = req.params;
    const data = readData();
    const offers = data.autosalonas.pasiulymai;
    const index = offers.findIndex((p) => p.id === id);
    if (index === -1) return sendError(res, 404, `Pasiūlymas su ID ${id} nerastas`);

    offers.splice(index, 1);
    if (!saveDocument(res, data)) return;
    res.status(204).end();
});

module.exports = router;
