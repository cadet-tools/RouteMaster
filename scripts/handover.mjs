// Handover cards (docs/HANDOVER.md): can anyone the owner allows continue each module from GitHub alone?
//   node scripts/handover.mjs check          the cards of this branch: complete, true and not older than the code (CI runs this)
//   node scripts/handover.mjs check --all    every module, read from its own branch; the private repository only where it is available
//   node scripts/handover.mjs stamp <file>   writes the present commit, engine version and date into handover/<file>.json
//   node scripts/handover.mjs table          the overview of all modules: branch, commit, PR, engine, what the joint build still lacks, who works, next task
// What could not be read from GitHub now is «??  », never «ok»: exit code 1 = something is wrong, 2 = nothing is wrong but not everything was compared.
// A module's card lives in its own branch. A card with "draft": true was prepared elsewhere until that branch has its own.
// ROUTE_V2=<folder> names the checkout of the private repository (otherwise ../virtual-compass-v2).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), folder = join(root, 'handover');
const [action = 'check', ...rest] = process.argv.slice(2), all = rest.includes('--all') || action === 'table';
const PUBLIC = 'cadet-tools/RouteMaster', PRIVATE = resolve(root, process.env.ROUTE_V2 || '../virtual-compass-v2');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim();
const tryGit = (dir, ...args) => { try { return git(dir, ...args); } catch { return null; } };
const today = () => new Date().toISOString().slice(0, 10);

const text = v => typeof v === 'string' && v.trim().length > 2, list = v => Array.isArray(v) && v.length > 0 && v.every(text);
// Every field the owner asked for. An empty list is not an answer: write «nav zināmu» with a reason.
const FIELDS = {
    module: text, repository: text, branch: text, commit: v => /^[0-9a-f]{7,40}$/.test(v), pr: text, engine: v => /^\d+\.\d+\.\d+$/.test(v), dependsOn: v => Array.isArray(v) && v.every(text),
    testEnvironment: v => text(v?.url) && text(v?.start), access: list, status: text, done: list, open: list, knownIssues: list,
    tests: v => Array.isArray(v) && v.length > 0 && v.every(x => text(x?.command) && text(x?.result) && /^\d{4}-\d\d-\d\d$/.test(x?.date)), next: text,
    work: v => ['active', 'free'].includes(v), updated: v => /^\d{4}-\d\d-\d\d$/.test(v)
};
const SECRETS = [/-----BEGIN [A-Z ]*PRIVATE KEY/, /\bgh[pousr]_[A-Za-z0-9]{20,}/, /\bgithub_pat_\w{20,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /\bAIza[\w-]{30,}/, /\bAKIA[A-Z0-9]{16}\b/, /\bBearer\s+[A-Za-z0-9._-]{20,}/i,
    /(?:TEST_PHRASE|CLOUDFLARE_API_TOKEN|parole|password|piekļuves frāze)\s*[=:]\s*["'`]?(?!<|…|\.\.\.|\$)[^\s"'`|,;)<]{6,}/i];
// What does not need a new card: notes and the cards themselves.
const isNote = name => /^(docs|handover)\//.test(name) || /\.md$/.test(name);

const branchNow = process.env.GITHUB_REF_NAME || tryGit(root, 'branch', '--show-current') || '';
const cards = readdirSync(folder).filter(name => name.endsWith('.json')).sort().map(name => ({ name, card: JSON.parse(readFileSync(join(folder, name), 'utf8')) }));
// The joint build: which of a module's code commits it does not have yet. Its card names the branch.
const JOINT = cards.find(x => x.name === 'integration.json')?.card.branch, fetched = new Map();
// Always the branch by name: in a clone of one branch `git fetch` alone leaves the others as they were. A failed fetch leaves an old copy, so it counts.
function fetchBranch(dir, branch) {
    const key = dir + ' ' + branch;
    if (!fetched.has(key)) {
        const tip = 'refs/remotes/origin/' + branch, got = tryGit(dir, 'fetch', '-q', 'origin', `+refs/heads/${branch}:${tip}`) !== null, there = got ? 'there' : tryGit(dir, 'ls-remote', 'origin', 'refs/heads/' + branch);
        fetched.set(key, got ? 'ok' : there === null ? 'offline' : there ? 'offline' : 'gone');
    }
    return fetched.get(key);
}
// null: nothing to compare; -1: could not be read; otherwise how many code files of the branch the joint build still lacks.
function missingInJoint(dir, tip, card) {
    if (!JOINT || card.branch === JOINT) return null;
    const joint = branchNow === JOINT && dir === root ? 'HEAD' : fetchBranch(dir, JOINT) === 'ok' ? 'refs/remotes/origin/' + JOINT : null;
    if (!joint) return -1;
    const scope = card.paths?.length ? ['--', ...card.paths] : [], base = tryGit(dir, 'merge-base', joint, tip);
    if (!base) return -1;
    return git(dir, 'diff', '--name-only', base, tip, ...scope).split('\n').filter(file => file && !isNote(file) && tryGit(dir, 'rev-parse', joint + ':' + file) !== tryGit(dir, 'rev-parse', tip + ':' + file)).length;
}
const mine = card => !card.draft && card.repository === PUBLIC && [card.branch, card.deployBranch].includes(branchNow);

function inspect({ name, card: local }) {
    let card = local, dir = root, tip = 'HEAD';
    const errors = [], notes = [], unread = [], own = mine(local);
    if (card.repository !== PUBLIC) {
        if (!existsSync(join(PRIVATE, '.git'))) return { name, card, errors: complete(card), unread: ['NOT COMPARED: ' + card.repository + ' is not available here (ask the owner for read access, clone it next to this folder or set ROUTE_V2)'], notes };
        dir = PRIVATE;
    }
    if (!own) {
        const state = fetchBranch(dir, card.branch);
        if (state === 'gone') return { name, card, errors: ['branch ' + card.branch + ' was not found on GitHub'], unread, notes };
        if (state !== 'ok') return { name, card, errors: complete(card), unread: ['NOT COMPARED: ' + card.branch + ' could not be read from GitHub now; an older local copy is not used'], notes };
        tip = 'refs/remotes/origin/' + card.branch;
        const theirs = card.repository === PUBLIC && tryGit(dir, 'show', tip + ':handover/' + name);
        if (theirs && !JSON.parse(theirs).draft) card = JSON.parse(theirs);
        else if (card.draft) notes.push('draft: this module’s own branch has no card yet');
    } else {
        // Another agent pushed to this branch meanwhile: do not write over them.
        const answer = tryGit(dir, 'ls-remote', 'origin', 'refs/heads/' + branchNow), remote = answer?.split(/\s/)[0];
        if (answer === null) unread.push('NOT COMPARED: GitHub did not answer, so newer work of others in ' + branchNow + ' is unknown');
        if (remote && !process.env.CI && tryGit(dir, 'merge-base', '--is-ancestor', remote, 'HEAD') === null) errors.push('GitHub has newer commits in ' + branchNow + ': someone else works here. Fetch and agree first');
    }
    errors.push(...complete(card));
    if (tryGit(dir, 'cat-file', '-t', card.commit) !== 'commit') errors.push('commit ' + card.commit + ' was not found');
    else if (tryGit(dir, 'merge-base', '--is-ancestor', card.commit, tip) === null) errors.push('commit ' + card.commit + ' is not in ' + card.branch);
    else {
        const scope = card.paths?.length ? ['--', ...card.paths] : [], changed = git(dir, 'diff', '--name-only', card.commit, tip, ...scope).split('\n').filter(file => file && !isNote(file));
        if (changed.length) errors.push(`out of date: ${changed.length} code files changed after ${card.commit} (${changed.slice(0, 3).join(', ')}${changed.length > 3 ? ', …' : ''})`);
    }
    const committed = tryGit(dir, 'show', '-s', '--format=%cs', card.commit);
    if (committed && card.updated < committed) errors.push(`updated ${card.updated}, but its commit is from ${committed}`);
    const lock = card.repository === PUBLIC ? tryGit(dir, 'show', tip + ':engine.lock.json') : null;
    if (lock && JSON.parse(lock).version !== card.engine) errors.push(`engine ${card.engine}, but engine.lock.json has ${JSON.parse(lock).version}`);
    if (card.repository !== PUBLIC && card.module.includes('dzinējs')) { const v = JSON.parse(tryGit(dir, 'show', tip + ':engine/package.json') || '{}').version; if (v && v !== card.engine && v !== card.candidate) errors.push(`engine ${card.engine}, but engine/package.json has ${v}`); }
    const status = tryGit(dir, 'show', tip + ':' + card.status) ?? (card.repository === PUBLIC ? null : tryGit(root, 'show', 'HEAD:' + card.status));
    if (status === null) errors.push('status page ' + card.status + ' was not found');
    else {
        if (!status.includes(card.engine)) errors.push(`${card.status} does not mention engine ${card.engine}`);
        if (SECRETS.some(rule => rule.test(status))) errors.push(card.status + ' seems to hold a key or password');
    }
    return { name, card, errors, unread, notes, missing: all ? missingInJoint(dir, tip, card) : null };
}
function complete(card) {
    const out = Object.entries(FIELDS).filter(([key, ok]) => !ok(card[key])).map(([key]) => 'missing or empty: ' + key);
    if (SECRETS.some(rule => rule.test(JSON.stringify(card)))) out.push('the card seems to hold a key or password');
    return out;
}

if (action === 'stamp') {
    const name = rest[0]?.replace(/\.json$/, ''), found = cards.find(x => x.name === name + '.json');
    if (!found) throw Error('Which card? ' + cards.map(x => x.name.replace('.json', '')).join(', '));
    const { card } = found, dir = card.repository === PUBLIC ? root : PRIVATE;
    if (git(dir, 'status', '--porcelain', '--untracked-files=no').split('\n').some(line => line && !isNote(line.slice(3).trim()))) throw Error('Commit the code first: the card names a commit that others can get.');
    card.commit = git(dir, 'rev-parse', '--short=7', 'HEAD'); card.updated = today();
    if (card.repository === PUBLIC) card.engine = JSON.parse(readFileSync(join(root, 'engine.lock.json'), 'utf8')).version;
    writeFileSync(join(folder, found.name), JSON.stringify(card, null, 2) + '\n');
    console.log(`${card.module}: ${card.commit}, engine ${card.engine}, ${card.updated}. Read done, open, tests and next once more.`);
} else if (action === 'check' || action === 'table') {
    const chosen = all ? cards : cards.filter(x => mine(x.card));
    if (!chosen.length) { console.error('No handover card for branch ' + (branchNow || '?') + '. Create handover/<module>.json (docs/HANDOVER.md).'); process.exit(1); }
    const results = chosen.map(inspect);
    const joint = x => x.missing === undefined || x.missing === -1 ? 'nav salīdzināts' : x.missing === null ? 'šis ir kopīgais zars' : x.missing ? `vēl jāpārņem: ${x.missing} koda faili` : 'viss kods iekļauts', first = list => list.join('; ').replace(/\|/g, '/');
    if (action === 'table') {
        console.log(`Nolasīts no GitHub ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC. Kopīgā būve: \`${JOINT}\`. «Dzinējs» ir versija moduļa paša zarā; kopīgajā būvē visiem ir tās dzinējs.\n`);
        console.log('| Modulis | Zars | Commit | PR | Dzinējs | Kopīgajā būvē | Darbs | Testa vide | Atlicis | Nākamais |\n|---|---|---|---|---|---|---|---|---|---|');
        for (const x of results) { const { card } = x; console.log(`| ${card.module} | \`${card.branch}\` | \`${card.commit}\` | ${card.pr} | ${card.engine} | ${joint(x)} | ${card.work === 'active' ? 'notiek' : 'brīvs'} | ${card.testEnvironment?.url} | ${first(card.open)} | ${first([card.next])} |`); }
        console.log();
    }
    for (const x of results) console.log(`${x.errors.length ? 'FAIL' : x.unread.length ? '??  ' : 'ok  '} ${x.card.module}${[...x.errors, ...x.unread, ...x.notes, ...(x.missing > 0 ? [`the joint build lacks ${x.missing} code files of this branch`] : [])].map(t => '\n       ' + t).join('')}`);
    const bad = results.filter(x => x.errors.length).length, open = results.filter(x => !x.errors.length && x.unread.length).length;
    if (all) console.log(`\n${results.length} cards: ${results.length - bad - open} ok, ${bad} failed, ${open} not compared. ${bad || open ? 'READY FOR TAKEOVER: NOT CONFIRMED.' : 'Ready for takeover from GitHub.'}`);
    if (action === 'check') process.exitCode = bad ? 1 : open ? 2 : 0;
} else { console.error('Use: check [--all], stamp <card> or table'); process.exit(1); }
