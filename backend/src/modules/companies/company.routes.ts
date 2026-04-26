import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';

const router = Router();
router.use(authenticate);

// GET /api/companies/me
router.get('/me', async (req: Request, res: Response) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.tenantId! },
    select: {
      id: true, name: true, slug: true, logoUrl: true,
      timezone: true, fiscalYearStart: true,
      subscriptionPlan: true, subscriptionStatus: true,
      createdAt: true,
      _count: { select: { employees: true, users: true } },
    },
  });
  if (!tenant) throw new AppError('Tenant not found', 404);
  res.json({ success: true, data: tenant });
});

// PATCH /api/companies/me
router.patch('/me', authorize('COMPANY_ADMIN'), async (req: Request, res: Response) => {
  const data = z.object({
    name: z.string().min(2).max(100).optional(),
    logoUrl: z.string().url().optional(),
    timezone: z.string().optional(),
    fiscalYearStart: z.number().min(1).max(12).optional(),
  }).parse(req.body);

  const updated = await prisma.tenant.update({
    where: { id: req.tenantId! },
    data,
  });
  res.json({ success: true, data: updated });
});

// GET /api/companies/departments
router.get('/departments', async (req: Request, res: Response) => {
  const departments = await prisma.department.findMany({
    where: { tenantId: req.tenantId! },
    include: { _count: { select: { employees: true } } },
    orderBy: { name: 'asc' },
  });
  res.json({ success: true, data: departments });
});

// POST /api/companies/departments
router.post('/departments', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    name: z.string().min(1).max(100),
    parentId: z.string().uuid().optional(),
    managerId: z.string().uuid().optional(),
  }).parse(req.body);

  const dept = await prisma.department.create({
    data: { ...data, tenantId: req.tenantId! },
  });
  res.status(201).json({ success: true, data: dept });
});

// DELETE /api/companies/departments/:id
router.delete('/departments/:id', authorize('COMPANY_ADMIN'), async (req: Request, res: Response) => {
  const dept = await prisma.department.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!dept) throw new AppError('Department not found', 404);

  const empCount = await prisma.employee.count({ where: { departmentId: dept.id } });
  if (empCount > 0) throw new AppError(`Cannot delete: ${empCount} employees in this department`, 400);

  await prisma.department.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Department deleted' });
});

// GET /api/companies/users — list team members
router.get('/users', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const users = await prisma.user.findMany({
    where: { tenantId: req.tenantId! },
    select: {
      id: true, email: true, firstName: true, lastName: true,
      role: true, isActive: true, lastLoginAt: true, createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: users });
});

export default router;
