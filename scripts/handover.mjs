// Handover cards (docs/HANDOVER.md): can anyone the owner allows continue each module from GitHub alone?
//   node scripts/handover.mjs check          the cards of this branch: complete, true and not older than the code (CI runs this)
//   node scripts/handover.mjs check --all    every module, read from its own branch; the private repository only where it is available
//   node scripts/handover.mjs stamp <file>   writes the present commit, engine version and date into handover/<file>.json
//   node scripts/handover.mjs table          the overview of all modules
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
const mine = card => !card.draft && card.repository === PUBLIC && [card.branch, card.deployBranch].includes(branchNow);

function inspect({ name, card: local }) {
    let card = local, dir = root, tip = 'HEAD';
    const errors = [], notes = [], own = mine(local);
    if (card.repository !== PUBLIC) {
        if (!existsSync(join(PRIVATE, '.git'))) return { name, card, errors: complete(card), notes: ['not compared: no access to ' + card.repository + ' here'] };
        dir = PRIVATE;
    }
    if (!own) {
        tryGit(dir, 'fetch', '-q', 'origin', `+refs/heads/${card.branch}:refs/remotes/origin/${card.branch}`);
        tip = 'refs/remotes/origin/' + card.branch;
        if (!tryGit(dir, 'rev-parse', tip)) return { name, card, errors: ['branch ' + card.branch + ' was not found on GitHub'], notes };
        const theirs = card.repository === PUBLIC && tryGit(dir, 'show', tip + ':handover/' + name);
        if (theirs && !JSON.parse(theirs).draft) card = JSON.parse(theirs);
        else if (card.draft) notes.push('draft: this module’s own branch has no card yet');
    } else {
        // Another agent pushed to this branch meanwhile: do not write over them.
        const remote = tryGit(dir, 'ls-remote', 'origin', 'refs/heads/' + branchNow)?.split(/\s/)[0];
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
    return { name, card, errors, notes };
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
    if (action === 'table') {
        console.log('| Modulis | Zars | Commit | Dzinējs | Darbs | Nākamais |\n|---|---|---|---|---|---|');
        for (const { card } of results) console.log(`| ${card.module} | \`${card.branch}\` | \`${card.commit}\` | ${card.engine} | ${card.work === 'active' ? 'notiek' : 'brīvs'} | ${card.next} |`);
    }
    for (const { card, errors, notes } of results) console.log(`${errors.length ? 'FAIL' : 'ok  '} ${card.module}${[...errors, ...notes].map(x => '\n       ' + x).join('')}`);
    if (action === 'check' && results.some(x => x.errors.length)) process.exit(1);
} else { console.error('Use: check [--all], stamp <card> or table'); process.exit(1); }
