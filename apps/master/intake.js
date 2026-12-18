// The builder inserts the same packet decoder and image detector as RouteCheck.
const masterIntake = (() => {
    /* ROUTE_DECODERS */
    async function receive(form) {
        const input = form.elements.code.value.trim();
        const file = form.elements.photo.files[0];
        if (!!input === !!file) throw Error();
        let value = input;
        if (file) {
            const detect = await makeDetector();
            const bitmap = await createImageBitmap(file);
            try { value = await detect(bitmap); } finally { bitmap.close(); }
        }
        const token = value.match(/(?:^|#)submit=([\w-]+)$/)?.[1];
        if (!token || token.length > 100000) throw Error();
        const master = routeSuite.read('master');
        if (!master) throw Error();
        let match;
        for (const activity of master.activities) for (const group of activity.groups) {
            const context = {activity:activity.id,group};
            for (const item of routeSuite.assignments(context)) {
                if (!item.publication || item.inactive) continue;
                const record = routeSuite.read('managed-review:' + routeSuite.suffix(context) + ':' + item.task);
                if (record?.id !== item.task || record.published?.id !== item.publication ||
                    record.routeReviewRevision !== item.reviewRevision || routeSuite.suffix(record.routeContext) !== routeSuite.suffix(context)) continue;
                let packet;
                try {
                    const key = await crypto.subtle.importKey('jwk', record.keys.encPriv, EC, false, ['deriveBits']);
                    packet = await decryptPacket(token,key);
                } catch { continue; }
                if (packet?.task !== item.publication) continue;
                if (match) throw Error();
                const request = ['incident','receipt_return'].includes(packet.kind);
                if (!request && !Array.isArray(packet.a)) throw Error();
                match = {target:request ? 'RouteCards' : 'RouteCheck', context, task:item.task};
            }
        }
        if (!match || !form.isConnected) throw Error();
        form.reset();
        routeFamily.sendPacket(match.target,match.context,match.task,token,'inbox');
    }
    return {receive};
})();
