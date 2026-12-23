# HTML Game Hub

Platform upload, main, dan share **game HTML5** dengan login Google.

## Fitur
- Login / Logout Google
- Upload game HTML (file atau paste kode) + thumbnail
- Katalog: search, filter kategori, sort
- Main game di iframe sandbox + fullscreen
- Like, Favorite, Komentar
- Profil user (game saya + favorit)
- View & Play counter
- Admin panel (moderasi)
- UI dark gaming modern & responsive

## Setup

1. Buat project di [Firebase Console](https://console.firebase.google.com/)
2. Enable **Authentication** → Google
3. Buat **Firestore** + enable **Storage**
4. Copy config ke `js/firebase-config.js`
5. Set Firestore & Storage rules (lihat di bawah)
6. Deploy ke Vercel / Netlify / GitHub Pages
7. Tambah domain ke Firebase Authorized domains

### Firestore Rules (contoh)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /games/{gameId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && 
        (request.auth.uid == resource.data.authorId || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    match /users/{userId} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    match /comments/{commentId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow delete: if request.auth != null && 
        (request.auth.uid == resource.data.authorId || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    match /likes/{likeId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

### Storage Rules
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /thumbnails/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.resource.size < 2 * 1024 * 1024;
    }
  }
}
```

### Jadi Admin
Setelah login pertama: Firestore → users → [UID kamu] → tambah field `role` = `admin`

Dibuat oleh Grok untuk family21080-netizen.
