// Utility Functions

const Utils = {
  formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  getDayName(dateStr) {
    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const d = new Date(dateStr + 'T00:00:00');
    return days[d.getDay()];
  },

  getWeekNumber(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const startOfYear = new Date(d.getFullYear(), 0, 1);
    return Math.ceil(((d - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
  },

  getMonthKey(dateStr) {
    return dateStr.substring(0, 7);
  },

  getYearKey(dateStr) {
    return dateStr.substring(0, 4);
  },

  formatR(val) {
    const n = parseFloat(val);
    return (n >= 0 ? '+' : '') + n.toFixed(2) + 'R';
  },

  colorR(val) {
    return parseFloat(val) >= 0 ? 'var(--green)' : 'var(--red)';
  },

  showToast(msg, type = 'info') {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.className = 'toast toast-' + type + ' show';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
  },

  showLoader(show) {
    let loader = document.getElementById('global-loader');
    if (loader) loader.style.display = show ? 'flex' : 'none';
  },

  debounce(fn, delay) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  }
};