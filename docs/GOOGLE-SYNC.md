# Google sinhronizācija: pieslēgšana, pārbaude, robežas

Kopīgā testa adrese: <https://routemaster-integration-tests.cadet-latvia.workers.dev>. Kā sinhronizācija uzbūvēta: [ARCHITECTURE](ARCHITECTURE.md), 8. sadaļa. Kods: `apps/master/sync.js`, `merge.js`, `backup.js`.

**Stāvoklis 2027-01-01.** Divu ierīču sinhronizācija ar visu moduļu datiem ir pārbaudīta ar imitētu Google un izvietota kā 5.19.694. Ar īstu Google kopīgajā adresē: **BLOĶĒTS**, līdz īpašnieks izpilda 1. sadaļu.

## 1. Google Cloud konsole (dara īpašnieks vienreiz, ap 10 minūtēm)

Testam vajag **atsevišķu Google projektu**. Slēptā Drive mape pieder projektam, tāpēc testa dati nekad nesatiekas ar publiskās 5.18.0 datiem pat tad, ja lieto to pašu Google kontu. **Testa adresi nepievieno esošajam RouteMaster klientam:** publiskā versija jauno moduļu ierakstus nepazīst un pārtrauktu sinhronizēt. Norēķinus neieslēdz; tas ir bez maksas.

1. Atver <https://console.cloud.google.com/> ar kontu, kuram projekts piederēs. Augšā projektu sarakstā → **New project** → nosaukums `RouteMaster TEST` → **Create**. Pārliecinies, ka tas ir izvēlēts.
2. Meklētājā `Google Drive API` → atver → **Enable**.
3. Meklētājā `Google Auth Platform` → **Get started**: App name `RouteMaster TEST`, atbalsta e-pasts, Audience **External**, kontaktpasts, piekrīti noteikumiem → **Create**. Logotipu neliec.
4. **Data Access** → **Add or remove scopes** → atzīmē šīs četras, tad **Update** un **Save**:

   | Atļauja | Kāpēc |
   |---|---|
   | `openid` | konta numurs, lai ierīci nesajauktu ar citu kontu |
   | `.../auth/userinfo.email` | parāda, ar kuru kontu esi pieslēdzies |
   | `.../auth/userinfo.profile` | vārds un attēls profilā |
   | `https://www.googleapis.com/auth/drive.appdata` | tikai RouteMaster slēptā mape; pārējos Drive failus lietotne neredz |

   Ja pēdējās sarakstā nav, ieraksti to laukā «Manually add scopes». Citas atļaujas nepievieno.
5. **Audience** → **Test users** → **Add users** → Google konts, ar kuru pārbaudīsi datorā un telefonā. Statusu atstāj **Testing**.
6. **Clients** → **Create client** → **Web application**, nosaukums `RouteMaster TEST web`. **Authorized JavaScript origins** → **Add URI**, tieši šādi, bez slīpsvītras beigās:

   `https://routemaster-integration-tests.cadet-latvia.workers.dev`

   «Authorized redirect URIs» atstāj tukšu → **Create**.
7. Nokopē **Client ID** (beidzas ar `.apps.googleusercontent.com`) un atsūti aģentam. Tas nav noslēpums. **Client secret un JSON failu nesūti nevienam**; tie nav vajadzīgi.

Aģents Client ID ieraksta `test-env/integration/google-client.json` un izvieto. Būve apstājas, ja tur ir publiskās versijas klients.

Labi zināt: izmaiņas Google var sākt darboties pēc dažām minūtēm līdz dažām stundām. Režīmā «Testing» Google rāda brīdinājumu par nepārbaudītu lietotni, un piekrišana jādod no jauna pēc 7 dienām. Konsoles nosaukumi mēdz mainīties. Avoti: [Drive atļaujas](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [lietotnes mape](https://developers.google.com/workspace/drive/api/guides/appdata), [auditorija](https://support.google.com/cloud/answer/15549945), [klienti](https://support.google.com/cloud/answer/15549257).

**Ja neizdodas**

| Ko redzi | Cēlonis |
|---|---|
| «Google vēl nav pieslēgts» | Client ID vēl nav izvietots |
| Google logā `origin_mismatch` | 6. solī adrese nav tieši tāda vai izmaiņa vēl nav stājusies spēkā |
| Google logā `access_denied` | Konts nav 5. soļa sarakstā |
| «Atļauj … piekļuvi lietotnes datiem» | Piekrišanas logā nav atzīmēta Drive atļauja, vai nav izpildīts 2. solis |
| «Nepareiza parole» | Sinhronizācijas parole nav Google parole; to izdomā pirmajā ierīcē |

## 2. Pārbaude datorā un telefonā (īpašnieks, ap 15 minūtēm)

Lieto tikai izdomātus datus.

1. Dators: iestatījumi → «Pieslēgt Google Drive» → izdomā sinhronizācijas paroli (vismaz 12 zīmes) → «Sinhronizēts».
2. Dators: izveido grupu, aktivitāti, kartīti, tiešsaistes karti Studio, RouteGo distanci un RouteLab darbu.
3. Telefons: tā pati adrese, tas pats Google konts un parole → viss no 2. soļa ir redzams un atveras.
4. Telefons: pārdēvē grupu un pieņem vienu darbu → datorā pēc pusminūtes tas pats.
5. Bezsaiste: telefonam lidojuma režīms, pievieno grupu; datorā pievieno citu. Ieslēdz tīklu → abās ierīcēs ir abas.
6. Konflikts: bezsaistē abās ierīcēs pārdēvē vienu un to pašu grupu → ierīce jautā, kuru paturēt; pārējais paliek.
7. Kartes fails: datorā Studio izveido karti no attēla. Telefonā karte ir, bet prasa failu → «Pievienot failu vēlreiz».
8. Atjaunošana: iestatījumi → Google Drive → «Iepriekšējās versijas» → «Atjaunot» (saraksts rodas pēc 6. soļa).

## 3. Kas sinhronizējas

| Modulis | Drive un pilnajā kopijā | Paliek ierīcē |
|---|---|---|
| RouteMaster | grupas, dalībnieki, aktivitātes, gala vērtējumi, iesūtnes atslēgas, paziņojumi, izskats, valoda | filtri, cilnes stāvoklis |
| RouteCards, RouteCheck | kartītes, veidnes, izdotie uzdevumi, sākumi, darbi, rezultāti, incidenti | – |
| RouteMap Studio | projekti, publicētās versijas, **savi noteicēji un drukas profili (jauns)** | attēli un PDF |
| RouteGo, RoutePlay | distances, izdotās versijas, sagataves, rezultāti, izvietošana | dalībnieka sāktais darbs |
| RouteLab | izdotie darbi ar atslēgām, rezultāti, profili, piekļuves kodi | uzdevumu attēli, dalībnieka darbs |
| RouteTools, RouteDemo, ceļvedis, mācības | – | viss: tie ir ierīces iestatījumi, nevis darba dati |
| Virtual Compass V2 | – | viss; atsevišķa lietotne |
| RouteWrite | nekad | dalībnieka melnraksts |

Dati pirms sūtīšanas ir šifrēti ierīcē; paroli atjaunot nevar. Bez Google viss strādā lokāli kā līdz šim, un Apps Script serveris ar sinhronizāciju nav saistīts.

## 4. Pārbaudīts ar imitētu Google

`tests/sync-modules.cjs` (visi moduļi, dators un telefons), `sync-devices.cjs`, `notices-devices.cjs`, `drive-sync.cjs`, `sync-merge.cjs`.

| Joma | Rezultāts |
|---|---|
| Visu moduļu dati no datora telefonā | STRĀDĀ |
| Bezsaiste abās ierīcēs, dažādi moduļi | STRĀDĀ, nekas nepazūd |
| Viens ieraksts mainīts abās ierīcēs | STRĀDĀ, jautā vadītājam |
| Atjaunošana no iepriekšējām versijām | STRĀDĀ |
| Kartes fails otrā ierīcē | IZLABOTS: telefonā kalibrēšanas logs aizsedza pogu «Pievienot failu vēlreiz»; der arī `.routemap` no datora |
| Atvērta Studio vai RouteGo cilne pēc sinhronizācijas | IZLABOTS: vecā cilne varēja pārrakstīt citas ierīces izmaiņu ar to pašu redakcijas numuru |
| Savi noteicēji un drukas profili | IZLABOTS: agrāk palika vienā ierīcē |
| Pāreja no publiskās 5.18.0 | STRĀDĀ: dati pāriet, arī vecajā ierīcē vēlāk pievienotais |
| Google nav atļauts vai API izslēgts | IZLABOTS: saprotams iemesls |

## 5. Zināmās robežas

- **5.18.0 kopā ar jauno versiju vienā Google projektā.** Kad jaunā versija ir ierakstījusi jaunu moduļu datus, 5.18.0 pārtrauc sinhronizēt un rāda «Nepareiza parole vai bojāta kopija». Dati nepazūd, un pēc ierīces atjaunināšanas apvienojas. Tāpēc publicējot visas vadītāja ierīces atjaunina vienā reizē. Turpmākās versijas šādā gadījumā lūgs atjaunināt lapu.
- **Karšu attēli un PDF** Drive netiek likti (īpašnieka pieņemta robeža, [APROBACIJA](APROBACIJA.md)). Ja to maina: šifrēts fails ar nosaukumu pēc kontrolsummas, atsevišķi no darba datiem; lejupielādē, atverot karti; izmēru un vietu rāda pirms augšupielādes. Tas ir atsevišķs darbs pēc īpašnieka lēmuma.
- Pārlūka vieta vadītāja datiem ir ap 5 MB vienai adresei. Ja tās nepietiek, sinhronizācija apstājas ar paziņojumu un iepriekšējie dati paliek.
- Google pieslēgums ilgst ap stundu; pēc tam vajag vienu klikšķi.
- Ja lietotni atvieno Google konta iestatījumos vai izdzēš tās datus, Drive kopija pazūd. Ierīcēs dati paliek.
