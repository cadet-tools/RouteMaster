// Vienu paskaidrojumu izmanto arī ritināmās sadaļās un dialogos.
(() => {
    const tip = $('appTooltip');
    let anchor = null, timer;
    const trigger = el => el?.closest?.('[data-tooltip]');
    const describedBy = el => (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);

    function hide() {
        clearTimeout(timer);
        if (anchor) {
            const ids = describedBy(anchor).filter(id => id !== tip.id);
            if (ids.length) anchor.setAttribute('aria-describedby', ids.join(' '));
            else anchor.removeAttribute('aria-describedby');
        }
        anchor = null;
        if (tip.hidden) return;
        tip.hidePopover?.();
        tip.hidden = true;
    }

    function show() {
        const label = anchor?.getAttribute('data-tooltip');
        if (!anchor?.isConnected || !label || !anchor.getClientRects().length) { hide(); return; }
        tip.textContent = label;
        if (tip.hidden) {
            tip.hidden = false;
            tip.showPopover?.();
        }
        const ids = describedBy(anchor);
        if (anchor.getAttribute('aria-label') !== label && !ids.includes(tip.id))
            anchor.setAttribute('aria-describedby', [...ids, tip.id].join(' '));

        const rect = anchor.getBoundingClientRect();
        const viewport = document.documentElement;
        const gap = 6, edge = 8;
        const width = tip.offsetWidth, height = tip.offsetHeight;
        const left = rect.left + (rect.width - width) / 2;
        const bottom = rect.bottom + gap, above = rect.top - gap - height;
        const top = bottom + height > viewport.clientHeight - edge && above >= edge ? above : bottom;
        tip.style.left = Math.max(edge, Math.min(left, viewport.clientWidth - width - edge)) + 'px';
        tip.style.top = Math.max(edge, Math.min(top, viewport.clientHeight - height - edge)) + 'px';
    }

    function showFor(el, delay) {
        if (anchor !== el) hide();
        clearTimeout(timer);
        anchor = el;
        if (tip.hidden) timer = setTimeout(show, delay);
    }

    document.addEventListener('pointerover', e => {
        if (e.pointerType === 'touch') return;
        if (e.target === tip) { clearTimeout(timer); return; }
        const el = trigger(e.target);
        if (el && el !== trigger(e.relatedTarget)) showFor(el, 280);
    });
    document.addEventListener('pointerout', e => {
        if (!anchor || e.pointerType === 'touch' || (e.target !== tip && trigger(e.target) !== anchor)) return;
        if (e.relatedTarget === tip || trigger(e.relatedTarget) === anchor || anchor.matches(':focus-visible')) return;
        clearTimeout(timer);
        timer = setTimeout(hide, 140);
    });
    document.addEventListener('focusin', e => {
        if (e.target.matches?.('[data-tooltip]:focus-visible')) showFor(e.target, 0);
    });
    document.addEventListener('focusout', e => { if (anchor && trigger(e.target) === anchor) hide(); });
    document.addEventListener('pointerdown', () => { if (anchor) hide(); });
    document.addEventListener('keydown', e => { if (anchor && e.key === 'Escape') hide(); });
    document.addEventListener('scroll', () => { if (anchor) hide(); }, true);
    window.addEventListener('resize', () => { if (anchor) hide(); });
    if (typeof MutationObserver !== 'undefined') {
        new MutationObserver(records => {
            if (!anchor) return;
            if (!anchor.isConnected) hide();
            else if (!tip.hidden && records.some(record => record.target === anchor && record.attributeName === 'data-tooltip')) show();
        }).observe(document.body, { subtree: true, childList: true, attributeFilter: ['data-tooltip'] });
    }
})();
