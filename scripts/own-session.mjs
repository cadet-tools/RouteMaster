// A card made directly for an activity group gets its library card only when it is published (toolOwnToCard, V5.16.1). From
// then on it is a group session, and the settings of a published group session are fixed. Before that rule its correct
// answers, tolerances and grading could still be corrected, with the results recalculated: such a session keeps that.
import { swap } from './columns-build.mjs';

const NOTE = 'Uzdevums ir publicēts. Pareizās atbildes, pielaides un vērtēšanu vari labot — rezultāti pārrēķināsies. Pārējie iestatījumi ir fiksēti.';
const own = "(typeof toolCorrectable === 'function' && toolCorrectable())";
const edits = {
    'js/app.js': [["if ((publishedGroup() && groupSettingInput(t)) || (activeRecord()?.cardId && !standalone && !previewMode && (t.id === 'title' || d.ref !== undefined))) return;",
        `if ((publishedGroup() && groupSettingInput(t) && !${own}) || (activeRecord()?.cardId && !standalone && !previewMode && (t.id === 'title' || d.ref !== undefined && !${own}))) return;`, 2]],
    'js/ui/instructor.js': [
        ["return publishedGroup() ? uiText`<div class=\"notice\"><span>Publicētās", `return ${own} ? \`<div class="notice"><span>\${uiText('${NOTE}')}</span>\${btn(uiText('Grupas'), 'page', 'qr', '', 'sm')}</div>\` : publishedGroup() ? uiText\`<div class="notice"><span>Publicētās`],
        // Giving a session to a colleague changes no setting, so its button stands outside the fixed fields.
        ["Publicētās nodarbības iestatījumi ir fiksēti.</span>${btn(uiText('Grupas'), 'page', 'qr', '', 'sm')}</div>`", "Publicētās nodarbības iestatījumi ir fiksēti.</span>${btn(uiText('Grupas'), 'page', 'qr', '', 'sm')}${page === 'settings' ? btn(icon('share') + uiText('Koplietot kartīti ar vērtējumu'), 'shareCard', '', 'sm') : ''}</div>`"],
        ["${btn(icon('share') + uiText('Koplietot kartīti ar vērtējumu'), 'shareCard', '', 'sm')}</div><p class=\"muted\">Šie", `\${publishedGroup() && !${own} ? '' : btn(icon('share') + uiText('Koplietot kartīti ar vērtējumu'), 'shareCard', '', 'sm')}</div><p class="muted">Šie`],
        ["<fieldset class=\"session-settings\" ${publishedGroup() ? 'disabled' : ''}>", `<fieldset class="session-settings" \${publishedGroup() && !${own} ? 'disabled' : ''}>`],
        ["data-k=\"${k}\" ${activeRecord()?.cardId ? 'readonly' : ''}", `data-k="\${k}" \${activeRecord()?.cardId && !${own} ? 'readonly' : ''}`]
    ],
    'js/locales/en.js': [['    "Tukšs": "Blank",', '    "Tukšs": "Blank",\n    ' + JSON.stringify(NOTE) + ': "The assignment is published. You can still correct the answers, tolerances and grading — results are recalculated. The other settings are fixed.",']]
};
export async function addOwnSession(edit, dir) {
    for (const [file, pairs] of Object.entries(edits)) await edit(dir, file, code => pairs.reduce((text, [from, to, count]) => swap(text, from, to, count), code));
}
