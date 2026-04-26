import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, superAdminOnly } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';

const router = Router();
router.use(authenticate, superAdminOnly);

// GET /api/admin/tenants
router.get('/tenants', async (_req: Request, res: Response) => {
  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { employees: true, users: true } },
    },
  });
  res.json({ success: true, data: tenants });
});

// GET /api/admin/tenants/:id
router.get('/tenants/:id', async (req: Request, res: Response) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.params.id },
    include: {
      _count: { select: { employees: true, users: true } },
      users: { select: { id: true, email: true, role: true, lastLoginAt: true } },
    },
  });
  if (!tenant) throw new AppError('Tenant not found', 404);
  res.json({ success: true, data: tenant });
});

// PATCH /api/admin/tenants/:id/status
router.patch('/tenants/:id/status', async (req: Request, res: Response) => {
  const { status } = z.object({
    status: z.enum(['ACTIVE', 'SUSPENDED']),
  }).parse(req.body);

  const tenant = await prisma.tenant.findUnique({ where: { id: req.params.id } });
  if (!tenant) throw new AppError('Tenant not found', 404);

  const updated = await prisma.tenant.update({
    where: { id: req.params.id },
    data: {
      subscriptionStatus: status,
      suspendedAt: status === 'SUSPENDED' ? new Date() : null,
    },
  });
  res.json({ success: true, data: updated });
});

// PATCH /api/admin/tenants/:id/plan
router.patch('/tenants/:id/plan', async (req: Request, res: Response) => {
  const { plan } = z.object({
    plan: z.enum(['FREE', 'PRO', 'ENTERPRISE']),
  }).parse(req.body);

  const updated = await prisma.tenant.update({
    where: { id: req.params.id },
    data: { subscriptionPlan: plan },
  });
  res.json({ success: true, data: updated });
});

// GET /api/admin/stats
router.get('/stats', async (_req: Request, res: Response) => {
  const [totalTenants, activeTenants, totalEmployees, totalUsers] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { subscriptionStatus: 'ACTIVE' } }),
    prisma.employee.count(),
    prisma.user.count(),
  ]);

  const byPlan = await prisma.tenant.groupBy({
    by: ['subscriptionPlan'],
    _count: { subscriptionPlan: true },
  });

  res.json({
    success: true,
    data: {
      totalTenants,
      activeTenants,
      totalEmployees,
      totalUsers,
      byPlan: byPlan.reduce((acc: Record<string, number>, p) => {
        acc[p.subscriptionPlan] = p._count.subscriptionPlan;
        return acc;
      }, {}),
    },
  });
});

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req: Request, res: Response) => {
  const { tenantId, page = '1', limit = '50' } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const logs = await prisma.auditLog.findMany({
    where: { ...(tenantId && { tenantId: String(tenantId) }) },
    orderBy: { createdAt: 'desc' },
    skip,
    take: Number(limit),
    include: {
      user: { select: { email: true, firstName: true, lastName: true } },
      tenant: { select: { name: true, slug: true } },
    },
  });

  res.json({ success: true, data: logs });
});

export default router;
