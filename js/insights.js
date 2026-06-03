// Insights Engine — Pattern Detection

const Insights = {
  generate(days, kpis) {
    const insights = [];
    if (!days.length) return insights;

    // Best day of week
    const dowStats = Analytics.computeDayOfWeekStats(days);
    const tradedDays = dowStats.filter(d => d.count > 0);
    if (tradedDays.length) {
      const best = tradedDays.reduce((a, b) => a.avgR > b.avgR ? a : b);
      const worst = tradedDays.reduce((a, b) => a.avgR < b.avgR ? a : b);
      if (best.avgR > 0) insights.push({ icon: '📈', type: 'positive', text: `Best trading day is <strong>${best.day}</strong> with avg ${Utils.formatR(best.avgR)} per day` });
      if (worst.avgR < 0) insights.push({ icon: '📉', type: 'negative', text: `Worst trading day is <strong>${worst.day}</strong> — consider reducing size or sitting out` });
    }

    // Win rate insight
    if (kpis.winRate > 65) insights.push({ icon: '🎯', type: 'positive', text: `High win rate of <strong>${kpis.winRate}%</strong> — strong directional accuracy` });
    else if (kpis.winRate < 40) insights.push({ icon: '⚠️', type: 'warning', text: `Win rate of <strong>${kpis.winRate}%</strong> is below 40% — review entry criteria` });

    // Expectancy
    if (kpis.expectancy > 0.5) insights.push({ icon: '💰', type: 'positive', text: `Strong expectancy of <strong>${kpis.expectancy}R</strong> per trade — your edge is working` });
    else if (kpis.expectancy < 0) insights.push({ icon: '🚨', type: 'negative', text: `Negative expectancy (<strong>${kpis.expectancy}R</strong>) — system needs urgent review` });

    // Profit factor
    if (typeof kpis.profitFactor === 'number') {
      if (kpis.profitFactor > 2) insights.push({ icon: '🏆', type: 'positive', text: `Profit factor of <strong>${kpis.profitFactor}</strong> — excellent risk/reward management` });
      else if (kpis.profitFactor < 1) insights.push({ icon: '⚠️', type: 'warning', text: `Profit factor below 1 (<strong>${kpis.profitFactor}</strong>) — losses exceed profits` });
    }

    // Streak
    const streaks = Analytics.computeStreakStats(days);
    if (streaks.maxWinStreak >= 5) insights.push({ icon: '🔥', type: 'positive', text: `Max win streak of <strong>${streaks.maxWinStreak} days</strong> — momentum management is strong` });
    if (streaks.maxLossStreak >= 3) insights.push({ icon: '🛑', type: 'negative', text: `Max loss streak of <strong>${streaks.maxLossStreak} days</strong> — consider circuit breaker rules` });

    // Drawdown
    if (kpis.maxDrawdown > 10) insights.push({ icon: '📉', type: 'warning', text: `Max drawdown of <strong>${kpis.maxDrawdown}R</strong> — implement daily loss limits` });

    // Overtrading
    const avgT = days.reduce((a, b) => a + b.tradeCount, 0) / days.length;
    const overtradeDays = days.filter(d => d.tradeCount > avgT * 1.8);
    if (overtradeDays.length > days.length * 0.1) {
      insights.push({ icon: '🔄', type: 'warning', text: `Overtrading detected on <strong>${overtradeDays.length} days</strong> — quality over quantity` });
    }

    // Consistency
    if (kpis.consistency >= 75) insights.push({ icon: '✅', type: 'positive', text: `Consistency score <strong>${kpis.consistency}/100</strong> — disciplined, systematic approach` });
    else if (kpis.consistency < 40) insights.push({ icon: '⚠️', type: 'warning', text: `Low consistency (<strong>${kpis.consistency}/100</strong>) — variance in performance detected` });

    // Avg win vs avg loss
    if (kpis.avgWin > 0 && kpis.avgLoss > 0) {
      const rr = kpis.avgWin / kpis.avgLoss;
      if (rr > 2) insights.push({ icon: '⚡', type: 'positive', text: `Risk/Reward ratio of <strong>${rr.toFixed(1)}:1</strong> — letting winners run effectively` });
      else if (rr < 1) insights.push({ icon: '⚠️', type: 'warning', text: `Avg win (<strong>${kpis.avgWin}R</strong>) less than avg loss (<strong>${kpis.avgLoss}R</strong>) — cut losses faster` });
    }

    // Monthly trend
    const monthly = Analytics.computeMonthlyStats(days);
    if (monthly.length >= 3) {
      const lastThree = monthly.slice(-3);
      const improving = lastThree[2].totalR > lastThree[1].totalR && lastThree[1].totalR > lastThree[0].totalR;
      if (improving) insights.push({ icon: '📊', type: 'positive', text: `3-month performance trend is <strong>improving</strong> — your edge is strengthening` });
    }

    // Pareto principle
    const allTrades = days.flatMap(d => d.trades).sort((a, b) => b - a);
    const top20 = allTrades.slice(0, Math.floor(allTrades.length * 0.2));
    const top20R = top20.reduce((a, b) => a + b, 0);
    const totalR = allTrades.reduce((a, b) => a + b, 0);
    if (totalR > 0 && top20R / totalR > 0.6) {
      insights.push({ icon: '🎯', type: 'neutral', text: `<strong>${Math.round((top20R / totalR) * 100)}%</strong> of profits come from top 20% trades — Pareto effect in play` });
    }

    return insights;
  }
};