> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Vecā RouteCheck funkciju paritāte RouteMaster saimē

Katra vecā RouteCheck funkcija un ceļš uz to jaunajā saimē. Statuss: ✅ ir un pārbaudīts · 🔶 ir, bet ceļš vai noformējums jāuzlabo · ⏳ nav.

| Vecā RouteCheck funkcija | Kur tagad | Ceļš no Master | Statuss |
|---|---|---|---|
| Kartītes redaktors (posmi, pareizās atbildes) | RouteCards «Maršruta kartīte» | Pārskats → «Jauna kartīte»; aktivitātes rindā «Kartīte»; izvēlne «Moduļi» | ✅ |
| Vērtēšana un laiks (pielaides, punkti, AP/DA/NA, balles) | RouteCards «Vērtēšana un laiks» | aktivitātes rindā «Kartīte» → izvēlne | ✅ |
| Visi uzdevumi (kartīte → grupas → pārkārtojumi) | RouteCards «Visi uzdevumi» (koks, meklēšana) | izvēlne «Moduļi» → «RouteCards · Visi uzdevumi» | ✅ V5.8 |
| Grupas pievienošana, «Sākt», «Beigt nodarbību» | RouteCards «Uzdevuma QR» | aktivitātes rindā «QR un prezentācija» | ✅ |
| Uzdevuma QR, prezentācija, pilnekrāns | RouteCards «Uzdevuma QR» | tas pats | ✅ (zīmols RouteWrite V5.7.5) |
| Īsais kods uzdevumam | RouteCards «Uzdevuma QR» → «Rādīt īso kodu» | tas pats | ✅ V5.9 (Apps Script) |
| Izglītojamā skats / simulācija, simulācijas QR telefonam | RouteCards «Izglītojamā skats» | Master «Simulācijas» | ✅ |
| Darbu saņemšana (kamera, attēls, ielīmēšana) | Master «Iesniegumi» un RouteCheck «Saņemt darbus» | Pārskats → «Saņemt darbus» | ✅ |
| Darbi, ko ierīce nevar atvērt (bijušais «Gaida apstrādi») | RouteCheck / RouteCards «Saņemt…» | tas pats | ✅ V5.8 (skaidrojums) |
| Pārsūtīšana telefons → dators (QR virkne, fails) | RouteCheck/RouteCards «Pārsūtīšana» | izvēlne «Vispārīgi» | 🔶 posms C (telefons kā skeneris) |
| Rezultātu pārskats (saraksts, filtri, personu meklēšana, posmu tabula) | RouteCheck «Rezultāti» | rezultātu rindā vārds / «Atvērt RouteCheck pārskatā» | ✅ |
| Rezultāti vienā tabulā visām grupām | Master «Rezultāti» | izvēlne «Rezultāti» | ✅ V5.8 (jaunums) |
| «Kam pievērst uzmanību», līdzības, darbību žurnāls | RouteCheck «Rezultāti» | tas pats | ✅ |
| CSV, CSV pa laukiem, drukāt | RouteCheck «Rezultāti» | tas pats; Master CSV atzīmētajiem vai rādītajiem | ✅ V5.9 |
| Rādīt rezultātu izglītojamajam (QR), kopsavilkums | RouteCheck «Rezultāti» (augšā) | tas pats | ✅ |
| Rezultātu prezentācija | RouteCheck «Rezultāti» → «Rādīt rezultātus prezentācijā» | tas pats | ✅ |
| Pārkārtot darbu | RouteCheck → RouteCards «Pārkārtot darbu» | aktivitātes/rezultātu rindā «Pārkārtot» | ✅ V5.8 |
| Pārkāpumi (incidenti), atbloķēšana | RouteCards «Pārkāpumi» | Master «Incidenti» (skaitītājs izvēlnē) | ✅ |
| Labošanas atļaujas | RouteCards «Atļaujas» | Master «Incidenti» | ✅ |
| Dzēšana ar slīdni un kodu | RouteCards, Master (aktivitāte, visi dati) | — | ✅ (V5.9: logs vispirms rāda datus) |
| Atzīmēšana vairākiem | RouteCards saraksti un QR lapa; Master rezultāti un aktivitātes | — | ✅ V5.9 |
| Dati un kopija (JSON v4, atjaunošana) | RouteCards/RouteCheck «Dati un kopija»; Master pilnā šifrētā kopija | Master «Dati un kopija» | ✅ |
| Google Drive sinhronizācija | Master «Iestatījumi» / «Dati un kopija» | mākonītis galvenē | ✅ testos ar imitāciju; reālā OAuth pārbaude jāveic lietotājam |
| Pārnešana uz citu ierīci / kolēģim | RouteCards/RouteCheck «Pārsūtīšana» | izvēlne «Vispārīgi» | ✅ |
| Iestatījumi (profils, skaņa, vadītāja pārbaude) | Master «Iestatījumi» un rīku «Iestatījumi» | Master «Iestatījumi» | ✅ |
| Kalkulators | rīku galvenē | — | ✅ |
| Instrukcija, Par rīku, privātums | Master un rīki | izvēlne «Vispārīgi» | ✅ |
| Izstrādātāja režīms (5× «Par rīku») | visi rīki → kopīgs panelis jaunā logā | 5× «Par rīku» | ✅ V5.7.5 |
| Attālināta iesniegšana bez QR | — | — | ✅ V5.9.5–V5.9.6 (aktivitātes izvēle; saņemšana visās Master lapās; jāpārbauda reālā nodarbībā) |
