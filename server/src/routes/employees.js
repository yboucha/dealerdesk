import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { hashPassword } from '../lib/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim();
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const where = q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] } : {};
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit, select: { id: true, name: true, email: true, role: true, avatarUrl: true, createdAt: true, _count: { select: { sales: true, appointments: true } } } }),
      prisma.user.count({ where }),
    ]);
    res.json({ data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES']),
  avatarUrl: z.string().optional().nullable(),
});

router.post('/', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const user = await prisma.user.create({ data: { name: data.name, email: data.email, role: data.role, avatarUrl: data.avatarUrl || null, passwordHash: await hashPassword(data.password) }, select: { id: true, name: true, email: true, role: true, avatarUrl: true, createdAt: true } });
    res.status(201).json({ data: user });
  } catch (e) { next(e); }
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES']).optional(),
  avatarUrl: z.string().optional().nullable(),
});

router.put('/:id', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = updateSchema.parse(req.body);
    const patch = { ...data };
    if (data.password) { patch.passwordHash = await hashPassword(data.password); delete patch.password; }
    const user = await prisma.user.update({ where: { id: req.params.id }, data: patch, select: { id: true, name: true, email: true, role: true, avatarUrl: true, createdAt: true } });
    res.json({ data: user });
  } catch (e) { next(e); }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res, next) => {
  try {
    if (req.params.id === req.user.sub) return res.status(400).json({ error: 'Cannot delete your own account' });
    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ data: { ok: true } });
  } catch (e) { next(e); }
});

export default router;
