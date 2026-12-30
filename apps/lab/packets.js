// Saišu un failu saturs. Saspiešanu un šifrēšanu būve paņem no RouteCheck kodola, lai saimē ir viens kriptogrāfijas kods.
const labPackets = (() => {
    /* ROUTE_PACKETS */
    // Saites uz RouteLab: #lab= uzdevums, #access= piekļuve, #summary= kopsavilkums. Rezultāts vadītājam: #lab=1&submit=.
    const read = async (text, kind) => { const hit = String(text || '').trim().match(new RegExp('(?:^|[#&?])' + kind + '=([\\w-]+)')); if (!hit) return null; if (hit[1].length > 400000) throw Object.assign(Error('large'), { code: 'large' }); return unpackObj(hit[1]); };
    const seal = async (data, ek) => 'lab=1&submit=' + await encryptPacket(data, { ek });
    const token = text => String(text || '').trim().match(/(?:^|#)lab=1&submit=([\w-]+)$/)?.[1] || null;
    async function open(text, jwk) { const key = await crypto.subtle.importKey('jwk', jwk, EC, false, ['deriveBits']); return decryptPacket(token(text) || text, key); }
    async function keys() { const all = await newTaskKeys(); return { encPriv: all.encPriv, encPub: all.encPub }; }
    return { pack: packObj, read, seal, token, open, keys };
})();
