import { Router, Request, Response } from 'express';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';

const router = Router();
router.use(authenticate);
router.use(authorize('COMPANY_ADMIN', 'HR_MANAGER'));

// GET /api/analytics/dashboard
router.get('/dashboard', async (req: Request, res: Response) => {
  const tenantId = req.tenantId!;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    totalEmployees,
    activeEmployees,
    newThisMonth,
    pendingLeaves,
    openJobs,
    attendanceToday,
    payrollLastMonth,
  ] = await Promise.all([
    prisma.employee.count({ where: { tenantId } }),
    prisma.employee.count({ where: { tenantId, status: 'ACTIVE' } }),
    prisma.employee.count({
      where: { tenantId, hireDate: { gte: startOfMonth(new Date()) } },
    }),
    prisma.leaveRequest.count({ where: { tenantId, status: 'PENDING' } }),
    prisma.job.count({ where: { tenantId, status: 'PUBLISHED' } }),
    prisma.attendanceRecord.count({ where: { tenantId, date: today, status: 'PRESENT' } }),
    prisma.payrollRun.findFirst({
      where: { tenantId, status: 'PROCESSED' },
      orderBy: { period: 'desc' },
    }),
  ]);

  res.json({
    success: true,
    data: {
      totalEmployees,
      activeEmployees,
      newThisMonth,
      pendingLeaves,
      openJobs,
      attendanceToday,
      lastPayroll: payrollLastMonth ? {
        period: payrollLastMonth.period,
        totalNet: payrollLastMonth.totalNet,
      } : null,
    },
  });
});

// GET /api/analytics/headcount — monthly headcount for last 6 months
router.get('/headcount', async (req: Request, res: Response) => {
  const tenantId = req.tenantId!;
  const data = [];

  for (let i = 5; i >= 0; i--) {
    const month = subMonths(new Date(), i);
    const count = await prisma.employee.count({
      where: {
        tenantId,
        hireDate: { lte: endOfMonth(month) },
        OR: [
          { terminationDate: null },
          { terminationDate: { gte: startOfMonth(month) } },
        ],
      },
    });
    data.push({ month: format(month, 'MMM yyyy'), count });
  }

  res.json({ success: true, data });
});

// GET /api/analytics/attendance-summary
router.get('/attendance-summary', async (req: Request, res: Response) => {
  const tenantId = req.tenantId!;
  const start = startOfMonth(new Date());
  const end = endOfMonth(new Date());

  const records = await prisma.attendanceRecord.groupBy({
    by: ['status'],
    where: { tenantId, date: { gte: start, lte: end } },
    _count: { status: true },
  });

  const summary = records.reduce((acc: Record<string, number>, r) => {
    acc[r.status] = r._count.status;
    return acc;
  }, {});

  res.json({ success: true, data: summary });
});

// GET /api/analytics/department-headcount
router.get('/department-headcount', async (req: Request, res: Response) => {
  const tenantId = req.tenantId!;
  const data = await prisma.employee.groupBy({
    by: ['departmentId'],
    where: { tenantId, status: 'ACTIVE' },
    _count: { departmentId: true },
  });

  const departments = await prisma.department.findMany({ where: { tenantId } });
  const deptMap = departments.reduce((acc: Record<string, string>, d) => {
    acc[d.id] = d.name;
    return acc;
  }, {});

  const result = data.map(d => ({
    department: d.departmentId ? (deptMap[d.departmentId] || 'Unknown') : 'No Department',
    count: d._count.departmentId,
  }));

  res.json({ success: true, data: result });
});

// GET /api/analytics/turnover
router.get('/turnover', async (req: Request, res: Response) => {
  const tenantId = req.tenantId!;
  const data = [];

  for (let i = 5; i >= 0; i--) {
    const month = subMonths(new Date(), i);
    const [joined, left] = await Promise.all([
      prisma.employee.count({
        where: { tenantId, hireDate: { gte: startOfMonth(month), lte: endOfMonth(month) } },
      }),
      prisma.employee.count({
        where: {
          tenantId,
          terminationDate: { gte: startOfMonth(month), lte: endOfMonth(month) },
        },
      }),
    ]);
    data.push({ month: format(month, 'MMM yyyy'), joined, left });
  }

  res.json({ success: true, data });
});

// GET /api/analytics/payroll-cost
router.get('/payroll-cost', async (req: Request, res: Response) => {
  const tenantId = req.tenantId!;
  const runs = await prisma.payrollRun.findMany({
    where: { tenantId, status: { in: ['PROCESSED', 'PAID'] } },
    orderBy: { period: 'asc' },
    take: 6,
    select: { period: true, totalGross: true, totalNet: true, totalTax: true },
  });
  res.json({ success: true, data: runs });
});

export default router;
