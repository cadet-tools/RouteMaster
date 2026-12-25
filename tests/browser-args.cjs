'use strict';
// Chromium options for every browser test. The tests stub or abort requests to the Apps Script server themselves; the name
// that never resolves is the second barrier, for a request that slips out while a page or its context is closing.
module.exports = ['--no-sandbox', '--host-resolver-rules=MAP script.google.com ~NOTFOUND, MAP script.googleusercontent.com ~NOTFOUND'];
