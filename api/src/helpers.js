const { validate } = require('./validation');
const { writeData } = require('./storage');

function sendError(res, status, message, extra = {}) {
    return res.status(status).json({ error: message, ...extra });
}

function validateBody(res, schemaName, body) {
    const errors = validate(schemaName, body);
    if (errors) {
        sendError(res, 400, 'Duomenys neatitinka schemos', { details: errors });
        return false;
    }
    return true;
}

// Writes only if the whole document still matches the schema after the change.
function saveDocument(res, data) {
    const errors = validate('document', data);
    if (errors) {
        sendError(res, 409, 'Pakeitimas pažeistų autosalono schemą', { details: errors });
        return false;
    }
    writeData(data);
    return true;
}

function nextId(items, prefix) {
    const max = items.reduce((m, item) => Math.max(m, Number(item.id.slice(prefix.length)) || 0), 0);
    return prefix + String(max + 1).padStart(2, '0');
}

function rejectKeyChange(res, body, keyField, keyValue) {
    if (keyField in body && body[keyField] !== keyValue) {
        sendError(res, 400, `Lauko „${keyField}“ keisti negalima: kūne ${body[keyField]}, adrese ${keyValue}`);
        return true;
    }
    return false;
}

module.exports = { sendError, validateBody, saveDocument, nextId, rejectKeyChange };
