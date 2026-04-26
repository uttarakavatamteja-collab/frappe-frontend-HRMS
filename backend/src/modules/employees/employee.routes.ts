import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';
import { audit } from '../../shared/utils/audit';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

const router = Router();
router.use(authenticate);

const employeeSchema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  email: z.string().email(),
  phone: z.string().optional(),
  dateOfBirth: z.string().datetime().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']).optional(),
  nationality: z.string().optional(),
  departmentId: z.string().uuid().optional(),
  jobTitle: z.string().min(1).max(100),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']).default('FULL_TIME'),
  managerId: z.string().uuid().optional(),
  hireDate: z.string(),
  salary: z.number().min(0).default(0),
  currency: z.string().length(3).default('USD'),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    zip: z.string().optional(),
  }).optional(),
});

// GET /api/employees
router.get('/', async (req: Request, res: Response) => {
  const { page = '1', limit = '20', search, departmentId, status } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const where = {
    tenantId: req.tenantId!,
    ...(search && {
      OR: [
        { firstName: { contains: String(search), mode: 'insensitive' as const } },
        { lastName: { contains: String(search), mode: 'insensitive' as const } },
        { email: { contains: String(search), mode: 'insensitive' as const } },
        { jobTitle: { contains: String(search), mode: 'insensitive' as const } },
      ],
    }),
    ...(departmentId && { departmentId: String(departmentId) }),
    ...(status && { status: String(status) as any }),
  };

  const [employees, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
      include: {
        department: { select: { id: true, name: true } },
        manager: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    prisma.employee.count({ where }),
  ]);

  res.json({
    success: true,
    data: employees,
    meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) },
  });
});

// GET /api/employees/org-chart
router.get('/org-chart', async (req: Request, res: Response) => {
  const employees = await prisma.employee.findMany({
    where: { tenantId: req.tenantId!, status: 'ACTIVE' },
    select: {
      id: true, firstName: true, lastName: true, jobTitle: true,
      avatarUrl: true, managerId: true,
      department: { select: { name: true } },
    },
  });
  res.json({ success: true, data: employees });
});

// GET /api/employees/:id
router.get('/:id', async (req: Request, res: Response) => {
  const employee = await prisma.employee.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId! },
    include: {
      department: true,
      manager: { select: { id: true, firstName: true, lastName: true, jobTitle: true } },
      directReports: { select: { id: true, firstName: true, lastName: true, jobTitle: true } },
      leaveBalances: { include: { leaveType: true } },
      documents: true,
    },
  });
  if (!employee) throw new AppError('Employee not found', 404);
  res.json({ success: true, data: employee });
});

// POST /api/employees
router.post('/', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = employeeSchema.parse(req.body);

  // Generate employee code
  const count = await prisma.employee.count({ where: { tenantId: req.tenantId! } });
  const employeeCode = `EMP${String(count + 1).padStart(4, '0')}`;

  const employee = await prisma.employee.create({
    data: {
      ...data,
      tenantId: req.tenantId!,
      employeeCode,
      hireDate: new Date(data.hireDate),
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
      salary: data.salary as any,
    },
  });

  await audit({
    tenantId: req.tenantId!,
    userId: req.user!.sub,
    action: 'CREATE',
    tableName: 'employees',
    recordId: employee.id,
    newValues: { firstName: employee.firstName, lastName: employee.lastName, email: employee.email },
  });

  res.status(201).json({ success: true, data: employee });
});

// PATCH /api/employees/:id
router.patch('/:id', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const existing = await prisma.employee.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId! },
  });
  if (!existing) throw new AppError('Employee not found', 404);

  const data = employeeSchema.partial().parse(req.body);
  const updated = await prisma.employee.update({
    where: { id: req.params.id },
    data: {
      ...data,
      hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
    },
  });

  await audit({
    tenantId: req.tenantId!,
    userId: req.user!.sub,
    action: 'UPDATE',
    tableName: 'employees',
    recordId: updated.id,
    oldValues: existing as any,
    newValues: updated as any,
  });

  res.json({ success: true, data: updated });
});

// DELETE /api/employees/:id (soft delete via status)
router.delete('/:id', authorize('COMPANY_ADMIN'), async (req: Request, res: Response) => {
  const { terminationReason } = z.object({
    terminationReason: z.string().optional(),
  }).parse(req.body);

  const employee = await prisma.employee.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId! },
  });
  if (!employee) throw new AppError('Employee not found', 404);

  await prisma.employee.update({
    where: { id: req.params.id },
    data: { status: 'TERMINATED', terminationDate: new Date(), terminationReason },
  });

  await audit({
    tenantId: req.tenantId!,
    userId: req.user!.sub,
    action: 'UPDATE',
    tableName: 'employees',
    recordId: employee.id,
    newValues: { status: 'TERMINATED', terminationReason },
  });

  res.json({ success: true, message: 'Employee terminated' });
});

// POST /api/employees/import (CSV bulk import)
router.post('/import', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  if (!req.body.csv) throw new AppError('CSV content required', 400);

  const rows = parse(req.body.csv, { columns: true, skip_empty_lines: true });
  const results = { created: 0, errors: [] as { row: number; error: string }[] };
  const count = await prisma.employee.count({ where: { tenantId: req.tenantId! } });

  for (let i = 0; i < rows.length; i++) {
    try {
      const row = rows[i];
      await prisma.employee.create({
        data: {
          tenantId: req.tenantId!,
          employeeCode: `EMP${String(count + results.created + 1).padStart(4, '0')}`,
          firstName: row.firstName || row.first_name,
          lastName: row.lastName || row.last_name,
          email: row.email,
          jobTitle: row.jobTitle || row.job_title,
          hireDate: new Date(row.hireDate || row.hire_date || new Date()),
          salary: parseFloat(row.salary || '0'),
        },
      });
      results.created++;
    } catch (err: any) {
      results.errors.push({ row: i + 2, error: err.message });
    }
  }

  res.json({ success: true, data: results });
});

// GET /api/employees/export/csv
router.get('/export/csv', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const employees = await prisma.employee.findMany({
    where: { tenantId: req.tenantId! },
    include: { department: true },
  });

  const csv = stringify(
    employees.map(e => ({
      employeeCode: e.employeeCode,
      firstName: e.firstName,
      lastName: e.lastName,
      email: e.email,
      jobTitle: e.jobTitle,
      department: e.department?.name || '',
      hireDate: e.hireDate.toISOString().split('T')[0],
      status: e.status,
      salary: e.salary.toString(),
    })),
    { header: true }
  );

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=employees.csv');
  res.send(csv);
});

export default router;
