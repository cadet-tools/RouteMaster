// The demonstration address `demo/` of a built site (docs/ACCOUNTS-LICENSING.md, section 5): the same files once more, each page with
// apps/licence/demo/space.js before its first script. Made last, so it always is exactly what the site is.
import { cp, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
const SKIP = /^(dev|test-instructor|routeplay\/demo|demo)(\/|$)|(^|\/)sw\.js$|^\.nojekyll$/;
export async function addDemo(site, source, version) {
    const out = join(site, 'demo'), made = site.replace(/\/+$/, '') + '.demo-tmp';
    await rm(made, { recursive: true, force: true }); await mkdir(made, { recursive: true });
    await cp(site, made, { recursive: true, filter: from => !SKIP.test(relative(site, from).replaceAll('\\', '/')) });
    for (const name of ['space.js', 'start.js', 'start.html', 'sample-lv.json', 'sample-en.json']) await cp(new URL(name, source), join(made, name));
    for (const entry of await readdir(made, { recursive: true })) {
        if (!entry.endsWith('.html')) continue;
        const path = join(made, entry), html = await readFile(path, 'utf8'), up = '../'.repeat(entry.replaceAll('\\', '/').split('/').length - 1);
        if (!/<head>/.test(html)) throw Error('No <head>: ' + entry);
        await writeFile(path, html.replace('<head>', () => `<head><meta charset="utf-8"><meta name="robots" content="noindex"><script src="${up}space.js?v=${version}"></script>`).replace(/<link[^>]*rel="manifest"[^>]*>/g, ''));
    }
    await rename(made, out);
}
