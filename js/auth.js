// Authentication logic

let currentUser = null;
let currentUserData = null;

auth.onAuthStateChanged(async (user) => {
  currentUser = user;
  updateAuthUI();

  if (user) {
    // Pastikan dokumen user ada di Firestore
    const userRef = db.collection('users').doc(user.uid);
    const doc = await userRef.get();

    if (!doc.exists) {
      await userRef.set({
        uid: user.uid,
        displayName: user.displayName || 'Player',
        email: user.email,
        photoURL: user.photoURL || '',
        role: 'user',
        favorites: [],
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      currentUserData = (await userRef.get()).data();
    } else {
      currentUserData = doc.data();
    }
  } else {
    currentUserData = null;
  }

  // Trigger custom event supaya page lain bisa re-render
  window.dispatchEvent(new CustomEvent('authChanged', { detail: { user, userData: currentUserData } }));
});

function updateAuthUI() {
  const authArea = document.getElementById('auth-area');
  if (!authArea) return;

  if (currentUser) {
    authArea.innerHTML = `
      <div class="user-menu">
        <button class="user-btn" id="user-menu-btn">
          <img src="${currentUser.photoURL || 'https://via.placeholder.com/40'}" alt="avatar" class="avatar">
          <span class="user-name">${currentUser.displayName || 'Player'}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
        </button>
        <div class="user-dropdown" id="user-dropdown">
          <a href="profile.html">👤 Profil Saya</a>
          <a href="upload.html">⬆ Upload Game</a>
          ${currentUserData?.role === 'admin' ? '<a href="admin.html">🛡 Admin Panel</a>' : ''}
          <button onclick="logout()">🚪 Logout</button>
        </div>
      </div>
    `;

    // Toggle dropdown
    const btn = document.getElementById('user-menu-btn');
    const dropdown = document.getElementById('user-dropdown');
    btn?.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('show');
    });
    document.addEventListener('click', () => dropdown?.classList.remove('show'));
  } else {
    authArea.innerHTML = `
      <button class="btn btn-primary" onclick="loginWithGoogle()">
        <svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
        Login dengan Google
      </button>
    `;
  }
}

async function loginWithGoogle() {
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    await auth.signInWithPopup(provider);
    showToast('Berhasil login!', 'success');
  } catch (err) {
    console.error(err);
    showToast('Gagal login: ' + err.message, 'error');
  }
}

async function logout() {
  try {
    await auth.signOut();
    showToast('Berhasil logout', 'info');
    // Redirect ke home jika di halaman private
    if (['upload.html', 'profile.html', 'admin.html'].some(p => location.pathname.includes(p))) {
      location.href = 'index.html';
    }
  } catch (err) {
    showToast('Gagal logout', 'error');
  }
}

function requireAuth() {
  return new Promise((resolve) => {
    const unsub = auth.onAuthStateChanged((user) => {
      unsub();
      if (!user) {
        showToast('Silakan login dulu', 'error');
        setTimeout(() => location.href = 'index.html', 1500);
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}
