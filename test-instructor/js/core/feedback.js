// Rezultāta kods izglītojamajam (6.3).
// Nodarbību vadītājs parāda QR; izglītojamais to atver savā telefonā tajā pašā pārlūkā, kurā pildīja darbu.
// Saturs: kopējais rezultāts un katram laukam — precīzi / pielaidē / kļūda ar aptuvenu novirzi (intervālā, bez zīmes).
// Pareizās atbildes netiek iekļautas, un no intervāla tās nevar atjaunot.
// Šifrēts ar atslēgu no uzdevuma ID un izglītojamā mēģinājuma ID — atvērt var tikai izglītojamā paša ierīce.
// Vecās versijas izmanto exp; RouteWrite skata termiņu nosaka pirmā saņemšana šajā pārlūkā.
const FB_MINUTES = 20, FB_INFO = 'routecheck-fb1|';
// Kodi: 0 nevērtē, 1 precīzi, 2 pielaidē, 3 nav atbildes, 4 nepareizs formāts, 5–8 novirzes intervāls (leņķis, attālums), 9 atšķirīgs teksts.
// 6.12 (v: 2): koordinātēm — kura daļa nepareiza (10 X, 11 Y, 12 X un Y, 13 X un Y sajaukti vietām), jo rīks salīdzina ciparus.
// Kodi rindā glabājas kā base36 zīmes (v1 — cipari 0–9, saderīgi).
const FB_BANDS = {
    coord: [uiText('nobīde līdz 100 m'), uiText('nobīde 100–300 m'), uiText('nobīde 300 m – 1 km'), uiText('nobīde vairāk nekā 1 km')],
    angle: [uiText('novirze līdz 10°'), 'novirze 10–30°', 'novirze 30–90°', uiText('novirze vairāk nekā 90°')],
    distance: [uiText('novirze līdz 10 %'), 'novirze 10–25 %', 'novirze 25–50 %', uiText('novirze vairāk nekā 50 %')]
};
const fbKind = k => k === 'from' || k === 'to' ? 'coord' : k === 'angle' || k === 'distance' ? k : '';
function band(x, lims) { let i = 0; while (i < lims.length && x > lims[i]) i++; return i; }
// 6.19: kļūdas iemesls. row — posma šūnas (lai atpazītu sajauktus „no”/„uz”), t — posma pielaides.
// Jaunie kodi: 18 leņķis ~180°, 19 ~90°, 20 mērīts pretēji pulksteņa rādītājam, 21 leņķis neprecīzs,
// 22 attālums ×10, 23 ×1000 (km), 24 ×2 (cits mērogs), 25 attālums neprecīzs, 26 koordinātes neprecīzas, 27 ievadīts otrs punkts,
// 28 atbilžu summa ap 180° (v + p ≈ 180°), 29 kvadrāta numura cipari otrādi (25 → 52), 30 divi blakus cipari otrādi,
// 31 punkta cipari kvadrātā otrādi (37 → 73). Otrai daļai jābūt pareizai vai gandrīz pareizai. Kodi 32–35 ir ciparu grupējumi. 6.19.1: skaidrojumi arī novirzes intervāliem (5–8) un X/Y kļūdām (10–12).
function fbCode(c, k, digits = 8, row = null, t = null) {
    if (c.s === 'off') return 0;
    if (c.s === 'ok') return 1;
    if (c.s === 'near') return 2;
    const v = String(c.v ?? '').trim(), p = String(c.p ?? '').trim();
    if (!v) return 3;
    const kind = fbKind(k);
    if (!kind) return 9;
    if (kind === 'coord') {
        if (!validCoordinate(v, digits) || !validCoordinate(p, digits)) return 4;
        const half = digits / 2;
        const vx = v.slice(0, half), vy = v.slice(half), px = p.slice(0, half), py = p.slice(half);
        const other = String(row?.[k === 'from' ? 'to' : 'from']?.p ?? '').trim();
        if (other && v === other) return 27;
        if (vx === py && vy === px) return 13;
        const unit = 10 ** (5 - half), floor = Math.floor(100 / unit), dx0 = Math.abs(+vx - +px), dy0 = Math.abs(+vy - +py);
        const nearCoord = t && Number.isFinite(+t.x) && Number.isFinite(+t.y) && dx0 <= Math.max(3 * +t.x, floor) && dy0 <= Math.max(3 * +t.y, floor);
        if (half === 2) return vx !== px && vy !== py ? 12 : vx !== px ? 10 : 11;
        const gx = vx.slice(0, 2), gy = vy.slice(0, 2), pgx = px.slice(0, 2), pgy = py.slice(0, 2);
        const dx = vx.slice(2), dy = vy.slice(2), pdx = px.slice(2), pdy = py.slice(2);
        const arrangements = [pgx + pgy + pdx + pdy, pdx + pdy + pgx + pgy, pdx + pgx + pdy + pgy, pgx + pgy + pdy + pdx];
        // Atpazīst iesniegto ciparu izkārtojumu; rakstīšanas laiki un starpvērtības te nav zināmas.
        const arrangement = arrangements.indexOf(v);
        if (arrangement >= 0 && arrangement === arrangements.lastIndexOf(v)) return 32 + arrangement;
        if (pgx !== pgy && gx === pgy && gy === pgx && dx === pdx && dy === pdy) return 14;
        if (pdx !== pdy && gx === pgx && gy === pgy && dx === pdy && dy === pdx) return 15;
        // 6.19.1: katru daļu (X, Y) vērtē atsevišķi — atrod ciparu apmaiņas vienā daļā, ja otra daļa ir pareiza vai gandrīz pareiza.
        const ptNear = (a, b, tl) => Math.abs(+a - +b) <= Math.max(3 * (+tl || 0), floor);
        const rev2 = a => a.length === 2 && a[0] !== a[1] ? a[1] + a[0] : null;
        const partKind = (va, pa, tl) => {
            if (va === pa) return 'ok';
            const sq = half >= 3 ? 2 : half, vs = va.slice(0, sq), ps = pa.slice(0, sq), vp = va.slice(sq), pp = pa.slice(sq);
            if (vs === ps && rev2(pp) === vp) return 'ptFlip';
            if (rev2(ps) === vs && ptNear(vp, pp, tl)) return 'sqFlip';
            if ([...pa].some((_, i) => i < pa.length - 1 && pa[i] !== pa[i + 1] && pa.slice(0, i) + pa[i + 1] + pa[i] + pa.slice(i + 2) === va)) return 'swap';
            return ptNear(va, pa, tl) ? 'near' : 'wrong';
        };
        if (t) {
            const kx = partKind(vx, px, t.x), ky = partKind(vy, py, t.y), fine = k => k === 'ok' || k === 'near';
            const one = kind => (kx === kind && fine(ky)) || (ky === kind && fine(kx));
            if (one('sqFlip')) return 29;
            if (one('ptFlip')) return 31;
            if (one('swap')) return 30;
        }
        if (nearCoord && gx === pgx && gy === pgy) return 26;
        if ((gx !== pgx || gy !== pgy) && dx === pdx && dy === pdy) return 16;
        if (gx === pgx && gy === pgy) return 17;
        return vx !== px && vy !== py ? 12 : vx !== px ? 10 : 11;
    }
    const vN = Number(v.replace(',', '.')), pN = Number(p.replace(',', '.'));
    if (!isNum(v, kind === 'angle' ? 360 : Infinity) || !isNum(p, kind === 'angle' ? 360 : Infinity)) return 4;
    if (kind === 'angle') {
        const ad = Math.abs(((vN - pN + 540) % 360) - 180), tol = Math.max(0, +t?.angle || 0), m = Math.max(tol, 5);
        if (t && ad <= Math.max(3 * tol, 10)) return 21;
        if (ad >= 180 - m) return 18;
        if (Math.abs(ad - 90) <= m) return 19;
        const mirror = (vN + pN) % 360;
        if (ad > 2 * m && Math.min(mirror, 360 - mirror) <= m) return 20;
        if (ad > 2 * m && Math.abs((vN + pN) % 360 - 180) <= m) return 28;
        return 5 + band(ad, [10, 30, 90]);
    }
    if (pN > 0 && vN > 0) {
        const ratio = vN / pN, near = x => Math.abs(ratio / x - 1) <= 0.1, tol = t ? distTol(t) : NaN;
        if (Number.isFinite(tol) && Math.abs(vN - pN) <= Math.max(3 * tol, 0.1 * pN)) return 25;
        if (near(1000) || near(0.001)) return 23;
        if (near(10) || near(0.1)) return 22;
        if (near(2) || near(0.5)) return 24;
    }
    return 5 + band(pN > 0 ? Math.abs(vN - pN) / pN * 100 : 100, [10, 25, 50]);
}
const FB_COORD = {
    12: uiText('Pārbaudi X un Y koordinātes'),
    13: uiText('X un Y sajaukti vietām'),
    14: uiText('Kvadrāta X un Y sajaukti vietām'),
    15: uiText('Punkta X un Y kvadrātā sajaukti vietām'),
    16: uiText('Pārbaudi kilometra kvadrāta koordinātes'),
    17: uiText('Kvadrāts sakrīt. Pārbaudi punkta koordinātes tajā'),
    26: uiText('Kvadrāts pareizs, punkts noteikts neprecīzi'),
    29: uiText('Kvadrāta numura cipari ierakstīti otrādi'),
    30: uiText('Divi blakus cipari ierakstīti otrādi'),
    31: uiText('Kvadrāts pareizs, punkta cipari kvadrātā ierakstīti otrādi'),
    27: uiText('Ievadītas otra punkta koordinātes („no” un „uz” sajaukti)'),
    32: uiText('Kvadrāta abi numuri ierakstīti sākumā'),
    33: uiText('Abi attālumi kvadrātā ierakstīti sākumā'),
    34: uiText('Abās asīs attālums ierakstīts pirms kvadrāta numura'),
    35: uiText('Kvadrāta numuri grupēti, attālumi samainīti'),
};
const FB_SHORT = {
    18: () => uiText('Pretējs virziens (atšķirība ap 180°)'),
    19: () => uiText('Virziens pagriezts par ap 90°'),
    20: () => uiText('Mērīts pretēji pulksteņa rādītāja virzienam'),
    21: () => uiText('Neliela novirze no pareizā leņķa'),
    22: () => uiText('Attālums 10 reizes par lielu vai mazu'),
    23: () => uiText('Iespējama kilometru un metru sajaukšana'),
    24: () => uiText('Attālums apmēram divreiz lielāks vai mazāks'),
    25: () => uiText('Attālums nomērīts neprecīzi'),
    28: () => uiText('Leņķu summa ap 180°')
};
// Kas notika un kā labot: veids (neprecizitāte vai kļūda), skaidrojums un piemērs ar izdomātiem skaitļiem.
// Pareizās atbildes netiek rādītas — piemēri vienmēr ir izdomāti.
function fbSample(digits) {
    const half = digits / 2, x = '123490'.slice(0, half), y = '567821'.slice(0, half), sq = half >= 3 ? 2 : half;
    const c = (a, b) => a + '\u00a0' + b;
    return { half, x, y, sq, c, ok: c(x, y) };
}
function fbExplain(code, k, digits = 8) {
    const { half, x, y, sq, c, ok } = fbSample(digits), pt = (a, b) => a.slice(0, sq) + b.slice(sq);
    const mod = (a, i, d) => a.slice(0, i) + String((+a[i] + d + 10) % 10) + a.slice(i + 1);
    const ex = (good, bad) => uiText`Piemērs (izdomāti skaitļi): pareizi ${good}, ievadīts ${bad}.`;
    const e = {
        32: [uiText('Pirmie četri cipari atbilst X un Y kilometru kvadrāta numuriem. Pēc tiem seko abi attālumi kvadrātā. Raksti visu X daļu un tad visu Y daļu.'), ex(ok, x.slice(0, sq) + y.slice(0, sq) + x.slice(sq) + y.slice(sq))],
        33: [uiText('Ievadītie cipari sākas ar abiem attālumiem kvadrātā. Katras ass daļā vispirms raksti kilometru kvadrāta numuru un tad attālumu kvadrātā.'), ex(ok, x.slice(sq) + y.slice(sq) + x.slice(0, sq) + y.slice(0, sq))],
        34: [uiText('Katrā pusē attāluma cipari ir pirms kilometru kvadrāta numura. Abās asīs sāc ar kvadrāta numuru.'), ex(ok, x.slice(sq) + x.slice(0, sq) + y.slice(sq) + y.slice(0, sq))],
        35: [uiText('Abi kvadrāta numuri ir sākumā, un aiz tiem attālums Y ir pirms attāluma X. Raksti kvadrāta numuru un attālumu X daļā, tad to pašu Y daļā.'), ex(ok, x.slice(0, sq) + y.slice(0, sq) + y.slice(sq) + x.slice(sq))],
        13: [uiText('Koordinātes raksta noteiktā secībā: vispirms X — vertikālās līnijas numurs (ej pa labi), tad Y — horizontālās līnijas numurs (ej uz augšu). Šeit abas daļas ierakstītas otrādi.'), ex(ok, c(y, x))],
        14: [uiText('Punkta vieta kvadrātā ir pareiza, bet kilometru kvadrāta numuri (pirmie divi cipari katrā daļā) ierakstīti otrādi. Kvadrātu nolasa pēc tā apakšējā kreisā stūra: vispirms vertikālās līnijas numurs, tad horizontālās.'), ex(ok, c(pt(y, x), pt(x, y)))],
        15: [uiText('Kilometru kvadrāts ir pareizs, bet punkta attālumi kvadrātā (pēdējie cipari katrā daļā) ierakstīti otrādi. Kvadrātā vispirms mēri, cik tālu punkts ir pa labi no kreisās līnijas (X), tad cik augstu virs apakšējās līnijas (Y).'), ex(ok, c(pt(x, y), pt(y, x)))],
        16: [uiText('Punkta vieta kvadrātā ir pareiza, bet nolasīts cits kilometru kvadrāts. Bieži nolasa augšējo vai labo līniju. Kvadrāta numurs ir tā apakšējā kreisā stūra līniju numuri.'), ex(ok, c(mod(x, 1, 1), y))],
        17: [uiText('Kilometru kvadrāts ir pareizs, bet punkts tajā nomērīts nepareizi. Mēri no kvadrāta apakšējā kreisā stūra: pa labi (X) un uz augšu (Y). Lieto koordinātu mērītāju ar kartes mērogu.'), ex(ok, c(x.slice(0, sq) + '8'.repeat(half - sq), y.slice(0, sq) + '1'.repeat(half - sq)))],
        26: [uiText('Kvadrāta numuri sakrīt, bet punkta novietojums tajā ir nedaudz nobīdīts. Mēri līdz punkta centram.'), ex(ok, c(mod(x, half - 1, 1), mod(y, half - 1, -1)))],
        27: [uiText('Šajā laukā ierakstītas otra punkta koordinātes: „no” un „uz” sajaukti vai ierakstīti ne tajā laukā. „No” ir punkts, kur atrodies, „uz” — punkts, uz kuru ej.'), uiText`Piemērs (izdomāti skaitļi): „no” ${ok}, „uz” ${c('234509'.slice(0, half), '678912'.slice(0, half))} — „no” laukā ierakstīts ${c('234509'.slice(0, half), '678912'.slice(0, half))}.`],
        18: [uiText('Leņķis atšķiras par aptuveni 180°. Pārbaudi posma virzienu no sākuma punkta uz mērķi un atlasi kartes tīkla ziemeļus par 0°. Skaiti grādus pulksteņa rādītāja virzienā.'), ex('60°', '240°')],
        19: [uiText('Leņķis atšķiras par aptuveni 90°. Pārbaudi, vai kompasa kapsulas orientēšanas līnijas ir paralēlas kartes ziemeļu–dienvidu tīkla līnijām un 0° ir vērsts uz tīkla ziemeļiem.'), ex('60°', uiText('150° vai 330°'))],
        20: [uiText('Atbilde atbilst leņķim, kas skaitīts pretējā virzienā. No kartes tīkla ziemeļiem grādus skaiti pulksteņa rādītāja virzienā.'), ex('60°', '300°')],
        21: [uiText('Leņķis ir tuvu pareizajam. Izlīdzini kompasa pamatnes malu no sākuma punkta uz mērķi un kapsulas orientēšanas līnijas ar kartes tīklu. Nolasi grādus pie atskaites atzīmes.'), ex('60°', '68°')],
        22: [uiText('Atšķirība ir aptuveni desmitkārtīga. Pārbaudi kartē nolasīto mērvienību un pārrēķinu metros.'), ex(uiText('4,2 cm → 1050 m'), uiText('105 m vai 10 500 m'))],
        23: [uiText('Atšķirība ir aptuveni tūkstoškārtīga. Pārbaudi pārrēķinu starp kilometriem un metriem. Atbildi ieraksti metros.'), ex('1050', '1,05')],
        24: [uiText('Vērtības atšķiras aptuveni divas reizes. Pārbaudi kartes mērogu un pārrēķinu metros.'), ex(uiText('4 cm mērogā 1:25 000 = 1000 m'), uiText('2000 m (mērogs 1:50 000)'))],
        25: [uiText('Attālums ir tuvu pareizajam. Pārbaudi, vai lineāls savieno abu punktu centrus, un nolasījumu pārrēķini metros.'), ex('1050 m', '1200 m')],
        29: [uiText('Kilometru kvadrāta numura divi cipari ierakstīti otrādi (piem., 25 vietā 52), tāpēc punkts ir pavisam citā kvadrātā. Punkts kvadrātā nomērīts pareizi vai gandrīz pareizi. Nolasot līnijas numuru, raksti ciparus tādā secībā, kādā tie ir uzrakstīti kartes malā.'), ex(ok, c(x[1] + x[0] + x.slice(2), y))],
        30: [uiText('Divi blakus cipari ierakstīti otrādi — visticamāk, pārrakstīšanās kļūda, nevis mērīšanas kļūda. Pirms iesniegšanas pārlasi koordinātes cipars pa ciparam.'), ex(ok, c(half >= 3 ? x[0] + x[2] + x[1] + x.slice(3) : x[1] + x[0], y))],
        31: [uiText('Kilometru kvadrāts ir pareizs, bet punkta divi cipari kvadrātā vienā asī ierakstīti otrādi (piem., 37 vietā 73). Ar koordinātu mērītāju vispirms nolasi lielo iedaļu, tad mazo, un raksti tos šajā secībā.'), ex(ok, c(x.slice(0, half - 2) + x[half - 1] + x[half - 2], y))],
        28: [uiText('Ievadītais un pareizais leņķis kopā ir aptuveni 180°. Pārbaudi, kuru kartes tīkla virzienu izmantoji par 0° un kurā virzienā skaitīji.'), ex('60°', '120°')],
        10: [uiText('Nepareiza X daļa (pirmā puse) — punkts nobīdīts pa labi vai pa kreisi. Iespējamie iemesli: nolasīta vertikālā līnija pa labi no punkta, nevis pa kreisi; attālums mērīts no labās līnijas; cipars kļūdaini pārrakstīts. X vienmēr nolasa no tuvākās vertikālās līnijas pa kreisi no punkta.'), ex(ok, c(mod(x, sq - 1, 1), y))],
        11: [uiText('Nepareiza Y daļa (otrā puse) — punkts nobīdīts uz augšu vai uz leju. Iespējamie iemesli: nolasīta horizontālā līnija virs punkta, nevis zem tā; attālums mērīts no augšējās līnijas uz leju; cipars kļūdaini pārrakstīts. Y vienmēr nolasa no tuvākās horizontālās līnijas zem punkta.'), ex(ok, c(x, mod(y, sq - 1, 1)))],
        12: [uiText('Nepareizas abas daļas. Iespējamie iemesli: noteikts cits punkts (blakus kontrolpunkts vai līdzīgs objekts kartē); ierakstītas cita posma koordinātes; sajaukts, kurš punkts ir „no” un kurš „uz”. Vispirms kartē atrodi pareizo punktu pēc apraksta, tad nolasi tā koordinātes.'), ex(ok, c(mod(x, sq - 1, 2), mod(y, sq - 1, -1)))],
        angle5: [uiText('Leņķa novirze ir neliela. Pārbaudi kompasa pamatnes novietojumu un nolasījumu pie atskaites atzīmes.'), ex('60°', '66°')],
        angle6: [uiText('Pārbaudi, vai kompasa mala savieno abu punktu centrus un kapsulas orientēšanas līnijas ir paralēlas kartes ziemeļu–dienvidu tīkla līnijām.'), ex('60°', '80°')],
        angle7: [uiText('Pārbaudi, vai kompasa pamatnes mala savieno pareizos posma punktus un virziena bulta ir no sākuma uz mērķi.'), ex('60°', '110°')],
        angle8: [uiText('Pārbaudi posma virzienu pēc kartes tīkla: 0° uz ziemeļiem, 90° uz austrumiem, 180° uz dienvidiem un 270° uz rietumiem. Tad atkārto mērījumu no sākuma uz mērķi.'), ex('60°', '200°')],
        distance5: [uiText('Attālums gandrīz pareizs, bet nomērīts neprecīzi. Liec lineālu no punkta centra līdz punkta centram un nolasi milimetros.'), ex('1050 m', '1120 m')],
        distance6: [uiText('Attālums aptuveni pareizs, bet novirze ir liela. Iespējamie iemesli: mērīts no punkta malas, nevis centra; lineāls nebija taisni starp punktiem; nolasīti tikai pilni centimetri bez milimetriem; noapaļots pārāk rupji pārrēķinā.'), ex('1050 m', '1250 m')],
        distance7: [uiText('Attālums būtiski atšķiras. Iespējamie iemesli: mērīts līdz citam punktam; mērīts no lineāla malas, nevis no 0 atzīmes; kļūda, reizinot ar mērogu. Pārbaudi: mērogā 1:25 000 1 mm kartē ir 25 m dabā.'), ex('1050 m', '1500 m')],
        distance8: [uiText('Attālums pavisam cits. Iespējamie iemesli: nomērīts cits posms vai ierakstīts ne tajā rindā; kļūda mēroga pārrēķinā (cm kartē × mērogs ÷ 100 = m dabā); mērīts ar citu mērvienību. Pārbaudi ar aci, vai attālums atbilst posma garumam kartē.'), ex('1050 m', '2600 m')]
    }[code >= 5 && code <= 8 ? fbKind(k) + code : code];
    if (!e) return null;
    const precise = fbImprecise(code);
    return { type: precise ? 'imp' : 'bad', label: precise ? uiText('Neprecīzi') : uiText('Kļūda'), body: e[0], example: e[1] };
}
// Nodarbību vadītājam (6.19.1): tas pats iemesls trešajā personā — par izglītojamo, bez uzrunas „tu”.
function fbInstructor(code, k) {
    const kind = fbKind(k), key = code >= 5 && code <= 8 ? kind + code : code;
    const d = {
        3: [uiText('Nav atbildes'), ''],
        4: [uiText('Nepareizs formāts'), uiText('Izglītojamais ierakstījis atbildi nepareizā formā.')],
        9: [uiText('Teksts neatbilst'), ''],
        10: [uiText('Nepareiza X daļa'), uiText('Izglītojamais nepareizi noteicis X (pirmo pusi) — punkts nobīdīts pa labi vai pa kreisi. Iespējams, nolasīta vertikālā līnija pa labi no punkta, mērīts no labās līnijas vai cipars kļūdaini pārrakstīts.')],
        11: [uiText('Nepareiza Y daļa'), uiText('Izglītojamais nepareizi noteicis Y (otro pusi) — punkts nobīdīts uz augšu vai uz leju. Iespējams, nolasīta horizontālā līnija virs punkta, mērīts no augšējās līnijas vai cipars kļūdaini pārrakstīts.')],
        12: [uiText('Nepareizas abas daļas'), uiText('Izglītojamais, visticamāk, noteicis citu punktu (blakus kontrolpunktu vai līdzīgu objektu), ierakstījis cita posma koordinātes vai sajaucis „no” un „uz”.')],
        32: [uiText('Kvadrāta abi numuri ierakstīti sākumā'), uiText('Pirmie četri cipari atbilst X un Y kilometru kvadrāta numuriem; pēc tiem seko attālumi kvadrātā. Šāds izkārtojums sajauc abu asu daļas.')],
        33: [uiText('Abi attālumi kvadrātā ierakstīti sākumā'), uiText('Ievadē abi attālumi kvadrātā ir pirms abiem kvadrāta numuriem.')],
        34: [uiText('Abās asīs attālums ierakstīts pirms kvadrāta numura'), uiText('Atbildes katrā pusē attāluma cipari ir pirms attiecīgā kvadrāta numura.')],
        35: [uiText('Kvadrāta numuri grupēti, attālumi samainīti'), uiText('Abi kvadrāta numuri ir sākumā, un aiz tiem attālums Y ir pirms attāluma X.')],
        13: [uiText('X un Y sajaukti vietām'), uiText('Izglītojamais ierakstījis vispirms Y, tad X. Pareizā secība: vispirms vertikālās līnijas numurs (pa labi), tad horizontālās (uz augšu).')],
        14: [uiText('Kvadrāta X un Y sajaukti vietām'), uiText('Punkta vieta kvadrātā ir pareiza, bet izglītojamais sajaucis kilometru kvadrāta numurus starp X un Y.')],
        15: [uiText('Punkta X un Y kvadrātā sajaukti vietām'), uiText('Kvadrāts ir pareizs, bet izglītojamais sajaucis punkta attālumus kvadrātā starp X un Y.')],
        16: [uiText('Nolasīts cits kilometru kvadrāts'), uiText('Punkts kvadrātā ir pareizs, bet izglītojamais nolasījis cita kvadrāta numuru — bieži augšējo vai labo līniju, nevis kvadrāta apakšējo kreiso stūri.')],
        17: [uiText('Kvadrāts pareizs, punkts tajā nepareizs'), uiText('Izglītojamais atradis pareizo kvadrātu, bet punktu tajā nomērījis nepareizi — iespējams, mērījis no cita stūra vai ar cita mēroga mērītāju.')],
        26: [uiText('Punkts nomērīts neprecīzi'), uiText('Kvadrāta numuri sakrīt, bet punkta novietojums tajā ir nedaudz nobīdīts.')],
        27: [uiText('Ierakstītas otra punkta koordinātes'), uiText('Izglītojamais šajā laukā ierakstījis otra posma punkta koordinātes — sajaukti „no” un „uz” vai ierakstīts ne tajā laukā.')],
        29: [uiText('Kvadrāta numura cipari otrādi'), uiText('Izglītojamais kilometru kvadrāta numuru ierakstījis otrādi (piem., 25 kā 52), tāpēc punkts ir citā kvadrātā. Punkts kvadrātā nomērīts pareizi vai gandrīz pareizi.')],
        30: [uiText('Divi blakus cipari otrādi'), uiText('Visticamāk, pārrakstīšanās, nevis mērīšanas kļūda — izglītojamais divus blakus ciparus ierakstījis otrādi.')],
        31: [uiText('Punkta cipari kvadrātā otrādi'), uiText('Kvadrāts ir pareizs, bet izglītojamais vienā asī punkta ciparus kvadrātā ierakstījis otrādi (piem., 37 kā 73) — iespējams, nolasījis mazo iedaļu pirms lielās.')],
        18: [uiText('Pretējs virziens (ap 180°)'), uiText('Iespējams, mērīts pretējais posma virziens vai par atskaiti izmantots pretējais kartes tīkla virziens.')],
        19: [uiText('Virziens pagriezts par ap 90°'), uiText('Apmēram 90° starpība var rasties, par atskaiti izmantojot kartes tīkla austrumu vai rietumu virzienu.')],
        20: [uiText('Atbilst pretējam skaitīšanas virzienam'), uiText('Atbildes vērtība atbilst ievirzei, ko iegūst, grādus skaitot pretēji pulksteņa rādītāja virzienam.')],
        21: [uiText('Neliela novirze no pareizā leņķa'), uiText('Nelielu novirzi var radīt kompasa novietojums, nolasījums pie atskaites atzīmes vai pārrakstīšanās.')],
        28: [uiText('Leņķu summa ap 180°'), uiText('Ievadītais un pareizais leņķis kopā ir aptuveni 180°. Iespējama atskaites virziena maiņa.')],
        22: [uiText('Attālums 10 reizes par lielu vai mazu'), uiText('Atšķirība ir aptuveni desmitkārtīga. Iespējama centimetru un milimetru sajaukšana pārrēķinā.')],
        23: [uiText('Iespējama kilometru un metru sajaukšana'), uiText('Atšķirība ir aptuveni tūkstoškārtīga. Iespējama kilometru un metru sajaukšana.')],
        24: [uiText('Attālums apmēram divreiz lielāks vai mazāks'), uiText('Vērtības atšķiras aptuveni divas reizes. Iespējams, pārrēķinā izmantots cits kartes mērogs.')],
        25: [uiText('Attālums nomērīts neprecīzi'), uiText('Attālums ir tuvu pareizajam. Iespējama neliela atšķirība starp mērījuma atskaites punktiem, nolasījumu vai pārrēķinu.')],
        angle5: [uiText('Neliela leņķa novirze'), uiText('Pārbaudāms kompasa novietojums un leņķa nolasījums.')],
        angle6: [uiText('Leņķa novirze 10–30°'), uiText('Iespējama novirze, ja kompasa mala nesavieno punktu centrus vai kapsula nav izlīdzināta ar kartes tīklu.')],
        angle7: [uiText('Leņķa novirze 30–90°'), uiText('Iespējams, izvēlēti citi posma punkti vai kompasa kapsula nav orientēta pēc kartes tīkla.')],
        angle8: [uiText('Leņķa novirze vairāk par 90°'), uiText('Iespējams, sajaukts posma virziens vai par atskaiti izmantots cits kartes tīkla virziens.')],
        distance5: [uiText('Neliela attāluma novirze'), uiText('Attālums gandrīz pareizs, izglītojamais nomērījis neprecīzi.')],
        distance6: [uiText('Attāluma novirze 10–25 %'), uiText('Iespējams, izglītojamais mērījis no punkta malas, lineāls nebija taisni starp punktiem vai nolasīti tikai pilni centimetri.')],
        distance7: [uiText('Attāluma novirze 25–50 %'), uiText('Iespējams, izglītojamais mērījis līdz citam punktam, no lineāla malas vai kļūdījies, reizinot ar mērogu.')],
        distance8: [uiText('Attāluma novirze vairāk par 50 %'), uiText('Iespējams, izglītojamais nomērījis citu posmu, ierakstījis ne tajā rindā vai kļūdījies mēroga pārrēķinā.')]
    }[key];
    if (!d) return null;
    const imp = fbImprecise(code);
    return { type: imp ? 'imp' : 'bad', label: imp ? uiText('Neprecīzi') : uiText('Kļūda'), title: d[0], body: d[1] };
}
// Iemesla bloks: to pašu redz izglītojamais kopsavilkumā un nodarbību vadītājs rezultātu salīdzinājumā.
function fbExplainHtml(code, k, digits, title, legs = []) {
    const x = fbExplain(code, k, digits);
    if (!x) return '';
    const where = legs.length ? `<div class="fbx-whyl"><span>${legs.length === 1 ? uiText('Posms:') : uiText('Posmi:')}</span>${legs.map(l => `<b>${E(l)}</b>`).join('')}</div>` : '';
    return `<div class="fbx-why ${x.type}"><div class="fbx-whyh"><span class="fbx-tag ${x.type}">${E(x.label)}</span>${title ? `<b>${E(title)}</b>` : ''}</div>${where}<p>${E(x.body)}</p><p class="fbx-ex">${E(x.example)}</p></div>`;
}
function fbText(code, k, limits, digits = 8) {
    const kind = fbKind(k), tolerance = k === 'angle' ? limits?.[2] : limits?.[3];
    if (code >= 5 && code <= 8 && (kind === 'angle' || kind === 'distance') && Number.isFinite(tolerance)) {
        const unit = kind === 'angle' ? '°' : ' m';
        return uiText`Ārpus pielaides ±${fmtNum(tolerance)}${unit} (${FB_BANDS[kind][code - 5]})`;
    }
    if (FB_SHORT[code]) {
        const tol = kind === 'angle' ? limits?.[2] : limits?.[3], unit = kind === 'angle' ? '°' : ' m';
        return FB_SHORT[code]() + (Number.isFinite(tol) ? uiText` · ārpus pielaides ±${fmtNum(tol)}${unit}` : '');
    }
    const coordinateHint = code === 10 ? uiText`Pārbaudi X (pirmos ${digits / 2} ciparus)`
        : code === 11 ? uiText`Pārbaudi Y (pēdējos ${digits / 2} ciparus)` : FB_COORD[code];
    if (coordinateHint) {
        const [x, y] = Array.isArray(limits) ? limits : [];
        const limit = Number.isFinite(x) && Number.isFinite(y) ? uiText` · ārpus pielaides (X ±${fmtNum(x)}, Y ±${fmtNum(y)})` : '';
        return coordinateHint + limit;
    }
    if (code === 4 && kind === 'coord') return uiText`Jābūt ${digits} cipariem`;
    return ['', uiText('Precīzi'), uiText('Pielaidē'), uiText('Nav atbildes'), uiText('Nepareizs formāts'), ...[0, 1, 2, 3].map(i => FB_BANDS[fbKind(k)]?.[i] || uiText('Kļūda')), 'Neatbilst'][code] || '';
}
const fbDecode = (o, ch) => o.v >= 2 ? parseInt(ch, 36) || 0 : +ch || 0;
// 6.19.1: neprecīzi — ārpus pielaides, bet saprasts pareizi (vērtē kā kļūdu, rāda atsevišķā krāsā).
const fbImprecise = code => [5, 21, 25, 26].includes(code);
const fbTone = code => code === 1 ? 'ok' : code === 2 ? 'near' : fbImprecise(code) ? 'imp' : code ? 'bad' : 'off';
async function fbKey(taskId, attemptId) {
    const h = await crypto.subtle.digest('SHA-256', enc.encode(FB_INFO + taskId + '|' + attemptId));
    return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
// Rezultāta saturs (bez pareizajām atbildēm). Izmanto arī nodarbību vadītāja simulācija.
function feedbackData(s, pp = publicTask?.pts) {
    const digits = coordinateDigits(cfg.coordDigits);
    const r = assess(s), mk = markOf(r.pct), codes = r.rows.map((row, i) => fields.map(([k]) => fbCode(row[k], k, digits, row, refs[i] ? toler(refs[i]) : null))), empty = codes.flat().filter(c => c === 3).length;
    const limits = refs.map(ref => {
        const t = toler(ref);
        return [+t.x, +t.y, +t.angle, distTol(t)];
    });
    return { v: 2, ...(s.returnRevision ? { rev: s.returnRevision } : {}), ...(digits !== 8 ? { digits } : {}), tl: limits, exp: now() + FB_MINUTES * 60000, name: String(s.name || '').slice(0, 60), pct: r.pct, lv: mk.level, gr: mk.grade, pt: [r.points, r.total], c: [r.ok, r.near, r.bad - empty, empty], nc: Math.max(0, Math.min(100, +(cfg.nearCredit ?? 100))), ...(+s.dur > 0 ? { dur: Math.round(+s.dur) } : {}), f: fields.map(([k]) => k), ...(pp ? { pp } : {}), r: codes.map(row => row.map(c => c.toString(36)).join('')) };
}
// Arhīva rezultātu piesaista sākotnēji ģenerētajam mēģinājumam, ja iesniegumam trūkst uzdevuma ID.
const FB_ARCHIVE = '~archive';
const isArchiveAttempt = value => typeof value === 'string' && /^[A-Za-z0-9_-]{12}$/.test(value);
const feedbackTaskId = s => s?.id && (s.task || (isArchiveAttempt(s.id) ? FB_ARCHIVE : publicTask?.id));
async function feedbackLink(s) {
    const taskId = feedbackTaskId(s);
    if (!taskId) throw Error('Darbam trūkst datu, kas ļauj to sasaistīt ar izglītojamā ierīcē saglabāto mēģinājumu.');
    return encodeFeedback(taskId, s.id, feedbackData(s));
}
async function encodeFeedback(taskId, attemptId, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), key = await fbKey(taskId, attemptId);
    const raw = enc.encode(JSON.stringify(data)), z = await zip(raw), body = z && z.length < raw.length ? new Uint8Array([1, ...z]) : new Uint8Array([0, ...raw]);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body));
    return link('result', taskId + '.' + b64(new Uint8Array([...iv, ...ct])));
}
// Izglītojamā pusē: atver saiti, izmantojot šajā pārlūkā saglabāto darbu.
let fbView = null, fbRouteHash = '';
function savedFeedbackAttempts(taskId, fromScanner) {
    const archived = taskId === FB_ARCHIVE;
    if (previewMode && !fromScanner) return [];
    if (previewMode || (!standalone && page === 'student' && fromScanner)) {
        // Lietotnes skeneris pārbauda ekrānā atvērto, jau iesniegto mēģinājumu.
        return page === 'student' && subview === 'sent' && packetLink && (archived ? isArchiveAttempt(attempt) : taskId === task().id) ? [{ attempt }] : [];
    }
    const records = archived
        ? (fromScanner ? [completionView] : completionIds().map(readCompletion))
        : [readCompletion(taskId)];
    return records.filter(record => record && !record.closed && typeof record.attempt === 'string' &&
        (!archived || isArchiveAttempt(record.attempt)));
}
async function openFeedback(value, { fromScanner = false, isCurrent = () => true } = {}) {
    const raw = extract(value, 'result'), dot = raw.lastIndexOf('.'), taskId = raw.slice(0, dot), data = unb64(raw.slice(dot + 1));
    if (dot < 1 || data.length < 30) throw Error('Rezultāta kods ir bojāts. Lūdz nodarbību vadītājam parādīt to vēlreiz.');
    if (!previewMode && readCompletion(taskId)?.closed) throw expiredStudentResult();
    const attempts = savedFeedbackAttempts(taskId, fromScanner);
    if (!attempts.length && !previewMode && taskId === FB_ARCHIVE && lastStudentCompletion()?.closed) throw expiredStudentResult();
    if (!attempts.length) throw Error('Šajā pārlūkā nav tava darba šim uzdevumam. Atver kodu tajā pašā telefonā un pārlūkā, kurā pildīji kartīti.');
    let body, matched;
    for (const resultAttempt of attempts) {
        try {
            body = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, await fbKey(taskId, resultAttempt.attempt), data.slice(12)));
            matched = resultAttempt;
            break;
        } catch { }
    }
    if (!body) throw Error('Šis rezultāts nav tavs vai ir no cita mēģinājuma. Pagaidi, kad nodarbību vadītājs parāda tavu kodu.');
    const o = JSON.parse(dec.decode(body[0] === 1 ? await unzip(body.slice(1)) : body.slice(1)));
    if (![1, 2].includes(o.v) || !Array.isArray(o.r) || !Array.isArray(o.f)) throw Error('Nederīgs rezultāta kods.');
    if (matched.id && receiptRevision(o.rev) !== receiptRevision(matched.returnRevision)) {
        throw Error(uiText('Šis rezultāts attiecas uz citu darba versiju.'));
    }
    if (!isCurrent()) return null;
    if (!previewMode && matched.id) retainStudentFeedback(matched, '#result=' + raw);
    fbView = { ...o };
    fbRouteHash = '#result=' + raw;
    logDiagnostic('result', 'opened', { taskId });
    return fbView;
}
async function scanOwnFeedback() {
    await openScanOverlay({
        mode: 'result',
        title: uiText('Skenēt rezultāta QR'),
        hint: uiText('Ietver savu rezultāta QR rāmī'),
        cameraHelp: standalone ? uiText('Ja kamera nav pieejama, atver nodarbību vadītāja rezultāta saiti tajā pašā pārlūkā, kur pildīji darbu.') : '',
        onCode: async value => {
            const overlay = scanOv;
            try { await openFeedback(value, { fromScanner: true, isCurrent: () => scanOv === overlay }); }
            catch (e) { logDiagnostic('result', 'open_error', { taskId: publicTask?.id }); if (scanOv === overlay) scanFlash('bad', uiText('Rezultātu nevar atvērt'), e.message); return; }
            if (scanOv !== overlay) return;
            page = 'result'; notice = ''; noticeTone = '';
            if (standalone && !previewMode) replaceRoute(fbRouteHash);
            closeScanOverlay();
        }
    });
}
function feedbackPage() {
    const nextTask = leavingStudentQR() ? `<div class="unlock-actions mt">${btn(uiText('Sākt jaunu uzdevumu'), 'studentTransitionAsk', 'new', 'primary')}</div>` : '';
    if (!fbView) return unlockErrorPage() + nextTask;
    const note = uiText`<p class="fbx-note">${completionView ? uiText`Kopsavilkums pieejams vēl ${retentionTimer('resultTimer', completionView.expiresAt)}.` : ''}<br>Jautājumus pārrunā ar nodarbību vadītāju.</p>`;
    return `<div class="student fbx">${feedbackBody(fbView)}${note}${nextTask}</div>`;
}
// Kopsavilkuma saturs. To pašu izmanto nodarbību vadītāja priekšskatījums (6.19), lai redzētu tieši to, ko saņems izglītojamais.
function feedbackBody(o) {
    const lbl = k => k === 'angle' ? uiText('Direkcijas leņķis') : (fields.find(f => f[0] === k)?.[1] || k).replace(' (metri)', '');
    const tone = o.lv === 'AP' ? 'ok' : o.lv === 'DA' ? 'near' : o.lv === 'NA' ? 'bad' : o.pct >= 80 ? 'ok' : o.pct >= 50 ? 'near' : 'bad';
    // Kodi pa posmiem un laukiem. Savas atbildes netiek rādītas — citādi ekrānuzņēmums kļūtu par pareizo atbilžu lapu.
    const grid = o.r.map(row => o.f.map((k, j) => [k, fbDecode(o, row[j])]));
    const impN = grid.flat().filter(([, c]) => fbImprecise(c)).length;
    const n = o.r.length, okN = o.c[0], nearN = o.c[1], empty = o.c[3] ?? 0, badN = o.c[2] - impN;
    // Pa lauku veidiem: cik precīzi / pielaidē / kļūdas.
    const byField = o.f.map((k, j) => { const cs = grid.map(r => r[j][1]).filter(Boolean); return { k, n: cs.length, ok: cs.filter(c => c === 1).length, near: cs.filter(c => c === 2).length, imp: cs.filter(fbImprecise).length, bad: cs.filter(c => c > 2 && !fbImprecise(c)).length }; }).filter(x => x.n);
    const bars = byField.map(x => uiText`<div class="fbx-f"><div class="fbx-fh"><span>${E(lbl(x.k))}</span><b>${x.ok + x.near} / ${x.n}</b></div><div class="fbx-bar" role="img" aria-label="${x.ok} precīzi, ${x.near} pielaidē, ${x.imp} neprecīzi, ${x.bad} kļūdas no ${x.n}"><i class="ok" style="flex:${x.ok}"></i><i class="near" style="flex:${x.near}"></i><i class="imp" style="flex:${x.imp}"></i><i class="bad" style="flex:${x.bad}"></i></div></div>`).join('');
    const legs = grid.map((items, i) => ({ i, miss: items.filter(([, c]) => c > 1) })).filter(x => x.miss.length);
    const legHtml = legs.map(({ i, miss }) => { const bad = miss.filter(([, c]) => c > 2 && !fbImprecise(c)).length, imp = miss.filter(([, c]) => fbImprecise(c)).length, tone = bad ? 'bad' : imp ? 'imp' : 'near';
        const tags = (bad ? `<span class="fbx-tag bad">${bad} ${bad === 1 ? uiText('kļūda') : uiText('kļūdas')}</span>` : '') + (imp ? `<span class="fbx-tag imp">${imp} ${uiText('neprecīzi')}</span>` : '') + (!bad && !imp ? `<span class="fbx-tag near">${uiText('pielaidē')}</span>` : '');
        return `<div class="fbx-leg ${tone}"><div class="fbx-legh"><b>${E(seg(i, n, o.pp || null))}</b><span class="fbx-tags">${tags}</span></div>${miss.map(([k, c]) => `<div class="fbx-row"><span>${E(lbl(k))}</span><em class="${fbTone(c)}">${E(fbText(c, k, o.tl?.[i], coordinateDigits(o.digits)))}</em></div>`).join('')}</div>`; }).join('');
    // Katrs iemesls vienreiz, ar posmiem (kontrolpunktiem), kuros tas konstatēts.
    const digitsN = coordinateDigits(o.digits), reasons = new Map();
    grid.forEach((items, i) => items.forEach(([k, c]) => { if (c <= 2 || !fbExplain(c, k, digitsN)) return; const key = c + ':' + k; if (!reasons.has(key)) reasons.set(key, { c, k, legs: [] }); reasons.get(key).legs.push(i); }));
    const whys = [...reasons.values()].map(({ c, k, legs }) => fbExplainHtml(c, k, digitsN, lbl(k) + ': ' + fbText(c, k, null, digitsN).replace(/^./, ch => ch.toLocaleUpperCase()), legs.map(i => seg(i, n, o.pp || null))));
    const clean = grid.map((items, i) => ({ i, ok: !items.some(([, c]) => c > 1) })).filter(x => x.ok);
    const tile = (v, l, c) => `<div class="fbx-tile ${c}"><b>${v}</b><span>${l}</span></div>`;
    const mins = o.dur ? Math.max(1, Math.round(o.dur / 60)) : 0;
    return uiText`<section class="card fbx-hero"><p class="fbx-k">Tavs rezultāts</p><h1>${E(o.name || '—')}</h1>` +
        uiText`<div class="fbx-ring ${tone}" style="--p:${o.pct}"><div><b>${o.pct}%</b><span>${pts(o.pt[0])} no ${pts(o.pt[1])} p.</span></div></div>` +
        `<div class="fbx-mark">${o.lv ? `<span class="lvl lvl-${o.lv}">${o.lv}</span><span class="muted">${E(LEVELS[o.lv] || '')}</span>` : ''}${o.gr !== '' && o.gr != null ? uiText`<span class="fbx-grade">${o.gr} balles</span>` : ''}</div>` +
        `<div class="fbx-tiles">${tile(okN, uiText('precīzi'), 'ok')}${tile(nearN, uiText('pielaidē'), 'near')}${tile(impN, uiText('neprecīzi'), 'imp')}${tile(badN, uiText('kļūdas'), 'bad')}${tile(empty, uiText('tukši'), 'empty')}</div>` +
        uiText`<p class="fbx-meta">${n} ${n === 1 ? 'posms' : uiText('posmi')} · ${okN + nearN + impN + badN + empty} vērtēti lauki${mins ? ` · darbs ${mins} min` : ''}</p></section>` +
        `<section class="card"><h2 class="fbx-h">Pa lauku veidiem</h2><div class="fbx-fields">${bars}</div></section>` +
        (legs.length ? uiText`<section class="card"><h2 class="fbx-h">Kur jāpārbauda</h2><p class="fbx-sub">Posmi, kuros ir kļūda vai pielaide. Pārējie lauki šajos posmos — precīzi.</p><div class="fbx-legs">${legHtml}</div></section>` : '') +
        (whys.length ? uiText`<section class="card"><h2 class="fbx-h">Kas notika un kā labot</h2><p class="fbx-sub">Neprecīzi — saprati pareizi, bet nomērīji neprecīzi (vērtē kā kļūdu). Kļūda — darīts nepareizi, un to vajag saprast, lai neatkārtotu. Piemēros skaitļi ir izdomāti.</p><div class="fbx-whys">${whys.join('')}</div></section>` : '') +
        (clean.length ? uiText`<section class="card"><h2 class="fbx-h">Bez kļūdām</h2><div class="fbx-clean">${clean.map(x => `<span>${E(seg(x.i, n, o.pp || null))}</span>`).join('')}</div></section>` : '') +
        uiText`<section class="card fbx-help"><h2 class="fbx-h">Ko nozīmē</h2><dl><dt><i class="ok"></i>Precīzi</dt><dd>Atbilde sakrīt ar pareizo.</dd><dt><i class="near"></i>Pielaidē</dt><dd>Atbilde nav gluži precīza, bet atšķirība ir tik maza, ka nodarbību vadītājs to pieļauj${o.nc != null && o.nc < 100 ? uiText` — par to saņem ${o.nc} % no punktiem` : uiText(' — punkti tiek ieskaitīti')}.</dd><dt><i class="imp"></i>Neprecīzi</dt><dd>Saprasts un darīts pareizi, bet nomērīts neprecīzi — atšķirība lielāka par pieļauto, tāpēc vērtē kā kļūdu (punkti netiek ieskaitīti).</dd><dt><i class="bad"></i>Kļūda</dt><dd>Darīts nepareizi vai atbilde nav pareizā formā. Sadaļā „Kas notika un kā labot” ir iespējamie iemesli.</dd><dt><i class="empty"></i>Tukšs</dt><dd>Lauks nav aizpildīts.</dd></dl></section>`;
}

// Rezultātu prezentācijas logs saņem tikai rādīšanai vajadzīgos datus no sava atvērēja.
const feedbackPresent = /[?&]feedbackPresent=1(&|$)/.test(location.search);
const FB_SLIDE_MS = 6000;
let fbShow = null;
let feedbackReadyListener;
let feedbackCloseListener;
function scrollResultDetail(mobileOnly = false) {
    const detail = $('subDetail'), top = $('top');
    if (page !== 'review' || !detail?.parentElement || !top) return;
    const narrow = getComputedStyle(detail.parentElement).display !== 'grid';
    const header = top.getBoundingClientRect();
    const offset = detail.getBoundingClientRect().top - header.bottom - 12;
    if (narrow || (!mobileOnly && offset < 0)) window.scrollBy({ top: offset, behavior: 'instant' });
}
function openFeedbackShow(list, selectedIndex) {
    const indices = list.filter(i => feedbackTaskId(subs[i]));
    if (!indices.length) return;
    const start = Math.max(0, indices.indexOf(selectedIndex));
    const origin = location.origin;
    const popup = window.open(location.pathname + '?feedbackPresent=1', 'routecheck-feedback', 'popup=yes,width=1280,height=760');
    if (!popup) {
        notice = uiText('Rezultātu logs tika bloķēts. Atļauj uznirstošos logus šai lapai un mēģini vēlreiz.');
        noticeTone = 'warn'; render(); return;
    }
    logCardDiagnostic('result', 'presentation_opened');
    scrollResultDetail(true);
    if (feedbackCloseListener) window.removeEventListener('message', feedbackCloseListener);
    feedbackCloseListener = e => {
        if (e.source !== popup || e.origin !== origin || e.data?.type !== 'routemaster:test-instructor:v1:feedback-closed') return;
        window.removeEventListener('message', feedbackCloseListener);
        feedbackCloseListener = null;
        requestAnimationFrame(() => scrollResultDetail(true));
    };
    window.addEventListener('message', feedbackCloseListener);
    const urlBase = base, offset = clockOffset;
    const entries = indices.map(i => {
        const s = subs[i];
        return { taskId: feedbackTaskId(s), attemptId: s.id, name: s.name,
            group: [s.group, s.school].filter(Boolean).join(' · '), result: feedbackData(s) };
    });
    if (feedbackReadyListener) window.removeEventListener('message', feedbackReadyListener);
    const send = e => {
        if (e.source !== popup || e.origin !== origin || e.data?.type !== 'routemaster:test-instructor:v1:feedback-ready') return;
        popup.postMessage({ type: 'routemaster:test-instructor:v1:feedback-slides', entries, start, urlBase, offset }, origin);
        window.removeEventListener('message', send);
        feedbackReadyListener = null;
    };
    feedbackReadyListener = send;
    window.addEventListener('message', send);
    setTimeout(() => {
        if (feedbackReadyListener !== send) return;
        window.removeEventListener('message', send);
        feedbackReadyListener = null;
    }, 15000);
    try { popup.focus(); } catch { }
}
function initFeedbackPresentation() {
    document.title = uiText('Rezultāti izglītojamajiem · RouteCheck');
    if (!window.opener) return;
    window.addEventListener('pagehide', () => {
        window.opener?.postMessage({ type: 'routemaster:test-instructor:v1:feedback-closed' }, location.origin);
    }, { once: true });
    window.addEventListener('message', function receive(e) {
        if (e.source !== window.opener || e.origin !== location.origin || e.data?.type !== 'routemaster:test-instructor:v1:feedback-slides') return;
        if (!Array.isArray(e.data.entries) || !e.data.entries.length) return;
        window.removeEventListener('message', receive);
        base = e.data.urlBase;
        clockOffset = e.data.offset;
        fbShow = { entries: e.data.entries, i: 0, loading: false, auto: 0, nextAt: 0, code: '', error: '' };
        fbGo(Number.isInteger(e.data.start) ? e.data.start : 0);
        navigator.wakeLock?.request('screen').catch(() => {});
    });
    window.opener.postMessage({ type: 'routemaster:test-instructor:v1:feedback-ready' }, location.origin);
}
async function fbGo(i) {
    if (!fbShow || fbShow.loading) return;
    const show = fbShow;
    const index = Math.max(0, Math.min(i, show.entries.length - 1));
    const s = show.entries[index];
    show.loading = true;
    try {
        show.code = await encodeFeedback(s.taskId, s.attemptId, { ...s.result, exp: now() + FB_MINUTES * 60000 });
        show.error = '';
    } catch (e) {
        show.error = e.message; show.code = '';
    }
    show.i = index;
    show.loading = false;
    show.nextAt = Date.now() + FB_SLIDE_MS;
    render();
}
function feedbackCountdown() {
    if (!fbShow?.auto) return;
    const left = Math.max(0, Math.ceil((fbShow.nextAt - Date.now()) / 1000));
    const el = $('feedbackCountdown');
    if (el) el.textContent = fmtTime(left);
    if (!left) fbGo((fbShow.i + 1) % fbShow.entries.length);
}
function toggleFeedbackAuto() {
    if (!fbShow || fbShow.entries.length < 2) return;
    if (fbShow.auto) { clearInterval(fbShow.auto); fbShow.auto = 0; }
    else { fbShow.nextAt = Date.now() + FB_SLIDE_MS; fbShow.auto = setInterval(feedbackCountdown, 150); }
    render();
}
function feedbackPresentationPage() {
    const count = fbShow?.entries.length || 0, i = fbShow?.i || 0, s = fbShow?.entries[i], auto = !!fbShow?.auto;
    const full = uiText`<button class="pv-close" data-a="presentFull" type="button">${icon('present')}Pilnekrāns</button>`;
    const autoButton = count > 1 ? `<button class="pv-close" data-a="feedbackAuto" type="button" aria-pressed="${auto}">${auto ? uiText('Apturēt') : uiText('Automātiski')}</button>` : '';
    const close = uiText`<button class="pv-close" data-a="feedbackClose" type="button">${icon('x')}Aizvērt</button>`;
    const counter = count > 1 ? uiText`<nav class="pv-feedback-nav" aria-label="Rezultātu pārslēgšana"><button type="button" data-a="feedbackPrev" ${i === 0 ? 'disabled' : ''}>← Iepriekšējais</button><span>${i + 1} no ${count}</span><button type="button" data-a="feedbackNext" ${i === count - 1 ? 'disabled' : ''}>Nākamais →</button></nav>` : '';
    return uiText`<div class="pv pv-feedback"><div class="pv-tools">${full}${autoButton}${close}</div><div class="pv-info"><p class="pv-kicker">Rezultāts izglītojamajam</p><h1>${s ? E(s.name || '—') : uiText('Rezultātu prezentācija')}</h1>${s?.group ? `<p class="pv-group">${E(s.group)}</p>` : ''}
        <p class="pv-feedback-hint">${s ? uiText('Iesnieguma skatā izvēlies „Skenēt rezultāta QR”.') : window.opener ? uiText('Gaida rezultātus no nodarbību vadītāja loga.') : uiText('Atver šo logu no nodarbību vadītāja rezultātu skata.')}</p>
        ${auto ? uiText`<div class="pv-session"><div class="session before"><div><div class="muted">Līdz nākamajam QR</div><div id="feedbackCountdown" class="session-clock">${fmtTime(Math.ceil(Math.max(0, fbShow.nextAt - Date.now()) / 1000))}</div></div></div></div>` : ''}
        ${presentationBrand()}</div><div class="pv-qr">${fbShow?.code ? qrCanvas() : fbShow?.error ? `<p class="pv-ended">${E(fbShow.error)}</p>` : ''}</div>${counter}</div>`;
}
