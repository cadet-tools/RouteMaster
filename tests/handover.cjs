// The handover check finds what makes a takeover fail: missing answers, a forgotten card, a wrong engine, a secret, another agent's newer work.
// Usage: node tests/handover.cjs   (needs only git; works in a temporary repository)
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'handover-')), repo = path.join(base, 'work'), other = path.join(base, 'other'), hub = path.join(base, 'hub.git');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const put = (name, text, dir = repo) => { const file = path.join(dir, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const save = (message, dir = repo) => { git(dir, 'add', '.'); git(dir, 'commit', '-qm', message); };
const env = { ...process.env, ROUTE_V2: path.join(base, 'none') }; delete env.CI; delete env.GITHUB_REF_NAME;
const run = (...args) => { const r = spawnSync('node', [path.join(repo, 'scripts/handover.mjs'), ...args], { encoding: 'utf8', env }); return { ok: r.status === 0, status: r.status, out: r.stdout + r.stderr }; };
const cardFile = 'handover/sample.json', read = () => JSON.parse(fs.readFileSync(path.join(repo, cardFile), 'utf8'));
const change = patch => put(cardFile, JSON.stringify({ ...read(), ...patch }));
const fails = (what, text) => { const r = run('check'); assert(!r.ok && r.out.includes(text), what + '\n' + r.out); console.log('found:', what); };
const passes = what => { const r = run('check'); assert(r.ok, what + '\n' + r.out); console.log('ok:', what); };
try {
    execFileSync('git', ['init', '-q', '--bare', hub]); execFileSync('git', ['init', '-q', '-b', 'work/sample', repo]); git(repo, 'remote', 'add', 'origin', hub);
    put('scripts/handover.mjs', fs.readFileSync(path.join(__dirname, '../scripts/handover.mjs'), 'utf8'));
    put('engine.lock.json', '{"version":"1.2.3"}'); put('apps/a.js', '1'); put('docs/S.md', 'Engine 1.2.3');
    put(cardFile, JSON.stringify({ module: 'Sample', repository: 'cadet-tools/RouteMaster', branch: 'work/sample', commit: '0000000', pr: 'none yet', engine: '1.2.3', dependsOn: [], testEnvironment: { url: 'https://example.invalid', start: 'push' },
        access: ['repository'], status: 'docs/S.md', done: ['one'], open: ['two'], knownIssues: ['none known'], tests: [{ command: 'node t', result: 'passes', date: '2026-01-01' }], next: 'the next step', work: 'active', updated: '2026-01-01' }));
    save('first'); fails('a commit that does not exist', 'was not found');
    assert(run('stamp', 'sample').ok); save('card'); git(repo, 'push', '-q', '-u', 'origin', 'work/sample'); passes('a complete card');
    put('docs/S.md', 'Engine 1.2.3. More.'); save('notes'); passes('notes do not make the card old');
    put('apps/a.js', '2'); assert(!run('stamp', 'sample').ok, 'uncommitted code cannot be stamped'); save('code'); fails('code newer than the card', 'out of date: 1 code files');
    run('stamp', 'sample'); passes('stamped again');
    const good = read();
    change({ open: [] }); fails('an empty answer', 'missing or empty: open'); put(cardFile, JSON.stringify(good));
    change({ updated: '2026-01-01' }); fails('an old date', 'but its commit is from'); put(cardFile, JSON.stringify(good));
    change({ engine: '1.0.0' }); fails('another engine than the lock file', 'engine.lock.json has 1.2.3'); put(cardFile, JSON.stringify(good));
    change({ access: ['TEST_PHRASE=synthetic-phrase-1'] }); fails('a secret in the card', 'key or password'); put(cardFile, JSON.stringify(good));
    put('docs/S.md', 'Engine 1.0.0'); save('old page'); fails('a status page about an older engine', 'does not mention engine 1.2.3'); put('docs/S.md', 'Engine 1.2.3'); save('page');
    git(repo, 'push', '-q'); execFileSync('git', ['clone', '-q', '-b', 'work/sample', hub, other]); put('docs/x.md', 'x', other); save('someone else', other); git(other, 'push', '-q');
    fails('someone else’s newer commits in the same branch', 'someone else works here');
    // --all: the present state of every branch on GitHub, never an old copy, and an honest answer when it cannot be read.
    git(repo, 'pull', '-q', '--rebase', 'origin', 'work/sample'); git(repo, 'push', '-q');
    git(repo, 'config', 'remote.origin.fetch', '+refs/heads/main:refs/remotes/origin/main');
    const everything = () => run('check', '--all');
    git(other, 'pull', '-q'); git(other, 'checkout', '-q', '-b', 'work/second'); const second = { ...good, module: 'Second', branch: 'work/second', commit: git(other, 'rev-parse', '--short=7', 'HEAD'), updated: new Date().toISOString().slice(0, 10) };
    put('handover/second.json', JSON.stringify(second), other); save('second card', other); git(other, 'push', '-q', '-u', 'origin', 'work/second');
    put('handover/second.json', JSON.stringify(second)); put('handover/integration.json', JSON.stringify({ ...good, module: 'Joint' })); save('joint cards'); git(repo, 'push', '-q'); run('stamp', 'sample');
    let r = everything(); assert(r.ok && r.out.includes('Ready for takeover'), 'every branch read\n' + r.out); console.log('ok: every branch read');
    put('apps/second.js', '1', other); save('second code', other); git(other, 'push', '-q');
    r = everything(); assert(r.status === 1 && /FAIL Second/.test(r.out) && r.out.includes('out of date') && r.out.includes('lacks 1 code files'), 'a branch that moved in a clone that follows only main\n' + r.out); console.log('found: a branch that moved since the last fetch');
    const table = run('table'); assert(/\| Second \|.*vēl jāpārņem: 1 koda faili/.test(table.out), table.out);
    git(repo, 'remote', 'set-url', 'origin', path.join(base, 'nowhere.git'));
    r = everything(); assert(r.status === 2 && /\?\? {3}Second/.test(r.out) && r.out.includes('NOT CONFIRMED') && !/ok {3}Second/.test(r.out), 'GitHub does not answer\n' + r.out); console.log('found: GitHub does not answer, the old copy is not trusted');
    git(repo, 'remote', 'set-url', 'origin', hub); put('handover/second.json', JSON.stringify({ ...second, repository: 'cadet-tools/virtual-compass-v2' }));
    r = everything(); assert(r.status === 2 && /\?\? {3}Second/.test(r.out) && r.out.includes('virtual-compass-v2 is not available here') && r.out.includes('NOT CONFIRMED'), 'no private repository\n' + r.out); console.log('found: the private repository is not available');
    put('handover/second.json', JSON.stringify({ ...second, branch: 'work/none' })); r = everything(); assert(r.status === 1 && r.out.includes('was not found on GitHub'), r.out); console.log('found: a branch that is gone');
    put('handover/second.json', JSON.stringify(second));
    git(repo, 'checkout', '-q', '-b', 'work/unknown'); fails('a branch without a card', 'No handover card');
    console.log('PASS: handover');
} finally { fs.rmSync(base, { recursive: true, force: true }); }
