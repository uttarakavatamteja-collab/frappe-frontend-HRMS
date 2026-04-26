import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';
import { audit } from '../../shared/utils/audit';
import { startOfMonth, endOfMonth, differenceInHours } from 'date-fns';
import { permissionService } from '../users/permission.service';

const router = Router();
router.use(authenticate);

// POST /api/attendance/clock-in
router.post('/clock-in', async (req: Request, res: Response) => {
  const { location, employeeId } = z.object({
    location: z.any().optional(),
    employeeId: z.string().optional() // Allow marking attendance for other employees if permitted
  }).parse(req.body);

  let targetEmployeeId = employeeId;

  // If employeeId is provided, check if user has permission to mark attendance for that employee
  if (employeeId) {
    const hasPermission = await permissionService.hasPermission(
      req.user!.sub,
      employeeId,
      req.tenantId!,
      'canMarkAttendance'
    );

    if (!hasPermission) {
      throw new AppError('You do not have permission to mark attendance for this employee', 403);
    }
    targetEmployeeId = employeeId;
  } else {
    // Default to user's own employee record
    const employee = await prisma.employee.findFirst({
      where: { userId: req.user!.sub, tenantId: req.tenantId! },
    });
    if (!employee) throw new AppError('Employee record not found', 404);
    targetEmployeeId = employee.id;
  }

  const employee = await prisma.employee.findFirst({
    where: { id: targetEmployeeId, tenantId: req.tenantId! },
  });
  if (!employee) throw new AppError('Employee record not found', 404);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existing = await prisma.attendanceRecord.findFirst({
    where: { tenantId: req.tenantId!, employeeId: employee.id, date: today },
  });

  if (existing?.clockIn) throw new AppError('Already clocked in today', 409);

  const record = existing
    ? await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: { clockIn: new Date(), status: 'PRESENT', location },
      })
    : await prisma.attendanceRecord.create({
        data: {
          tenantId: req.tenantId!,
          employeeId: employee.id,
          date: today,
          clockIn: new Date(),
          status: 'PRESENT',
          location,
        },
      });

  await audit(req.user!.sub, 'ATTENDANCE_CLOCK_IN', {
    employeeId: employee.id,
    employeeName: `${employee.firstName} ${employee.lastName}`,
    targetEmployeeId: targetEmployeeId !== employee.id ? targetEmployeeId : undefined,
  });

  res.json({ success: true, data: record });
});

// POST /api/attendance/clock-out
router.post('/clock-out', async (req: Request, res: Response) => {
  const { employeeId } = z.object({
    employeeId: z.string().optional()
  }).parse(req.body);

  let targetEmployeeId = employeeId;

  if (employeeId) {
    const hasPermission = await permissionService.hasPermission(
      req.user!.sub,
      employeeId,
      req.tenantId!,
      'canMarkAttendance'
    );

    if (!hasPermission) {
      throw new AppError('You do not have permission to mark attendance for this employee', 403);
    }
    targetEmployeeId = employeeId;
  } else {
    const employee = await prisma.employee.findFirst({
      where: { userId: req.user!.sub, tenantId: req.tenantId! },
    });
    if (!employee) throw new AppError('Employee record not found', 404);
    targetEmployeeId = employee.id;
  }

  const employee = await prisma.employee.findFirst({
    where: { id: targetEmployeeId, tenantId: req.tenantId! },
  });
  if (!employee) throw new AppError('Employee record not found', 404);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const record = await prisma.attendanceRecord.findFirst({
    where: { tenantId: req.tenantId!, employeeId: employee.id, date: today },
  });
  if (!record?.clockIn) throw new AppError('Not clocked in today', 400);
  if (record.clockOut) throw new AppError('Already clocked out', 409);

  const clockOut = new Date();
  const totalHours = differenceInHours(clockOut, record.clockIn!) ;
  const overtime = Math.max(0, totalHours - 8);

  const updated = await prisma.attendanceRecord.update({
    where: { id: record.id },
    data: { clockOut, totalHours, overtime },
  });

  await audit(req.user!.sub, 'ATTENDANCE_CLOCK_OUT', {
    employeeId: employee.id,
    employeeName: `${employee.firstName} ${employee.lastName}`,
    totalHours,
    overtime,
    targetEmployeeId: targetEmployeeId !== employee.id ? targetEmployeeId : undefined,
  });

  res.json({ success: true, data: updated });
});

// GET /api/attendance/today
router.get('/today', async (req: Request, res: Response) => {
  const employee = await prisma.employee.findFirst({
    where: { userId: req.user!.sub, tenantId: req.tenantId! },
  });
  if (!employee) throw new AppError('Employee record not found', 404);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const record = await prisma.attendanceRecord.findFirst({
    where: { tenantId: req.tenantId!, employeeId: employee.id, date: today },
  });

  res.json({ success: true, data: record });
});

// GET /api/attendance?month=2024-06&employeeId=...
router.get('/', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const { month, employeeId } = req.query;
  const date = month ? new Date(String(month) + '-01') : new Date();

  const records = await prisma.attendanceRecord.findMany({
    where: {
      tenantId: req.tenantId!,
      ...(employeeId && { employeeId: String(employeeId) }),
      date: { gte: startOfMonth(date), lte: endOfMonth(date) },
    },
    include: {
      employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
    },
    orderBy: [{ date: 'desc' }],
  });

  res.json({ success: true, data: records });
});

// GET /api/attendance/my?month=2024-06
router.get('/my', async (req: Request, res: Response) => {
  const employee = await prisma.employee.findFirst({
    where: { userId: req.user!.sub, tenantId: req.tenantId! },
  });
  if (!employee) throw new AppError('Employee record not found', 404);

  const { month } = req.query;
  const date = month ? new Date(String(month) + '-01') : new Date();

  const records = await prisma.attendanceRecord.findMany({
    where: {
      tenantId: req.tenantId!,
      employeeId: employee.id,
      date: { gte: startOfMonth(date), lte: endOfMonth(date) },
    },
    orderBy: { date: 'asc' },
  });

  res.json({ success: true, data: records });
});

// --- LEAVE REQUESTS ---

const leaveRequestSchema = z.object({
  leaveTypeId: z.string().uuid(),
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string().optional(),
});

// POST /api/attendance/leave
router.post('/leave', async (req: Request, res: Response) => {
  const data = leaveRequestSchema.parse(req.body);
  const employee = await prisma.employee.findFirst({
    where: { userId: req.user!.sub, tenantId: req.tenantId! },
  });
  if (!employee) throw new AppError('Employee record not found', 404);

  const start = new Date(data.startDate);
  const end = new Date(data.endDate);
  if (end < start) throw new AppError('End date must be after start date', 400);

  // Calculate working days (exclude weekends)
  let totalDays = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) totalDays++;
    cur.setDate(cur.getDate() + 1);
  }

  // Check leave balance
  const balance = await prisma.leaveBalance.findFirst({
    where: {
      tenantId: req.tenantId!,
      employeeId: employee.id,
      leaveTypeId: data.leaveTypeId,
      year: new Date().getFullYear(),
    },
  });
  if (!balance) throw new AppError('No leave balance found for this leave type', 400);

  const available = Number(balance.allocated) - Number(balance.used) - Number(balance.pending);
  if (totalDays > available) throw new AppError(`Insufficient leave balance. Available: ${available} days`, 400);

  const request = await prisma.$transaction(async (tx) => {
    const req_ = await tx.leaveRequest.create({
      data: {
        tenantId: req.tenantId!,
        employeeId: employee.id,
        leaveTypeId: data.leaveTypeId,
        startDate: start,
        endDate: end,
        totalDays,
        reason: data.reason,
      },
    });
    await tx.leaveBalance.update({
      where: { id: balance.id },
      data: { pending: { increment: totalDays } },
    });
    return req_;
  });

  res.status(201).json({ success: true, data: request });
});

// PATCH /api/attendance/leave/:id/approve
router.patch('/leave/:id/approve', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const { action, reason } = z.object({
    action: z.enum(['APPROVED', 'REJECTED']),
    reason: z.string().optional(),
  }).parse(req.body);

  const leaveReq = await prisma.leaveRequest.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId! },
  });
  if (!leaveReq) throw new AppError('Leave request not found', 404);
  if (leaveReq.status !== 'PENDING') throw new AppError('Leave request already processed', 409);

  await prisma.$transaction(async (tx) => {
    await tx.leaveRequest.update({
      where: { id: leaveReq.id },
      data: {
        status: action,
        approvedById: req.user!.sub,
        approvedAt: new Date(),
        rejectedReason: action === 'REJECTED' ? reason : null,
      },
    });

    const balance = await tx.leaveBalance.findFirst({
      where: {
        tenantId: req.tenantId!,
        employeeId: leaveReq.employeeId,
        leaveTypeId: leaveReq.leaveTypeId,
        year: new Date().getFullYear(),
      },
    });

    if (balance) {
      if (action === 'APPROVED') {
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            pending: { decrement: Number(leaveReq.totalDays) },
            used: { increment: Number(leaveReq.totalDays) },
          },
        });
      } else {
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: { pending: { decrement: Number(leaveReq.totalDays) } },
        });
      }
    }
  });

  res.json({ success: true, message: `Leave request ${action.toLowerCase()}` });
});

// GET /api/attendance/leave — list for tenant
router.get('/leave', async (req: Request, res: Response) => {
  const { status, employeeId } = req.query;
  const isHR = ['COMPANY_ADMIN', 'HR_MANAGER'].includes(req.user!.role);

  let empId: string | undefined;
  if (!isHR) {
    const emp = await prisma.employee.findFirst({ where: { userId: req.user!.sub, tenantId: req.tenantId! } });
    empId = emp?.id;
  } else {
    empId = employeeId ? String(employeeId) : undefined;
  }

  const requests = await prisma.leaveRequest.findMany({
    where: {
      tenantId: req.tenantId!,
      ...(empId && { employeeId: empId }),
      ...(status && { status: String(status) as any }),
    },
    include: {
      employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
      leaveType: { select: { id: true, name: true, color: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: requests });
});

// GET /api/attendance/leave-types
router.get('/leave-types', async (req: Request, res: Response) => {
  const types = await prisma.leaveType.findMany({
    where: { tenantId: req.tenantId! },
    orderBy: { name: 'asc' },
  });
  res.json({ success: true, data: types });
});

export default router;
