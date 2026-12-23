// Utility functions

function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()">✕</button>
  `;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function formatDate(timestamp) {
  if (!timestamp) return '-';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

function truncate(str, len = 100) {
  if (!str) return '';
  return str.length > len ? str.substring(0, len) + '...' : str;
}

function getUrlParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function sanitizeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function createGameCard(game) {
  const thumb = game.thumbnail || 'https://via.placeholder.com/400x225/1a1a2e/e94560?text=No+Thumbnail';
  return `
    <a href="play.html?id=${game.id}" class="game-card group">
      <div class="game-card-thumb">
        <img src="${thumb}" alt="${sanitizeHTML(game.title)}" loading="lazy" onerror="this.src='https://via.placeholder.com/400x225/1a1a2e/e94560?text=No+Thumbnail'">
        <div class="game-card-overlay">
          <span class="play-btn">▶ Main</span>
        </div>
        ${game.status === 'pending' ? '<span class="badge badge-pending">Pending</span>' : ''}
      </div>
      <div class="game-card-body">
        <h3 class="game-card-title">${sanitizeHTML(game.title)}</h3>
        <p class="game-card-desc">${sanitizeHTML(truncate(game.description, 80))}</p>
        <div class="game-card-meta">
          <span title="Views">👁 ${formatNumber(game.views || 0)}</span>
          <span title="Plays">▶ ${formatNumber(game.plays || 0)}</span>
          <span title="Likes">❤ ${formatNumber(game.likes || 0)}</span>
        </div>
        <div class="game-card-footer">
          <span class="category-tag">${sanitizeHTML(game.category || 'Lainnya')}</span>
          <span class="author">oleh ${sanitizeHTML(game.authorName || 'Anonim')}</span>
        </div>
      </div>
    </a>
  `;
}

const CATEGORIES = [
  'Action', 'Adventure', 'Puzzle', 'Racing', 'Shooter',
  'Platformer', 'RPG', 'Strategy', 'Sports', 'Casual',
  'Horror', 'Simulation', 'Arcade', 'Lainnya'
];
