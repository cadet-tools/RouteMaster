'use strict';
// Ceļveža RouteLab scenāriji būvē ar RouteLab. Pašu gaitu pārbauda guide.cjs; šeit ir tikai būve, serveris un izlase.
const { spawn } = require('node:child_process');
const path = require('node:path');
const { withSite } = require('./route-tools.cjs');
withSite(({ site }) => new Promise((done, fail) => {
    const child = spawn(process.execPath, [path.join(__dirname, 'guide.cjs'), site], { stdio: 'inherit', env: { ...process.env, GUIDE_ONLY: 'lab-assign,lab-receive,lab-access' } });
    child.on('error', fail); child.on('exit', code => code === 0 ? done() : fail(Error('Ceļveža scenāriji neiziet')));
}), { ROUTE_LAB: '1' }).then(checked => { if (checked) console.log('RouteLab ceļvedis: kārtībā'); }).catch(error => { console.error(error); process.exit(1); });
