import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  name: z.string().min(1),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  city: z.string().optional().nullable(),
});

router.get('/', async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim();
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const where = q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { city: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] } : {};
    const [items, total] = await Promise.all([
      prisma.supplier.findMany({ where, orderBy: { name: 'asc' }, skip: (page - 1) * limit, take: limit, include: { _count: { select: { purchases: true, cars: true } } } }),
      prisma.supplier.count({ where }),
    ]);
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const item = await prisma.supplier.findUnique({ where: { id: req.params.id }, include: { purchases: { include: { car: true }, orderBy: { date: 'desc' } }, cars: { take: 20, orderBy: { createdAt: 'desc' } } } });
    if (!item) return res.status(404).json({ error: 'Supplier not found' });
    res.json({ data: item });
  } catch (e) { next(e); }
});

router.post('/', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    if (data.email === '') data.email = null;
    const item = await prisma.supplier.create({ data });
    res.status(201).json({ data: item });
  } catch (e) { next(e); }
});

router.put('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const data = schema.partial().parse(req.body);
    if (data.email === '') data.email = null;
    const item = await prisma.supplier.update({ where: { id: req.params.id }, data });
    res.json({ data: item });
  } catch (e) { next(e); }
});

router.delete('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    await prisma.supplier.delete({ where: { id: req.params.id } });
    res.json({ data: { ok: true } });
  } catch (e) { next(e); }
});

export default router;
