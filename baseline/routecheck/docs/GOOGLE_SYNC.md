# Sinhronizācija ar Google kontu — iestatīšana

RouteCheck sinhronizācija izmanto katra nodarbību vadītāja **paša** Google kontu un Google Drive slēpto lietotnes mapi (`appDataFolder`). Serveris nav vajadzīgs. Rīka īpašniekam vienreiz jāizveido Google OAuth klienta ID un jāieraksta tas failā `js/core/cloud-config.js`.

## 1. Google Cloud projekts
1. Atver <https://console.cloud.google.com/> ar kontu, kas pārvaldīs rīku, un izveido jaunu projektu **RouteMaster** — tas ir kopīgs visai Route saimei (RouteCheck/RouteWrite, RouteGo, RouteTraining), tāpēc visiem rīkiem pietiek ar vienu klienta ID un vienu Google pieslēgšanos.
2. **APIs & Services → Library** → atrodi **Google Drive API** → **Enable**.

## 2. Piekrišanas ekrāns (OAuth consent screen / Google Auth Platform)
1. Projektu veido un pārvalda ar **CADET kontu cadet.latvia@gmail.com** (nevis personīgo e-pastu); pievieno vēl vienu īpašnieku piekļuves atjaunošanai un ieslēdz divpakāpju verifikāciju.
2. **Branding**: lietotnes nosaukums „RouteMaster”, atbalsta e-pasts un izstrādātāja kontakts **cadet.latvia@gmail.com**, logotipu pagaidām nepievieno (tas izraisa zīmola pārbaudi), sākumlapa `https://cadet-tools.github.io/RouteCheck/`, privātuma politika `https://cadet-tools.github.io/RouteCheck/privatums.html`.
3. **Audience**: lietotāju tips **External**.
4. **Data access → Add scopes**: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `.../auth/drive.appdata`. Visas četras ir nesensitīvas, tāpēc sarežģīta pārbaude nav vajadzīga.
5. **Publish app** (statuss *In production*). Testa statusā var pieslēgties tikai līdz 100 sarakstā ievadītiem testa lietotājiem.

## 3. Klienta ID
1. **Clients (Credentials) → Create client → Web application**.
2. **Authorized JavaScript origins**: `https://cadet-tools.github.io` (izmēģināšanai datorā arī `http://localhost:8766`). Redirect URI nav vajadzīgi. Jauns Route rīks tajā pašā izcelsmē (`cadet-tools.github.io`) papildu iestatījumus neprasa; jauns domēns (piem., `route.cadet.lv`) jāpievieno gan šeit, gan *Branding → Authorized domains*.
3. Nokopē **Client ID** (`…apps.googleusercontent.com`) un ieraksti `js/core/cloud-config.js`:
   ```js
   window.ROUTECHECK_CONFIG = { googleClientId: '1234-abc.apps.googleusercontent.com' };
   ```
   Klienta ID ir publisks — tas nav noslēpums. **Client secret** nekur nav jāieraksta.

## Pašreizējais iestatījums
- Projekts: **RouteMaster**, īpašnieks — CADET konts; atļaujas `openid`, `userinfo.email`, `userinfo.profile`, `drive.appdata`; statuss *In production*.
- Klienta ID: `675664221954-jcgt3djpgr5v559ubkd5i60sm7mm516h.apps.googleusercontent.com` (ierakstīts `js/core/cloud-config.js`).
- Atbalsta e-pasts: cadet.latvia@gmail.com. Sākumlapa un privātuma politika pagaidām norāda uz RouteCheck; pēc pārstrukturēšanas tos nomaina uz kopējo RouteMaster lapu (klienta ID nemainās).

## Kā tas darbojas

- Pieteikšanās lapa atveras pirms vadītāja paneļa. Ieejot ar Google, darba vidi piesaista Google konta pastāvīgajam identifikatoram. Vietējā darba vide un katra konta darba vide šajā pārlūkā ir atsevišķa. Pirmoreiz atkal pieslēdzot līdzšinējo Drive kopiju, ievadi esošo sinhronizācijas paroli. Līdzšinējos ierīces datus kontā var pārkopēt ar **Darba vide → Pievienot vietējos datus**.
- Pēc pieslēgšanās Google konta vārds aizpilda tukšu profilu (iestatījumos var izvēlēties „Izmantot vārdu no Google”); Google profila bilde tiek rādīta tikai šajā ierīcē un darba vidē netiek saglabāta. Profila vārds sinhronizējas — uzvar jaunākā maiņa.
- Nodarbību vadītājs sadaļā **Darba vide** pieslēdzas ar Google un izveido **sinhronizācijas paroli** (≥ 8 simboli). Citās ierīcēs ievada to pašu paroli.
- Darba vide tiek šifrēta pārlūkā (PBKDF2-SHA256, 310 000 iterācijas → AES-GCM 256) un saglabāta failā `routecheck-workspace.rcsync` lietotāja Drive lietotnes mapē. Parole netiek sūtīta nekur.
- Izmaiņas tiek nosūtītas ~4 s pēc pēdējās izmaiņas, jaunākais tiek ielādēts, atverot rīku vai atgriežoties tajā, un ik pēc 15 sekundēm, kamēr rīka skats ir redzams.
- Kad Google Drive ir pieslēgts, josla zem galvenes rāda sinhronizācijas stāvokli. Zaļa nozīmē, ka sinhronizācija pabeigta, dzeltena apzīmē sinhronizāciju vai gaidīšanu, un sarkana apzīmē bezsaisti vai sinhronizācijas kļūdu. Mākoņa poga galvenē sāk sinhronizāciju pašreizējā skatā. Ja jāievada sinhronizācijas parole, poga atver tās iestatījumus.
- Apvienošana: kartītes un grupas — jaunākā izmaiņa uzvar; darbi, incidenti un atļaujas — apvienoti no visām ierīcēm; dzēstie netiek atjaunoti.
- Aizmirsta parole: mākoņa kopiju atvērt nevar; var „Sākt no jauna” — mākoņa kopija tiek aizstāta ar šīs ierīces datiem un jaunu paroli.
- Google piekļuves atļauja derīga aptuveni stundu. Pārlādējot lapu tajā pašā cilnē, sinhronizācija turpinās, ja atļauja vēl derīga. Kad tās termiņš beidzies vai cilnes sesija vairs nav pieejama, rīks rāda „Jāpieslēdzas no jauna”.

## Limiti (2026. gada decembris)
- Katrs lietotājs izmanto savu Drive vietu un savu Drive API kvotu; rīka īpašniekam izmaksu nav (Drive API Standard Tier nerada maksu).
- Limitus Google var mainīt; skatīt <https://developers.google.com/workspace/drive/api/guides/limits>.
