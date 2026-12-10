/**
 * analytics.js
 * Motor de cálculo comercial e insights dinámicos para CompuMax.
 */

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export function computeAnalytics(ttDaily = [], fbPosts = []) {
  // 1. TikTok por mes (manteniendo el orden cronológico de ttDaily)
  const ttMonthMap = new Map();
  for (const d of ttDaily) {
    const mName = d.monthName || (d.monthIdx !== undefined ? MONTHS_ES[d.monthIdx] : d.month);
    if (!ttMonthMap.has(mName)) ttMonthMap.set(mName, []);
    ttMonthMap.get(mName).push(d);
  }

  // Filtrar mes residual inicial de 1 solo día (ej. "30 de septiembre" en exportaciones que empiezan el día 1)
  const ttKeys = Array.from(ttMonthMap.keys());
  if (ttKeys.length > 1 && ttMonthMap.get(ttKeys[0]).length <= 2) {
    const firstKey = ttKeys[0];
    const hasFbFirst = fbPosts.some(p => p.month === firstKey);
    if (!hasFbFirst) {
      ttMonthMap.delete(firstKey);
    }
  }

  const ttMonths = Array.from(ttMonthMap.entries()).map(([month, rows]) => {
    const days = rows.length;
    const views = rows.reduce((a, r) => a + (r.views || 0), 0);
    const profileViews = rows.reduce((a, r) => a + (r.profileViews || 0), 0);
    const likes = rows.reduce((a, r) => a + (r.likes || 0), 0);
    const comments = rows.reduce((a, r) => a + (r.comments || 0), 0);
    const shares = rows.reduce((a, r) => a + (r.shares || 0), 0);
    const interactions = likes + comments + shares;
    const peakDay = [...rows].sort((a, b) => b.views - a.views)[0] || null;
    return {
      month,
      days,
      isPartial: days < 28,
      views,
      viewsPerDay: days ? Number((views / days).toFixed(1)) : 0,
      profileViews,
      profileRate: views ? Number(((profileViews / views) * 100).toFixed(2)) : 0,
      likes,
      comments,
      shares,
      interactions,
      interactionsPerDay: days ? Number((interactions / days).toFixed(2)) : 0,
      er: views ? Number(((interactions / views) * 100).toFixed(2)) : 0,
      peakDay
    };
  });

  // 2. Facebook por mes (ordenado cronológicamente)
  const fbMonthMap = new Map();
  const fbChrono = [...fbPosts].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  for (const p of fbChrono) {
    const mName = p.month || 'Otro';
    if (!fbMonthMap.has(mName)) fbMonthMap.set(mName, []);
    fbMonthMap.get(mName).push(p);
  }

  const fbMonths = Array.from(fbMonthMap.entries()).map(([month, posts]) => {
    const count = posts.length;
    const views = posts.reduce((a, p) => a + (p.views || 0), 0);
    const viewers = posts.reduce((a, p) => a + (p.viewers || 0), 0);
    const interactions = posts.reduce((a, p) => a + (p.interactions || 0), 0);
    const clicks = posts.reduce((a, p) => a + (p.clicks || 0), 0);
    const linkClicks = posts.reduce((a, p) => a + (p.linkClicks || 0), 0);
    const ttMatch = ttMonths.find(t => t.month === month);
    return {
      month,
      count,
      isPartial: ttMatch ? ttMatch.isPartial : count <= 3,
      views,
      avgViews: count ? Number((views / count).toFixed(1)) : 0,
      viewers,
      interactions,
      er: views ? Number(((interactions / views) * 100).toFixed(2)) : 0,
      clicks,
      linkClicks,
      ctr: views ? Number(((clicks / views) * 100).toFixed(2)) : 0
    };
  });

  // 3. Facebook por Formato
  const formatMap = new Map();
  for (const p of fbPosts) {
    const t = p.type || 'Otro';
    if (!formatMap.has(t)) {
      formatMap.set(t, { type: t, count: 0, views: 0, interactions: 0, clicks: 0, linkClicks: 0 });
    }
    const f = formatMap.get(t);
    f.count++;
    f.views += p.views || 0;
    f.interactions += p.interactions || 0;
    f.clicks += p.clicks || 0;
    f.linkClicks += p.linkClicks || 0;
  }

  const fbFormats = Array.from(formatMap.values())
    .map(f => ({
      ...f,
      avgViews: f.count ? Number((f.views / f.count).toFixed(1)) : 0,
      avgInt: f.count ? Number((f.interactions / f.count).toFixed(2)) : 0,
      avgClicks: f.count ? Number((f.clicks / f.count).toFixed(2)) : 0,
      er: f.views ? Number(((f.interactions / f.views) * 100).toFixed(2)) : 0
    }))
    .sort((a, b) => b.avgViews - a.avgViews);

  // 4. Totales Globales
  const ttFiltered = ttDaily.filter(d => ttMonthMap.has(d.monthName || MONTHS_ES[d.monthIdx]));
  const ttViews = ttMonths.reduce((a, m) => a + m.views, 0);
  const ttProfileViews = ttMonths.reduce((a, m) => a + m.profileViews, 0);
  const ttLikes = ttMonths.reduce((a, m) => a + m.likes, 0);
  const ttComments = ttMonths.reduce((a, m) => a + m.comments, 0);
  const ttShares = ttMonths.reduce((a, m) => a + m.shares, 0);
  const ttInteractions = ttLikes + ttComments + ttShares;

  const fbViews = fbPosts.reduce((a, p) => a + (p.views || 0), 0);
  const fbPaidViews = fbPosts.reduce((a, p) => a + (p.paidViews || 0), 0);
  const fbInteractions = fbPosts.reduce((a, p) => a + (p.interactions || 0), 0);
  const fbReactions = fbPosts.reduce((a, p) => a + (p.reactions || 0), 0);
  const fbComments = fbPosts.reduce((a, p) => a + (p.comments || 0), 0);
  const fbShares = fbPosts.reduce((a, p) => a + (p.shares || 0), 0);
  const fbClicks = fbPosts.reduce((a, p) => a + (p.clicks || 0), 0);
  const fbLinkClicks = fbPosts.reduce((a, p) => a + (p.linkClicks || 0), 0);

  const totalViews = ttViews + fbViews;
  const totalInteractions = ttInteractions + fbInteractions;
  const commercialSignals = ttProfileViews + fbClicks;

  const ttEngagementRate = ttViews ? Number(((ttInteractions / ttViews) * 100).toFixed(2)) : 0;
  const fbEngagementRate = fbViews ? Number(((fbInteractions / fbViews) * 100).toFixed(2)) : 0;
  const ttProfileRate = ttViews ? Number(((ttProfileViews / ttViews) * 100).toFixed(2)) : 0;
  const fbClickRate = fbViews ? Number(((fbClicks / fbViews) * 100).toFixed(2)) : 0;

  // 5. Comparativas dinámicas
  const lastTt = ttMonths[ttMonths.length - 1] || null;
  const prevTt = ttMonths.length >= 2 ? ttMonths[ttMonths.length - 2] : null;
  const ttPaceDeltaPct = (lastTt && prevTt && prevTt.viewsPerDay > 0)
    ? Number((((lastTt.viewsPerDay - prevTt.viewsPerDay) / prevTt.viewsPerDay) * 100).toFixed(1))
    : 0;

  const topPost = [...fbPosts].sort((a, b) => (b.interactions * 10 + b.views) - (a.interactions * 10 + a.views))[0] || null;
  const periodLabel = ttMonths.length
    ? `${ttMonths[0].month} – ${ttMonths[ttMonths.length - 1].month}`
    : (fbMonths.length ? `${fbMonths[0].month} – ${fbMonths[fbMonths.length - 1].month}` : 'Sin datos');

  return {
    periodLabel,
    ttDaily: ttFiltered,
    fbPosts,
    ttMonths,
    fbMonths,
    fbFormats,
    topPost,
    totals: {
      totalViews,
      ttViews,
      fbViews,
      ttSharePct: totalViews ? Number(((ttViews / totalViews) * 100).toFixed(1)) : 0,
      fbSharePct: totalViews ? Number(((fbViews / totalViews) * 100).toFixed(1)) : 0,
      totalInteractions,
      ttInteractions,
      fbInteractions,
      ttLikes,
      ttComments,
      ttShares,
      fbReactions,
      fbComments,
      fbShares,
      ttProfileViews,
      fbClicks,
      fbLinkClicks,
      fbOtherClicks: Math.max(0, fbClicks - fbLinkClicks),
      commercialSignals,
      isAllOrganic: fbPaidViews === 0,
      fbPaidViews,
      ttEngagementRate,
      fbEngagementRate,
      ttProfileRate,
      fbClickRate
    },
    comparisons: {
      lastTt,
      prevTt,
      ttPaceDeltaPct
    }
  };
}
