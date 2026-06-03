// Chart.js Logic

const Charts = {
  instances: {},

  destroy(id) {
    if (this.instances[id]) {
      this.instances[id].destroy();
      delete this.instances[id];
    }
  },

  destroyAll() {
    Object.keys(this.instances).forEach(id => this.destroy(id));
  },

  defaults() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#a0aec0', font: { family: 'Rajdhani', size: 12 } } },
        tooltip: {
          backgroundColor: '#1a2035',
          borderColor: '#2d3a5e',
          borderWidth: 1,
          titleColor: '#e2e8f0',
          bodyColor: '#a0aec0'
        }
      },
      scales: {
        x: { ticks: { color: '#a0aec0', font: { family: 'Rajdhani' } }, grid: { color: '#1e2a45' } },
        y: { ticks: { color: '#a0aec0', font: { family: 'Rajdhani' } }, grid: { color: '#1e2a45' } }
      }
    };
  },

  equityCurve(canvasId, days) {
    this.destroy(canvasId);
    const curve = Analytics.computeEquityCurve(days);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: curve.map(p => p.date),
        datasets: [{
          label: 'Equity (R)',
          data: curve.map(p => p.equity),
          borderColor: '#00d4aa',
          backgroundColor: 'rgba(0,212,170,0.08)',
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointBackgroundColor: '#00d4aa'
        }]
      },
      options: {
        ...this.defaults(),
        plugins: { ...this.defaults().plugins, legend: { display: false } }
      }
    });
  },

  dailyBar(canvasId, days) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: days.map(d => d.date),
        datasets: [{
          label: 'Daily R',
          data: days.map(d => d.totalR),
          backgroundColor: days.map(d => d.totalR >= 0 ? 'rgba(0,212,170,0.7)' : 'rgba(255,77,77,0.7)'),
          borderColor: days.map(d => d.totalR >= 0 ? '#00d4aa' : '#ff4d4d'),
          borderWidth: 1,
          borderRadius: 3
        }]
      },
      options: {
        ...this.defaults(),
        plugins: { ...this.defaults().plugins, legend: { display: false } }
      }
    });
  },

  weeklyBar(canvasId, weekly) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: weekly.map(w => w.week),
        datasets: [{
          label: 'Weekly R',
          data: weekly.map(w => w.totalR),
          backgroundColor: weekly.map(w => w.totalR >= 0 ? 'rgba(0,212,170,0.7)' : 'rgba(255,77,77,0.7)'),
          borderRadius: 3
        }]
      },
      options: this.defaults()
    });
  },

  monthlyBar(canvasId, monthly) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: monthly.map(m => m.label),
        datasets: [{
          label: 'Monthly R',
          data: monthly.map(m => m.totalR),
          backgroundColor: monthly.map(m => m.totalR >= 0 ? 'rgba(0,212,170,0.7)' : 'rgba(255,77,77,0.7)'),
          borderRadius: 3
        }]
      },
      options: this.defaults()
    });
  },

  dowBar(canvasId, dowStats) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: dowStats.map(d => d.day.substring(0, 3)),
        datasets: [{
          label: 'Avg R',
          data: dowStats.map(d => d.avgR),
          backgroundColor: dowStats.map(d => d.avgR >= 0 ? 'rgba(0,212,170,0.7)' : 'rgba(255,77,77,0.7)'),
          borderRadius: 3
        }]
      },
      options: this.defaults()
    });
  },

  winRateGauge(canvasId, winRate) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const remaining = 100 - winRate;
    this.instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Win Rate', 'Loss Rate'],
        datasets: [{
          data: [winRate, remaining],
          backgroundColor: ['rgba(0,212,170,0.85)', 'rgba(255,77,77,0.3)'],
          borderColor: ['#00d4aa', '#ff4d4d'],
          borderWidth: 2
        }]
      },
      options: {
        ...this.defaults(),
        cutout: '75%',
        scales: {}
      }
    });
  },

  drawdownLine(canvasId, days) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const dd = Analytics.computeDrawdownCurve(days);
    this.instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: dd.map(p => p.date),
        datasets: [{
          label: 'Drawdown (R)',
          data: dd.map(p => -p.dd),
          borderColor: '#ff4d4d',
          backgroundColor: 'rgba(255,77,77,0.08)',
          fill: true,
          tension: 0.3,
          pointRadius: 2
        }]
      },
      options: {
        ...this.defaults(),
        plugins: { ...this.defaults().plugins, legend: { display: false } }
      }
    });
  },

  consistencyRadar(canvasId, kpis) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const wr = Math.min(100, kpis.winRate);
    const pf = Math.min(100, (kpis.profitFactor || 0) * 25);
    const exp = Math.min(100, Math.max(0, (kpis.expectancy + 2) * 25));
    const cons = kpis.consistency;
    const dd = Math.max(0, 100 - kpis.maxDrawdown * 3);
    this.instances[canvasId] = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: ['Win Rate', 'Profit Factor', 'Expectancy', 'Consistency', 'Drawdown Ctrl'],
        datasets: [{
          label: 'Your Edge',
          data: [wr, pf, exp, cons, dd],
          borderColor: '#00d4aa',
          backgroundColor: 'rgba(0,212,170,0.15)',
          pointBackgroundColor: '#00d4aa'
        }]
      },
      options: {
        ...this.defaults(),
        scales: {
          r: {
            min: 0, max: 100,
            ticks: { color: '#a0aec0', stepSize: 20, backdropColor: 'transparent' },
            grid: { color: '#1e2a45' },
            pointLabels: { color: '#a0aec0', font: { family: 'Rajdhani', size: 11 } }
          }
        }
      }
    });
  },

  yearlyLine(canvasId, yearly) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    this.instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: yearly.map(y => y.year),
        datasets: [{
          label: 'Yearly R',
          data: yearly.map(y => y.totalR),
          borderColor: '#f6ad55',
          backgroundColor: 'rgba(246,173,85,0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointBackgroundColor: '#f6ad55'
        }]
      },
      options: this.defaults()
    });
  }
};