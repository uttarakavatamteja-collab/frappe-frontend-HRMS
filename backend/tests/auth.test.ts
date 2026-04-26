// tests/auth.test.ts
import request from 'supertest';
import { app } from '../src/server';
import { prisma } from '../src/shared/config/database';

describe('Auth API', () => {
  const testCompany = `TestCo-${Date.now()}`;
  const testEmail = `test-${Date.now()}@test.com`;
  let accessToken: string;
  let refreshToken: string;
  let tenantId: string;

  afterAll(async () => {
    // Clean up test data
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.tenant.deleteMany({ where: { name: testCompany } });
    await prisma.$disconnect();
  });

  describe('POST /api/auth/signup', () => {
    it('creates a company and admin user', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        email: testEmail,
        password: 'TestPass1!',
        firstName: 'Test',
        lastName: 'User',
        companyName: testCompany,
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('COMPANY_ADMIN');
      expect(res.body.data.tenant.name).toBe(testCompany);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();

      accessToken = res.body.data.accessToken;
      refreshToken = res.body.data.refreshToken;
      tenantId = res.body.data.tenant.id;
    });

    it('rejects duplicate email', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        email: testEmail,
        password: 'TestPass1!',
        firstName: 'Another',
        lastName: 'User',
        companyName: 'AnotherCo',
      });
      expect(res.status).toBe(409);
    });

    it('rejects weak password', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        email: 'new@test.com',
        password: 'weak',
        firstName: 'Test',
        lastName: 'User',
        companyName: 'WeakCo',
      });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns tokens on valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: testEmail,
        password: 'TestPass1!',
      });
      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.email).toBe(testEmail);
    });

    it('rejects invalid password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: testEmail,
        password: 'WrongPassword1!',
      });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns current user with valid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe(testEmail);
      expect(res.body.data.tenant).toBeDefined();
    });

    it('rejects unauthenticated request', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('rejects expired/invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('returns new tokens with valid refresh token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken });
      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
    });

    it('rejects invalid refresh token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'bad-token' });
      expect(res.status).toBe(401);
    });
  });

  describe('Tenant isolation', () => {
    it('users from different tenants cannot see each other', async () => {
      // Create a second tenant
      const res2 = await request(app).post('/api/auth/signup').send({
        email: `other-${Date.now()}@test.com`,
        password: 'TestPass1!',
        firstName: 'Other',
        lastName: 'Admin',
        companyName: `OtherCo-${Date.now()}`,
      });
      const otherToken = res2.body.data.accessToken;
      const otherTenantId = res2.body.data.tenant.id;

      // Original tenant's employees endpoint
      const empRes = await request(app)
        .get('/api/employees')
        .set('Authorization', `Bearer ${accessToken}`);

      // All returned employees must belong to the original tenant
      const employees = empRes.body.data || [];
      employees.forEach((emp: any) => {
        expect(emp.tenantId).toBe(tenantId);
        expect(emp.tenantId).not.toBe(otherTenantId);
      });

      // Clean up second tenant
      await prisma.user.deleteMany({ where: { tenantId: otherTenantId } });
      await prisma.leaveType.deleteMany({ where: { tenantId: otherTenantId } });
      await prisma.tenant.delete({ where: { id: otherTenantId } });
    });
  });
});
