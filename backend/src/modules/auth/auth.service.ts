import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../shared/config/database';
import { config } from '../../shared/config/config';
import { AppError } from '../../shared/utils/AppError';
import { generateTokens } from '../../shared/middleware/auth.middleware';
import { audit } from '../../shared/utils/audit';
import { sendEmail } from '../../shared/utils/email';
import { addDays } from 'date-fns';
import type { UserRole } from '@prisma/client';

export interface SignupDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  companyName: string;
}

export interface LoginDto {
  email: string;
  password: string;
  tenantSlug?: string; // optional — identifies which tenant to log into
}

export interface InviteDto {
  email: string;
  role: UserRole;
}

export interface AcceptInviteDto {
  token: string;
  firstName: string;
  lastName: string;
  password: string;
}

/**
 * Create a new company (tenant) and its first Company Admin user.
 */
export async function signup(dto: SignupDto) {
  // Check if email already exists across all tenants
  const existing = await prisma.user.findFirst({
    where: { email: dto.email.toLowerCase() },
  });
  if (existing) {
    throw new AppError('Email already in use', 409);
  }

  // Derive a unique slug from company name
  const baseSlug = dto.companyName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 30);

  let slug = baseSlug;
  let suffix = 0;
  while (await prisma.tenant.findUnique({ where: { slug } })) {
    suffix++;
    slug = `${baseSlug}-${suffix}`;
  }

  const passwordHash = await bcrypt.hash(dto.password, 12);

  // Create tenant + user in a single transaction
  const { user, tenant } = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: dto.companyName,
        slug,
      },
    });

    const user = await tx.user.create({
      data: {
        tenantId: tenant.id,
        email: dto.email.toLowerCase(),
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: 'COMPANY_ADMIN',
      },
    });

    // Seed default leave types for the tenant
    await tx.leaveType.createMany({
      data: [
        { tenantId: tenant.id, name: 'Annual Leave', daysAllowed: 20, isPaid: true, carryForward: true, maxCarryDays: 5, color: '#6366f1' },
        { tenantId: tenant.id, name: 'Sick Leave', daysAllowed: 10, isPaid: true, carryForward: false, color: '#f43f5e' },
        { tenantId: tenant.id, name: 'Casual Leave', daysAllowed: 7, isPaid: true, carryForward: false, color: '#f59e0b' },
        { tenantId: tenant.id, name: 'Unpaid Leave', daysAllowed: 30, isPaid: false, carryForward: false, color: '#6b7280' },
        { tenantId: tenant.id, name: 'Maternity Leave', daysAllowed: 84, isPaid: true, carryForward: false, color: '#ec4899' },
        { tenantId: tenant.id, name: 'Paternity Leave', daysAllowed: 7, isPaid: true, carryForward: false, color: '#3b82f6' },
      ],
    });

    return { user, tenant };
  });

  const tokens = generateTokens({
    sub: user.id,
    tenantId: tenant.id,
    role: user.role,
    email: user.email,
  });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: tokens.refreshToken,
      expiresAt: addDays(new Date(), 7),
    },
  });

  await audit({
    tenantId: tenant.id,
    userId: user.id,
    action: 'CREATE',
    tableName: 'tenants',
    recordId: tenant.id,
    newValues: { name: tenant.name, slug: tenant.slug },
  });

  return {
    user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role },
    tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
    ...tokens,
  };
}

/**
 * Login — email + password + optional tenant slug.
 */
export async function login(dto: LoginDto, ipAddress?: string) {
  const whereClause = dto.tenantSlug
    ? {
        email: dto.email.toLowerCase(),
        tenant: { slug: dto.tenantSlug },
      }
    : { email: dto.email.toLowerCase() };

  const user = await prisma.user.findFirst({
    where: whereClause,
    include: { tenant: { select: { id: true, name: true, slug: true, subscriptionStatus: true } } },
  });

  if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
    throw new AppError('Invalid credentials', 401);
  }

  if (!user.isActive) throw new AppError('Account is deactivated', 403);
  if (user.tenant.subscriptionStatus === 'SUSPENDED') {
    throw new AppError('Company account is suspended. Contact support.', 403);
  }

  const tokens = generateTokens({
    sub: user.id,
    tenantId: user.tenantId,
    role: user.role,
    email: user.email,
  });

  // Invalidate old refresh tokens for this user
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: tokens.refreshToken,
      expiresAt: addDays(new Date(), 7),
    },
  });

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  await audit({
    tenantId: user.tenantId,
    userId: user.id,
    action: 'LOGIN',
    tableName: 'users',
    recordId: user.id,
    ipAddress,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      avatarUrl: user.avatarUrl,
    },
    tenant: user.tenant,
    ...tokens,
  };
}

/**
 * Refresh access token using refresh token.
 */
export async function refreshAccessToken(refreshToken: string) {
  let payload: { sub: string };
  try {
    payload = jwt.verify(refreshToken, config.JWT_REFRESH_SECRET) as { sub: string };
  } catch {
    throw new AppError('Invalid refresh token', 401);
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError('Refresh token expired', 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { tenant: true },
  });
  if (!user) throw new AppError('User not found', 404);

  const tokens = generateTokens({
    sub: user.id,
    tenantId: user.tenantId,
    role: user.role,
    email: user.email,
  });

  // Rotate refresh token
  await prisma.refreshToken.delete({ where: { token: refreshToken } });
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: tokens.refreshToken,
      expiresAt: addDays(new Date(), 7),
    },
  });

  return tokens;
}

/**
 * Invite a new user to the tenant via email.
 */
export async function inviteUser(tenantId: string, senderId: string, dto: InviteDto) {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant) throw new AppError('Tenant not found', 404);

  // Check if user already exists in this tenant
  const existing = await prisma.user.findFirst({
    where: { tenantId, email: dto.email.toLowerCase() },
  });
  if (existing) throw new AppError('User already exists in this company', 409);

  // Delete any existing pending invite
  await prisma.invite.deleteMany({
    where: { tenantId, email: dto.email.toLowerCase() },
  });

  const invite = await prisma.invite.create({
    data: {
      tenantId,
      email: dto.email.toLowerCase(),
      role: dto.role,
      sentById: senderId,
      expiresAt: addDays(new Date(), 7),
    },
  });

  const inviteUrl = `${config.FRONTEND_URL}/auth/accept-invite?token=${invite.token}`;

  await sendEmail({
    to: dto.email,
    subject: `You're invited to join ${tenant.name} on HRMS`,
    html: `
      <h2>You've been invited!</h2>
      <p>You've been invited to join <strong>${tenant.name}</strong> as a ${dto.role.replace(/_/g, ' ')}.</p>
      <p>Click the link below to set up your account:</p>
      <a href="${inviteUrl}" style="background:#6366f1;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">Accept Invitation</a>
      <p>This link expires in 7 days.</p>
    `,
  });

  return { message: 'Invitation sent', expiresAt: invite.expiresAt };
}

/**
 * Accept invite — create user account and attach to tenant.
 */
export async function acceptInvite(dto: AcceptInviteDto) {
  const invite = await prisma.invite.findUnique({ where: { token: dto.token } });
  if (!invite) throw new AppError('Invalid invite token', 404);
  if (invite.expiresAt < new Date()) throw new AppError('Invite has expired', 410);
  if (invite.acceptedAt) throw new AppError('Invite already used', 409);

  const passwordHash = await bcrypt.hash(dto.password, 12);

  const user = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        tenantId: invite.tenantId,
        email: invite.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: invite.role,
      },
    });
    await tx.invite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date() },
    });
    return user;
  });

  const tokens = generateTokens({
    sub: user.id,
    tenantId: user.tenantId,
    role: user.role,
    email: user.email,
  });

  return {
    user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
    ...tokens,
  };
}

/**
 * Logout — revoke refresh token.
 */
export async function logout(userId: string, tenantId: string) {
  await prisma.refreshToken.deleteMany({ where: { userId } });
  await audit({ tenantId, userId, action: 'LOGOUT', tableName: 'users', recordId: userId });
}
