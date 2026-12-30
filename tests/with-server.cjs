'use strict';
// Palaiž testu, kas pats serveri neimitē (tiešsaistē to dod testa vide), ar īsto Code.gs atmiņā:
//   node tests/with-server.cjs <vietne> tests/go-demo.cjs
const path = require('node:path'), { createServer, runAlone } = require('./remote-server.cjs'), test = require(path.resolve(process.argv[3]));
runAlone(async ({ browser, site }) => {
    const server = createServer(), newContext = browser.newContext;
    browser.newContext = async options => { const context = await newContext(options); await server.mock({ route: (_, handler) => context.route('**/server/exec', handler) }); return context; };
    await test({ browser, site });
});
