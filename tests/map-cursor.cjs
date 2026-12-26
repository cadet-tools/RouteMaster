'use strict';
// Uz visām redzamajām kartēm kursors ir sarkans; to dod dzinējs (map/map.css).
const assert = require('node:assert/strict');
module.exports = async (page, where) => {
    assert.ok(await page.locator('.leaflet-container').count(), where + ': there is a map');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.leaflet-container')].filter(m => m.checkVisibility({ visibilityProperty: true })).flatMap(m => {
        const b = m.getBoundingClientRect(), found = [];
        for (let i = 1; i < 12; i++) for (let k = 1; k < 12; k++) {
            const el = document.elementFromPoint(b.x + b.width * i / 12, b.y + b.height * k / 12);
            if (el && m.contains(el) && !el.closest('.leaflet-control') && !getComputedStyle(el).cursor.includes('e00000')) found.push(el.className + ' ' + getComputedStyle(el).cursor.slice(0, 30));
        }
        return found;
    })), [], where + ': the cursor on the map is red');
};
