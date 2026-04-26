import { Router, Request, Response } from 'express';
import { z } from 'zod';
import * as authService from './auth.service';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  companyName: z.string().min(2).max(100),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  tenantSlug: z.string().optional(),
});

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE']),
});

const acceptInviteSchema = z.object({
  token: z.string().uuid(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  password: z.string().min(8),
});

// POST /api/auth/signup
router.post('/signup', async (req: Request, res: Response) => {
  const data = signupSchema.parse(req.body);
  const result = await authService.signup(data);
  res.status(201).json({ success: true, data: result });
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);
  const result = await authService.login(data, req.ip);
  res.json({ success: true, data: result });
});

// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response) => {
  const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body);
  const tokens = await authService.refreshAccessToken(refreshToken);
  res.json({ success: true, data: tokens });
});

// POST /api/auth/logout
router.post('/logout', authenticate, async (req: Request, res: Response) => {
  await authService.logout(req.user!.sub, req.user!.tenantId);
  res.json({ success: true, message: 'Logged out' });
});

// POST /api/auth/invite
router.post('/invite', authenticate, async (req: Request, res: Response) => {
  const data = inviteSchema.parse(req.body);
  const result = await authService.inviteUser(req.user!.tenantId, req.user!.sub, data);
  res.status(201).json({ success: true, data: result });
});

// POST /api/auth/accept-invite
router.post('/accept-invite', async (req: Request, res: Response) => {
  const data = acceptInviteSchema.parse(req.body);
  const result = await authService.acceptInvite(data);
  res.status(201).json({ success: true, data: result });
});

// GET /api/auth/me
router.get('/me', authenticate, async (req: Request, res: Response) => {
  const { prisma } = await import('../../shared/config/database');
  const user = await prisma.user.findUnique({
    where: { id: req.user!.sub },
    select: {
      id: true, email: true, firstName: true, lastName: true,
      role: true, avatarUrl: true, lastLoginAt: true,
      tenant: {
        select: {
          id: true, name: true, slug: true, logoUrl: true,
          subscriptionPlan: true, subscriptionStatus: true,
        },
      },
    },
  });
  res.json({ success: true, data: user });
});

export default router;
