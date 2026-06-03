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
  document.getElementById('active-strategy-name').textContent = strategyName;
  if (document.getElementById('active-strategy-badge')) {
    document.getElementById('active-strategy-badge').textContent = strategyName;
  }

  const name = localStorage.getItem('tdna_name') || user;
  document.getElementById('user-name-display').textContent = name;
  document.getElementById('user-avatar').textContent = name[0].toUpperCase();
  document.getElementById('topbar-date').textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
  });

  const yearSelect = document.getElementById('year-select');
  const summaryGrid = document.getElementById('year-summary-cards');
  const quarterStats = document.getElementById('quarter-stats');
  const tableBody = document.getElementById('monthly-table-body');
  const emptyState = document.getElementById('yearly-empty');

  let allDays = [];

  try {
    Utils.showLoader(true);
    allDays = await Trades.getAll(user, strategyId);
    Utils.showLoader(false);

    if (!allDays.length) {
      emptyState.style.display = 'block';
      return;
    }

    const years = Array.from(new Set(allDays.map(d => Utils.getYearKey(d.date)))).sort((a, b) => b.localeCompare(a));
    yearSelect.innerHTML = years.map(year => `<option value="${year}">${year}</option>`).join('');
    yearSelect.addEventListener('change', () => renderYear(yearSelect.value));
    renderYear(years[0]);
  } catch (err) {
    Utils.showLoader(false);
    Utils.showToast(err.message || 'Unable to load yearly data', 'error');
  }

  function renderYear(year) {
    const yearDays = allDays.filter(d => Utils.getYearKey(d.date) === year);
    if (!yearDays.length) {
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';

    const monthly = Analytics.computeMonthlyStats(yearDays);
    const kpis = Analytics.computeKPIs(yearDays);
    const sortedMonthly = [...monthly].sort((a, b) => a.month.localeCompare(b.month));
    const bestMonth = sortedMonthly.reduce((a, b) => a.totalR > b.totalR ? a : b, sortedMonthly[0]);
    const worstMonth = sortedMonthly.reduce((a, b) => a.totalR < b.totalR ? a : b, sortedMonthly[0]);
    const averageMonthlyR = sortedMonthly.length ? sortedMonthly.reduce((sum, item) => sum + item.totalR, 0) / sortedMonthly.length : 0;
    const trend = sortedMonthly.length > 1 ? (sortedMonthly[sortedMonthly.length - 1].totalR >= sortedMonthly[0].totalR ? 'Upward' : 'Downward') : 'Stable';
    const quarters = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
    sortedMonthly.forEach(month => {
      const monthIndex = parseInt(month.month.split('-')[1], 10);
      const quarter = Math.ceil(monthIndex / 3);
      quarters[`Q${quarter}`] += month.totalR;
    });
    const bestQuarter = Object.entries(quarters).reduce((a, b) => b[1] > a[1] ? b : a, ['Q1', quarters.Q1]);
    const worstQuarter = Object.entries(quarters).reduce((a, b) => b[1] < a[1] ? b : a, ['Q1', quarters.Q1]);

    summaryGrid.innerHTML = `
      <div class="kpi-card" style="--accent:var(--green)">
        <div class="kpi-label">Total R</div>
        <div class="kpi-value" style="color:${Utils.colorR(kpis.totalR)}">${Utils.formatR(kpis.totalR)}</div>
      </div>
      <div class="kpi-card" style="--accent:var(--blue)">
        <div class="kpi-label">Total Trades</div>
        <div class="kpi-value">${kpis.totalTrades}</div>
      </div>
      <div class="kpi-card" style="--accent:var(--gold)">
        <div class="kpi-label">Win Rate</div>
        <div class="kpi-value">${kpis.winRate}%</div>
      </div>
      <div class="kpi-card" style="--accent:var(--purple)">
        <div class="kpi-label">Best Month</div>
        <div class="kpi-value">${bestMonth.label}</div>
      </div>
      <div class="kpi-card" style="--accent:var(--red)">
        <div class="kpi-label">Worst Month</div>
        <div class="kpi-value">${worstMonth.label}</div>
      </div>
      <div class="kpi-card" style="--accent:var(--green)">
        <div class="kpi-label">Avg Monthly R</div>
        <div class="kpi-value">${Utils.formatR(averageMonthlyR)}</div>
      </div>
    `;

    quarterStats.innerHTML = `
      <div class="kpi-card" style="--accent:var(--blue)">
        <div class="kpi-label">Best Quarter</div>
        <div class="kpi-value">${bestQuarter[0]} (${Utils.formatR(bestQuarter[1])})</div>
      </div>
      <div class="kpi-card" style="--accent:var(--red)">
        <div class="kpi-label">Worst Quarter</div>
        <div class="kpi-value">${worstQuarter[0]} (${Utils.formatR(worstQuarter[1])})</div>
      </div>
      <div class="kpi-card" style="--accent:var(--green)">
        <div class="kpi-label">Trend</div>
        <div class="kpi-value">${trend}</div>
      </div>
      <div class="kpi-card" style="--accent:var(--gold)">
        <div class="kpi-label">Consistency</div>
        <div class="kpi-value">${kpis.consistency}/100</div>
      </div>
    `;

    tableBody.innerHTML = sortedMonthly.map(month => `
      <tr>
        <td>${month.label}</td>
        <td>${Utils.formatR(month.totalR)}</td>
        <td>${month.winRate}%</td>
      </tr>
    `).join('');

    Charts.monthlyBar('chart-monthly', sortedMonthly);
    Charts.equityCurve('chart-equity-year', yearDays);
  }
});

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}
