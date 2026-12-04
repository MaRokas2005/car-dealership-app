const express = require('express');
const { readData } = require('../storage');
const { sendError, validateBody, saveDocument, nextId, rejectKeyChange } = require('../helpers');

const router = express.Router();

router.get('/', (req, res) => {
    res.json(readData().autosalonas.darbuotojai);
});

router.get('/:id', (req, res) => {
    const employee = readData().autosalonas.darbuotojai.find((d) => d.id === req.params.id);
    if (!employee) return sendError(res, 404, `Darbuotojas su ID ${req.params.id} nerastas`);
    res.json(employee);
});

router.post('/', (req, res) => {
    if ('id' in req.body) return sendError(res, 400, 'Lauko „id“ nurodyti negalima - jį priskiria serveris');

    const data = readData();
    const employees = data.autosalonas.darbuotojai;
    const id = nextId(employees, 'D');
    if (!/^D[0-9]{2}$/.test(id)) {
        return sendError(res, 409, 'Pasiektas didžiausias darbuotojų skaičius (D99)');
    }

    const employee = { id, ...req.body };
    if (!validateBody(res, 'employee', employee)) return;

    employees.push(employee);
    if (!saveDocument(res, data)) return;
    res.status(201).location(`/api/darbuotojai/${id}`).json(employee);
});

router.put('/:id', (req, res) => {
    const { id } = req.params;
    if (rejectKeyChange(res, req.body, 'id', id)) return;

    const data = readData();
    const employees = data.autosalonas.darbuotojai;
    const index = employees.findIndex((d) => d.id === id);
    if (index === -1) return sendError(res, 404, `Darbuotojas su ID ${id} nerastas`);

    const employee = { id, ...req.body };
    if (!validateBody(res, 'employee', employee)) return;

    employees[index] = employee;
    if (!saveDocument(res, data)) return;
    res.json(employee);
});

router.delete('/:id', (req, res) => {
    const { id } = req.params;
    const data = readData();
    const employees = data.autosalonas.darbuotojai;
    const index = employees.findIndex((d) => d.id === id);
    if (index === -1) return sendError(res, 404, `Darbuotojas su ID ${id} nerastas`);

    const offers = data.autosalonas.pasiulymai.filter((p) => p.darbuotojas === id);
    if (offers.length > 0) {
        return sendError(res, 409, `Darbuotojo negalima ištrinti, nes jis turi pasiūlymų: ${offers.length}`, { offers });
    }

    employees.splice(index, 1);
    if (!saveDocument(res, data)) return;
    res.status(204).end();
});

module.exports = router;
