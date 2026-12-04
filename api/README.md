# Autosalono REST API (3 laboratorinis darbas)

RESTful API serveris, atliekantis CRUD operacijas su 1 laboratorinio darbo autosalono
duomenimis (JSON). Gaunami duomenys tikrinami pagal 2 laboratorinio darbo JSON Schema.

Technologijos: Node.js, Express 5, Ajv 8 (JSON Schema validatorius) + `ajv-formats`.

## Paleidimas

```powershell
cd api
npm install
npm start        # http://localhost:3000/api
npm run reset    # atkuria pradinius duomenis iš data/seed.json
```

Užklausų pavyzdžiai:

- **Thunder Client** (VS Code): *Collections* → meniu → *Import* → `autosalonas.postman_collection.json`.
  Užklausos suskirstytos į aplankus (Salonas, Automobiliai, Darbuotojai, Pasiūlymai, Antraštės ir formatas),
  laukiamas būsenos kodas nurodytas pavadinime.
- **REST Client** (VS Code) - `requests.http` (tos pačios užklausos viename faile).

Užklausos skirtos vykdyti iš eilės nuo pradinių duomenų (`npm run reset`), nes kai kurios
naudoja anksčiau sukurtus įrašus (pvz., `D04`, `P04`).

## Struktūra

| Failas | Paskirtis |
|---|---|
| `server.js` | Express programa: antraščių tikrinimas, maršrutai, klaidų apdorojimas |
| `src/routes/*.js` | Resursų maršrutai (CRUD): `salon.js`, `cars.js`, `employees.js`, `offers.js` |
| `src/validation.js` | Ajv nustatymai, schemos validatoriai, lietuviški klaidų pranešimai |
| `src/helpers.js` | Bendros funkcijos (klaidos atsakymas, išsaugojimas, ID generavimas) |
| `src/storage.js` | Duomenų failo skaitymas ir rašymas |
| `schemas/autosalonas.schema.json` | 2 lab. JSON Schema (su vienu pakeitimu, žr. žemiau) |
| `data/seed.json` | Pradiniai duomenys |
| `data/autosalonas.json` | Darbiniai duomenys (sukuriami automatiškai, į git neįtraukiami) |

## Endpointai

| Metodas | Kelias | Aprašymas | Sėkmės kodas |
|---|---|---|---|
| GET | `/api/salonas` | Salono pavadinimas ir adresas | 200 |
| PUT | `/api/salonas` | Atnaujinti pavadinimą ir adresą | 200 |
| GET | `/api/automobiliai` | Visi automobiliai | 200 |
| GET | `/api/automobiliai/:vin` | Vienas automobilis | 200 |
| POST | `/api/automobiliai` | Naujas automobilis (VIN nurodo klientas) | 201 |
| PUT | `/api/automobiliai/:vin` | Atnaujinti automobilį | 200 |
| DELETE | `/api/automobiliai/:vin` | Ištrinti automobilį | 204 |
| GET | `/api/darbuotojai` | Visi darbuotojai | 200 |
| GET | `/api/darbuotojai/:id` | Vienas darbuotojas | 200 |
| POST | `/api/darbuotojai` | Naujas darbuotojas (ID priskiria serveris) | 201 |
| PUT | `/api/darbuotojai/:id` | Atnaujinti darbuotoją | 200 |
| DELETE | `/api/darbuotojai/:id` | Ištrinti darbuotoją | 204 |
| GET | `/api/pasiulymai` | Visi pasiūlymai | 200 |
| GET | `/api/pasiulymai/:id` | Vienas pasiūlymas | 200 |
| POST | `/api/pasiulymai` | Naujas pasiūlymas (ID priskiria serveris) | 201 |
| PUT | `/api/pasiulymai/:id` | Atnaujinti pasiūlymą | 200 |
| DELETE | `/api/pasiulymai/:id` | Ištrinti pasiūlymą | 204 |

POST atsakyme grąžinamas sukurtas objektas ir `Location` antraštė su jo adresu.
PUT pakeičia visą objektą, todėl kūne turi būti visi privalomi laukai.

## Klaidų kodai

Visos klaidos grąžinamos JSON formatu: `{ "error": "...", "details": [{ "field": "...", "message": "..." }] }`.

| Kodas | Kada |
|---|---|
| 400 Bad Request | Duomenys neatitinka schemos; sugadintas JSON; kūnas ne objektas; bandoma keisti VIN/ID; nurodomas serverio priskiriamas ID; pasiūlymas nurodo neegzistuojantį automobilį ar darbuotoją |
| 404 Not Found | Įrašas arba maršrutas nerastas |
| 406 Not Acceptable | `Accept` antraštė nepriima `application/json` |
| 409 Conflict | Toks VIN jau yra; trinamas automobilis/darbuotojas turi pasiūlymų (jų sąrašas grąžinamas lauke `offers`); pakeitimas pažeistų visą dokumentą (pvz., trinamas paskutinis automobilis ar darbuotojas - schemoje `minItems: 1`) |
| 415 Unsupported Media Type | POST/PUT be `Content-Type: application/json` |
| 500 Internal Server Error | Netikėta serverio klaida |

## Validacija

1. **Gauto objekto validacija.** POST ir PUT kūnas tikrinamas pagal atitinkamą schemos dalį:
   `#/definitions/automobilis`, `#/definitions/darbuotojas`, `#/definitions/pasiulymas`, o salonui -
   pagal `pavadinimas` ir `#/definitions/adresas`. Ajv paleidžiamas su `allErrors: true`, todėl
   grąžinamos visos klaidos iš karto.
2. **Lietuviški pranešimai.** Ajv pranešimai yra angliški, o `ajv-i18n` lietuvių kalbos neturi,
   todėl `src/validation.js` funkcija `translate` verčia kiekvieną klaidos tipą (`required`,
   `pattern`, `enum`, `minimum` ir t.t.) į lietuvišką tekstą, o `fieldPath` nurodo lauką
   (pvz., `komplektacija.iranga[0]`).
   Schemos `anyOf`/`oneOf` taisyklėms (naujo automobilio rida ≤ 100; variklis turi arba `turis`, arba
   `baterijos_talpa`) Ajv grąžina klaidas iš kiekvieno varianto, kurios tarpusavyje prieštarauja.
   Todėl jos pakeičiamos vienu taisyklės pranešimu (`formatErrors`).
3. **Nuorodų tikrinimas.** JSON Schema negali patikrinti, ar pasiūlyme nurodytas automobilis ir
   darbuotojas egzistuoja (XSD tam turi `key`/`keyref`), todėl tai tikrina serveris.
4. **Viso dokumento validacija.** Prieš įrašant į failą, visas dokumentas dar kartą tikrinamas pagal
   šakninę schemą. Jei pakeitimas jį pažeistų, grąžinamas `409` ir failas nekeičiamas.
5. **Pradinių duomenų patikra.** Paleidžiant serverį visas `data/autosalonas.json` tikrinamas pagal
   schemą. Jei jis neteisingas, serveris nepasileidžia ir išveda klaidas. `npm run reset` taip pat
   pirmiausia patikrina `data/seed.json` ir tik tada jį nukopijuoja.

## Sprendimai

- **Identifikatoriai.** Automobilio raktas - VIN (realus, kliento nurodomas). Darbuotojų (`D04`, …) ir
  pasiūlymų (`P04`, …) ID priskiria serveris (didžiausias esamas + 1). PUT metu raktas nekeičiamas.
  Darbuotojų ID schemoje apribotas iki `D99` (`^D[0-9]{2}$`), todėl daugiau darbuotojų sukurti negalima.
- **Schemos pakeitimas.** 2 lab. schemoje pasiūlymas neturėjo identifikatoriaus, o
  `additionalProperties: false` neleido jo pridėti. Kad pasiūlymą būtų galima adresuoti
  `/api/pasiulymai/P01`, pridėtas neprivalomas laukas
  `"id": { "type": "string", "pattern": "^P[0-9]{2,}$" }`. Kitos schemos dalys nepakeistos.
- **Trynimas.** Automobilio ar darbuotojo, turinčio pasiūlymų, ištrinti negalima - grąžinamas `409`
  su susijusių pasiūlymų sąrašu. Pirmiausia reikia ištrinti tuos pasiūlymus.
- **Kalba.** Kodas (kintamieji, funkcijos, failai, atsakymų raktai `error`/`details`) - angliškai.
  Lietuviškai - tik schemos laukai (iš 1-2 lab.), API keliai ir pranešimų tekstai.
- **Formatas.** Palaikomas tik JSON (`application/json`), tai tikrinama per `Content-Type` ir `Accept`.
