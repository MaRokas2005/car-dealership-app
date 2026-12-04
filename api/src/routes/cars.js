const express = require('express');
const { readData } = require('../storage');
const { sendError, validateBody, saveDocument, rejectKeyChange } = require('../helpers');

const router = express.Router();

router.get('/', (req, res) => {
    res.json(readData().autosalonas.automobiliai);
});

router.get('/:vin', (req, res) => {
    const car = readData().autosalonas.automobiliai.find((a) => a.vin === req.params.vin);
    if (!car) return sendError(res, 404, `Automobilis su VIN ${req.params.vin} nerastas`);
    res.json(car);
});

router.post('/', (req, res) => {
    if (!validateBody(res, 'car', req.body)) return;

    const data = readData();
    const cars = data.autosalonas.automobiliai;
    if (cars.some((a) => a.vin === req.body.vin)) {
        return sendError(res, 409, `Automobilis su VIN ${req.body.vin} jau egzistuoja`);
    }

    cars.push(req.body);
    if (!saveDocument(res, data)) return;
    res.status(201).location(`/api/automobiliai/${req.body.vin}`).json(req.body);
});

router.put('/:vin', (req, res) => {
    const { vin } = req.params;
    if (rejectKeyChange(res, req.body, 'vin', vin)) return;

    const data = readData();
    const cars = data.autosalonas.automobiliai;
    const index = cars.findIndex((a) => a.vin === vin);
    if (index === -1) return sendError(res, 404, `Automobilis su VIN ${vin} nerastas`);

    const car = { vin, ...req.body };
    if (!validateBody(res, 'car', car)) return;

    cars[index] = car;
    if (!saveDocument(res, data)) return;
    res.json(car);
});

router.delete('/:vin', (req, res) => {
    const { vin } = req.params;
    const data = readData();
    const cars = data.autosalonas.automobiliai;
    const index = cars.findIndex((a) => a.vin === vin);
    if (index === -1) return sendError(res, 404, `Automobilis su VIN ${vin} nerastas`);

    const offers = data.autosalonas.pasiulymai.filter((p) => p.automobilis === vin);
    if (offers.length > 0) {
        return sendError(res, 409, `Automobilio negalima ištrinti, nes jam yra pasiūlymų: ${offers.length}`, { offers });
    }

    cars.splice(index, 1);
    if (!saveDocument(res, data)) return;
    res.status(204).end();
});

module.exports = router;
