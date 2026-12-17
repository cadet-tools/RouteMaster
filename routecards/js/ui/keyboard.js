// Fokusa notikums rāda, kurš lauks ir aktīvs. Tas neatklāj tastatūras aizvēršanas iemeslu.
const kbCoarse = () => window.matchMedia?.('(pointer: coarse)')?.matches === true;
const kbField = el => !!el && el.tagName === 'INPUT' && !el.readOnly && !!el.closest?.('.student') && el.matches?.('[data-field-entry],[data-answer],[data-cell],#name,#studentGroup,#studentSchool,#studentIns');
function kbSetOpen(on) { document.body.classList.toggle('kb-open', !!on && guarding() && kbCoarse()); }
function kbCloseByLogo() {
    const el = document.activeElement;
    if (kbField(el)) el.blur();
    kbSetOpen(false);
}
document.addEventListener('pointerdown', e => {
    if (e.target.closest?.('[data-kb-close]')) { e.preventDefault(); kbCloseByLogo(); }
}, true);
document.addEventListener('click', e => {
    if (e.target.closest?.('[data-kb-close]')) kbCloseByLogo();
}, true);
document.addEventListener('focusin', e => { if (kbField(e.target)) kbSetOpen(true); });
document.addEventListener('focusout', e => {
    if (kbField(e.target) && !kbField(e.relatedTarget)) kbSetOpen(false);
});
