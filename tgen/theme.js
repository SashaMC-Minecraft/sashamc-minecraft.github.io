const THEME = {
  key: 'mc-tgen-theme',
  get() {
    try { return localStorage.getItem(this.key) || 'dark'; }
    catch (e) { return 'dark'; }
  },
  set(v) {
    try { localStorage.setItem(this.key, v); } catch (e) {}
  },
  apply(v) {
    const t = v === 'white' ? 'white' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    const icon = document.getElementById('themeIcon');
    if (icon) {
      icon.innerHTML = t === 'white'
        ? '<path d="M12 4V2M12 22v-2M4 12H2m20 0h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="4" fill="currentColor"/>'
        : '<path d="M12 4a8 8 0 108 8 6 6 0 01-8-8z"/>';
    }
    this.set(t);
  },
  toggle() {
    const cur = document.documentElement.getAttribute('data-theme');
    this.apply(cur === 'dark' ? 'white' : 'dark');
  },
  init() {
    this.apply(this.get());
    const btn = document.getElementById('themeBtn');
    if (btn) btn.onclick = () => this.toggle();
  }
};
THEME.init();
