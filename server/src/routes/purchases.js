import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  supplierId: z.string().min(1),
  carId: z.string().min(1),
  cost: z.coerce.number().int().min(0),
  date: z.string().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const q = (req.query.q || '').toString().trim();
    const where = q ? { OR: [{ supplier: { name: { contains: q, mode: 'insensitive' } } }, { car: { brand: { contains: q, mode: 'insensitive' } } }, { car: { model: { contains: q, mode: 'insensitive' } } }] } : {};
    const [items, total] = await Promise.all([
      prisma.purchase.findMany({ where, orderBy: { date: 'desc' }, skip: (page - 1) * limit, take: limit, include: { supplier: true, car: true } }),
      prisma.purchase.count({ where }),
    ]);
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

router.post('/', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    const item = await prisma.purchase.create({ data: { ...data, date: data.date ? new Date(data.date) : new Date() }, include: { supplier: true, car: true } });
    res.status(201).json({ data: item });
  } catch (e) { next(e); }
});

router.put('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const data = schema.partial().parse(req.body);
    const item = await prisma.purchase.update({ where: { id: req.params.id }, data: { ...data, ...(data.date ? { date: new Date(data.date) } : {}) }, include: { supplier: true, car: true } });
    res.json({ data: item });
  } catch (e) { next(e); }
});

router.delete('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    await prisma.purchase.delete({ where: { id: req.params.id } });
    res.json({ data: { ok: true } });
  } catch (e) { next(e); }
});

export default router;
