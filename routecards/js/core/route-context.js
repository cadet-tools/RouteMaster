const routeSuite = {
    read(key) {
        try { return JSON.parse(localStorage.getItem('route-suite:v1:' + key)); }
        catch { return null; }
    },
    write(key, value) { localStorage.setItem('route-suite:v1:' + key, JSON.stringify(value)); },
    remove(key) { localStorage.removeItem('route-suite:v1:' + key); },
    id(value) { return /^[\w-]{1,100}$/.test(value || '') ? value : ''; },
    context(params = new URLSearchParams(location.search)) {
        const activity = this.id(params.get('activity')), group = this.id(params.get('group'));
        const registered = this.read('master')?.activities?.find(entry => entry.id === activity);
        return registered?.groups.includes(group) ? { activity, group } : null;
    },
    isRegistered(context) {
        return !!context && !!this.context(new URLSearchParams(context));
    },
    suffix(context) { return context ? context.activity + ':' + context.group : ''; },
    assignments(context) {
        const key = 'assignment:' + this.suffix(context) + ':';
        const prefix = 'route-suite:v1:';
        try {
            return Object.keys(localStorage).filter(name => name.startsWith(prefix + key))
                .map(name => this.read(name.slice(prefix.length))).filter(record => this.id(record?.task));
        } catch { return []; }
    }
};
