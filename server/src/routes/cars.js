import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const carSchema = z.object({
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.coerce.number().int().min(1900).max(2100),
  mileage: z.coerce.number().int().min(0),
  color: z.string().min(1),
  fuelType: z.enum(['GASOLINE', 'DIESEL', 'HYBRID', 'ELECTRIC']),
  transmission: z.enum(['MANUAL', 'AUTOMATIC']),
  vin: z.string().min(5),
  purchasePrice: z.coerce.number().int().min(0),
  salePrice: z.coerce.number().int().min(0),
  status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD']).optional(),
  images: z.array(z.string()).optional(),
  supplierId: z.string().optional().nullable(),
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const q = (req.query.q || '').toString().trim();
    const status = req.query.status?.toString();
    const brand = req.query.brand?.toString();
    const minPrice = req.query.minPrice ? parseInt(req.query.minPrice, 10) : undefined;
    const maxPrice = req.query.maxPrice ? parseInt(req.query.maxPrice, 10) : undefined;
    const sort = (req.query.sort || 'createdAt:desc').toString();
    const [sortField, sortDir] = sort.split(':');
    const allowedSort = ['createdAt', 'salePrice', 'year', 'mileage', 'brand'];
    const orderBy = { [allowedSort.includes(sortField) ? sortField : 'createdAt']: sortDir === 'asc' ? 'asc' : 'desc' };

    const where = {
      ...(q ? { OR: [
        { brand: { contains: q, mode: 'insensitive' } },
        { model: { contains: q, mode: 'insensitive' } },
        { vin: { contains: q, mode: 'insensitive' } },
        { color: { contains: q, mode: 'insensitive' } },
      ] } : {}),
      ...(status ? { status } : {}),
      ...(brand ? { brand } : {}),
      ...(minPrice || maxPrice ? { salePrice: { ...(minPrice ? { gte: minPrice } : {}), ...(maxPrice ? { lte: maxPrice } : {}) } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.car.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, include: { supplier: { select: { id: true, name: true } } } }),
      prisma.car.count({ where }),
    ]);
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const car = await prisma.car.findUnique({
      where: { id: req.params.id },
      include: { supplier: true, sale: { include: { customer: true, employee: { select: { id: true, name: true } } } }, appointments: { include: { customer: true }, orderBy: { date: 'desc' }, take: 10 } },
    });
    if (!car) return res.status(404).json({ error: 'Car not found' });
    res.json({ data: car });
  } catch (e) { next(e); }
});

router.post('/', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const data = carSchema.parse(req.body);
    const car = await prisma.car.create({ data });
    res.status(201).json({ data: car });
  } catch (e) { next(e); }
});

router.put('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    const data = carSchema.partial().parse(req.body);
    const car = await prisma.car.update({ where: { id: req.params.id }, data });
    res.json({ data: car });
  } catch (e) { next(e); }
});

router.delete('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res, next) => {
  try {
    await prisma.car.delete({ where: { id: req.params.id } });
    res.json({ data: { ok: true } });
  } catch (e) { next(e); }
});

export default router;
