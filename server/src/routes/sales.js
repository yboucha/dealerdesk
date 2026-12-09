import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  carId: z.string().min(1),
  customerId: z.string().min(1),
  employeeId: z.string().min(1),
  price: z.coerce.number().int().min(0),
  paymentMethod: z.enum(['CASH', 'FINANCING', 'TRANSFER']),
  status: z.enum(['PENDING', 'COMPLETED', 'CANCELLED']).optional(),
  date: z.string().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const q = (req.query.q || '').toString().trim();
    const status = req.query.status?.toString();
    const where = {
      ...(status ? { status } : {}),
      ...(q ? { OR: [
        { car: { brand: { contains: q, mode: 'insensitive' } } },
        { car: { model: { contains: q, mode: 'insensitive' } } },
        { customer: { fullName: { contains: q, mode: 'insensitive' } } },
        { employee: { name: { contains: q, mode: 'insensitive' } } },
      ] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.sale.findMany({ where, orderBy: { date: 'desc' }, skip: (page - 1) * limit, take: limit, include: { car: true, customer: true, employee: { select: { id: true, name: true } } } }),
      prisma.sale.count({ where }),
    ]);
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const sale = await prisma.sale.findUnique({ where: { id: req.params.id }, include: { car: true, customer: true, employee: { select: { id: true, name: true, email: true } } } });
    if (!sale) return res.status(404).json({ error: 'Sale not found' });
    res.json({ data: sale });
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    const result = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({ data: { ...data, date: data.date ? new Date(data.date) : new Date(), status: data.status || 'COMPLETED' }, include: { car: true, customer: true, employee: { select: { id: true, name: true } } } });
      if ((data.status || 'COMPLETED') === 'COMPLETED') {
        await tx.car.update({ where: { id: data.carId }, data: { status: 'SOLD', soldAt: sale.date } });
      } else if ((data.status || 'COMPLETED') === 'PENDING') {
        await tx.car.update({ where: { id: data.carId }, data: { status: 'RESERVED' } });
      }
      return sale;
    });
    res.status(201).json({ data: result });
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = schema.partial().parse(req.body);
    const result = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.update({ where: { id: req.params.id }, data: { ...data, ...(data.date ? { date: new Date(data.date) } : {}) }, include: { car: true, customer: true, employee: { select: { id: true, name: true } } } });
      if (sale.status === 'COMPLETED') await tx.car.update({ where: { id: sale.carId }, data: { status: 'SOLD', soldAt: sale.date } });
      if (sale.status === 'CANCELLED') await tx.car.update({ where: { id: sale.carId }, data: { status: 'AVAILABLE', soldAt: null } });
      if (sale.status === 'PENDING') await tx.car.update({ where: { id: sale.carId }, data: { status: 'RESERVED' } });
      return sale;
    });
    res.json({ data: result });
  } catch (e) { next(e); }
});

router.delete('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const sale = await prisma.sale.findUnique({ where: { id: req.params.id } });
    await prisma.$transaction(async (tx) => {
      await tx.sale.delete({ where: { id: req.params.id } });
      if (sale) await tx.car.update({ where: { id: sale.carId }, data: { status: 'AVAILABLE', soldAt: null } });
    });
    res.json({ data: { ok: true } });
  } catch (e) { next(e); }
});

export default router;
