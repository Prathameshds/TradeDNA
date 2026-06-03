// Trade CRUD Operations

const Trades = {
  getRef(username, strategyId) {
    return db.ref('trades/' + username + '/' + strategyId);
  },

  async saveTrade(username, strategyId, date, tradesArr) {
    const wins = tradesArr.filter(r => r > 0).length;
    const losses = tradesArr.filter(r => r < 0).length;
    const totalR = tradesArr.reduce((a, b) => a + b, 0);
    const data = {
      date,
      day: Utils.getDayName(date),
      trades: tradesArr,
      totalR: Math.round(totalR * 100) / 100,
      winCount: wins,
      lossCount: losses,
      tradeCount: tradesArr.length,
      winRate: tradesArr.length > 0 ? Math.round((wins / tradesArr.length) * 10000) / 100 : 0,
      updatedAt: Date.now()
    };
    await this.getRef(username, strategyId).child(date.replace(/-/g, '_')).set(data);
    return data;
  },

  async getAll(username, strategyId) {
    const snap = await this.getRef(username, strategyId).once('value');
    if (!snap.exists()) return [];
    const raw = snap.val();
    return Object.values(raw).sort((a, b) => a.date.localeCompare(b.date));
  },

  async getByDate(username, strategyId, date) {
    const key = date.replace(/-/g, '_');
    const snap = await this.getRef(username, strategyId).child(key).once('value');
    return snap.exists() ? snap.val() : null;
  },

  async deleteByDate(username, strategyId, date) {
    const key = date.replace(/-/g, '_');
    await this.getRef(username, strategyId).child(key).remove();
  },

  listenAll(username, strategyId, callback) {
    this.getRef(username, strategyId).on('value', snap => {
      if (!snap.exists()) { callback([]); return; }
      const raw = snap.val();
      const list = Object.values(raw).sort((a, b) => a.date.localeCompare(b.date));
      callback(list);
    });
  }
};