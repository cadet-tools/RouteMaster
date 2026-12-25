# Publicēšana un atgriešanās

## Vides

| Vide | Adrese | Kas to atjauno | Serveris |
|---|---|---|---|
| Produkcija | <https://routemaster.cadet-latvia.workers.dev> | `main` | Publiskais Apps Script «Route īsie kodi» |
| Iepriekšējā stabilā versija V5.13.3 | <https://cadet-tools.github.io/RouteMaster/> | GitHub Pages no `main` saknes | Tas pats |
| Testa vide | <https://routemaster-tests.cadet-latvia.workers.dev> | Integrācijas zars, sk. [TEST-ENV.md](TEST-ENV.md) | Atsevišķs Apps Script vai iebūvētais |

- **Apvienošana ar `main` ir publicēšana.** To dara tikai ar īpašnieka atļauju.
- Repozitorija saknē ir V5.13.3 būve (`index.html`, `family.js`, `routecards/`, `routecheck/`, `routewrite/`, `test-instructor/`, `dev/` u. c.). Tā ir atgriešanās ceļš, tāpēc **jauno būvi saknē neliek** un saknes failus nemaina.
- Karšu dzinēja būvi publicēšana paņem no privātas Cloudflare krātuves pēc `engine.lock.json`. Repozitorijā to neliek. Publiskā lapā dzinēja kods ir lasāms, tāpat kā pārējais lapas kods.
- Produkcijai nav piekļuves frāzes. Noslēpumi ir tikai GitHub iestatījumos: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `TEST_PHRASE` (testa videi).

## Kas notiek ar esošajiem lietotājiem

Pārlūka dati pieder adresei, tāpēc jaunā adrese vecās datus pati neredz. Nekas netiek dzēsts.

| Kas | Kā pāriet |
|---|---|
| Vadītāja dati ar Google Drive | Jaunajā adresē pieslēdzas ar to pašu kontu un sinhronizācijas paroli |
| Vadītāja dati bez Google | Vecajā adresē lejupielādē rezerves kopiju, jaunajā to atjauno pirms darba sākuma |
| Kartes attēli un PDF | Failu pievieno vēlreiz |
| Agrāk izdotas saites un QR kodi | Atveras vecajā adresē, kā līdz šim |
| Iesākts dalībnieka darbs | Pabeidz tajā pašā adresē un ierīcē |

Ar vienu Google kontu abas adreses ir viena darba vide. Jaunākas versijas ierakstus (kartes, veidnes) vecā versija var noraidīt, tāpēc pēc pārejas strādā jaunajā adresē.

## Izlaiduma soļi

1. Integrācijas zarā palielini `release` failā `scripts/build-test-site.mjs` un papildini [WORK-LOG.md](WORK-LOG.md).
2. Pārliecinies, ka testa vides darbplūsma ir zaļa un mainītās funkcijas ir pārbaudītas kā lietotājam. Pilno komplektu palaiž pēc īpašnieka pieprasījuma: darbplūsma «RouteCheck baseline», `suite: full`.
3. Ja mainīts dzinējs, vispirms publicē to un fiksē jauno versiju un SHA-256 `engine.lock.json`.
4. Apvieno ar `main`.
5. Pārbaudi publisko adresi: versija kājenē, visi rīki atveras, viens īss klātienes un viens attālināts uzdevums.
6. Ja mainīts `Code.gs`, serveri izvieto īpašnieks **pēc** klienta: [APPS-SCRIPT.md](APPS-SCRIPT.md). Klients strādā arī ar iepriekšējo servera versiju.
7. Ieraksti versiju, commit un pārbaužu saites darbu žurnālā. Atjauno [APROBACIJA.md](APROBACIJA.md).

Pirms pirmās publicēšanas jaunā adresē tā jāpievieno Google klientam («Authorized JavaScript origins»); to dara īpašnieks.

## Atgriešanās

| Kas nedarbojas | Ko darīt |
|---|---|
| Jaunā lietotnes versija | Cloudflare panelī: Workers & Pages → `routemaster` → Deployments → iepriekšējā versija → Rollback. Pēc tam `main` atcel kļūdaino commit (`git revert`), citādi nākamā izmaiņa to publicēs vēlreiz |
| Visa jaunā adrese | Lieto <https://cadet-tools.github.io/RouteMaster/> (V5.13.3) |
| Servera versija | Apps Script → Izvietot → Pārvaldīt izvietošanas → rediģēt → iepriekšējā versija → Izvietot. Adrese un tabula paliek |
| Dzinējs | Atjauno iepriekšējo `engine.lock.json` ierakstu |

Atgriešanās lietotāju datus nedzēš un nepārveido. Vecākai lietotnei jaunākas versijas karte vai kartīte ar savām kolonnām var nebūt lasāma; ierakstu tā nedrīkst pārrakstīt. Pirms lielāka izlaiduma vadītājam ieteicama rezerves kopija.
