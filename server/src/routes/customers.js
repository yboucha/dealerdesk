import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  fullName: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().email().optional().nullable().or(z.literal('')),
  city: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  source: z.enum(['WEBSITE', 'WALK_IN', 'REFERRAL', 'SOCIAL']).optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const q = (req.query.q || '').toString().trim();
    const source = req.query.source?.toString();
    const where = {
      ...(q ? { OR: [
        { fullName: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
      ] } : {}),
      ...(source ? { source } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.customer.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit, include: { _count: { select: { sales: true, appointments: true } } } }),
      prisma.customer.count({ where }),
    ]);
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        sales: { include: { car: true, employee: { select: { id: true, name: true } } }, orderBy: { date: 'desc' } },
        appointments: { include: { car: true, employee: { select: { id: true, name: true } } }, orderBy: { date: 'desc' } },
        leads: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    res.json({ data: customer });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    if (data.email === '') data.email = null;
    const item = await prisma.customer.create({ data });
    res.status(201).json({ data: item });
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = schema.partial().parse(req.body);
    if (data.email === '') data.email = null;
    const item = await prisma.customer.update({ where: { id: req.params.id }, data });
    res.json({ data: item });
  } catch (e) { next(e); }
});

router.delete('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    await prisma.customer.delete({ where: { id: req.params.id } });
    res.json({ data: { ok: true } });
  } catch (e) { next(e); }
});

export default router;
