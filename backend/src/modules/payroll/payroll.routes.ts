import { Router, Request, Response } from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';
import { audit } from '../../shared/utils/audit';
import { startOfMonth, endOfMonth, getDaysInMonth } from 'date-fns';

const router = Router();
router.use(authenticate);
router.use(authorize('COMPANY_ADMIN', 'HR_MANAGER'));

// GET /api/payroll — list all runs for tenant
router.get('/', async (req: Request, res: Response) => {
  const runs = await prisma.payrollRun.findMany({
    where: { tenantId: req.tenantId! },
    orderBy: { period: 'desc' },
    include: { _count: { select: { items: true } } },
  });
  res.json({ success: true, data: runs });
});

// POST /api/payroll/run — create and process a payroll run
router.post('/run', async (req: Request, res: Response) => {
  const { period } = z.object({ period: z.string().regex(/^\d{4}-\d{2}$/) }).parse(req.body);

  const existing = await prisma.payrollRun.findFirst({
    where: { tenantId: req.tenantId!, period },
  });
  if (existing) throw new AppError(`Payroll for ${period} already exists`, 409);

  // Get all active employees
  const employees = await prisma.employee.findMany({
    where: { tenantId: req.tenantId!, status: 'ACTIVE' },
  });

  const [year, month] = period.split('-').map(Number);
  const periodStart = new Date(year, month - 1, 1);
  const periodEnd = endOfMonth(periodStart);
  const totalWorkingDays = getDaysInMonth(periodStart);

  const payrollRun = await prisma.$transaction(async (tx) => {
    const run = await tx.payrollRun.create({
      data: {
        tenantId: req.tenantId!,
        period,
        status: 'PROCESSING',
        totalGross: 0,
        totalNet: 0,
        totalTax: 0,
        processedById: req.user!.sub,
      },
    });

    let totalGross = 0, totalNet = 0, totalTax = 0;

    for (const employee of employees) {
      // Count attendance for the period
      const attendance = await tx.attendanceRecord.findMany({
        where: {
          tenantId: req.tenantId!,
          employeeId: employee.id,
          date: { gte: periodStart, lte: periodEnd },
        },
      });

      const presentDays = attendance.filter(a =>
        ['PRESENT', 'HALF_DAY', 'ON_LEAVE'].includes(a.status)
      ).length;

      const leaveDays = attendance.filter(a => a.status === 'ON_LEAVE').length;
      const unpaidLeave = attendance.filter(a => a.status === 'ABSENT').length;

      const monthlySalary = Number(employee.salary);
      const perDayRate = monthlySalary / totalWorkingDays;
      const basicSalary = perDayRate * (totalWorkingDays - unpaidLeave);

      // Simple salary structure: HRA 40%, transport 10%
      const allowances = {
        hra: Math.round(basicSalary * 0.4),
        transport: Math.round(basicSalary * 0.1),
        medical: 500,
      };

      const grossSalary = basicSalary + Object.values(allowances).reduce((a, b) => a + b, 0);

      // Simple tax: 10% on salary > 50000, 20% on > 100000, else 5%
      const taxRate = grossSalary > 100000 ? 0.20 : grossSalary > 50000 ? 0.10 : 0.05;
      const taxAmount = Math.round(grossSalary * taxRate);

      const deductions = {
        tax: taxAmount,
        pf: Math.round(basicSalary * 0.12), // Provident fund
        insurance: 200,
      };

      const totalDeductions = Object.values(deductions).reduce((a, b) => a + b, 0);
      const netSalary = Math.round(grossSalary - totalDeductions);

      await tx.payrollItem.create({
        data: {
          tenantId: req.tenantId!,
          payrollRunId: run.id,
          employeeId: employee.id,
          basicSalary: Math.round(basicSalary),
          allowances,
          deductions,
          grossSalary: Math.round(grossSalary),
          netSalary,
          taxAmount,
          workingDays: totalWorkingDays,
          presentDays,
          leaveDays,
          unpaidLeaveDays: unpaidLeave,
        },
      });

      totalGross += Math.round(grossSalary);
      totalNet += netSalary;
      totalTax += taxAmount;
    }

    return tx.payrollRun.update({
      where: { id: run.id },
      data: {
        status: 'PROCESSED',
        totalGross,
        totalNet,
        totalTax,
        processedAt: new Date(),
      },
    });
  });

  await audit({
    tenantId: req.tenantId!,
    userId: req.user!.sub,
    action: 'CREATE',
    tableName: 'payroll_runs',
    recordId: payrollRun.id,
    newValues: { period, status: 'PROCESSED' },
  });

  res.status(201).json({ success: true, data: payrollRun });
});

// GET /api/payroll/:id — get run with items
router.get('/:id', async (req: Request, res: Response) => {
  const run = await prisma.payrollRun.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId! },
    include: {
      items: {
        include: {
          employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true, jobTitle: true } },
        },
      },
    },
  });
  if (!run) throw new AppError('Payroll run not found', 404);
  res.json({ success: true, data: run });
});

// GET /api/payroll/payslip/:itemId — generate PDF payslip
router.get('/payslip/:itemId', async (req: Request, res: Response) => {
  const item = await prisma.payrollItem.findFirst({
    where: { id: req.params.itemId, tenantId: req.tenantId! },
    include: {
      employee: true,
      payrollRun: true,
    },
  });
  if (!item) throw new AppError('Payslip not found', 404);

  const tenant = await prisma.tenant.findUnique({ where: { id: req.tenantId! } });
  const allowances = item.allowances as Record<string, number>;
  const deductions = item.deductions as Record<string, number>;

  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=payslip-${item.payrollRun.period}-${item.employee.employeeCode}.pdf`);
  doc.pipe(res);

  // Header
  doc.fontSize(20).font('Helvetica-Bold').text(tenant?.name || 'Company', { align: 'center' });
  doc.fontSize(14).font('Helvetica').text('PAYSLIP', { align: 'center' });
  doc.fontSize(11).text(`Period: ${item.payrollRun.period}`, { align: 'center' });
  doc.moveDown();

  // Employee details
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);
  doc.fontSize(11).font('Helvetica-Bold').text('EMPLOYEE DETAILS');
  doc.font('Helvetica').fontSize(10);
  doc.text(`Name: ${item.employee.firstName} ${item.employee.lastName}`);
  doc.text(`Employee Code: ${item.employee.employeeCode}`);
  doc.text(`Designation: ${item.employee.jobTitle}`);
  doc.text(`Working Days: ${item.workingDays} | Present: ${item.presentDays} | Leave: ${item.leaveDays}`);
  doc.moveDown();

  // Earnings & Deductions
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);

  const col1 = 50, col2 = 220, col3 = 350, col4 = 450;
  doc.font('Helvetica-Bold').fontSize(11);
  doc.text('EARNINGS', col1, doc.y);
  doc.text('Amount', col2, doc.y - 13);
  doc.text('DEDUCTIONS', col3, doc.y - 13);
  doc.text('Amount', col4, doc.y - 13);
  doc.font('Helvetica').fontSize(10);
  doc.moveDown(0.3);

  doc.text(`Basic Salary`, col1); doc.text(`${item.basicSalary}`, col2, doc.y - 12);
  doc.text(`Tax`, col3, doc.y - 12); doc.text(`${deductions.tax || 0}`, col4, doc.y - 12);

  Object.entries(allowances).forEach(([key, val]) => {
    doc.moveDown(0.2);
    doc.text(key.toUpperCase(), col1); doc.text(`${val}`, col2, doc.y - 12);
  });

  doc.moveDown(0.3);
  doc.text(`PF`, col1); doc.text(``, col2, doc.y - 12);
  doc.text(``, col3, doc.y - 12); doc.text(`${deductions.pf || 0}`, col4, doc.y - 12);

  doc.moveDown();
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.5);

  doc.font('Helvetica-Bold').fontSize(11);
  doc.text(`Gross Salary: ${item.grossSalary}`, col1);
  doc.text(`Total Deductions: ${Object.values(deductions).reduce((a, b) => a + b, 0)}`, col3, doc.y - 13);

  doc.moveDown();
  doc.fontSize(13).text(`NET SALARY: ${item.netSalary}`, { align: 'center' });

  doc.moveDown(2);
  doc.fontSize(9).font('Helvetica').fillColor('gray')
    .text('This is a system-generated payslip and does not require a signature.', { align: 'center' });

  doc.end();
});

export default router;
