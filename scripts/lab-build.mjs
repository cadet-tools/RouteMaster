// RouteLab būve (docs/ROUTELAB-STATUS.md). Ieslēdz tikai ar ROUTE_LAB=1; bez tā būve ir tieši tāda pati kā bez RouteLab.
// Izmaiņas RouteMaster kopīgajos failos (saņemšana, kopija, apvienošana, izvēlne) ir tikai šeit kā precīzi aizvietojumi būvētajā kopijā.
import { readFile } from 'node:fs/promises';

export const labFiles = {
    ...Object.fromEntries(['exercises', 'practical', 'pictures', 'terrain', 'trainer', 'topics', 'topics-more'].map(name => [name + '.js', 'apps/learning-content/' + name + '.js'])), 'learning.css': 'apps/learning-content/learning.css',
    ...Object.fromEntries(['calc.js', 'calculators.js', 'kit.js', 'tools.css'].map(name => [name, 'apps/route-tools/' + name])), 'qrcode.js': 'baseline/routecheck/js/vendor/qrcode.js'
};
export const leadFiles = Object.fromEntries(['packets.js', 'model.js', 'access.js', 'task.js', 'form.js', 'master.js', 'lab.css'].map(name => [name, 'apps/lab/' + name]));

// Tie paši šifrēšanas fragmenti, ko lieto RouteWrite; vienīgā atšķirība: atslēgu padod, nevis ņem no atvērtā uzdevuma.
export function packetCode(crypto, excerpt, replace) {
    let seal = excerpt(crypto, 'async function encryptPacket(', '// Mēģina atšifrēt');
    seal = replace(replace(replace(seal, 'encryptPacket(data)', 'encryptPacket(data, t)'), "    const t = task();\n", ''), "return link('submit', b64(out));", 'return b64(out);');
    return [excerpt(crypto, 'function b64(', '// Objekts'), excerpt(crypto, 'const encodeObj =', 'const EC ='), excerpt(crypto, 'const EC =', 'async function checkPrivateKey('), excerpt(crypto, 'async function aesFromShared(', '// Šifrē'), seal, excerpt(crypto, 'async function decryptPacket(', 'function link(')].join('\n');
}
export const qrCode = (scanner, excerpt) => excerpt(scanner, 'function drawQR(', 'function qrCanvas(') + excerpt(scanner, 'const QR_SPLIT_AT', 'const qrSplitIn');
export const source = (root, path) => readFile(new URL(path, root), 'utf8');
