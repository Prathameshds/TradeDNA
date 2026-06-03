// Custom Authentication System

const Auth = {
  getCurrentUser() {
    return localStorage.getItem('tdna_user');
  },

  isLoggedIn() {
    return !!this.getCurrentUser();
  },

  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  },

  redirectIfLoggedIn() {
    if (this.isLoggedIn()) {
      window.location.href = 'dashboard.html';
    }
  },

  logout() {
    localStorage.removeItem('tdna_user');
    localStorage.removeItem('tdna_name');
    window.location.href = 'login.html';
  },

  async register(username, fullName, mobile, password) {
    username = username.trim().toLowerCase();
    const ref = db.ref('users/' + username);
    const snap = await ref.once('value');
    if (snap.exists()) {
      throw new Error('Username already taken. Please choose another.');
    }
    await ref.set({
      name: fullName.trim(),
      number: mobile.trim(),
      password: password,
      createdAt: Date.now()
    });
    localStorage.setItem('tdna_user', username);
    localStorage.setItem('tdna_name', fullName.trim());
    return true;
  },

  async login(username, password) {
    username = username.trim().toLowerCase();
    const ref = db.ref('users/' + username);
    const snap = await ref.once('value');
    if (!snap.exists()) {
      throw new Error('Username not found.');
    }
    const user = snap.val();
    if (user.password !== password) {
      throw new Error('Incorrect password.');
    }
    localStorage.setItem('tdna_user', username);
    localStorage.setItem('tdna_name', user.name);
    return true;
  }
};