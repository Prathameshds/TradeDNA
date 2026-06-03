document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.requireAuth()) return;
  if (!Strategies.isLocked()) {
    Utils.showToast('Please lock a strategy first.', 'error');
    setTimeout(() => window.location.href = 'strategies.html', 1200);
    return;
  }

  const user = Auth.getCurrentUser();
  const strategyId = Strategies.getActive();
  const strategies = await Strategies.getAll(user);
  const activeStrategy = strategies.find(s => s.id === strategyId);
  const strategyName = activeStrategy ? activeStrategy.name : 'Unknown';
  document.getElementById('user-name-display').textContent = localStorage.getItem('tdna_name') || user;
  document.getElementById('user-avatar').textContent = (localStorage.getItem('tdna_name') || user)[0].toUpperCase();
  document.getElementById('active-strategy-name').textContent = strategyName;
  if (document.getElementById('active-strategy-badge')) {
    document.getElementById('active-strategy-badge').textContent = strategyName;
  }
  document.getElementById('topbar-date').textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
  });

  const historyList = document.getElementById('history-list');
  const emptyState = document.getElementById('history-empty');
  const totalDaysEl = document.getElementById('total-days');
  const totalRstEl = document.getElementById('total-r');
  const winCountEl = document.getElementById('win-count');
  const lossCountEl = document.getElementById('loss-count');
  const avgREl = document.getElementById('avg-r');
  const searchInput = document.getElementById('search-input');
  const startDateInput = document.getElementById('start-date');
  const endDateInput = document.getElementById('end-date');
  const sortOrderInput = document.getElementById('sort-order');
  const clearFiltersBtn = document.getElementById('clear-filters');

  let allDays = [];

  function updateStats(days) {
    const totalR = days.reduce((sum, day) => sum + day.totalR, 0);
    const totalWins = days.reduce((sum, day) => sum + day.winCount, 0);
    const totalLosses = days.reduce((sum, day) => sum + day.lossCount, 0);
    const avgR = days.length ? totalR / days.length : 0;

    totalDaysEl.textContent = days.length;
    totalRstEl.textContent = Utils.formatR(totalR);
    totalRstEl.style.color = Utils.colorR(totalR);
    winCountEl.textContent = totalWins;
    lossCountEl.textContent = totalLosses;
    avgREl.textContent = Utils.formatR(avgR);
    avgREl.style.color = Utils.colorR(avgR);
  }

  function renderHistory(days) {
    if (!days.length) {
      historyList.innerHTML = '';
      emptyState.style.display = 'block';
      return;
    }

    emptyState.style.display = 'none';
    historyList.innerHTML = days.map(day => `
      <div class="history-card">
        <div class="history-card-header">
          <div>
            <div class="history-card-title">${Utils.formatDate(day.date)}</div>
            <div class="history-card-sub">${day.day}</div>
          </div>
          <div class="history-card-actions">
            <span class="history-card-badge">${day.tradeCount} Trades</span>
            <span class="history-card-badge" style="color:${Utils.colorR(day.totalR)}">${Utils.formatR(day.totalR)}</span>
            <button class="btn btn-secondary btn-sm history-toggle" data-date="${day.date}">Expand</button>
            <button class="btn btn-danger btn-sm history-delete" data-date="${day.date}">Delete</button>
          </div>
        </div>
        <div class="history-card-meta">
          <div class="meta-item"><span class="meta-label">Total R</span><span class="meta-value" style="color:${Utils.colorR(day.totalR)}">${Utils.formatR(day.totalR)}</span></div>
          <div class="meta-item"><span class="meta-label">Win Count</span><span class="meta-value positive">${day.winCount}</span></div>
          <div class="meta-item"><span class="meta-label">Loss Count</span><span class="meta-value negative">${day.lossCount}</span></div>
          <div class="meta-item"><span class="meta-label">Date Key</span><span class="meta-value">${day.date}</span></div>
        </div>
        <div class="history-card-details" id="details-${day.date}">
          ${day.trades.length ? day.trades.map((trade, index) => `
            <div class="history-card-trade">
              <span class="trade-label">Trade ${index + 1}</span>
              <span style="color:${Utils.colorR(trade)};font-family:var(--font-mono);font-weight:700">${Utils.formatR(trade)}</span>
            </div>
          `).join('') : '<div class="history-card-trade"><span class="trade-label">No trades recorded</span></div>'}
        </div>
      </div>
    `).join('');
  }

  function applyFilters() {
    let filtered = [...allDays];
    const search = searchInput.value.trim().toLowerCase();
    const start = startDateInput.value;
    const end = endDateInput.value;
    const sortOrder = sortOrderInput.value;

    if (start) filtered = filtered.filter(d => d.date >= start);
    if (end) filtered = filtered.filter(d => d.date <= end);
    if (search) {
      filtered = filtered.filter(d => d.date.includes(search) || d.day.toLowerCase().includes(search) || Utils.formatDate(d.date).toLowerCase().includes(search));
    }

    filtered.sort((a, b) => sortOrder === 'asc' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
    updateStats(filtered);
    renderHistory(filtered);
  }

  function clearFilters() {
    searchInput.value = '';
    startDateInput.value = '';
    endDateInput.value = '';
    sortOrderInput.value = 'desc';
    applyFilters();
  }

  function onHistoryClick(event) {
    const toggle = event.target.closest('.history-toggle');
    const remove = event.target.closest('.history-delete');
    if (toggle) {
      const date = toggle.dataset.date;
      const details = document.getElementById(`details-${date}`);
      if (!details) return;
      const open = details.classList.toggle('open');
      toggle.textContent = open ? 'Collapse' : 'Expand';
      return;
    }
    if (remove) {
      const date = remove.dataset.date;
      const day = allDays.find(d => d.date === date);
      if (!day) return;
      if (confirm(`Delete trade day ${date} and all its records?`)) {
        Utils.showLoader(true);
        Trades.deleteByDate(user, strategyId, date)
          .then(() => {
            Utils.showToast(`Deleted ${date}`, 'success');
          })
          .catch(err => {
            Utils.showToast(err.message || 'Could not delete day', 'error');
          })
          .finally(() => Utils.showLoader(false));
      }
    }
  }

  clearFiltersBtn.addEventListener('click', clearFilters);
  [searchInput, startDateInput, endDateInput, sortOrderInput].forEach(el => el.addEventListener('input', Utils.debounce(applyFilters, 180)));
  historyList.addEventListener('click', onHistoryClick);

  Utils.showLoader(true);
  Trades.listenAll(user, strategyId, days => {
    Utils.showLoader(false);
    allDays = [...days];
    allDays.sort((a, b) => b.date.localeCompare(a.date));
    applyFilters();
  });
});

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}
