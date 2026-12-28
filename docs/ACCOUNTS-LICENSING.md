# Konti, organizācijas un licences — arhitektūras plāns

Datums: 2026-12-18 (V5.6.0). Statuss: **plāns**, nav izstrādāts. Šobrīd V5.5.0+ ir tikai darba vides izvēle (Google vai lokāli) un šifrēta Google Drive sinhronizācija. Licences pašlaik netiek pārbaudītas, un nav norēķinu. Šis dokuments nosaka, kā pieteikšanos turpinās, lai vēlāk varētu ieviest licences, nepārtaisot rīkus.

## 1. Principi
1. **Dalībniekam licence nav vajadzīga.** RouteWrite, uzdevuma QR, īsais kods un rezultāta saite vienmēr strādā bez konta.
2. **Licence nosaka vadītāja funkcijas, nevis piekļuvi saviem datiem.** Ja licence beidzas, vadītājs joprojām var atvērt, eksportēt un dublēt savus datus (lasīšanas režīms). Datus nekad nebloķē.
3. **Dati paliek lietotājam.** Darba dati glabājas pārlūkā un lietotāja Google Drive (šifrēti). Licenču serveris glabā tikai kontu, organizāciju, lomas, vietas un licences, nekad dalībnieku darbus vai rezultātus.
4. **Darbs laukā bez interneta.** Licence ir parakstīts žetons ar derīguma termiņu un atlikšanas periodu; pārbaude notiek ierīcē bez tīkla.
5. **Pārlūka pārbaude nav drošība.** Klienta puses pārbaudi var apiet; tā ir godīga lietotāja ērtībai. Īstā kontrole ir tikai servera izsniegtajās funkcijās (piem., organizācijas sinhronizācija, koplietošana, pārskati serverī).

## 2. Identitāte
- Viena pieteikšanās visai Route saimei: Google (OpenID Connect) caur projektu „RouteMaster” (CADET konts). Vēlāk iespējams Microsoft (skolu konti) un e-pasta saite.
- Pastāvīgais identifikators: Google `sub` (jau izmanto Drive sinhronizācijā kā `owner` jaucējvērtību).
- Lokālais režīms paliek: bez konta, bez licences funkcijām, tikai šajā pārlūkā.

## 3. Datu modelis (licenču serverī)
| Objekts | Lauki | Piezīmes |
|---|---|---|
| Lietotājs | id, google_sub, e-pasts, vārds, izveidots | bez dalībnieku datiem |
| Organizācija | id, nosaukums, reģ. nr./PVN (pēc izvēles), kontaktpersona | skola, klubs, vienība |
| Dalība | lietotājs, organizācija, loma | īpašnieks, administrators, vadītājs |
| Licence | id, plāns, īpašnieks (lietotājs vai organizācija), vietas, moduļi, no–līdz, statuss | aktīva, izmēģinājums, beigusies, apturēta |
| Piešķīrums | licence, lietotājs | aizņem vienu vietu |
| Ierīce (pēc izvēles) | lietotājs, ierīces id, pēdējā redzēšana | ierīču limitam, ja vajag |

## 4. Licences žetons
- Serveris pēc pieteikšanās izsniedz parakstītu žetonu (Ed25519, JWS kompakts formāts):
  `{iss:"routemaster", sub, org, plan, modules:["cards","check","go","lab"], seats, exp, grace_until, iat, kid}`.
- Publiskā atslēga ir iebūvēta rīkos (`kid` ļauj atslēgas nomainīt). Pārbaude: `crypto.subtle.verify` ar Ed25519.
- Glabāšana: `route-suite:license:v1` (localStorage), atjauno pie katras tiešsaistes pieteikšanās; derīgs līdz `exp`, pēc tam līdz `grace_until` brīdinājuma režīmā.
- Žetons nav sinhronizētajā Drive kopijā un nav rezerves kopijā.

## 5. Pārbaudes vietas rīkos
- Kopīgs modulis `apps/family/license.js` ar `routeLicense.state()` → `local | free | trial | active | grace | expired` un `routeLicense.allows(module, action)`.
- Pārbauda darbības ieejas punktā (atbilst AGENTS.md prasībai): publicēt jaunu uzdevumu, organizācijas koplietošana, RouteGo/RouteLab vadītāja funkcijas. Nepārbauda: atvērt, skatīt, eksportēt, dublēt, dalībnieka plūsmas.
- Pieteikšanās panelis (Master `#account`) ir vienīgā vieta, kur izvēlas kontu; rīki (Cards/Check) to izmanto caur `?return=`. Šo plūsmu licences gadījumā papildina ar organizācijas izvēli, ja lietotājs ir vairākās.
- Saskarne: profila nozīmītē plāns (piem., «Skola · Pro»), kājenē licences stāvoklis; iestatījumos «Licence» sadaļa ar termiņu un vietām.

## 6. Plāni (piedāvājums apspriešanai)
| Plāns | Kam | Saturs |
|---|---|---|
| Lokālais (bez maksas) | ikviens | visi esošie kartīšu rīki šajā pārlūkā, bez konta |
| Personīgais | viens vadītājs | Google sinhronizācija starp ierīcēm, visi moduļi |
| Organizācija | skola/klubs | N vadītāju vietas, administrators piešķir vietas, kopīgas kartīšu bibliotēkas, rēķins organizācijai |
| Izmēģinājums | jauns konts | Personīgais vai Organizācija uz noteiktu laiku |

Esošās funkcijas, kas šodien pieejamas bez maksas, netiek ar nodomu atņemtas bez skaidra paziņojuma un pārejas perioda.

### RoutePlay un RouteLab piekļuves robežas (2026-12-28)

Īpašnieka virziens: piešķirtam RouteLab treniņam dalībnieks saņem kodu uz noteiktu laiku, piemēram, 5 dienām, un šajā laikā var darboties atļautajā treniņu vidē. Dalībniekam nav jāpērk vadītāja licence. Precīzs derīguma sākums (izdošana vai aktivizācija), beigas, atkārtota ieeja, iesākta darba pabeigšana, pagarināšana un bezmaksas brīvā režīma robežas vēl jāapstiprina.

**Licencēšanas priekšlikums:** atšķirt tiesības izveidot/publicēt/izsniegt vadītāja aktivitāti no tiesībām izpildīt konkrēti izsniegtu uzdevumu. RouteWrite, RoutePlay un piešķirtā RouteLab izpildes vidē neļauj iegūt vadītāja redaktoru, grupu un rezultātu pārvaldību vai pašam izsniegt maksas aktivitātes. Ja paredz bezmaksas individuālu paštreniņu, tā funkciju apjomu definē atsevišķi. Par licences termiņa beigām un iesāktu darbu lemj pirms ieviešanas; savus datus nedzēš un nebloķē.

Maksas izsniegšanas/termiņu kontrolei vēlāk jāvērtē uzticama servera izsniegta, konkrētajai aktivitātei piesaistīta piekļuves atļauja, kas piemērota arī bezsaistes izpildei. Klienta UI slēpšana viena pati nepasargā no apiešanas vai koda kopīgošanas. Nepievieno jaunus kontus, serverus, abonementus vai maksas ierobežojumus šajā posmā. Šis papildinājums ir plāns, nevis esošās licences izmaiņa.

## 7. Serveris (izvēle vēl nav izdarīta)
- Nepieciešams neliels serveris: OAuth `id_token` pārbaude, licenču datubāze, žetona parakstīšana, administrācijas API.
- Varianti: Supabase (Postgres + Edge Functions; jau lieto VK2), Cloudflare Workers + D1, Firebase. Parakstīšanas atslēga tikai serverī (secret), nekad repozitorijā.
- Norēķini: Stripe vai Lemon Squeezy (kartes, abonements); skolām rēķins ar PVN un manuāla licences aktivizēšana administrācijas panelī.
- Privātuma politikā jāpapildina: licenču serveris, glabātie lauki, pārzinis, glabāšanas termiņš.

## 8. Ieviešanas posmi
- **L0 (izdarīts V5.5.0):** darba vides izvēle Google/lokāli visos vadītāja rīkos, dalībnieki bez pieteikšanās, Drive sinhronizācija.
- **L1:** `license.js` ar žetona formātu un pārbaudi, testa atslēgas tikai testos, stāvoklis «free» visiem; UI vietas (nozīmīte, iestatījumi). Bez ierobežojumiem.
- **L2:** licenču serveris + Google `id_token` apmaiņa pret žetonu; izmēģinājums.
- **L3:** organizācijas, lomas, vietu piešķiršana, administrācijas panelis RouteMaster.
- **L4:** norēķini, rēķini, atjaunošana; ierobežojumu ieslēgšana ar pārejas periodu.

## 9. Atvērtie jautājumi (jāizlemj īpašniekam)
1. Maksas vienība: par vadītāju, par organizāciju vai par moduli?
2. Kas paliek bez maksas pastāvīgi?
3. Vai vajadzīgs ierīču limits?
4. Kas administrē organizāciju (skolas IT, vadītājs)?
5. Norēķinu veids skolām (rēķins/PVN) un iespējamais backend.
