import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/config/database';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';

const router = Router();
router.use(authenticate);

const jobSchema = z.object({
  title: z.string().min(1).max(150),
  departmentId: z.string().uuid().optional(),
  description: z.string().min(1),
  requirements: z.string().optional(),
  location: z.string().optional(),
  type: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']).default('FULL_TIME'),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'ON_HOLD']).default('DRAFT'),
  salaryMin: z.number().optional(),
  salaryMax: z.number().optional(),
  currency: z.string().length(3).default('USD'),
  closingDate: z.string().optional(),
});

const candidateSchema = z.object({
  jobId: z.string().uuid(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  source: z.string().optional(),
  notes: z.string().optional(),
});

// --- JOB POSTINGS ---

router.get('/jobs', async (req: Request, res: Response) => {
  const { status } = req.query;
  const jobs = await prisma.job.findMany({
    where: {
      tenantId: req.tenantId!,
      ...(status && { status: String(status) as any }),
    },
    include: {
      department: { select: { id: true, name: true } },
      _count: { select: { candidates: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: jobs });
});

router.post('/jobs', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = jobSchema.parse(req.body);
  const job = await prisma.job.create({
    data: {
      ...data,
      tenantId: req.tenantId!,
      createdById: req.user!.sub,
      closingDate: data.closingDate ? new Date(data.closingDate) : undefined,
      salaryMin: data.salaryMin as any,
      salaryMax: data.salaryMax as any,
    },
  });
  res.status(201).json({ success: true, data: job });
});

router.patch('/jobs/:id', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const job = await prisma.job.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!job) throw new AppError('Job not found', 404);

  const data = jobSchema.partial().parse(req.body);
  const updated = await prisma.job.update({
    where: { id: req.params.id },
    data: { ...data, closingDate: data.closingDate ? new Date(data.closingDate) : undefined },
  });
  res.json({ success: true, data: updated });
});

router.delete('/jobs/:id', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const job = await prisma.job.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!job) throw new AppError('Job not found', 404);
  await prisma.job.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Job deleted' });
});

// --- CANDIDATES ---

router.get('/candidates', async (req: Request, res: Response) => {
  const { jobId, stage } = req.query;
  const candidates = await prisma.candidate.findMany({
    where: {
      tenantId: req.tenantId!,
      ...(jobId && { jobId: String(jobId) }),
      ...(stage && { stage: String(stage) as any }),
    },
    include: {
      job: { select: { id: true, title: true } },
      interviews: { orderBy: { scheduledAt: 'desc' }, take: 1 },
    },
    orderBy: { appliedAt: 'desc' },
  });
  res.json({ success: true, data: candidates });
});

router.post('/candidates', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = candidateSchema.parse(req.body);
  const job = await prisma.job.findFirst({ where: { id: data.jobId, tenantId: req.tenantId! } });
  if (!job) throw new AppError('Job not found', 404);

  const candidate = await prisma.candidate.create({
    data: { ...data, tenantId: req.tenantId! },
  });
  res.status(201).json({ success: true, data: candidate });
});

router.patch('/candidates/:id/stage', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const { stage, rating, notes } = z.object({
    stage: z.enum(['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED']),
    rating: z.number().min(1).max(5).optional(),
    notes: z.string().optional(),
  }).parse(req.body);

  const candidate = await prisma.candidate.findFirst({ where: { id: req.params.id, tenantId: req.tenantId! } });
  if (!candidate) throw new AppError('Candidate not found', 404);

  const updated = await prisma.candidate.update({
    where: { id: req.params.id },
    data: { stage, ...(rating && { rating }), ...(notes && { notes }) },
  });
  res.json({ success: true, data: updated });
});

// --- INTERVIEWS ---

router.post('/interviews', authorize('COMPANY_ADMIN', 'HR_MANAGER'), async (req: Request, res: Response) => {
  const data = z.object({
    candidateId: z.string().uuid(),
    scheduledAt: z.string(),
    type: z.enum(['PHONE', 'VIDEO', 'ONSITE', 'TECHNICAL']).default('VIDEO'),
    interviewers: z.array(z.string().uuid()).default([]),
    notes: z.string().optional(),
  }).parse(req.body);

  const candidate = await prisma.candidate.findFirst({ where: { id: data.candidateId, tenantId: req.tenantId! } });
  if (!candidate) throw new AppError('Candidate not found', 404);

  const interview = await prisma.interview.create({
    data: { ...data, tenantId: req.tenantId!, scheduledAt: new Date(data.scheduledAt) },
  });
  res.status(201).json({ success: true, data: interview });
});

export default router;
