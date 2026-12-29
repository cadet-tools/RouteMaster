# RouteLab stāvoklis un nodošana

Atjaunots 2026-12-29. Zars `claude/project-thread-vvah3j`. Uzdevums: RouteLab pamatfunkcionalitāte (posmi L1–L7). Bez īpašnieka apstiprinājuma neapvieno ar `main` un nepublicē.

## 1. Fiksētā bāze

| Kas | Vērtība |
|---|---|
| RouteMaster | `f0aa9684ab0d35deabcc22a2384ee2920ae025b0` (zars `claude/project-thread-8yfqub`, PR 97) |
| virtual-compass-v2 | `bfd2672f4a63523c47553495f25a0c0d4459ef94` (PR 48) |
| Dzinējs | 0.32.0, SHA-256 kā `engine.lock.json`; no avota pārbūvēts un sakrīt |
| Tāfeles pakotne | kā `demo.lock.json`; pārbūvēta un sakrīt |

PR 97 paliek atsevišķi apstiprināms: RouteLab ir atsevišķs zars virs tā. Atgriešanās punkts ir bāzes commit; ja RouteLab nevajag, šo zaru vienkārši neapvieno.

## 2. Inventarizācija

| Esošais | Kā to lieto RouteLab |
|---|---|
| `apps/learning-content/exercises.js` (8 ģeneratori, `lab.exercise`) | bez kopijas; pievienoti tikai neobligāti parametri, noklusējuma uzdevumi nemainās |
| `topics.js`, `pictures.js`, `terrain.js` (teorija, demonstrācijas, izdomātā karte) | bez izmaiņām saturā |
| `trainer.js` | attēli uzdevumiem; pati norise RouteLab ir sava, jo šis glabā tikai labāko un pēdējo punktu skaitu |
| `apps/learning-content/main.js` | tikai RouteDemo un kopīgajai mācību lapai |
| `apps/route-tools/kit.js`, `calculators.js`, `calc.js` | instrumenti kartē ar `demo: false` un kalkulatori |
| `apps/route-tools/surfaces.js` | izdomātā lapa un Studio kartes tikai lasīšanai |
| `apps/family/module-shell.*`, `module-sw.js`, zīmes `brand-assets/routelab` | apvalks, bezsaiste, instalēšana |
| Iesnieguma šifrēšana `baseline/routecheck/js/core/crypto.js` | būve paņem fragmentus, tāpat kā `intake.js` |
| V2 prototips `student-learn-detailed`, PRODUCT-BLUEPRINT | tikai izkārtojuma ideja: karte un viens uzdevuma panelis |
| V1, `virtual-compass-private`, Mozello | nekas nav pārņemts |

Tikai demonstrācijai paliek: tāfele, kamera un projektora režīms, nolasījumi (`demo: true`), «Piemēri» ar atklājamu atbildi.
