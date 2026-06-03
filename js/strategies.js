const Strategies = {
  getRef(username) {
    return db.ref('strategies/' + username);
  },

  async create(username, name, description, color) {
    const ref = this.getRef(username).push();
    const id = ref.key;
    await ref.set({
      name: name.trim(),
      description: description.trim(),
      color: color || '#00c896',
      createdAt: Date.now()
    });
    return id;
  },

  async getAll(username) {
    const snap = await this.getRef(username).once('value');
    if (!snap.exists()) return [];
    const raw = snap.val();
    return Object.entries(raw)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => a.createdAt - b.createdAt);
  },

  async update(username, strategyId, name, description) {
    await this.getRef(username).child(strategyId).update({
      name: name.trim(),
      description: description.trim()
    });
  },

  async delete(username, strategyId) {
    await db.ref('trades/' + username + '/' + strategyId).remove();
    await this.getRef(username).child(strategyId).remove();
  },

  setActive(strategyId) {
    localStorage.setItem('tdna_strategy', strategyId);
  },

  getActive() {
    return localStorage.getItem('tdna_strategy');
  },

  clearActive() {
    localStorage.removeItem('tdna_strategy');
  },

  isLocked() {
    return !!this.getActive();
  }
};
