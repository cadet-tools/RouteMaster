# RouteMaster darbu žurnāls

## 2026-12-18 · V5.0.0 · vadības centra sākotnējais posms
Izstrādes zars: `feature/master-control-center`. [PR #6](https://github.com/cadet-tools/RouteMaster/pull/6).

### Paveikts kodā
- Master pārskatā aktivitātes un darba plūsma pirms rīku kataloga; uzdevumu, iesniegumu, incidentu un simulāciju sadaļas, konteksta pārejas uz specializētajiem rīkiem.
- Master uzraksts “Route pārvaldības centrs”, vienota kājene, Par rīku un lokālās datu glabāšanas informācija, V5.0.0 no kopīgā būvēšanas avota.
- RouteCards un RouteCheck vadītāja atgriešanās poga ar aktivitātes vai sākotnējās Master sadaļas kontekstu; RouteWrite dalībnieka vidē vadības navigācijas nav.
- Master sānu panelis izmanto mantotā RouteCheck navigācijas klases, platumu, sakļaušanas ikonu un vietu; saskaņotas pogas un galvene.
- Datora Master, Cards un Check darbvirsmas izkārtojums: galvene/kājene rezervē augstumu, neatkarīga sānu un darba sadaļu ritināšana. Mobilie, dalībnieka un prezentācijas režīmi nav pārveidoti ar šiem darbvirsmas noteikumiem.
- Oriģinālais RouteCheck un fiksētā baseline kopija nav mainīti.

### Pārbaudes darba žurnāla atjaunošanas brīdī
- [Vadības centra tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50182360743) sekmīgs.
- [Versijas un atgriešanās tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50183892048) sekmīgs.
- [Navigācijas un kājenes tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50184399989) sekmīgs.
- [Ritināšanas izkārtojuma tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50184726336) palaists; jaunākā commit CI un publicēšanas statuss jāpārbauda PR. Publiskā versija brīdī, kad sagatavots šis ieraksts, vēl 0.4.0.

### Nākamie darbi
1. Pabeigt V5.0.0 CI, izvietošanu un vizuālo pārbaudi dzīvajā vietnē (gaišā/tumšā tēma, darbvirsma/mobilā vide, kājene, navigācija, ritināšana).
2. Centralizēta Master QR saņemšana/nosūtīšana ar uzdevuma tipa un autorizētā rīka noteikšanu, bez mantoto parakstu vai atslēgu robežu vājināšanas.
3. Saņemšanas, rezultātu, incidentu un atkārtotu mēģinājumu pilna pārvaldība Master, detalizēta apstrāde rīkos. Lokālās rezerves kopiju plūsmas un kļūdu stāvokļi.
4. Izolētas simulācijas un vienots moduļu līgums; pēc tam RouteGo, RouteLab, organizācijas/konti un sinhronizācija saskaņotā arhitektūras posmā.

Pašreizējās robežas: viena pārlūka lokāla vide nav vairāku lietotāju autentifikācija; QR saņemšana vēl notiek specializētajos rīkos; Master simulācijas atver esošo kartīšu simulatoru; RouteGo/RouteLab nav pabeigti.
