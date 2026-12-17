// Saglabā formas lauka vērtību un change notikumu, izvēlni zīmē RouteCheck.
const selectMenus = new WeakMap();
let openSelectMenu = null;
const menuOptionLabel = option => option?.label.trim() || '—';

function syncSelectMenu(select) {
    const trigger = selectMenus.get(select);
    if (!trigger) return;
    trigger.firstElementChild.textContent = menuOptionLabel(select.selectedOptions[0]);
    trigger.disabled = select.matches(':disabled');
}

function enhanceSelectMenus() {
    document.querySelectorAll('select').forEach((select, index) => {
        if (selectMenus.has(select) || select.hidden) return;
        const trigger = document.createElement('button');
        const label = select.labels?.[0];
        trigger.type = 'button';
        trigger.id = select.id ? select.id + '-menu' : 'select-menu-' + index;
        trigger.className = ['app-menu-trigger', select.className].filter(Boolean).join(' ');
        trigger.setAttribute('role', 'combobox');
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', select.getAttribute('aria-label') || label?.textContent.trim() || uiText('Izvēlies'));
        trigger.innerHTML = '<span></span>' + icon('chevDown');
        if (label?.htmlFor === select.id && select.id) label.htmlFor = trigger.id;
        select.after(trigger);
        select.hidden = true;
        selectMenus.set(select, trigger);
        syncSelectMenu(select);

        trigger.addEventListener('click', () => {
            if (openSelectMenu?.trigger === trigger) closeSelectMenu();
            else showSelectMenu(select, trigger);
        });
        trigger.addEventListener('keydown', e => selectMenuKey(e, select, trigger));
    });
}

function closeSelectMenu() {
    const menu = openSelectMenu;
    if (!menu) return;
    openSelectMenu = null;
    menu.trigger.setAttribute('aria-expanded', 'false');
    menu.trigger.removeAttribute('aria-controls');
    menu.trigger.removeAttribute('aria-activedescendant');
    menu.popup.remove();
}

function showSelectMenu(select, trigger) {
    closeSelectMenu();
    if (trigger.disabled) return;
    const list = document.createElement('div');
    list.className = 'app-menu-list';
    list.id = trigger.id + '-options';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', trigger.getAttribute('aria-label'));

    const options = [], sections = [];
    function addOption(option, parent) {
        const node = document.createElement('div');
        node.id = list.id + '-' + options.length;
        node.dataset.optionIndex = String(options.length);
        node.className = 'app-menu-option';
        node.setAttribute('role', 'option');
        node.setAttribute('aria-selected', String(option.selected));
        const disabled = option.disabled || option.parentElement.disabled;
        if (disabled) node.setAttribute('aria-disabled', 'true');
        node.textContent = menuOptionLabel(option);
        options.push({ option, node, disabled });
        parent.append(node);
    }

    for (const child of select.children) {
        if (child.tagName === 'OPTION') {
            if (!sections.length || sections.at(-1).node !== list.lastElementChild || sections.at(-1).grouped) {
                const defaults = document.createElement('div');
                list.append(defaults);
                sections.push({ node: defaults, label: menuOptionLabel(child) });
            }
            addOption(child, sections.at(-1).node);
        }
        if (child.tagName === 'OPTGROUP' && child.children.length) {
            const group = document.createElement('div');
            group.className = 'app-menu-group';
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', child.label);
            const heading = document.createElement('div');
            heading.className = 'app-menu-heading';
            heading.setAttribute('aria-hidden', 'true');
            heading.textContent = child.label;
            group.append(heading);
            for (const option of child.children) addOption(option, group);
            list.append(group);
            sections.push({ node: group, label: child.label, grouped: true });
        }
    }

    if (!options.length) return;
    const paged = sections.length > 1 && trigger.closest('.mobile-instructor-nav');
    const popup = paged ? document.createElement('div') : list;
    const menu = openSelectMenu = { select, trigger, list, popup, options, enabled: options.filter(o => !o.disabled), active: null, typed: '', typedAt: 0 };
    if (paged) addSelectMenuPages(menu, sections);
    document.body.append(popup);
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', list.id);
    trigger.focus({ preventScroll: true });
    list.addEventListener('mousedown', e => e.preventDefault());
    list.addEventListener('click', e => {
        const entry = e.target.closest('[data-option-index]');
        if (entry) selectMenuValue(menu, options[+entry.dataset.optionIndex]);
    });
    if (menu.sections) {
        const selected = options.find(o => o.option.selected);
        showSelectMenuPage(menu, Math.max(0, sections.findIndex(section => section.node.contains(selected?.node))));
    } else {
        placeSelectMenu();
        highlightMenuOption(menu, menu.enabled.find(o => o.option.selected) || menu.enabled[0]);
    }
}

function addSelectMenuPages(menu, sections) {
    menu.sections = sections;
    menu.popup.className = 'app-menu-list app-menu-paged';
    menu.list.className = 'app-menu-items';
    const navigation = document.createElement('div');
    navigation.className = 'app-menu-pages';
    navigation.innerHTML = uiText`
        <button type="button" class="iconbtn ghost app-menu-prev" aria-label="Iepriekšējā sadaļa">${icon('arrow')}</button>
        <div class="app-menu-page-label" aria-live="polite"><strong></strong><span></span></div>
        <button type="button" class="iconbtn ghost app-menu-next" aria-label="Nākamā sadaļa">${icon('arrow')}</button>`;
    menu.previous = navigation.firstElementChild;
    menu.next = navigation.lastElementChild;
    menu.pageLabel = navigation.querySelector('strong');
    menu.pageCount = navigation.querySelector('span');
    menu.previous.addEventListener('click', () => showSelectMenuPage(menu, menu.sectionIndex - 1));
    menu.next.addEventListener('click', () => showSelectMenuPage(menu, menu.sectionIndex + 1));
    menu.popup.addEventListener('mousedown', event => event.preventDefault());
    menu.popup.append(menu.list, navigation);
    bindHorizontalSwipe(menu.popup, direction => {
        showSelectMenuPage(menu, menu.sectionIndex - direction);
        return true;
    });
}
function showSelectMenuPage(menu, index) {
    const section = menu.sections[index];
    if (!section) return;
    menu.sectionIndex = index;
    for (const item of menu.sections) item.node.hidden = item !== section;
    menu.enabled = menu.options.filter(entry => !entry.disabled && section.node.contains(entry.node));
    menu.active?.node.classList.remove('active');
    menu.active = null;
    menu.typed = '';
    menu.trigger.removeAttribute('aria-activedescendant');
    menu.pageLabel.textContent = section.label;
    menu.pageCount.textContent = (index + 1) + ' / ' + menu.sections.length;
    menu.previous.disabled = index === 0;
    menu.next.disabled = index === menu.sections.length - 1;
    menu.list.scrollTop = 0;
    placeSelectMenu();
    highlightMenuOption(menu, menu.enabled.find(entry => entry.option.selected) || menu.enabled[0]);
}

function placeSelectMenu() {
    const menu = openSelectMenu;
    if (!menu) return;
    const { trigger, popup } = menu;
    if (!trigger.isConnected) { closeSelectMenu(); return; }
    const rect = trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0, bottom = top + (viewport?.height ?? innerHeight);
    const left = viewport?.offsetLeft ?? 0, right = left + (viewport?.width ?? document.documentElement.clientWidth);
    const above = rect.top - top, below = bottom - rect.bottom;
    if (rect.bottom < top || rect.top > bottom) { closeSelectMenu(); return; }
    const mobileControls = trigger.closest('.mobile-instructor-nav')?.querySelector('.instructor-controls');
    const belowControl = !mobileControls && (below >= Math.min(280, popup.scrollHeight) || below >= above);
    const anchor = mobileControls?.getBoundingClientRect() ?? rect;
    const width = Math.min(right - left - 16, Math.max(anchor.width, 240));
    popup.style.width = width + 'px';
    popup.style.left = Math.max(left + 8, Math.min(anchor.left, right - width - 8)) + 'px';
    popup.style.maxHeight = Math.max(0, Math.min(mobileControls ? Math.min(290, (bottom - top) * 0.48) : 400, (belowControl ? below : above) - 14)) + 'px';
    popup.style.top = (belowControl ? rect.bottom + 6 : rect.top - 6 - popup.offsetHeight) + 'px';
}

function highlightMenuOption(menu, entry) {
    if (!entry || entry.disabled) return;
    menu.active?.node.classList.remove('active');
    menu.active = entry;
    entry.node.classList.add('active');
    menu.trigger.setAttribute('aria-activedescendant', entry.node.id);
    const option = entry.node.getBoundingClientRect(), list = menu.list.getBoundingClientRect();
    if (option.top < list.top) menu.list.scrollTop -= list.top - option.top;
    else if (option.bottom > list.bottom) menu.list.scrollTop += option.bottom - list.bottom;
}

function selectMenuValue(menu, entry) {
    if (!entry || entry.disabled) return;
    const select = menu.select;
    const previous = select.selectedIndex;
    closeSelectMenu();
    select.selectedIndex = entry.option.index;
    syncSelectMenu(select);
    menu.trigger.focus({ preventScroll: true });
    if (previous !== select.selectedIndex) select.dispatchEvent(new Event('change', { bubbles: true }));
}

function selectMenuKey(e, select, trigger) {
    const key = e.key;
    if (key === 'Tab') { closeSelectMenu(); return; }
    if (key === 'Escape' && openSelectMenu?.trigger === trigger) {
        e.preventDefault(); e.stopPropagation(); closeSelectMenu(); return;
    }
    const navigation = ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key);
    const printable = key.length === 1 && key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (openSelectMenu?.trigger !== trigger) {
        if (!navigation && !printable) return;
        e.preventDefault();
        showSelectMenu(select, trigger);
        if (!printable && key !== 'Home' && key !== 'End') return;
    }
    const menu = openSelectMenu;
    if (!menu) return;
    if (menu.sections && (key === 'ArrowLeft' || key === 'ArrowRight')) {
        e.preventDefault();
        showSelectMenuPage(menu, menu.sectionIndex + (key === 'ArrowLeft' ? -1 : 1));
        return;
    }
    if (key === 'Enter' || key === ' ') { e.preventDefault(); selectMenuValue(menu, menu.active); return; }
    const i = menu.enabled.indexOf(menu.active);
    if (navigation) {
        e.preventDefault();
        const index = key === 'Home' ? 0 : key === 'End' ? menu.enabled.length - 1
            : Math.max(0, Math.min(menu.enabled.length - 1, i + (key === 'ArrowUp' ? -1 : 1)));
        highlightMenuOption(menu, menu.enabled[index]);
    } else if (printable) {
        e.preventDefault();
        const now = Date.now(), c = key.toLocaleLowerCase('lv');
        menu.typed = now - menu.typedAt > 600 ? c : menu.typed + c;
        menu.typedAt = now;
        const repeated = [...menu.typed].every(letter => letter === c);
        const query = repeated ? c : menu.typed;
        const options = repeated ? [...menu.enabled.slice(i + 1), ...menu.enabled.slice(0, i + 1)] : menu.enabled;
        highlightMenuOption(menu, options.find(o => menuOptionLabel(o.option).toLocaleLowerCase('lv').startsWith(query)));
    }
}

function dismissOutsideSelectMenu(event) {
    const menu = openSelectMenu;
    if (!menu) return;
    const path = event.composedPath();
    if (!path.includes(menu.trigger) && !path.includes(menu.popup)) closeSelectMenu();
}
// Aizver arī uz pieskāriena ārpus saraksta, kad pārlūks neģenerē click vai blur.
for (const event of ['pointerdown', 'touchstart', 'click', 'focusin']) {
    document.addEventListener(event, dismissOutsideSelectMenu, { capture: true, passive: true });
}
document.addEventListener('scroll', e => { if (e.target !== openSelectMenu?.list) placeSelectMenu(); }, true);
window.addEventListener('resize', placeSelectMenu);
window.visualViewport?.addEventListener('resize', placeSelectMenu);
window.visualViewport?.addEventListener('scroll', placeSelectMenu);
