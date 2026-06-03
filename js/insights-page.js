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

  const summaryGrid = document.getElementById('insight-summary');
  const insightList = document.getElementById('insight-cards');
  const emptyState = document.getElementById('insights-empty');

  try {
    Utils.showLoader(true);
    const days = await Trades.getAll(user, strategyId);
    Utils.showLoader(false);

    if (!days.length) {
      emptyState.style.display = 'block';
      summaryGrid.style.display = 'none';
      return;
    }

    const kpis = Analytics.computeKPIs(days);
    const dowStats = Analytics.computeDayOfWeekStats(days);
    const behaviors = Analytics.detectBehaviors(days);
    const insights = Insights.generate(days, kpis);
    renderSummary(kpis);
    renderInsights(days, kpis, dowStats, behaviors, insights);
  } catch (err) {
    Utils.showLoader(false);
    Utils.showToast(err.message || 'Unable to load insights', 'error');
  }
});

function renderSummary(kpis) {
  const cards = [
    { label: 'Total R', value: Utils.formatR(kpis.totalR), accent: 'var(--green)' },
    { label: 'Total Trades', value: kpis.totalTrades, accent: 'var(--blue)' },
    { label: 'Win Rate', value: kpis.winRate + '%', accent: 'var(--gold)' },
    { label: 'Avg R / Trade', value: Utils.formatR(kpis.avgR), accent: Utils.colorR(kpis.avgR) }
  ];
  document.getElementById('insight-summary').innerHTML = cards.map(card => `
    <div class="kpi-card" style="--accent:${card.accent}">
      <div class="kpi-label">${card.label}</div>
      <div class="kpi-value" style="color:${card.accent}">${card.value}</div>
    </div>
  `).join('');

  document.getElementById('consistency-score').textContent = kpis.consistency + '/100';
  document.getElementById('best-day').textContent = kpis.bestDay ? `${Utils.formatDate(kpis.bestDay.date)} (${kpis.bestDay.day}) ${Utils.formatR(kpis.bestDay.totalR)}` : '—';
  document.getElementById('worst-day').textContent = kpis.worstDay ? `${Utils.formatDate(kpis.worstDay.date)} (${kpis.worstDay.day}) ${Utils.formatR(kpis.worstDay.totalR)}` : '—';
  document.getElementById('expectancy').textContent = Utils.formatR(kpis.expectancy);
}

function renderInsights(days, kpis, dowStats, behaviors, autoInsights) {
  const bestDow = dowStats.filter(d => d.count).reduce((a, b) => a.avgR > b.avgR ? a : b, dowStats[0]);
  const worstDow = dowStats.filter(d => d.count).reduce((a, b) => a.avgR < b.avgR ? a : b, dowStats[0]);
  const highLossDays = days.filter(d => d.totalR < 0).sort((a, b) => a.totalR - b.totalR).slice(0, 3);
  const patternInsights = [];

  if (bestDow && bestDow.count) patternInsights.push({ icon: '📈', type: 'positive', text: `You perform best on <strong>${bestDow.day}</strong> with avg ${Utils.formatR(bestDow.avgR)} per day.` });
  if (worstDow && worstDow.count && worstDow.avgR < 0) patternInsights.push({ icon: '📉', type: 'negative', text: `Performance dips on <strong>${worstDow.day}</strong> with avg ${Utils.formatR(worstDow.avgR)}.` });
  if (behaviors.length) {
    behaviors.forEach(item => {
      const type = item.type === 'revenge' ? 'negative' : 'warning';
      patternInsights.push({ icon: item.type === 'revenge' ? '🔥' : '⚠️', type, text: item.msg });
    });
  }

  const behaviorInsights = [];
  const streaks = Analytics.computeStreakStats(days);
  if (streaks.maxLossStreak >= 2) {
    behaviorInsights.push({ icon: '⚠️', type: 'negative', text: `Performance weakens after <strong>${streaks.maxLossStreak}</strong> consecutive loss days.` });
  }
  if (streaks.maxWinStreak >= 3) {
    behaviorInsights.push({ icon: '✅', type: 'positive', text: `Strong recovery ability shown by a ${streaks.maxWinStreak}-day win streak.` });
  }

  const mostProfit = days.reduce((a, b) => a.totalR > b.totalR ? a : b, days[0]);
  const worstLoss = days.reduce((a, b) => a.totalR < b.totalR ? a : b, days[0]);
  behaviorInsights.push({ icon: '🏆', type: 'positive', text: `Most profitable day is <strong>${Utils.formatDate(mostProfit.date)}</strong> for ${Utils.formatR(mostProfit.totalR)}.` });
  behaviorInsights.push({ icon: '💔', type: 'negative', text: `Worst loss day is <strong>${Utils.formatDate(worstLoss.date)}</strong> for ${Utils.formatR(worstLoss.totalR)}.` });

  const consistencyInsights = [];
  consistencyInsights.push({ icon: '📊', type: kpis.consistency >= 70 ? 'positive' : 'warning', text: `Consistency score is <strong>${kpis.consistency}/100</strong>.` });
  const variance = Math.round((days.map(d => d.totalR).reduce((sum, val) => sum + Math.pow(val - (kpis.totalR / days.length), 2), 0) / days.length) * 100) / 100;
  consistencyInsights.push({ icon: '📈', type: variance < 4 ? 'positive' : 'warning', text: `Daily R variance is <strong>${variance.toFixed(2)}</strong>.` });
  consistencyInsights.push({ icon: '🎯', type: 'neutral', text: `Your average R per trade is <strong>${Utils.formatR(kpis.avgR)}</strong>.` });

  const allInsights = [
    ...autoInsights,
    ...patternInsights,
    ...behaviorInsights,
    ...consistencyInsights
  ];

  insightList.innerHTML = allInsights.map(item => `
    <div class="insight-item ${item.type}">
      <div class="insight-icon">${item.icon}</div>
      <div class="insight-text">${item.text}</div>
    </div>
  `).join('');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}
