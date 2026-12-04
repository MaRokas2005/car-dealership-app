import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import draft06MetaSchema from 'ajv/dist/refs/json-schema-draft-06.json' with { type: 'json' };
import schema from '../schemas/autosalonas.schema.json' with { type: 'json' };

const ajv = new Ajv({ allErrors: true, strictTypes: false });
ajv.addMetaSchema(draft06MetaSchema);
addFormats(ajv);
ajv.addSchema(schema);

const ref = (pointer) => `${schema.$id}#${pointer}`;

const validators = {
    car: ajv.getSchema(ref('/definitions/automobilis')),
    employee: ajv.getSchema(ref('/definitions/darbuotojas')),
    offer: ajv.getSchema(ref('/definitions/pasiulymas')),
    salon: ajv.compile({
        type: 'object',
        required: ['pavadinimas', 'adresas'],
        additionalProperties: false,
        properties: {
            pavadinimas: { $ref: ref('/definitions/autosalonas/properties/pavadinimas') },
            adresas: { $ref: ref('/definitions/adresas') }
        }
    }),
    document: ajv.getSchema(schema.$id)
};

const TYPE_NAMES = {
    string: 'tekstas',
    number: 'skaičius',
    integer: 'sveikasis skaičius',
    boolean: 'loginė reikšmė (true/false)',
    object: 'objektas',
    array: 'masyvas',
    null: 'null'
};

// ajv-i18n has no Lithuanian locale, so messages are translated here.
function translate(error) {
    const p = error.params;
    switch (error.keyword) {
        case 'required': return 'privalomas laukas';
        case 'additionalProperties': return 'neleistinas laukas';
        case 'type': return `turi būti ${TYPE_NAMES[p.type] || p.type}`;
        case 'enum': return `leistinos reikšmės: ${p.allowedValues.join(', ')}`;
        case 'const': return `turi būti ${p.allowedValue}`;
        case 'pattern': return `neatitinka formato ${p.pattern}`;
        case 'format': return `neteisingas formatas (${p.format})`;
        case 'minimum': return `turi būti ne mažiau nei ${p.limit}`;
        case 'maximum': return `turi būti ne daugiau nei ${p.limit}`;
        case 'exclusiveMinimum': return `turi būti daugiau nei ${p.limit}`;
        case 'exclusiveMaximum': return `turi būti mažiau nei ${p.limit}`;
        case 'minLength': return p.limit === 1 ? 'negali būti tuščias' : `turi būti bent ${p.limit} simbolių`;
        case 'maxLength': return `turi būti ne daugiau nei ${p.limit} simbolių`;
        case 'minItems': return `elementų skaičius turi būti ne mažesnis nei ${p.limit}`;
        case 'maxItems': return `elementų skaičius turi būti ne didesnis nei ${p.limit}`;
        case 'uniqueItems': return `elementai kartojasi (${p.j + 1} ir ${p.i + 1})`;
        case 'oneOf': return 'turi atitikti lygiai vieną leistiną variantą';
        case 'anyOf': return 'neatitinka nė vieno leistino varianto';
        case 'not': return 'neatitinka draudžiamo varianto';
        default: return error.message;
    }
}

// "/komplektacija/iranga/0" -> "komplektacija.iranga[0]"
function formatPath(pointer) {
    const result = pointer.split('/').slice(1).reduce((acc, part) => (
        /^\d+$/.test(part) ? `${acc}[${part}]` : (acc ? `${acc}.${part}` : part)
    ), '');
    return result || '(visas objektas)';
}

function fieldPath(error) {
    let pointer = error.instancePath;
    if (error.keyword === 'required') pointer += `/${error.params.missingProperty}`;
    if (error.keyword === 'additionalProperties') pointer += `/${error.params.additionalProperty}`;
    return formatPath(pointer);
}

// Ajv reports errors from every anyOf/oneOf branch, which gives contradicting messages
// (e.g. "busena: naudotas" and "busena: naujas"). Branch errors are replaced by one rule message.
const COMPOSITE_RULES = [
    {
        schemaPath: /(^#|\/automobilis)\/anyOf$/,
        baseFields: ['busena', 'rida'],
        field: 'rida',
        message: 'naujo automobilio rida turi būti ne didesnė nei 100'
    },
    {
        schemaPath: /\/variklis\/oneOf$/,
        baseFields: ['kuras', 'turis', 'baterijos_talpa'],
        message: 'benzino, dyzelino ir hibrido varikliui nurodomas tik „turis“, elektriniam - tik „baterijos_talpa“'
    }
];

const isBranchError = (error) => /\/(anyOf|oneOf)\/\d+\//.test(error.schemaPath);

function formatErrors(errors) {
    const kept = errors.filter((error) => !isBranchError(error));
    const result = [];

    for (const error of kept) {
        const rule = ['anyOf', 'oneOf'].includes(error.keyword)
            && COMPOSITE_RULES.find((r) => r.schemaPath.test(error.schemaPath));

        if (!rule) {
            result.push({ field: fieldPath(error), message: translate(error) });
            continue;
        }

        // If a field used by the rule is already invalid on its own, that error is enough.
        const baseFieldInvalid = kept.some((other) => rule.baseFields.some((f) =>
            fieldPath(other) === formatPath(`${error.instancePath}/${f}`)));
        if (!baseFieldInvalid) {
            const pointer = rule.field ? `${error.instancePath}/${rule.field}` : error.instancePath;
            result.push({ field: formatPath(pointer), message: rule.message });
        }
    }

    return result.filter((e, i) => result.findIndex((o) => o.field === e.field && o.message === e.message) === i);
}

function validate(name, data) {
    const validator = validators[name];
    if (validator(data)) return null;
    return formatErrors(validator.errors);
}

export { validate };
