// Praktiskās aprobācijas soļi. Šis ir vienīgais to saraksts; docs/ROUTEGO-STATUS.md 11. sadaļa norāda uz šejieni.
const routeGoSteps = [
    { title: 'Pie datora', time: 'ap 15 minūtēm, viss vienā pārlūkā', steps: [
        ['paraugi', 'Šīs lapas augšā nospied «Sagatavot paraugus».', 'Parādās astoņas distances. Rogainingā jau ir seši izdomāti rezultāti.'],
        ['secība', '1. distancē nospied «Sākt šajā ierīcē», ieraksti izdomātu vārdu un sāc. Tad šajā lapā atver «KP zīmes» un pie 32 nospied «Noskenēt šajā ierīcē».', '32 netiek pieņemts, jo pirms tā jābūt 31.'],
        ['finišs', 'Tāpat atzīmē 31, vēlreiz 31, tad F. Pēc brīdinājuma turpini un pabeidz ar 32, 33, F.', 'Otrais 31 netiek ieskaitīts. Finišs brīdina, ka trūkst KP. Beigās redzams laiks un «Rezultāts nosūtīts».'],
        ['nodošana', 'Atver «Rezultāti RouteMaster», atver darbu un apstiprini to.', 'Tur ir viens rezultāts ar laiku, KP un atzīmēšanās veidu. Pēc pārlādes tas joprojām ir viens.'],
        ['gps-galds', 'Ieslēdz «Simulēt GPS» un sāc 2. distanci. Simulācijas laukā izvēlies punktu 31 ar attālumu 45 m, tad 20 m, tad precizitāti 20 m.', 'Poga «Atzīmēt 31» parādās tikai 20 m attālumā ar labu precizitāti, un pati nekas neatzīmējas.'],
        ['gps-auto-galds', 'Ar ieslēgtu «Simulēt GPS» sāc distanci 2A un izvēlies punktu 31 ar attālumu 0 m. Neko nespied.', 'Pēc dažām sekundēm 31 atzīmējas pats. Finišā poga jānospiež pašam.'],
        ['sods', 'Sāc 5. distanci, atzīmē 31, nospied «Pārtīt laiku par 5 min», tad atzīmē F un apstiprini. Skati rezultātu RouteGo.', 'Punkti 5, no tiem atņemts sods par kavējumu un par vienu neapmeklētu KP. Rezultāts nav zem 0.'],
        ['diskvalifikācija', '5. distancē nospied «Jauns mēģinājums», sāc un pārtin laiku divas reizes, tad finišē.', 'Vadītāja skatā statuss ir «Diskvalificēts».'],
        ['neitrālais-laiks', 'Sāc distanci 5A un atzīmē 31. Nospied «Pārtīt laiku par 5 min», tad atzīmē 32 un F. Skati rezultātu RouteGo.', 'Pēc 31 pulkstenis stāv un rāda, cik vēl. Rezultātā atsevišķi ir neto laiks un kopējais laiks.'],
        ['salīdzināšana', '4. distancē atver «Iestatījumi» un sadaļu «Rezultāti». Paslēp vārdus un lejupielādē CSV.', 'Redzama vietu tabula un posmu laiki. Failā vārdu nav.'],
        ['rogainings', '4. distancē atver «Vadītāja skats».', 'Lūši ir pirmie ar 90 punktiem, Bebriem ir sods, Vāveres diskvalificētas, Zaķi izstājušies, Caunām rakstīts «Pārbaudi».'],
        ['iestatījumi', 'Jebkurai distancei atver «Iestatījumi», nomaini visu, ko vajag, un saglabā. Tad «Saglabāt kā sagatavi» un paņem to citā distancē.', 'Visi noteikumi pārnesti. Jau izdotā versija nav mainījusies.']] },
    { title: 'Dators un telefons', time: 'ap 15 minūtēm', steps: [
        ['telefons', 'Ar telefona kameru no datora ekrāna noskenē 1. distances starta kodu. Piekļuves frāzi telefonā ievadi vienu reizi.', 'Atveras distance ar noteikumiem. Pēc vārda lapa pasaka, vai viss ir telefonā.'],
        ['kamera', 'Telefonā ieslēdz lidmašīnas režīmu, sāc un skenē KP zīmes no datora ekrāna. Vienu punktu atzīmē ar rakstīto kodu.', 'Atzīmes strādā bez interneta. Pēc lapas aizvēršanas un atvēršanas laiks un atzīmes ir saglabājušās.'],
        ['qr-nodošana', 'Finišē bez interneta. Datorā atver RouteMaster «Iesniegumi» un ar datora kameru nolasi rezultātu no telefona. Tad telefonā ieslēdz internetu.', 'Rezultāts ir saņemts vienu reizi, arī pēc nosūtīšanas internetā.'],
        ['fails', '6. distancē «Vadītāja skatā» lejupielādē kartes failu, nosūti to telefonam kopā ar saiti un atver.', 'Karte telefonā strādā bez interneta. Redzami četri atļautie instrumenti; koordinātu noteicējs vispirms prasa izvēlēties mērogu, un pareizais ir 1 : 5000.'],
        ['izvietotājs', '1. distancē «Vadītāja skatā» nospied «Rādīt izvietotāja QR» un atver to telefonā.', 'Redzams visu punktu saraksts, un katru var atzīmēt kā izvietotu.']] },
    { title: 'Ārā', time: 'ap 30 minūtēm, laukums vai parks ap 250 × 200 m', steps: [
        ['ap-mani', 'Telefonā atver šo lapu, izslēdz simulāciju un nospied «Sagatavot ap manu vietu».', 'Visas distances tagad ir ap vietu, kur stāvi. Pārliecinies, ka punkti ir droši sasniedzami.'],
        ['gps-ārā', 'Izej 2. distanci ar «Sākt šajā ierīcē». Pie katra punkta pieraksti attālumu un precizitāti, ko rāda telefons.', 'Pogu piedāvā tikai pie punkta. Ja precizitāte ir sliktāka par 15 m, lapa to pasaka.'],
        ['gps-auto-ārā', 'Izej distanci 2A ar ieslēgtu telefona ekrānu un pie pogām nepieskaries. Vienam punktam paej garām tālāk par 30 m.', 'KP atzīmējas pats, kad dažas sekundes esi pie tā, un neatzīmējas garāmejot. Pieraksti telefonu, attālumu un cik ilgi bija jāgaida.'],
        ['bez-tīkla', 'Izej 6. distanci lidmašīnas režīmā. Vispirms ielādē kartes failu.', 'Karte un tava vieta tajā ir redzama. Fona zīmējums ir izdomāts, tāpēc ar apkārtni nesakrīt.'],
        ['zīmes', 'Izdrukā 1. distances KP zīmes («Iestatījumi» un «KP zīmes»), izliec un noskenē tās saulē un ēnā.', 'QR nolasās, rakstītais kods ir salasāms.'],
        ['izskats', 'Apskati dalībnieka lapu saulē, tumšajā izskatā un angliski.', 'Viss salasāms un ar vienu roku nospiežams.']] }
];
