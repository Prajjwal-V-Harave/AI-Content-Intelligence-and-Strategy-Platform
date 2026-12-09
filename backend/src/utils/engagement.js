// Engagement rate (%) = (likes + comments + shares) / reach * 100, reach = impressions || views
function engagementRate(m = {}) {
  const reach = Number(m.impressions) || Number(m.views) || 0;
  if (reach <= 0) return 0;
  const inter = (+m.likes || 0) + (+m.comments || 0) + (+m.shares || 0);
  return Math.round((inter / reach) * 10000) / 100;
}
module.exports = { engagementRate };
