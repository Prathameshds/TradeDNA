// Analytics Engine — All Calculations

const Analytics = {

  // ── Core KPIs ──────────────────────────────────────────────
  computeKPIs(days) {
    if (!days.length) return this._emptyKPIs();
    const allTrades = days.flatMap(d => d.trades);
    const totalTrades = allTrades.length;
    const wins = allTrades.filter(r => r > 0);
    const losses = allTrades.filter(r => r < 0);
    const totalR = allTrades.reduce((a, b) => a + b, 0);
    const winRate = totalTrades ? (wins.length / totalTrades) * 100 : 0;
    const avgR = totalTrades ? totalR / totalTrades : 0;
    const avgWin = wins.length ? wins.reduce((a, b) => a + b, 0) / wins.length : 0;
    const avgLoss = losses.length ? Math.abs(losses.reduce((a, b) => a + b, 0) / losses.length) : 0;
    const expectancy = (winRate / 100) * avgWin - ((100 - winRate) / 100) * avgLoss;
    const grossProfit = wins.reduce((a, b) => a + b, 0);
    const grossLoss = Math.abs(losses.reduce((a, b) => a + b, 0));
    const profitFactor = grossLoss ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;

    const sortedDays = [...days].sort((a, b) => b.totalR - a.totalR);
    const bestDay = sortedDays[0];
    const worstDay = sortedDays[sortedDays.length - 1];

    const streak = this.computeCurrentStreak(days);
    const maxDrawdown = this.computeMaxDrawdown(days);
    const consistency = this.computeConsistencyScore(days);

    return {
      totalR: Math.round(totalR * 100) / 100,
      totalTrades,
      totalWins: wins.length,
      totalLosses: losses.length,
      winRate: Math.round(winRate * 100) / 100,
      avgR: Math.round(avgR * 1000) / 1000,
      avgWin: Math.round(avgWin * 1000) / 1000,
      avgLoss: Math.round(avgLoss * 1000) / 1000,
      expectancy: Math.round(expectancy * 1000) / 1000,
      profitFactor: isFinite(profitFactor) ? Math.round(profitFactor * 100) / 100 : '∞',
      grossProfit: Math.round(grossProfit * 100) / 100,
      grossLoss: Math.round(grossLoss * 100) / 100,
      bestDay,
      worstDay,
      totalDays: days.length,
      streak,
      maxDrawdown: Math.round(maxDrawdown * 100) / 100,
      consistency
    };
  },

  _emptyKPIs() {
    return {
      totalR: 0, totalTrades: 0, totalWins: 0, totalLosses: 0,
      winRate: 0, avgR: 0, avgWin: 0, avgLoss: 0,
      expectancy: 0, profitFactor: 0, grossProfit: 0, grossLoss: 0,
      bestDay: null, worstDay: null, totalDays: 0,
      streak: { type: 'none', count: 0 },
      maxDrawdown: 0, consistency: 0
    };
  },

  // ── Equity Curve ───────────────────────────────────────────
  computeEquityCurve(days) {
    let cum = 0;
    return days.map(d => {
      cum += d.totalR;
      return { date: d.date, equity: Math.round(cum * 100) / 100 };
    });
  },

  // ── Drawdown ───────────────────────────────────────────────
  computeMaxDrawdown(days) {
    let peak = 0, equity = 0, maxDD = 0;
    for (const d of days) {
      equity += d.totalR;
      if (equity > peak) peak = equity;
      const dd = peak - equity;
      if (dd > maxDD) maxDD = dd;
    }
    return maxDD;
  },

  computeDrawdownCurve(days) {
    let peak = 0, equity = 0;
    return days.map(d => {
      equity += d.totalR;
      if (equity > peak) peak = equity;
      return { date: d.date, dd: Math.round((peak - equity) * 100) / 100 };
    });
  },

  // ── Streak ─────────────────────────────────────────────────
  computeCurrentStreak(days) {
    if (!days.length) return { type: 'none', count: 0 };
    const rev = [...days].reverse();
    const first = rev[0].totalR;
    const type = first >= 0 ? 'win' : 'loss';
    let count = 0;
    for (const d of rev) {
      if ((type === 'win' && d.totalR >= 0) || (type === 'loss' && d.totalR < 0)) count++;
      else break;
    }
    return { type, count };
  },

  computeStreakStats(days) {
    let maxWin = 0, maxLoss = 0, curWin = 0, curLoss = 0;
    const winStreaks = [], lossStreaks = [];
    for (const d of days) {
      if (d.totalR >= 0) {
        curWin++; curLoss = 0;
        if (curWin > maxWin) maxWin = curWin;
      } else {
        curLoss++; curWin = 0;
        if (curLoss > maxLoss) maxLoss = curLoss;
      }
    }
    return { maxWinStreak: maxWin, maxLossStreak: maxLoss };
  },

  // ── Day-of-Week ────────────────────────────────────────────
  computeDayOfWeekStats(days) {
    const stats = {};
    const names = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    names.forEach(n => stats[n] = { totalR: 0, count: 0, wins: 0, trades: 0 });
    for (const d of days) {
      const name = d.day || Utils.getDayName(d.date);
      if (!stats[name]) continue;
      stats[name].totalR += d.totalR;
      stats[name].count++;
      stats[name].wins += d.winCount;
      stats[name].trades += d.tradeCount;
    }
    return names.map(n => ({
      day: n,
      avgR: stats[n].count ? Math.round((stats[n].totalR / stats[n].count) * 100) / 100 : 0,
      totalR: Math.round(stats[n].totalR * 100) / 100,
      count: stats[n].count,
      winRate: stats[n].trades ? Math.round((stats[n].wins / stats[n].trades) * 10000) / 100 : 0
    }));
  },

  // ── Weekly ─────────────────────────────────────────────────
  computeWeeklyStats(days) {
    const weeks = {};
    for (const d of days) {
      const yr = d.date.substring(0, 4);
      const wk = Utils.getWeekNumber(d.date);
      const key = yr + '-W' + String(wk).padStart(2, '0');
      if (!weeks[key]) weeks[key] = { key, days: [] };
      weeks[key].days.push(d);
    }
    return Object.values(weeks).sort((a, b) => a.key.localeCompare(b.key)).map(w => {
      const allT = w.days.flatMap(d => d.trades);
      const wins = allT.filter(r => r > 0).length;
      return {
        week: w.key,
        totalR: Math.round(allT.reduce((a, b) => a + b, 0) * 100) / 100,
        tradeCount: allT.length,
        winRate: allT.length ? Math.round((wins / allT.length) * 10000) / 100 : 0,
        days: w.days.length
      };
    });
  },

  // ── Monthly ────────────────────────────────────────────────
  computeMonthlyStats(days) {
    const months = {};
    for (const d of days) {
      const key = Utils.getMonthKey(d.date);
      if (!months[key]) months[key] = { key, days: [] };
      months[key].days.push(d);
    }
    return Object.values(months).sort((a, b) => a.key.localeCompare(b.key)).map(m => {
      const allT = m.days.flatMap(d => d.trades);
      const wins = allT.filter(r => r > 0).length;
      const label = new Date(m.key + '-01').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      return {
        month: m.key,
        label,
        totalR: Math.round(allT.reduce((a, b) => a + b, 0) * 100) / 100,
        tradeCount: allT.length,
        winRate: allT.length ? Math.round((wins / allT.length) * 10000) / 100 : 0,
        tradingDays: m.days.length
      };
    });
  },

  // ── Yearly ─────────────────────────────────────────────────
  computeYearlyStats(days) {
    const years = {};
    for (const d of days) {
      const key = Utils.getYearKey(d.date);
      if (!years[key]) years[key] = { key, days: [] };
      years[key].days.push(d);
    }
    return Object.values(years).sort((a, b) => a.key.localeCompare(b.key)).map(y => {
      const allT = y.days.flatMap(d => d.trades);
      const wins = allT.filter(r => r > 0).length;
      return {
        year: y.key,
        totalR: Math.round(allT.reduce((a, b) => a + b, 0) * 100) / 100,
        tradeCount: allT.length,
        winRate: allT.length ? Math.round((wins / allT.length) * 10000) / 100 : 0,
        tradingDays: y.days.length
      };
    });
  },

  // ── Consistency Score ──────────────────────────────────────
  computeConsistencyScore(days) {
    if (days.length < 3) return 50;
    const rs = days.map(d => d.totalR);
    const mean = rs.reduce((a, b) => a + b, 0) / rs.length;
    const variance = rs.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / rs.length;
    const stdDev = Math.sqrt(variance);
    const positiveDays = rs.filter(r => r >= 0).length / rs.length;
    const ddScore = Math.max(0, 100 - this.computeMaxDrawdown(days) * 5);
    const varianceScore = Math.max(0, 100 - stdDev * 10);
    const score = positiveDays * 40 + varianceScore * 0.4 + ddScore * 0.2;
    return Math.min(100, Math.max(0, Math.round(score)));
  },

  // ── Behavior Detection ─────────────────────────────────────
  detectBehaviors(days) {
    const alerts = [];
    for (const d of days) {
      if (d.tradeCount > 8) alerts.push({ date: d.date, type: 'overtrading', msg: `Overtrading on ${d.date}: ${d.tradeCount} trades` });
    }
    // Revenge trading: loss day followed by >avg trades
    const avgTrades = days.reduce((a, b) => a + b.tradeCount, 0) / (days.length || 1);
    for (let i = 1; i < days.length; i++) {
      if (days[i - 1].totalR < 0 && days[i].tradeCount > avgTrades * 1.5) {
        alerts.push({ date: days[i].date, type: 'revenge', msg: `Possible revenge trading on ${days[i].date} after loss day` });
      }
    }
    return alerts;
  },

  // ── R Distribution ─────────────────────────────────────────
  computeRDistribution(days) {
    const allTrades = days.flatMap(d => d.trades);
    const buckets = {};
    for (const r of allTrades) {
      const key = r >= 0 ? Math.floor(r) + 'R to ' + (Math.floor(r) + 1) + 'R' : Math.ceil(r) + 'R to ' + (Math.ceil(r) - 1) + 'R';
      buckets[key] = (buckets[key] || 0) + 1;
    }
    return buckets;
  }
};