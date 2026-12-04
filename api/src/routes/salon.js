import express from 'express';
import { readData } from '../storage.js';
import { validateBody, saveDocument } from '../helpers.js';

const router = express.Router();

router.get('/', (req, res) => {
    const { pavadinimas, adresas } = readData().autosalonas;
    res.json({ pavadinimas, adresas });
});

router.put('/', (req, res) => {
    if (!validateBody(res, 'salon', req.body)) return;

    const data = readData();
    data.autosalonas.pavadinimas = req.body.pavadinimas;
    data.autosalonas.adresas = req.body.adresas;
    if (!saveDocument(res, data)) return;
    res.json(req.body);
});

export default router;
