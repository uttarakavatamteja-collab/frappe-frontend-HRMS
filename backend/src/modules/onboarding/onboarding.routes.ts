import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';
import { addDays } from 'date-fns';

const router = Router();
router.use(authenticate);

// GET /api/onboarding/tasks
router.get('/tasks', async (req: Request, res: Response) => {
  const { employeeId } = req.query;
  const isHR = ['COMPANY_ADMIN', 'HR_MANAGER'].includes(req.user!.role);

  let empId: string | undefined;
  if (!isHR) {
    const emp = await prisma.employee.findFirst({ where: { userId: req.user!.sub, tenantId: req.tenantId! } });
    empId = emp?.id;
  } else {
    empId = employeeId ? String(employeeId) : undefined;
  }

  const tasks = await prisma.onboardingTask.findMany({
    where: { tenantId: req.tenantId!, ...(empId && { employeeId: empId }) },
    include: { employee: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ success: true, data: tasks });
});

// POST /api/onboarding/tasks — create tasks for a new employee
router.post('/tasks', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    employeeId: z.string().uuid(),
    tasks: z.array(z.object({
      title: z.string().min(1),
      description: z.string().optional(),
      dueInDays: z.number().default(3),
      assignedTo: z.string().uuid().optional(),
    })).min(1),
  }).parse(req.body);

  const employee = await prisma.employee.findFirst({ where: { id: data.employeeId, tenantId: req.tenantId! } });
  if (!employee) throw new AppError('Employee not found', 404);

  const created = await prisma.onboardingTask.createMany({
    data: data.tasks.map(task => ({
      tenantId: req.tenantId!,
      employeeId: data.employeeId,
      title: task.title,
      description: task.description,
      dueDate: addDays(employee.hireDate, task.dueInDays),
      assignedTo: task.assignedTo,
    })),
  });

  res.status(201).json({ success: true, data: { created: created.count } });
});

// PATCH /api/onboarding/tasks/:id
router.patch('/tasks/:id', async (req: Request, res: Response) => {
  const { status } = z.object({
    status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED']),
  }).parse(req.body);

  const task = await prisma.onboardingTask.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!task) throw new AppError('Task not found', 404);

  const updated = await prisma.onboardingTask.update({
    where: { id: req.params.id },
    data: {
      status,
      completedAt: status === 'COMPLETED' ? new Date() : null,
    },
  });
  res.json({ success: true, data: updated });
});

// GET /api/onboarding/templates
router.get('/templates', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const templates = await prisma.onboardingTemplate.findMany({
    where: { tenantId: req.tenantId! },
    include: { tasks: { orderBy: { order: 'asc' } } },
  });
  res.json({ success: true, data: templates });
});

// POST /api/onboarding/templates
router.post('/templates', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    name: z.string().min(1),
    tasks: z.array(z.object({
      title: z.string(),
      description: z.string().optional(),
      dueInDays: z.number().default(1),
      assigneeTo: z.string().default('hr'),
      order: z.number(),
    })),
  }).parse(req.body);

  const template = await prisma.onboardingTemplate.create({
    data: {
      tenantId: req.tenantId!,
      name: data.name,
      tasks: { create: data.tasks },
    },
    include: { tasks: true },
  });
  res.status(201).json({ success: true, data: template });
});

export default router;
