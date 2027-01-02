# Terrain & Planning: datu avoti un tehniskā priekšizpēte

2027-01-02, nodošanai Studio. Pamats: plāna 1G ([PR 101](https://github.com/cadet-tools/RouteMaster/pull/101)). Balstīts uz `integration/2027-01` un **dzinēju 0.43.0** (`8b222a7`). **Tikai izpēte:** kopīgais dzinējs, moduļi, integrācijas zars un testa vides nav mainītas. Mācību tēmas: [TERRAIN-LEARNING.md](TERRAIN-LEARNING.md).

Apzīmējumi: **[I]** izmērīts šeit ar īstiem datiem, **[A]** pēc avota apraksta, **[?]** nav pārbaudīts.

## 1. Secinājumi

1. **Augstumam, slīpumam un horizontālēm der LĢIA lāzerskenēšana** (atvērtie LAS faili, CC BY 4.0). No tās pašiem jāsagatavo viens reljefa komplekts visai Latvijai. Gatava atvērta API ar zemes augstumu Latvijai neatradu.
2. **Studio pašreizējais augstuma avots rāda koku galotnes un nav licencēts maksas produktam.** `apps/map/path.js` lieto Open-Meteo: 90 m virsmas modelis ([A](https://open-meteo.com/en/docs/elevation-api)), bez maksas tikai [nekomerciāli](https://open-meteo.com/en/terms). Ja RouteMaster ievieš abonementu, vajag maksas plānu vai savus datus.
3. **LĢIA 20 m modelis un LVM horizontāles ir nobīdītas** par aptuveni 14–28 m pret lāzerskenēšanu **[I]**. Pirms lietošanas jājautā LĢIA; klusi nelabot.
4. **Platību var ieviest uzreiz**, bez jauniem datiem: dzinēja plaknes platība ar mēroga labojumu sakrīt ar kadastru līdz 0,01 m² **[I]**.
5. **Ēkām un zemes robežām der VZD atvērtie dati** (CC BY 4.0, katru nedēļu). Tie jau ir LKS-2020, nevis LKS-92.
6. **Ūdeņiem** ir LĢIA 1:50 000 un OSM. **Meliorācijai** tiesības ir (CC0), bet strādājošu pakalpojumu no šejienes neizdevās atvērt.

## 2. Reljefa avoti

| Avots | Kas tas ir | Precizitāte | Tiesības, cena | Piekļuve |
|---|---|---|---|---|
| [LĢIA LAS](https://www.lgia.gov.lv/en/Digit%C4%81lais%20virsmas%20modelis) | Lāzera punkti, klasificēti (zeme = 2), LAS-2000,5 | Augstums līdz 12 cm, plāns līdz 36 cm, 95 % [[A]](https://www.lgia.gov.lv/en/digital-height-models-0). Zemes punkti 1,8 un 3,7 uz m² divās lapās **[I]** | CC BY 4.0, bez maksas | [Saraksts](https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/las/LGIA_OpenData_las_saites.txt): 65 917 faili pa 1 km²; vidēji ap 200 MB, kopā ap 14 TB (aplēse no 144 failiem) **[I]** |
| [LĢIA DTM 20 m](https://lgia.gov.lv/en/Digit%C4%81lais%20reljefa%20modelis) | Zemes augstums, teksts `e n h` | Skat. 3. sadaļu | CC BY 4.0, bez maksas | Viens fails: 399 MB, atvērts 4,7 GB **[I]** |
| LĢIA DTM 1 m, 5 m, horizontāles 1:10 000 | Gatavs, pārbaudīts | Kā LAS | Maksas: 1 m 206,47 € par 625 km²; 5 m 18,72 € un horizontāles 7,95 € par 25 km² ([MK 756](https://likumi.lv/ta/id/319632)). Izplatīšanas tiesības lietotnē **[?]** | Pēc pasūtījuma |
| [LVM GEO horizontāles](https://data.gov.lv/dati/dataset/augstumliknu-geotelpiskie-dati) | SHP, solis 2 m, no 15 m modeļa | Skat. 3. sadaļu; līdzenumā un purvā cilpas [A] | CC0, bez maksas | 8 reģioni. Ap 32 900 km², puse Latvijas; Siguldā ir, **Gaiziņkalnā nav** **[I]** |
| LVM GEO reljefa ēnojums | WMS slāņi `public:ZemeLKS` (2013–2019) un `public:ZemeLKS2` (Kurzeme, 2022), tas pats serveris, no kura dzinējs ņem Topo ([JOSM saraksts](https://josm.openstreetmap.de/wiki/Maps/Latvia)) | Tikai attēls, augstumu nenolasa | [Aicina lietot izglītībai](https://www.lvmgeo.lv/en/data), licences teksta nav: jāprasa `lvmgeo@lvm.lv` | **[?]** No šīs vides serveris savienojumu pārtrauc |
| LĢIA WMS reljefam | 20 m un virsmas modelis | Attēls | Bez maksas, bet jāparaksta licence, pieslēgums ar paroli [[A]](https://www.lgia.gov.lv/en/wms-servisi) | Parole pārlūkā nav drošībā: vajadzētu savu starpserveri |
| [Copernicus GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | 30 m **virsmas** modelis, EGM2008 | < 4 m (90 %) pret virsmu [A] | Bez maksas ar obligātu norādi | Atvērts [S3](https://copernicus-dem-30m.s3.amazonaws.com/) **[I]** |

Ja avots sniedzas ārpus Latvijas, der tikai GLO-30, un tad jāraksta «virsma ar mežu, aptuveni».

## 3. Pārbaude ar īstiem datiem

Divas 1 km² lapas: Gaiziņkalns (`4411-14-55`, lidots 2019) un Sigulda (`4323-31-12`). Salīdzina ar lāzera zemes punktiem.

| Kļūda pret lāzeru **[I]** | Gaiziņkalns | Sigulda |
|---|---|---|
| GLO-30, atklāta vieta: vidēji / 90 % kļūdu | +3,7 m / 10,5 m | +2,5 m / 4,9 m |
| GLO-30, mežs: vidēji / 90 % kļūdu | **+10,2 m** / 14,8 m | **+5,2 m** / 11,8 m |
| LĢIA 20 m, kā publicēts (RMSE, 60 000 punktu) | 3,0 m | 1,4 m |
| LĢIA 20 m, ja lasa ar nobīdi (RMSE) | 0,6 m | 0,5 m |
| Atrastā nobīde (austrumi, ziemeļi) | +17, −22 m | +18, −8 m |
| LVM horizontāles, kā publicētas / ar nobīdi +10, −10 m (RMSE) | nav datu | 2,8 m / 1,3 m |

- **Kurš ir nobīdīts?** Lāzers nav: 124 lielāko Siguldas ēku kontūrās no kadastra zemes punktu ir vismazāk tieši bez nobīdes (19 % šūnu; ar 16 m nobīdi 79 %). Cēlonis nav zināms, un abās vietās nobīde atšķiras, tāpēc **vienu labojumu visai Latvijai nelikt**. Pirms tam pārbaudīt vairāk lapu un pajautāt LĢIA.
- **Viltus virsotne.** Gaiziņkalnā lāzers dod 311,9 m. GLO-30 augstākā vieta ir 322 m, 111 m tālāk, kur zeme ir 303 m.
- **Slīpums cieš vairāk par augstumu.** Siguldas 2 × 2 km laukumā līdz 5 % slīpums ir 73 % platības pēc LĢIA 20 m modeļa, bet pēc GLO-30 tikai 45 %: mežmalas izskatās pēc nogāzēm.

![Viena vieta divos modeļos](terrain/gaizinkalns.png)
![Lāzerskenēšana un slīpuma klases](terrain/slipums.png)

**Ko drīkst rādīt** (ieteikums, lai nebūtu viltus precizitātes):

| Dati | Augstums | Horizontāles | Slīpums |
|---|---|---|---|
| No LAS, 5 m šūna | 0,5 m solī | 1 m un rupjāk | jā |
| LĢIA 20 m, kad nobīde noskaidrota | 1 m solī | 5 m un rupjāk | tikai lielām formām |
| GLO-30, Open-Meteo | «aptuveni», ar brīdinājumu par mežu | **nē** | **nē** |

## 4. Ēkas, kadastrs, ūdeņi un meliorācija

| Dati | Avots | Tiesības, cena | Kas jāzina |
|---|---|---|---|
| Ēkas, zemes vienības, servitūti, robežpunkti | [VZD kadastra telpiskie dati](https://data.gov.lv/dati/lv/dataset/kadastra-informacijas-sistemas-atverti-telpiskie-dati), SHP pa novadiem (Madona 20 MB, Sigulda 9 MB **[I]**) | [CC BY 4.0](https://www.vzd.gov.lv/lv/par-datu-izmantosanas-noteikumiem), bez maksas; norāda avotu, licenci un izmaiņas | Atjauno [katru nedēļu](https://www.vzd.gov.lv/lv/kadastra-telpisko-datu-atversana). Īpašnieku vārdu nav, un tos neliek klāt. Plakne ir **LKS-2020** (EPSG:10306) **[I]** |
| Ēkas (rezerve), ūdeņi, grāvji | OpenStreetMap, arī [Overture](https://docs.overturemaps.org/attribution) | ODbL, bez maksas; norāde obligāta, atvasinātu datubāzi izplata ar to pašu licenci | Siguldas centrā 1039 ēkas, no tām 823 no OSM **[I]**. Grāvji nav pilnīgi |
| Ūdeņi 1:50 000 | [LĢIA hidrogrāfija](https://www.lgia.gov.lv/en/node/274), arī Topo 1:50 000 2. izdevums kā datubāze | Atvērto datu sarakstā, CC BY 4.0 [A] | Mērogs 1:50 000. Failus neesmu atvēris **[?]** |
| Topo 1:10 000 vektori | LĢIA | Maksas: 7,17 € par 25 km², visa Latvija 893,71 € ([MK 756](https://likumi.lv/ta/id/319632)) | Pirms pirkšanas noskaidrot izplatīšanas tiesības |
| Grāvji, drenāža | [Meliorācijas kadastrs](https://data.gov.lv/dati/lv/dataset/latvijas-meliorcijas-kadastra-karte-wfs) (ZMNĪ), WFS un WMS | CC0, bez maksas | Vecais serveris `lvmgeoserver.lvm.lv` neatbild **[I]**; ieraksts tagad ved uz geolatvija.lv **[?]**. Agrākā aprakstā kļūda [līdz 30 m](https://topodati.lv/melioracijas-kadastra-dati-wms-servisa/) |

- **Robeža nav uzmērījums.** Ierādītai, neuzmērītai zemei virs 0,5 ha robežpunkts dabā var atšķirties [līdz 20 m](https://lvportals.lv/e-konsultacijas/24929-kadastralas-uzmerisanas-precizitate-2021) (2021. gada skaidrojums). Pie slāņa raksta: «Informatīvi, neaizstāj robežu uzmērīšanu».
- **LKS-2020 ir oficiālā sistēma kopš 2026-10-01.** Nobīde pret LKS-92 ir [7–14 cm](https://www.lgia.gov.lv/sites/lgia/files/document/Kartogr%C4%81fu%20diena%202026%20LKS-2020.pdf): kartē un mācībās nemanāma, platību nemaina. Dzinējs LKS-2020 nepazīst; datu sagatavošanā to pieraksta, nevis klusi uzskata par LKS-92. Precīzai pārejai LĢIA dod NTv2 režģi.

## 5. Tehniskais piemērs

`prototypes/terrain/`, nav būvē. Koordinātas dod **tikai dzinējs** (`geo` no `virtual-compass-v2/engine`); savu projekciju prototipā nav, un tas apstājas, ja dzinēja versija nav tā, kas `engine.lock.json`.

```bash
node prototypes/terrain/test.mjs  ../virtual-compass-v2/engine            # zināmas formas
node prototypes/terrain/demo.mjs  ../virtual-compass-v2/engine /tmp/out   # īstie dati, skaitļi un SVG
node prototypes/terrain/exercises.test.cjs                                # mācību uzdevumi
```

| Fails | Kas tur ir |
|---|---|
| `terrain.mjs` | Augstums punktā, slīpums (Horna metode), ēnojums, horizontāles, profils, platība, perimetrs, malas, taisnstūris pēc izmēra. Bez datiem vienmēr `null` |
| `demo.mjs` | Gaiziņkalns un Sigulda: trīs reljefa avoti, A–B, profils, slīpuma klases, kadastra platības |
| `samples/` | Mazi izgriezumi ar avota norādi. Kadastra apzīmējumi izņemti |
| `make-samples.py`, `check-shift.py` | Kā izgriezumi tapa; kā izmērīta 3. sadaļas nobīde |

**Platība [I].** 22 kadastra zemes vienības un ēkas: dzinēja LKS-92 plaknes platība ir par 0,05–0,07 % mazāka par kadastra platību. Ja to reizina ar (attālums dabā ÷ attālums plaknē)² no dzinēja `legBetween`, starpība ir līdz 0,01 m². Tīmekļa Merkatorā tā pati ēka būtu 3,4 reizes par lielu, tāpēc platību nekad nerēķina no ekrāna vai Merkatora.

## 6. Priekšlikums Studio

**Datu ceļš.** No LAS zemes punktiem → 5 m režģis → saspiestas flīzes vienā failā → privāta vai publiska Cloudflare krātuve → dzinējs nolasa vajadzīgo daļu. No tā paša režģa nāk kursora augstums, profils, ēnojums, horizontāles un slīpums, tāpēc tie nekad nerunā pretī viens otram.

- **Apjoms:** 64 600 km² ar 5 m šūnu ir 2,6 miljardi vērtību, saspiesti daži GB (aplēse). [R2](https://developers.cloudflare.com/r2/pricing/) bez maksas ir 10 GB, tālāk 0,0185 $ par GB mēnesī, lejupielāde bez maksas. Dārgākais ir vienreizējā 14 TB apstrāde; to dara pa lapām, LAS neglabājot.
- **Sākt mazi:** izmēģinājuma teritorija ap 25 × 25 km (ap 625 LAS lapas, 130 GB), tad lemt par visu Latviju vai gatava 1 m modeļa pirkšanu.

| Solis | Kas | Vajag |
|---|---|---|
| 1 | TP-B: platība, perimetrs, malas, taisnstūris un aplis pēc izmēra | Neko jaunu. Sākt ar šo |
| 2 | TP-A: LVM ēnojuma slānis kā parasts WMS pārklājums | LVM rakstisku atbildi; pārbaudi no parasta pārlūka |
| 3 | TP-A: savs reljefa komplekts izmēģinājuma teritorijai, augstums pie kursora, A–B, profils | Īpašnieka atļauju krātuvei |
| 4 | TP-A: horizontāles un slīpums no tā paša komplekta | 3. solis |
| 5 | TP-C: ēkas un zemes vienības no VZD | Iknedēļas sagatavošana |
| 6 | TP-C: ūdeņi, pēc tam meliorācija | Pārbaudītu avotu |

**Dzinējam vajadzētu** (nosaukumi ir priekšlikums): `heightAt(pos)` → `{ height, source, kind: 'DTM'|'DSM', heightSystem, accuracyM } | null`; `measureArea(project, points)` → `{ areaM2, perimeterM, sides, valid }`; pārklājuma slāņi `relief`, `contours`, `slope` ar autorību, caurspīdību un leģendu.

**Uz ko skatīties integrējot:**

- Abi ziemeļu režīmi: ģeometriju rēķina no vietām, nevis ekrāna. Horizontāles ir vektors, ko liek caur `north-view.js` plakni; ēnojuma flīzes pārliek `reproject-tiles.js`.
- **Platība un mērogs:** rāda platību dabā; drukā un ar lineālu izmērītā atšķiras mazāk par 0,1 %.
- **Simulēts režģis:** augstums un platība paliek īstie; ja uzdevums ir simulētā mērogā, to skaidri pasaka vai funkciju izslēdz.
- **Karte tikai ar mērogu:** platība jā, augstums nē. **Nekalibrēta karte:** ne viens, ne otrs.
- Krustotām malām platību nerāda. Ārpus datiem un bez tīkla raksta «Augstuma datu nav», nevis 0.
- Dalībniekam augstumu, slīpumu un platību rāda tikai ar vadītāja atļauju: citādi tā ir gatava atbilde.
- Topo 1:10 000 un 1:50 000 kartē horizontāles jau ir iedrukātas; otrs slānis virsū jābrīdina.

## 7. Kas nav pārbaudīts

LVM un melioracija.lv serveri (no šīs vides savienojums pārtrūkst), LĢIA WMS ar licenci, LĢIA hidrogrāfijas faili, mākoņa izmaksas lielai apstrādei, telefons, druka. Nobīde pārbaudīta tikai divās lapās. Slīpuma klases piemēros ir ieteikums, nevis standarts.

## 8. Lēmumi īpašniekam

1. Atļaut reljefa datu krātuvi un izmēģinājuma teritoriju? Ieteikums: jā, pēc kopīgās aprobācijas; teritoriju izvēlas īpašnieks.
2. Nosūtīt LĢIA jautājumu par 20 m modeļa nobīdi un LVM par ēnojuma slāņa lietošanu? Ieteikums: jā; sūta īpašnieks.
3. Kas aizstāj Open-Meteo, ja RouteMaster kļūst par maksas produktu? Ieteikums: savi LĢIA dati Latvijai.
