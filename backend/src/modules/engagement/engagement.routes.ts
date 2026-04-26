import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';

const router = Router();
router.use(authenticate);

// --- ANNOUNCEMENTS ---
router.get('/announcements', async (req: Request, res: Response) => {
  const announcements = await prisma.announcement.findMany({
    where: {
      tenantId: req.tenantId!,
      OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
    },
    orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
  });
  res.json({ success: true, data: announcements });
});

router.post('/announcements', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    title: z.string().min(1).max(200),
    body: z.string().min(1),
    isPinned: z.boolean().default(false),
    expiresAt: z.string().optional(),
  }).parse(req.body);

  const announcement = await prisma.announcement.create({
    data: {
      ...data,
      tenantId: req.tenantId!,
      authorId: req.user!.sub,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    },
  });
  res.status(201).json({ success: true, data: announcement });
});

// --- BADGES ---
router.post('/badges', async (req: Request, res: Response) => {
  const data = z.object({
    employeeId: z.string().uuid(),
    name: z.string().min(1),
    icon: z.string().optional(),
    message: z.string().optional(),
  }).parse(req.body);

  const giver = await prisma.employee.findFirst({ where: { userId: req.user!.sub, tenantId: req.tenantId! } });
  if (!giver) throw new AppError('Employee not found', 404);

  const badge = await prisma.badge.create({
    data: { ...data, tenantId: req.tenantId!, givenById: giver.id },
  });
  res.status(201).json({ success: true, data: badge });
});

// --- SURVEYS ---
router.get('/surveys', async (req: Request, res: Response) => {
  const surveys = await prisma.survey.findMany({
    where: { tenantId: req.tenantId! },
    include: { _count: { select: { responses: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: surveys });
});

router.post('/surveys', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    title: z.string().min(1),
    questions: z.array(z.object({
      id: z.string(),
      text: z.string(),
      type: z.enum(['rating', 'text']),
    })),
    isAnonymous: z.boolean().default(true),
    expiresAt: z.string().optional(),
  }).parse(req.body);

  const survey = await prisma.survey.create({
    data: {
      ...data,
      tenantId: req.tenantId!,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
    },
  });
  res.status(201).json({ success: true, data: survey });
});

router.post('/surveys/:id/respond', async (req: Request, res: Response) => {
  const { answers } = z.object({ answers: z.array(z.any()) }).parse(req.body);

  const survey = await prisma.survey.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!survey) throw new AppError('Survey not found', 404);
  if (survey.status === 'CLOSED') throw new AppError('Survey is closed', 400);

  const employee = await prisma.employee.findFirst({ where: { userId: req.user!.sub, tenantId: req.tenantId! } });

  const response = await prisma.surveyResponse.create({
    data: {
      tenantId: req.tenantId!,
      surveyId: survey.id,
      answers,
      responderId: survey.isAnonymous ? undefined : employee?.id,
    },
  });
  res.status(201).json({ success: true, data: response });
});

export default router;
