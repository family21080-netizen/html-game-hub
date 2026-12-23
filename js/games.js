// Games CRUD & related logic

async function getGames(options = {}) {
  const {
    category = null,
    search = null,
    sort = 'newest',
    status = 'approved',
    limit = 50,
    authorId = null
  } = options;

  let query = db.collection('games');

  if (status) query = query.where('status', '==', status);
  if (category && category !== 'all') query = query.where('category', '==', category);
  if (authorId) query = query.where('authorId', '==', authorId);

  if (sort === 'popular') {
    query = query.orderBy('likes', 'desc');
  } else if (sort === 'plays') {
    query = query.orderBy('plays', 'desc');
  } else {
    query = query.orderBy('createdAt', 'desc');
  }

  query = query.limit(limit);

  const snap = await query.get();
  let games = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  if (search && search.trim()) {
    const q = search.toLowerCase().trim();
    games = games.filter(g =>
      (g.title || '').toLowerCase().includes(q) ||
      (g.description || '').toLowerCase().includes(q) ||
      (g.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }

  return games;
}

async function getGameById(id) {
  const doc = await db.collection('games').doc(id).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

async function uploadGame(data) {
  if (!currentUser) throw new Error('Harus login');

  const gameData = {
    title: data.title.trim(),
    description: data.description.trim(),
    category: data.category || 'Lainnya',
    tags: data.tags || [],
    htmlContent: data.htmlContent,
    thumbnail: data.thumbnail || '',
    authorId: currentUser.uid,
    authorName: currentUser.displayName || 'Player',
    authorPhoto: currentUser.photoURL || '',
    status: 'approved',
    views: 0,
    plays: 0,
    likes: 0,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  const ref = await db.collection('games').add(gameData);
  return ref.id;
}

async function incrementView(gameId) {
  await db.collection('games').doc(gameId).update({
    views: firebase.firestore.FieldValue.increment(1)
  });
}

async function incrementPlay(gameId) {
  await db.collection('games').doc(gameId).update({
    plays: firebase.firestore.FieldValue.increment(1)
  });
}

async function toggleLike(gameId) {
  if (!currentUser) {
    showToast('Login dulu untuk like', 'error');
    return false;
  }

  const likeId = `${currentUser.uid}_${gameId}`;
  const likeRef = db.collection('likes').doc(likeId);
  const likeDoc = await likeRef.get();

  if (likeDoc.exists) {
    await likeRef.delete();
    await db.collection('games').doc(gameId).update({
      likes: firebase.firestore.FieldValue.increment(-1)
    });
    return false;
  } else {
    await likeRef.set({
      userId: currentUser.uid,
      gameId,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    await db.collection('games').doc(gameId).update({
      likes: firebase.firestore.FieldValue.increment(1)
    });
    return true;
  }
}

async function hasLiked(gameId) {
  if (!currentUser) return false;
  const likeId = `${currentUser.uid}_${gameId}`;
  const doc = await db.collection('likes').doc(likeId).get();
  return doc.exists;
}

async function toggleFavorite(gameId) {
  if (!currentUser) {
    showToast('Login dulu untuk favorit', 'error');
    return false;
  }

  const userRef = db.collection('users').doc(currentUser.uid);
  const userDoc = await userRef.get();
  const favorites = userDoc.data()?.favorites || [];

  if (favorites.includes(gameId)) {
    await userRef.update({
      favorites: firebase.firestore.FieldValue.arrayRemove(gameId)
    });
    currentUserData.favorites = favorites.filter(id => id !== gameId);
    return false;
  } else {
    await userRef.update({
      favorites: firebase.firestore.FieldValue.arrayUnion(gameId)
    });
    currentUserData.favorites = [...favorites, gameId];
    return true;
  }
}

async function isFavorite(gameId) {
  if (!currentUserData) return false;
  return (currentUserData.favorites || []).includes(gameId);
}

async function addComment(gameId, text) {
  if (!currentUser) throw new Error('Harus login');
  if (!text.trim()) throw new Error('Komentar kosong');

  await db.collection('comments').add({
    gameId,
    text: text.trim(),
    authorId: currentUser.uid,
    authorName: currentUser.displayName || 'Player',
    authorPhoto: currentUser.photoURL || '',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function getComments(gameId) {
  const snap = await db.collection('comments')
    .where('gameId', '==', gameId)
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();
  return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

async function deleteGame(gameId) {
  if (!currentUser) throw new Error('Harus login');
  const game = await getGameById(gameId);
  if (!game) throw new Error('Game tidak ditemukan');

  const isOwner = game.authorId === currentUser.uid;
  const isAdmin = currentUserData?.role === 'admin';
  if (!isOwner && !isAdmin) throw new Error('Tidak punya izin');

  await db.collection('games').doc(gameId).delete();
}

async function updateGameStatus(gameId, status) {
  if (currentUserData?.role !== 'admin') throw new Error('Hanya admin');
  await db.collection('games').doc(gameId).update({
    status,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function uploadThumbnail(file) {
  if (!file) return '';
  if (file.size > 2 * 1024 * 1024) throw new Error('Thumbnail maksimal 2MB');

  const ext = file.name.split('.').pop();
  const path = `thumbnails/${currentUser.uid}_${Date.now()}.${ext}`;
  const ref = storage.ref(path);
  await ref.put(file);
  return await ref.getDownloadURL();
}
