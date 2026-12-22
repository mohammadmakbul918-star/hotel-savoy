/**
 * Vercel Serverless Function: /api/google-reviews
 * Fetches live Google Business Profile rating, total review count, and latest reviews
 * using Google Places API (New) and caches the response at the Vercel CDN edge.
 *
 * Required Vercel Environment Variables:
 *   - GOOGLE_PLACES_API_KEY : Google Cloud API key with "Places API (New)" enabled
 *   - GOOGLE_PLACE_ID       : Hotel Savoy Google Place ID
 */
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!apiKey || !placeId) {
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
    return res.status(200).json({ configured: false });
  }

  try {
    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
    const response = await fetch(endpoint, {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'rating,userRatingCount,reviews'
      }
    });

    if (!response.ok) {
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
      return res.status(200).json({ configured: true, ok: false });
    }

    const data = await response.json();
    const reviews = Array.isArray(data.reviews)
      ? data.reviews.slice(0, 5).map((r) => ({
          author: (r.authorAttribution && r.authorAttribution.displayName) || 'Google Guest',
          authorPhoto: (r.authorAttribution && r.authorAttribution.photoUri) || '',
          rating: typeof r.rating === 'number' ? r.rating : 5,
          relativeTime: r.relativePublishTimeDescription || 'Recent Google Review',
          text: (r.text && r.text.text) || (r.originalText && r.originalText.text) || ''
        }))
      : [];

    // Cache at Vercel CDN for 6 hours; serve stale for up to 24 hours while refreshing
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=21600, stale-while-revalidate=86400');
    return res.status(200).json({
      configured: true,
      ok: true,
      rating: typeof data.rating === 'number' ? Number(data.rating.toFixed(1)) : null,
      reviewCount: typeof data.userRatingCount === 'number' ? data.userRatingCount : null,
      reviews
    });
  } catch (err) {
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
    return res.status(200).json({ configured: true, ok: false });
  }
};
