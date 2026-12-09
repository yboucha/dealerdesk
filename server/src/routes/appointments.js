import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  customerId: z.string().min(1),
  carId: z.string().min(1),
  employeeId: z.string().min(1),
  type: z.enum(['TEST_DRIVE', 'VISIT', 'DELIVERY']),
  date: z.string().min(1),
  status: z.enum(['SCHEDULED', 'DONE', 'CANCELLED']).optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const status = req.query.status?.toString();
    const type = req.query.type?.toString();
    const from = req.query.from ? new Date(req.query.from.toString()) : undefined;
    const to = req.query.to ? new Date(req.query.to.toString()) : undefined;
    const q = (req.query.q || '').toString().trim();
    const where = {
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
      ...(from || to ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
      ...(q ? { OR: [
        { customer: { fullName: { contains: q, mode: 'insensitive' } } },
        { car: { brand: { contains: q, mode: 'insensitive' } } },
        { car: { model: { contains: q, mode: 'insensitive' } } },
      ] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.appointment.findMany({ where, orderBy: { date: 'asc' }, skip: (page - 1) * limit, take: limit, include: { customer: true, car: true, employee: { select: { id: true, name: true } } } }),
      prisma.appointment.count({ where }),
    ]);
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const item = await prisma.appointment.findUnique({ where: { id: req.params.id }, include: { customer: true, car: true, employee: { select: { id: true, name: true, email: true } } } });
    if (!item) return res.status(404).json({ error: 'Appointment not found' });
    res.json({ data: item });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    const item = await prisma.appointment.create({ data: { ...data, date: new Date(data.date) }, include: { customer: true, car: true, employee: { select: { id: true, name: true } } } });
    res.status(201).json({ data: item });
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = schema.partial().parse(req.body);
    const item = await prisma.appointment.update({ where: { id: req.params.id }, data: { ...data, ...(data.date ? { date: new Date(data.date) } : {}) }, include: { customer: true, car: true, employee: { select: { id: true, name: true } } } });
    res.json({ data: item });
  } catch (e) { next(e); }
});

router.delete('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    await prisma.appointment.delete({ where: { id: req.params.id } });
    res.json({ data: { ok: true } });
  } catch (e) { next(e); }
});

export default router;
