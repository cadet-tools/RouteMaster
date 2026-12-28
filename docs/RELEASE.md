# Publicēšana un atgriešanās

## Vides

| Vide | Adrese | Kas to atjauno | Serveris |
|---|---|---|---|
| Produkcija | <https://routemaster.cadet-latvia.workers.dev> | Darbplūsma «Publicēšana» no `main` | Publiskais Apps Script «Route īsie kodi» |
| Iepriekšējā stabilā versija V5.13.3 | <https://cadet-tools.github.io/RouteMaster/> | GitHub Pages no `main` saknes | Tas pats |
| Testa vide | <https://routemaster-tests.cadet-latvia.workers.dev> | Integrācijas zars, sk. [TEST-ENV.md](TEST-ENV.md) | Atsevišķs Apps Script vai iebūvētais |

- **Apvienošana ar `main` ar jaunu `release` numuru ir publicēšana.** To dara tikai ar īpašnieka atļauju. Darbplūsma `.github/workflows/production.yml` izvieto tikai tad, ja numuram vēl nav taga `vX.Y.Z`; tagu tā izveido pati pēc sekmīgas pārbaudes. Dokumentācijas izmaiņas neko neizvieto.
- Produkcijas Worker, būve un pārbaudes ir mapē `production/`.
- Repozitorija saknē ir V5.13.3 būve (`index.html`, `family.js`, `routecards/`, `routecheck/`, `routewrite/`, `test-instructor/`, `dev/` u. c.). Tā ir atgriešanās ceļš, tāpēc **jauno būvi saknē neliek** un saknes failus nemaina.
- Karšu dzinēja būvi publicēšana paņem no privātas Cloudflare krātuves pēc `engine.lock.json`. Repozitorijā to neliek. Publiskā lapā dzinēja kods ir lasāms, tāpat kā pārējais lapas kods.
- Produkcijai nav piekļuves frāzes. Noslēpumi ir tikai GitHub iestatījumos: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `TEST_PHRASE` (testa videi).

## Repozitorija pieejamība un paralēlā izstrāde (2026-12-28)

- Īpašnieka pagaidu lēmums: RouteMaster paliek publisks aktīvās izstrādes un aprobāciju laikā, lai saglabātu standarta GitHub Actions bezmaksas izpildi. Privātus avotus, dzinēja pirmkodu, būvi, noslēpumus un reālus lietotāju datus publiskajā Git neliek. Dzinēja pirmkods pagaidām paliek privātajā repozitorijā; Cloudflare izvietošana ir neatkarīga no GitHub repozitorija redzamības.
- Privatizācija nav atcelta, bet to neveic automātiski. Pirms tās izmēra faktisko Actions patēriņu, pārbauda plāna kvotu un izmaksas, visu aģentu piekļuvi privātajam repozitorijam, CI un Cloudflare piegādes ceļu. Vecā GitHub Pages adrese un agrāk izdotās saites/QR ir jāsaglabā vai jāpārceļ ar pārbaudītu pārejas plānu (tostarp lokālie dati un atgriešanās). GitHub Free privātā repozitorijā Pages nav pieejamas; skat. [GitHub redzamības sekas](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).
- Izskatīt CI optimizāciju un, ja nepieciešams, uzticamu pašmitinātu runner (bez standarta GitHub izpildes minūšu maksas, bet ar uzturēšanas/drošības prasībām); nekādu papildu maksas pakalpojumu vai runner ieviešanu bez īpašnieka lēmuma.
- Aktīvas izstrādes laikā katram modulim savs zars, PR un izolēta testa vide; nekad neapvieno cita aģenta darbu vai nepārceļ viņa zaru bez koordinācijas. Testa izvietošanas un privātās krātuves ir nodalītas; produkcijas resursus un noslēpumus nepārraksta.
- Kopīgo datu līgumu, dzinēja API, sinhronizācijas un maršrutēšanas izmaiņas koordinē pirms integrācijas (skat. [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md)). Moduļus vispirms pārbauda atsevišķi, pēc tam integrācijas zarā ar saskaņotām versijām; tikai īpašnieks lemj par publicēšanu.
- Dokumentācijas labojumi ir atsevišķi no koda: nemaina release numuru, lock failu, darbplūsmas vai testa zaru. Pēc vajadzības lieto `[skip ci]` tikai dokumentācijas commit; izstrādes testus neizlaiž.

## Kas notiek ar esošajiem lietotājiem

Pārlūka dati pieder adresei, tāpēc jaunā adrese vecās datus pati neredz. Nekas netiek dzēsts.

| Kas | Kā pāriet |
|---|---|
| Vadītāja dati ar Google Drive | Jaunajā adresē pieslēdzas ar to pašu kontu un sinhronizācijas paroli |
| Vadītāja dati bez Google | Vecajā adresē lejupielādē rezerves kopiju, jaunajā to atjauno pirms darba sākuma |
| Kartes attēli un PDF | Failu pievieno vēlreiz |
| Agrāk izdotas saites un QR kodi | Atveras vecajā adresē, kā līdz šim |
| Iesākts dalībnieka darbs | Pabeidz tajā pašā adresē un ierīcē |

Ar vienu Google kontu abas adreses ir viena darba vide. Kamēr ir tikai parastas izmaiņas (piemēram, grupa), sinhronizē abas. Kad kopijā ir karte vai kartītes veidne, vecā adrese vairs nesinhronizē ne vienā virzienā un rāda maldinošu tekstu «Nepareiza parole vai bojāta kopija». Parole tad ir pareiza, un dati abās adresēs ir neskarti. Tāpēc pēc pārejas strādā tikai jaunajā adresē.

## Izlaiduma soļi

1. Integrācijas zarā palielini `release` failā `scripts/build-test-site.mjs` un papildini [WORK-LOG.md](WORK-LOG.md).
2. Pārliecinies, ka testa vides darbplūsma ir zaļa un mainītās funkcijas ir pārbaudītas kā lietotājam. Pilno komplektu palaiž pēc īpašnieka pieprasījuma: darbplūsma «RouteCheck baseline», `suite: full`.
3. Ja mainīts dzinējs, vispirms publicē to un fiksē jauno versiju un SHA-256 `engine.lock.json`.
4. Apvieno ar `main` un sagaidi darbplūsmu «Publicēšana».
5. Pārbaudi publisko adresi: versija kājenē, visi rīki atveras, viens īss klātienes un viens attālināts uzdevums.
6. Ja mainīts `Code.gs`, serveri izvieto īpašnieks **pēc** klienta: [APPS-SCRIPT.md](APPS-SCRIPT.md). Klients strādā arī ar iepriekšējo servera versiju. Izņēmums bija V12: to izvieto pirms 5.18.0, jo V5.13.3 ar V12 izgāja trīs attālinātā darba testus.
7. Ieraksti versiju, commit un pārbaužu saites darbu žurnālā. Atjauno [APROBACIJA.md](APROBACIJA.md).

Pirms pirmās publicēšanas jaunā adresē tā jāpievieno Google klientam («Authorized JavaScript origins»); to dara īpašnieks.

## Atgriešanās

| Kas nedarbojas | Ko darīt |
|---|---|
| Jaunā lietotnes versija | GitHub → Actions → «Publicēšana» → Run workflow → laukā `ref` agrākas versijas tags. Ātrais ceļš: Cloudflare → Workers & Pages → `routemaster` → Deployments → Rollback. Pēc tam `main` vajag labojumu ar jaunu versijas numuru |
| 5.18.0 vai visa jaunā adrese | 5.18.0 ir pirmā versija šajā adresē, tāpēc no tās atgriežas uz veco adresi: <https://cadet-tools.github.io/RouteMaster/> (V5.13.3) |
| Servera versija | Apps Script → Izvietot → Pārvaldīt izvietošanas → rediģēt → iepriekšējā versija → Izvietot. Adrese un tabula paliek |
| Dzinējs | Atjauno iepriekšējo `engine.lock.json` ierakstu |

Atgriešanās ceļš tiešsaistē vēl nav izmēģināts.

Atgriešanās lietotāju datus nedzēš un nepārveido. Vecākai lietotnei jaunākas versijas karte vai kartīte ar savām kolonnām var nebūt lasāma; ierakstu tā nedrīkst pārrakstīt. Pirms lielāka izlaiduma vadītājam ieteicama rezerves kopija.
