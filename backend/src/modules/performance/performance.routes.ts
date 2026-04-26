// modules/performance/performance.routes.ts
import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';

const router = Router();
router.use(authenticate);

// Goals
router.get('/goals', async (req: Request, res: Response) => {
  const { employeeId } = req.query;
  const goals = await prisma.goal.findMany({
    where: { tenantId: req.tenantId!, ...(employeeId && { employeeId: String(employeeId) }) },
    include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: goals });
});

router.post('/goals', async (req: Request, res: Response) => {
  const data = z.object({
    employeeId: z.string().uuid(),
    title: z.string().min(1),
    description: z.string().optional(),
    type: z.enum(['OKR', 'KPI', 'DEVELOPMENT']).default('KPI'),
    targetValue: z.string().optional(),
    unit: z.string().optional(),
    dueDate: z.string().optional(),
    reviewCycleId: z.string().uuid().optional(),
  }).parse(req.body);

  const goal = await prisma.goal.create({
    data: { ...data, tenantId: req.tenantId!, dueDate: data.dueDate ? new Date(data.dueDate) : undefined },
  });
  res.status(201).json({ success: true, data: goal });
});

router.patch('/goals/:id', async (req: Request, res: Response) => {
  const goal = await prisma.goal.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!goal) throw new AppError('Goal not found', 404);

  const data = z.object({
    progress: z.number().min(0).max(100).optional(),
    currentValue: z.string().optional(),
    status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  }).parse(req.body);

  const updated = await prisma.goal.update({ where: { id: req.params.id }, data });
  res.json({ success: true, data: updated });
});

// Review Cycles
router.get('/review-cycles', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const cycles = await prisma.reviewCycle.findMany({ where: { tenantId: req.tenantId! }, orderBy: { startDate: 'desc' } });
  res.json({ success: true, data: cycles });
});

router.post('/review-cycles', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    name: z.string().min(1),
    startDate: z.string(),
    endDate: z.string(),
  }).parse(req.body);

  const cycle = await prisma.reviewCycle.create({
    data: { ...data, tenantId: req.tenantId!, startDate: new Date(data.startDate), endDate: new Date(data.endDate) },
  });
  res.status(201).json({ success: true, data: cycle });
});

// Feedback
router.post('/feedback', async (req: Request, res: Response) => {
  const data = z.object({
    receiverId: z.string().uuid(),
    type: z.enum(['SELF', 'PEER', 'MANAGER', 'SUBORDINATE']),
    ratings: z.record(z.number()),
    comments: z.string().optional(),
    reviewCycleId: z.string().uuid().optional(),
    isAnonymous: z.boolean().default(false),
  }).parse(req.body);

  const giver = await prisma.employee.findFirst({ where: { userId: req.user!.sub, tenantId: req.tenantId! } });
  if (!giver) throw new AppError('Employee record not found', 404);

  const feedback = await prisma.feedback.create({
    data: { ...data, tenantId: req.tenantId!, giverId: giver.id },
  });
  res.status(201).json({ success: true, data: feedback });
});

router.get('/feedback/:employeeId', async (req: Request, res: Response) => {
  const feedbacks = await prisma.feedback.findMany({
    where: { tenantId: req.tenantId!, receiverId: req.params.employeeId },
    orderBy: { submittedAt: 'desc' },
  });
  res.json({ success: true, data: feedbacks });
});

export default router;
