import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function startOfPrevMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}
function endOfPrevMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 0, 23, 59, 59, 999);
}

router.get('/summary', async (_req, res, next) => {
  try {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const prevStart = startOfPrevMonth(now);
    const prevEnd = endOfPrevMonth(now);

    const [salesThisMonth, salesPrevMonth, expensesThisMonth, expensesPrevMonth, soldThisMonth, soldPrevMonth] = await Promise.all([
      prisma.sale.aggregate({ _sum: { price: true }, where: { status: 'COMPLETED', date: { gte: monthStart } } }),
      prisma.sale.aggregate({ _sum: { price: true }, where: { status: 'COMPLETED', date: { gte: prevStart, lte: prevEnd } } }),
      prisma.purchase.aggregate({ _sum: { cost: true }, where: { date: { gte: monthStart } } }),
      prisma.purchase.aggregate({ _sum: { cost: true }, where: { date: { gte: prevStart, lte: prevEnd } } }),
      prisma.sale.count({ where: { status: 'COMPLETED', date: { gte: monthStart } } }),
      prisma.sale.count({ where: { status: 'COMPLETED', date: { gte: prevStart, lte: prevEnd } } }),
    ]);

    const revenue = salesThisMonth._sum.price || 0;
    const prevRevenue = salesPrevMonth._sum.price || 0;
    const expenses = expensesThisMonth._sum.cost || 0;
    const prevExpenses = expensesPrevMonth._sum.cost || 0;
    const carsSold = soldThisMonth;
    const prevCarsSold = soldPrevMonth;

    const pct = (cur, prev) => prev === 0 ? (cur > 0 ? 100 : 0) : ((cur - prev) / prev) * 100;

    // build 7-month mini series for charts
    const months = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      months.push({ start, end, label: d.toLocaleString('en-US', { month: 'short' }) });
    }
    const series = await Promise.all(months.map(async (m) => {
      const [rev, exp, sold] = await Promise.all([
        prisma.sale.aggregate({ _sum: { price: true }, where: { status: 'COMPLETED', date: { gte: m.start, lte: m.end } } }),
        prisma.purchase.aggregate({ _sum: { cost: true }, where: { date: { gte: m.start, lte: m.end } } }),
        prisma.sale.count({ where: { status: 'COMPLETED', date: { gte: m.start, lte: m.end } } }),
      ]);
      return { label: m.label, revenue: rev._sum.price || 0, expenses: exp._sum.cost || 0, sold };
    }));

    res.json({
      data: {
        revenue,
        revenueDelta: pct(revenue, prevRevenue),
        expenses,
        expensesDelta: pct(expenses, prevExpenses),
        carsSold,
        carsSoldDelta: pct(carsSold, prevCarsSold),
        series,
      },
    });
  } catch (e) { next(e); }
});

router.get('/inventory-health', async (_req, res, next) => {
  try {
    const sold = await prisma.car.findMany({ where: { status: 'SOLD', soldAt: { not: null } }, select: { createdAt: true, soldAt: true } });
    const totalSold = sold.length;
    const soldUnder30 = sold.filter((c) => {
      const days = (new Date(c.soldAt) - new Date(c.createdAt)) / (1000 * 60 * 60 * 24);
      return days <= 30;
    }).length;
    const score = totalSold === 0 ? 0 : Math.round((soldUnder30 / totalSold) * 100);
    const avgDays = totalSold === 0 ? 0 : Math.round(sold.reduce((acc, c) => acc + (new Date(c.soldAt) - new Date(c.createdAt)) / (1000 * 60 * 60 * 24), 0) / totalSold);
    const available = await prisma.car.count({ where: { status: 'AVAILABLE' } });
    const reserved = await prisma.car.count({ where: { status: 'RESERVED' } });

    res.json({
      data: {
        score,
        soldUnder30,
        totalSold,
        avgDaysToSell: avgDays,
        available,
        reserved,
        insights: [
          `${score}% of sold cars moved within 30 days.`,
          `${available} cars are currently available, ${reserved} reserved.`,
          `Average time to sell is ${avgDays} days.`,
        ],
      },
    });
  } catch (e) { next(e); }
});

router.get('/lead-flow', async (_req, res, next) => {
  try {
    const leads = await prisma.lead.findMany({ select: { source: true, outcome: true } });
    const sourceOrder = ['WEBSITE', 'WALK_IN', 'REFERRAL', 'SOCIAL'];
    const outcomeOrder = ['TEST_DRIVE', 'SOLD', 'FINANCING', 'FOLLOW_UP', 'LOST'];
    const sourceLabels = { WEBSITE: 'Website', WALK_IN: 'Walk-in', REFERRAL: 'Referral', SOCIAL: 'Social' };
    const outcomeLabels = { TEST_DRIVE: 'Test drive', SOLD: 'Sold', FINANCING: 'Financing', FOLLOW_UP: 'Follow-up', LOST: 'Lost' };

    const nodes = [
      ...sourceOrder.map((s, i) => ({ name: sourceLabels[s], key: `s_${s}`, kind: 'source' })),
      ...outcomeOrder.map((o) => ({ name: outcomeLabels[o], key: `o_${o}`, kind: 'outcome' })),
    ];
    const nodeIndex = Object.fromEntries(nodes.map((n, i) => [n.key, i]));

    const linkMap = new Map();
    for (const l of leads) {
      const k = `${l.source}__${l.outcome}`;
      linkMap.set(k, (linkMap.get(k) || 0) + 1);
    }
    const links = [];
    for (const [k, value] of linkMap.entries()) {
      const [s, o] = k.split('__');
      links.push({ source: nodeIndex[`s_${s}`], target: nodeIndex[`o_${o}`], value, sourceKey: s, targetKey: o });
    }

    const sourceTotals = Object.fromEntries(sourceOrder.map((s) => [s, leads.filter((l) => l.source === s).length]));
    const outcomeTotals = Object.fromEntries(outcomeOrder.map((o) => [o, leads.filter((l) => l.outcome === o).length]));

    res.json({ data: { nodes, links, sourceTotals, outcomeTotals, total: leads.length } });
  } catch (e) { next(e); }
});

router.get('/inventory-by-brand', async (_req, res, next) => {
  try {
    const groups = await prisma.car.groupBy({ by: ['brand'], _count: { brand: true }, where: { status: { in: ['AVAILABLE', 'RESERVED'] } }, orderBy: { _count: { brand: 'desc' } } });
    const total = groups.reduce((a, g) => a + g._count.brand, 0);
    const data = groups.map((g) => ({ brand: g.brand, count: g._count.brand, percent: total ? Math.round((g._count.brand / total) * 100) : 0 }));
    res.json({ data: { items: data, total } });
  } catch (e) { next(e); }
});

router.get('/sales-performance', async (req, res, next) => {
  try {
    const range = (req.query.range || '30d').toString();
    const now = new Date();
    let points = [];
    if (range === '7d') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now); d.setDate(now.getDate() - i); d.setHours(0,0,0,0);
        const end = new Date(d); end.setHours(23,59,59,999);
        const agg = await prisma.sale.aggregate({ _sum: { price: true }, _count: { _all: true }, where: { status: 'COMPLETED', date: { gte: d, lte: end } } });
        points.push({ label: d.toLocaleDateString('en-US', { weekday: 'short' }), value: agg._sum.price || 0, count: agg._count._all });
      }
    } else if (range === '12m') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23,59,59,999);
        const agg = await prisma.sale.aggregate({ _sum: { price: true }, _count: { _all: true }, where: { status: 'COMPLETED', date: { gte: d, lte: end } } });
        points.push({ label: d.toLocaleDateString('en-US', { month: 'short' }), value: agg._sum.price || 0, count: agg._count._all });
      }
    } else { // 30d
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now); d.setDate(now.getDate() - i); d.setHours(0,0,0,0);
        const end = new Date(d); end.setHours(23,59,59,999);
        const agg = await prisma.sale.aggregate({ _sum: { price: true }, _count: { _all: true }, where: { status: 'COMPLETED', date: { gte: d, lte: end } } });
        points.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, value: agg._sum.price || 0, count: agg._count._all });
      }
    }

    const total = points.reduce((a, p) => a + p.value, 0);
    // compare to previous period
    let prevTotal = 0;
    if (range === '7d') {
      const start = new Date(now); start.setDate(now.getDate() - 13); start.setHours(0,0,0,0);
      const end = new Date(now); end.setDate(now.getDate() - 7); end.setHours(23,59,59,999);
      const agg = await prisma.sale.aggregate({ _sum: { price: true }, where: { status: 'COMPLETED', date: { gte: start, lte: end } } });
      prevTotal = agg._sum.price || 0;
    } else if (range === '12m') {
      const start = new Date(now.getFullYear() - 2, now.getMonth() + 1, 1);
      const end = new Date(now.getFullYear() - 1, now.getMonth() + 1, 0, 23,59,59,999);
      const agg = await prisma.sale.aggregate({ _sum: { price: true }, where: { status: 'COMPLETED', date: { gte: start, lte: end } } });
      prevTotal = agg._sum.price || 0;
    } else {
      const start = new Date(now); start.setDate(now.getDate() - 59); start.setHours(0,0,0,0);
      const end = new Date(now); end.setDate(now.getDate() - 30); end.setHours(23,59,59,999);
      const agg = await prisma.sale.aggregate({ _sum: { price: true }, where: { status: 'COMPLETED', date: { gte: start, lte: end } } });
      prevTotal = agg._sum.price || 0;
    }
    const delta = prevTotal === 0 ? (total > 0 ? 100 : 0) : ((total - prevTotal) / prevTotal) * 100;

    res.json({ data: { range, total, delta, points } });
  } catch (e) { next(e); }
});

router.get('/upcoming-appointments', async (_req, res, next) => {
  try {
    const now = new Date();
    const items = await prisma.appointment.findMany({
      where: { status: 'SCHEDULED', date: { gte: new Date(now.getTime() - 60 * 60 * 1000) } },
      orderBy: { date: 'asc' },
      take: 5,
      include: { customer: true, car: true, employee: { select: { id: true, name: true } } },
    });
    res.json({ data: items });
  } catch (e) { next(e); }
});

export default router;
