// Tas, ko RouteTools faili sagaida no savas lapas (`apps/family/module-shell.js`), ar RoutePlay elementiem un valodu. Ielādē pirms tiem.
const routeModule = { t: routeGoUI.t, h: routeGoUI.h, icon: () => '', get english() { return routeGoUI.en(); }, get lang() { return routeGoUI.en() ? 'en' : 'lv'; } };
