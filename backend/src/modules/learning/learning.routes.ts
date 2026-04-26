import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';

const router = Router();
router.use(authenticate);

// GET /api/learning/courses
router.get('/courses', async (req: Request, res: Response) => {
  const courses = await prisma.course.findMany({
    where: { tenantId: req.tenantId!, isPublished: true },
    include: { _count: { select: { enrollments: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: courses });
});

// POST /api/learning/courses
router.post('/courses', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    title: z.string().min(1).max(200),
    description: z.string().optional(),
    url: z.string().url().optional(),
    type: z.enum(['INTERNAL', 'EXTERNAL', 'VIDEO', 'DOCUMENT']).default('INTERNAL'),
    duration: z.number().optional(),
    tags: z.array(z.string()).default([]),
  }).parse(req.body);

  const course = await prisma.course.create({
    data: { ...data, tenantId: req.tenantId!, createdById: req.user!.sub },
  });
  res.status(201).json({ success: true, data: course });
});

// POST /api/learning/courses/:id/enroll
router.post('/courses/:id/enroll', async (req: Request, res: Response) => {
  const { employeeIds } = z.object({
    employeeIds: z.array(z.string().uuid()),
  }).parse(req.body);

  const course = await prisma.course.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!course) throw new AppError('Course not found', 404);

  const enrollments = await prisma.$transaction(
    employeeIds.map((employeeId) =>
      prisma.courseEnrollment.upsert({
        where: { tenantId_courseId_employeeId: { tenantId: req.tenantId!, courseId: course.id, employeeId } },
        update: {},
        create: { tenantId: req.tenantId!, courseId: course.id, employeeId },
      })
    )
  );

  res.status(201).json({ success: true, data: { enrolled: enrollments.length } });
});

// PATCH /api/learning/enrollments/:id/progress
router.patch('/enrollments/:id/progress', async (req: Request, res: Response) => {
  const { progress, score } = z.object({
    progress: z.number().min(0).max(100),
    score: z.number().optional(),
  }).parse(req.body);

  const enrollment = await prisma.courseEnrollment.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId! },
  });
  if (!enrollment) throw new AppError('Enrollment not found', 404);

  const status = progress >= 100 ? 'COMPLETED' : progress > 0 ? 'IN_PROGRESS' : 'ENROLLED';
  const updated = await prisma.courseEnrollment.update({
    where: { id: req.params.id },
    data: {
      progress,
      status,
      ...(score !== undefined && { score }),
      ...(status === 'COMPLETED' && { completedAt: new Date() }),
    },
  });

  res.json({ success: true, data: updated });
});

// GET /api/learning/my-courses
router.get('/my-courses', async (req: Request, res: Response) => {
  const employee = await prisma.employee.findFirst({ where: { userId: req.user!.sub, tenantId: req.tenantId! } });
  if (!employee) throw new AppError('Employee not found', 404);

  const enrollments = await prisma.courseEnrollment.findMany({
    where: { tenantId: req.tenantId!, employeeId: employee.id },
    include: { course: true },
    orderBy: { enrolledAt: 'desc' },
  });
  res.json({ success: true, data: enrollments });
});

export default router;
