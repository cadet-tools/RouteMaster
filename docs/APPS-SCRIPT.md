# Īso kodu serveris (Google Apps Script)

Serveris ļauj dalībniekam atvērt uzdevumu ar 5 simbolu kodu, nevis QR. Tas ļauj arī nodot iesniegumu, incidentu vai atbloķēšanu ar kodu, ja kamera nedarbojas. Klienta puse jau ir RouteCheck: poga «Rādīt īso kodu» pie QR un lauks «Uzdevuma saite vai kods» RouteWrite sākumā. Kamēr serveris nav pieslēgts, rīki skaidri saka, ka kods netiek izveidots un nekas netiek sūtīts.

Kods: [`server/apps-script/Code.gs`](../server/apps-script/Code.gs). Tests ar Google servisu imitācijām: `node tests/apps-script.cjs` (palaiž arī `tests/module-flow.cjs`).

## Ko serveris glabā

- Tikai to tekstu, kas jau ir QR kodā: uzdevuma saiti vai šifrētu iesniegumu. Dalībnieku darbi ir šifrēti vadītāja atslēgai, tāpēc serveris tos nevar izlasīt.
- Koda tabulā ir kods, veids, izveides un beigu laiks, nolasījumu skaits un teksts. Nav vārdu, kontu, IP adrešu vai paroļu.
- Uzdevuma kods (`task`) ir daudzreizējs, jo visa grupa to ievada vienā nodarbībā. Tas derīgs līdz 12 h. Ja to pašu uzdevumu sūta vēlreiz, atgriežas tas pats kods.
- Pārējie kodi (`submission`, `incident`, `unlock`, `permission`, `result`) ir vienreizēji un derīgi līdz 30 min.
- Pieņem tikai Route saišu tekstu (`task=`, `submit=`, `incident=`, `unlock=`, `permission=`, `result=`, `receipt=`), līdz 60 000 rakstzīmēm.
- Neveiksmīgi meklējumi ir ierobežoti līdz 60 minūtē, ieraksti līdz 300 minūtē. Tā 5 simbolu kodu (32⁵ ≈ 33 milj.) nevar uzminēt.
- Katru dienu plkst. 3:00 darbojas `cleanup()`, kas dzēš beigušos kodus. Šī regulārā darbība arī uztur projektu aktīvu.

**Iesūtne attālinātiem darbiem** (`inbox.create`, `inbox.put`, `inbox.take`) ir sagatavota serverī un pārbaudīta testā. Klienta puse vēl nav pieslēgta, to darīs posmā D.

## Izvietošana (vienreiz, ~10 min)

1. Atver <https://script.google.com> ar kontu, kam piederēs serveris (ieteicams CADET konts) → **Jauns projekts**. Nosaukums: «Route īsie kodi».
2. Izdzēs sākotnējo kodu, ielīmē visu `server/apps-script/Code.gs` saturu un saglabā.
3. Augšā izvēlies funkciju **install** → **Palaist**. Atļauj piekļuvi, kad Google prasa. Tā izveido tabulu «Route īsie kodi (automātiski)» tavā Google Drive un ikdienas tīrīšanu. Žurnālā jābūt «Gatavs».
4. **Izvietot → Jauna izvietošana** → veids **Tīmekļa lietotne**:
   - Izpildīt kā: **Es**
   - Kam ir piekļuve: **Ikvienam** (dalībniekiem nav jāpiesakās)
5. Nokopē **Tīmekļa lietotnes URL** (`https://script.google.com/macros/s/…/exec`) un iedod to man. Es to ielikšu būvē (`ROUTE_SHORTCODE_URL`), un pēc publicēšanas īsie kodi darbosies visos rīkos.

**Pārbaude pirms publicēšanas:** RouteMaster izstrādātāja panelis (5× «Par rīku») → «Lietotne» → «Īsā koda serveris» → ielīmē URL → «Saglabāt» → «Pārbaudīt savienojumu». Jābūt «Darbojas: kods … · … ms». Testa adrese darbojas tikai tavā pārlūkā un tikai izstrādātāja režīmā.

**Atjaunināšana:** ielīmē jauno kodu → **Izvietot → Pārvaldīt izvietošanas** → rediģē esošo → versija «Jauna». URL paliek tas pats.

## Ierobežojumi

- Apps Script dienas kvotas (bezmaksas kontam) ir ap 20 000 izsaukumu dienā, ar lielu rezervi vienai skolai. Ja ar vienu serveri strādās daudzi vadītāji, kvotas jāpārskata.
- Pirmais izsaukums pēc pauzes var aizņemt 1–3 s.
- Serveris nedod klienta IP, tāpēc ierobežojumi ir kopīgi visiem. Uzbrukuma laikā kodi uz minūti var atbildēt «aizņemts», un tad var izmantot QR.
