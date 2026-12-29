# Kartogrāfiskie apzīmējumi: kopīgā bibliotēka un karšu slāņi

Tēmas dokuments un darba nodošanas lapa. Ar to, [STUDIO-STATUS.md](STUDIO-STATUS.md) un [plānu](ROUTE-ROADMAP.md) (1F. posms) jāpietiek, lai darbu turpinātu cits izstrādātājs vai AI.

## 0. Kur apstājāmies

| Solis | Stāvoklis |
|---|---|
| Inventūra, vecā koda pārskats, avoti | gatavs (1., 2. un 3. sadaļa) |
| IOF kontrolpunktu aprakstu simboli 2024 (`iscd-2024`) | dati gatavi, zīmējumi salīdzināti ar oficiālo PDF |
| LĢIA 1:50 000 (`lgia-topo50`) | tiek veidots |
| Taktisko apzīmējumu mācību komplekts (`app6d`) | tiek veidots |
| Dzinēja kodols: ģeometrija, slāņi, leģenda, apraksti | tiek veidots |
| Studio cilne «Apzīmējumi», druka, testi | vēl nav sākts |

Darba zari: dzinējs `virtual-compass-v2` un RouteMaster, abos `claude/project-thread-ahz3y2`. Dzinēja mape: `engine/cartography/`.

## 1. Kas jau bija (nedublēt)

| Vajadzība | Kur ir | Ko dara jaunā sistēma |
|---|---|---|
| Punkti: 5 formas, izmērs, krāsa, uzraksti | dzinējs `map/symbol-shapes.js`, projekta `look` | paliek maršruta punktiem |
| Savs zīmēts simbols | `look.symbols`, Studio «Noformējums» | paliek |
| Zonas (aizliegta, bīstama, ieteicama) ar brīdinājumu par šķērsošanu | projekta `plan`, `map/zone-layer.js` | paliek; laukums apzīmējumu slānī maršrutu nevērtē |
| Maršruts, ceļš pa takām, GPX | projekts, `plan` | paliek |
| Druka, režģis, avota zīmes | `print/` | papildina ar slāņiem, leģendu un aprakstu lapu |
| Dalībnieka karte | `participant.js` | slāni dalībniekam ieslēdz vadītājs |

## 2. Vecā koda pārskats

Pārskatīts: V1 (`src/app/07-mission-planner-v43.js`, `08-mp4-pro-pack.js`, `src/style/10-tactical-router.css`), V1 privātais repozitorijs, V2 zari, arī `wip/local-uncommitted-2026-12-22`, `v2/docs/V2-MIGRATION-ROADMAP.md`. Vecie repozitoriji nav mainīti.

| Iestrāde | Stāvoklis vecajā kodā | Lēmums |
|---|---|---|
| NATO taktiskie apzīmējumi | **nav nevienā zarā** | jauns, 3. sadaļa |
| Bultas, līknes, piezīmes, brīvi laukumi | **nav nevienā zarā** | jauns |
| `10-tactical-router.css` | tikai tumšs krāsu salikums maršruta panelim | neņem; Studio ir sava tēma |
| Zonas ar klikšķiem un dubultklikšķi | ir V1 | jau Studio; zīmēšanas gaitu lieto arī līnijām un laukumiem, papildināta ar stūru vilkšanu un jaunu stūri malas vidū |
| Zīmēšanas lauciņš savam simbolam | ir V2 | jau Studio |
| Projekta varianti A un B (`mp4pro@1`) | ir V1 | mācību situācijas glabā kā atsevišķas kartes kopijas; variantu saraksts ir vēlāks posms |
| Pārklājuma slāņi | ir V1, tikai redzams vai nē | uzlabots: katram slānim atsevišķi «Redzams», «Drukā», «Dalībniekam» |

## 3. Avoti, versijas un tiesības

| Komplekts | Standarts | No kurienes zīmējums | Tiesības |
|---|---|---|---|
| `iscd-2024` | IOF International Specification for Control Descriptions 2024 | Purple Pen simbolu fails, pārnumurēts pēc IOF 2024 un salīdzināts ar oficiālā PDF 6.–17. lapu | BSD 3 punktu licence |
| `lgia-topo50` | LĢIA «Apzīmējumi topogrāfiskajai kartei mērogā 1:50 000», kartes civilajai versijai, 4. izdevums, 2007 | oficiālā kataloga PDF vektori 1:1 | © LĢIA. Licences paziņojuma katalogam nav. Īpašnieks nolēma zīmējumus iekļaut; **pirms publiskas izdošanas jāsaskaņo ar LĢIA** |
| `app6d` | NATO APP-6(D), kodi pēc 20 ciparu SIDC | `milsymbol` 3.0.7; nosaukumi no `stanag-app6` 0.2.0 | abi MIT |

Neko neizdomā: kods, angliskais nosaukums, izmērs un krāsa ir no avota. Latviskie nosaukumi: LĢIA oficiāli; IOF un APP-6 ir **darba tulkojums**, ko īpašniekam jāpārskata.

Vēl nav komplektā: ISOM 2017-2 un ISSprOM 2019-2 kartes simboli (vajag oficiālo tekstu ar izmēriem; IOF lapa automātiski neatveras), LOF papildinājumi (atsevišķs LOF standarts nav atrasts, LOF lieto IOF), LĢIA 1:2000, 1:10 000, 1:25 000 un 1:100 000. OpenOrienteering Mapper datus neņem GPL licences dēļ.
