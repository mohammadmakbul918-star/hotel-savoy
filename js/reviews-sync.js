/**
 * Hotel Savoy — Live Google Reviews Sync
 * Calls /api/google-reviews (cached at Vercel Edge) and updates:
 *   - Hero & welcome rating badge ("★ X.X Google Rating (N Reviews)")
 *   - Reviews summary score, stars & verified count
 *   - JSON-LD AggregateRating schema
 *   - Appends new Google reviews not already shown on the page
 *
 * Gracefully falls back to the static HTML rating/count when the API is not configured yet.
 */
(function () {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderStars(rating) {
    const filled = Math.max(0, Math.min(5, Math.round(rating)));
    return '★'.repeat(filled) + '☆'.repeat(5 - filled);
  }

  function updateJsonLd(rating, reviewCount) {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    scripts.forEach((el) => {
      try {
        const data = JSON.parse(el.textContent || '{}');
        if (data && data.aggregateRating) {
          data.aggregateRating.ratingValue = String(rating);
          data.aggregateRating.reviewCount = String(reviewCount);
          el.textContent = JSON.stringify(data, null, 2);
        }
      } catch (e) {
        // Ignore non-matching schema blocks
      }
    });
  }

  function appendNewReviews(reviews) {
    const grid = document.querySelector('[data-google-reviews-grid]');
    if (!grid || !Array.isArray(reviews) || !reviews.length) return;

    const existingNames = new Set(
      Array.from(grid.querySelectorAll('.reviewer strong')).map((el) =>
        (el.textContent || '').trim().toLowerCase()
      )
    );

    const fresh = reviews
      .filter((r) => r && r.text && r.author && !existingNames.has(r.author.trim().toLowerCase()))
      .slice(0, 3);

    fresh.forEach((r) => {
      const initial = escapeHtml((r.author || 'G').trim().charAt(0).toUpperCase());
      const avatarHtml = r.authorPhoto
        ? `<img src="${escapeHtml(r.authorPhoto)}" alt="${escapeHtml(r.author)} Google profile photo" loading="lazy" referrerpolicy="no-referrer" />`
        : `<span>${initial}</span>`;
      const stars = renderStars(r.rating || 5);
      const card = document.createElement('article');
      card.className = 'review-card review-card--live';
      card.innerHTML = `
        <div class="review-header">
          <div class="reviewer">
            <span class="reviewer-avatar">${avatarHtml}</span>
            <div>
              <strong style="display:block;">${escapeHtml(r.author)}</strong>
              <small>${escapeHtml(r.relativeTime || 'Recent Google Review')}</small>
            </div>
          </div>
          <span class="rating-stars" aria-label="${escapeHtml(r.rating)} out of 5 stars">${stars}</span>
        </div>
        <p class="review-text">${escapeHtml(r.text)}</p>
        <div class="review-meta-pills">
          <span class="review-meta-pill review-meta-pill--gold">New Google Review</span>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  async function syncGoogleReviews() {
    try {
      const res = await fetch('/api/google-reviews', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.configured || !data.ok) return;

      const hasRating = typeof data.rating === 'number';
      const hasCount = typeof data.reviewCount === 'number';
      if (!hasRating || !hasCount) return;

      const ratingText = data.rating.toFixed(1);
      const countText = data.reviewCount.toLocaleString('en-IN');

      document.querySelectorAll('[data-google-rating-badge]').forEach((el) => {
        el.textContent = `★ ${ratingText} Google Rating (${countText} Reviews)`;
      });

      document.querySelectorAll('[data-google-score]').forEach((el) => {
        el.innerHTML = `${ratingText} <span style="font-size:1.1rem; font-weight:500; opacity:0.7;">/ 5.0</span>`;
      });

      document.querySelectorAll('[data-google-stars]').forEach((el) => {
        el.textContent = renderStars(data.rating);
        el.setAttribute('aria-label', `${ratingText} out of 5 stars on Google`);
      });

      document.querySelectorAll('[data-google-review-count]').forEach((el) => {
        el.textContent = `${countText} Verified Google Reviews`;
      });

      updateJsonLd(ratingText, data.reviewCount);
      appendNewReviews(data.reviews);
    } catch (e) {
      // Fail silently — static verified numbers remain visible
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncGoogleReviews);
  } else {
    syncGoogleReviews();
  }
})();
