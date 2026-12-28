# RouteTools un RouteDemo: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Ar to un [AGENTS.md](../AGENTS.md) pietiek, lai turpinātu bez vecajām sarunām.

**Atjaunots:** 2026-12-28. **Posms:** T1 un T2 pabeigti; D1 tāfeles paka uzbūvēta un pārbaudīta privātajā zarā; tagad `apps/demo`.

## 1. Kur ir darbs

| Repozitorijs | Zars | Bāze | Kas tur ir |
|---|---|---|---|
| `RouteMaster` (publisks) | `claude/project-thread-8yfqub` | `a939561` (Studio testa zars `claude/project-thread-yow1nj`, 5.19.503) | Jaunrakstīts kods, integrācija, dokumentācija |
| `virtual-compass-v2` (privāts) | `claude/project-thread-8yfqub` | `b1b03a6` (dzinēja zars `claude/project-thread-j83w82`) | RouteDemo tāfeles paka no V2 koda |

**Saderīgā fiksētā versija:** RouteMaster `a939561` ar dzinēju **0.32.0** no `b1b03a6`; SHA-256 ir `engine.lock.json` un sakrīt ar būvi no šī commit (pārbaudīts 2026-12-28).

Citi zari, kurus šis darbs nemaina: `main` (`d1198dd`, 5.18.0), Studio `yow1nj`, RouteGo `claude/project-thread-ul0i95` (`9dc528c`, PR 94).

## 2. Robežas

- Raksta tikai abos zaros augstāk. `main`, Studio un RouteGo zarus neaiztiek, neapvieno un neizmanto force push.
- Neko neizvieto: ne publisko vidi, ne Studio, RouteGo vai V2 testa vidi. Jaunai videi vai darbplūsmai vajag īpašnieka atļauju.
- Privātais V2 un dzinēja kods, to būves un avota kartes publiskajā repozitorijā nenonāk.

## 3. Paveiktais

| Posms | Stāvoklis | Kur |
|---|---|---|
| T1, T2 RouteTools | Izstrādāts, automātiski pārbaudīts ar īsto dzinēju; praktiski nav pārbaudīts | `apps/route-tools`, `apps/family/module-shell.*`, `apps/learning-content/terrain.js`, `tests/route-tools.cjs`; commit `2dd35c2` |
| D1 tāfeles paka | Izstrādāta, automātiski pārbaudīta; lapa ap to vēl jāveido | privātajā repozitorijā `v2/route/`, `v2/scripts/build-route-demo.mjs`, `tests/behaviour/route.browser.js`; commit `1fe7d11` |

Pati V2 pēc izmaiņām kopīgajos failos strādā kā iepriekš: tās pārlūka testi ir zaļi (164 no 164 palaistajiem; `web` un `pdf-detail` skatīt nākamajā solī).

## 4. Kopīgās dokumentācijas atjauninājums (PR 95, `main`)

Izlasīts 2026-12-28 un ievērots; zarā tas nav iepludināts, lai integrators saglabātu abu pušu ierakstus.

- Cloudflare kontam ir Workers Paid; Actions kvota ir atsevišķa. RouteMaster pagaidām paliek publisks, tāpēc privātais kods un būves šeit nenonāk.
- Dzinēja pārcelšana ir atlikta. `engine.lock.json` šis darbs nemaina.
- RouteTools un RouteDemo lieto dzinēja publisko API, nevis Studio iekšējo saskarni. Studio kartes tikai nolasa caur esošo krātuves lasītāju (`apps/map/store.js`, `assets.js`, `model.js`), jo cita versēta ceļa uz tām vēl nav. Tāfeles paka privātajā repozitorijā četras dzinēja funkcijas ņem tieši no dzinēja failiem; tas jāņem vērā, dzinēju pārceļot.
- Datu līgumi nav mainīti; jaunie ieraksti ir savā vārdtelpā `route-suite:v1:tools:` un `route-suite:v1:demo:`.

## 5. Kā būvēt un pārbaudīt

```
# privātais repozitorijs: dzinējs un tāfeles paka
cd engine && npm install && node ../v2/scripts/build-route-demo.mjs /tmp/demo-pack
# publiskais repozitorijs; engine.js ir būve pēc engine.lock.json
ROUTE_MAP=1 ROUTE_TOOLS_DEMO=1 ROUTE_MAP_ENGINE=/ceļš/engine.js node scripts/build-test-site.mjs /tukša/mape/RouteMaster
ROUTE_MAP_ENGINE=/ceļš/engine.js node tests/route-tools.cjs
```

Bez `ROUTE_TOOLS_DEMO=1` būve ir baits baitā tāda pati kā bāzes versijai.

## 6. Nākamā darbība

`apps/demo`: lapa `routedemo/` ar Route galveni, tāfeli rāmī (`window.routeDemoHost`, līgums ir privātās pakas README), Studio kartes izvēli, saviem failiem (IndexedDB, atjauno pēc pārlādes), kalkulatoriem un pogu izmēru. Pēc tam `demo.lock.json` ar pārbaudi `scripts/demo-pack.mjs`, tad mācību bibliotēka `learning/`.

Integratoram: RouteDemo savs fails būs atsevišķā IndexedDB krātuvē. RouteMaster datu dzēšana to pagaidām neaptver; RouteDemo to iztīra pats, ja tā iestatījumi ir izdzēsti. Apvienojot krātuves nosaukums jāpievieno arī RouteMaster dzēšanai.
