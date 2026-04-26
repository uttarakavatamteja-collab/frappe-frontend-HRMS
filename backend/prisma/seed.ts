// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { addMonths, subDays, subMonths } from 'date-fns';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding HRMS database...\n');

  // ─── SUPER ADMIN ───────────────────────────────────────────
  const superTenant = await prisma.tenant.upsert({
    where: { slug: 'platform' },
    update: {},
    create: { name: 'Platform', slug: 'platform', subscriptionPlan: 'ENTERPRISE' },
  });

  await prisma.user.upsert({
    where: { id: 'super-admin-seed-id' } as any,
    update: {},
    create: {
      id: 'super-admin-seed-id',
      tenantId: superTenant.id,
      email: process.env.SUPER_ADMIN_EMAIL || 'admin@hrms.app',
      passwordHash: await bcrypt.hash(process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123', 12),
      firstName: 'Super',
      lastName: 'Admin',
      role: 'SUPER_ADMIN',
    },
  });
  console.log('✅ Super Admin created: admin@hrms.app / SuperAdmin@123');

  // ─── COMPANY A: ACME INC ───────────────────────────────────
  const acme = await prisma.tenant.upsert({
    where: { slug: 'acme-inc' },
    update: {},
    create: {
      name: 'Acme Inc',
      slug: 'acme-inc',
      timezone: 'America/New_York',
      subscriptionPlan: 'PRO',
    },
  });

  // Leave types for Acme
  const acmeLeaveTypes = await Promise.all([
    prisma.leaveType.upsert({
      where: { tenantId_name: { tenantId: acme.id, name: 'Annual Leave' } },
      update: {},
      create: { tenantId: acme.id, name: 'Annual Leave', daysAllowed: 20, isPaid: true, carryForward: true, maxCarryDays: 5, color: '#6366f1' },
    }),
    prisma.leaveType.upsert({
      where: { tenantId_name: { tenantId: acme.id, name: 'Sick Leave' } },
      update: {},
      create: { tenantId: acme.id, name: 'Sick Leave', daysAllowed: 10, isPaid: true, color: '#f43f5e' },
    }),
    prisma.leaveType.upsert({
      where: { tenantId_name: { tenantId: acme.id, name: 'Casual Leave' } },
      update: {},
      create: { tenantId: acme.id, name: 'Casual Leave', daysAllowed: 7, isPaid: true, color: '#f59e0b' },
    }),
  ]);

  // Departments
  const [engDept, hrDept, salesDept] = await Promise.all([
    prisma.department.upsert({
      where: { tenantId_name: { tenantId: acme.id, name: 'Engineering' } },
      update: {}, create: { tenantId: acme.id, name: 'Engineering' },
    }),
    prisma.department.upsert({
      where: { tenantId_name: { tenantId: acme.id, name: 'Human Resources' } },
      update: {}, create: { tenantId: acme.id, name: 'Human Resources' },
    }),
    prisma.department.upsert({
      where: { tenantId_name: { tenantId: acme.id, name: 'Sales' } },
      update: {}, create: { tenantId: acme.id, name: 'Sales' },
    }),
  ]);

  // Admin user for Acme
  const acmeAdminUser = await prisma.user.upsert({
    where: { id: 'acme-admin-seed-id' } as any,
    update: {},
    create: {
      id: 'acme-admin-seed-id',
      tenantId: acme.id,
      email: 'admin@acme-inc.com',
      passwordHash: await bcrypt.hash('Admin@1234', 12),
      firstName: 'Alice',
      lastName: 'Johnson',
      role: 'COMPANY_ADMIN',
    },
  });

  // 10 employees for Acme
  const acmeEmployeeData = [
    { firstName: 'Alice', lastName: 'Johnson', email: 'alice@acme-inc.com', jobTitle: 'CTO', deptId: engDept.id, salary: 120000, userId: acmeAdminUser.id },
    { firstName: 'Bob', lastName: 'Smith', email: 'bob@acme-inc.com', jobTitle: 'Senior Engineer', deptId: engDept.id, salary: 90000 },
    { firstName: 'Carol', lastName: 'White', email: 'carol@acme-inc.com', jobTitle: 'Frontend Developer', deptId: engDept.id, salary: 75000 },
    { firstName: 'David', lastName: 'Brown', email: 'david@acme-inc.com', jobTitle: 'Backend Developer', deptId: engDept.id, salary: 80000 },
    { firstName: 'Eva', lastName: 'Davis', email: 'eva@acme-inc.com', jobTitle: 'HR Manager', deptId: hrDept.id, salary: 70000 },
    { firstName: 'Frank', lastName: 'Wilson', email: 'frank@acme-inc.com', jobTitle: 'HR Executive', deptId: hrDept.id, salary: 55000 },
    { firstName: 'Grace', lastName: 'Moore', email: 'grace@acme-inc.com', jobTitle: 'Sales Manager', deptId: salesDept.id, salary: 85000 },
    { firstName: 'Henry', lastName: 'Taylor', email: 'henry@acme-inc.com', jobTitle: 'Sales Executive', deptId: salesDept.id, salary: 60000 },
    { firstName: 'Iris', lastName: 'Anderson', email: 'iris@acme-inc.com', jobTitle: 'DevOps Engineer', deptId: engDept.id, salary: 88000 },
    { firstName: 'Jack', lastName: 'Thomas', email: 'jack@acme-inc.com', jobTitle: 'QA Engineer', deptId: engDept.id, salary: 68000 },
  ];

  const acmeEmployees = [];
  for (let i = 0; i < acmeEmployeeData.length; i++) {
    const e = acmeEmployeeData[i];
    const emp = await prisma.employee.upsert({
      where: { tenantId_email: { tenantId: acme.id, email: e.email } },
      update: {},
      create: {
        tenantId: acme.id,
        employeeCode: `EMP${String(i + 1).padStart(4, '0')}`,
        firstName: e.firstName,
        lastName: e.lastName,
        email: e.email,
        jobTitle: e.jobTitle,
        departmentId: e.deptId,
        hireDate: subMonths(new Date(), 12 - i),
        salary: e.salary,
        currency: 'USD',
        ...(e.userId && { userId: e.userId }),
      },
    });
    acmeEmployees.push(emp);

    // Seed leave balances
    for (const lt of acmeLeaveTypes) {
      await prisma.leaveBalance.upsert({
        where: { tenantId_employeeId_leaveTypeId_year: { tenantId: acme.id, employeeId: emp.id, leaveTypeId: lt.id, year: new Date().getFullYear() } },
        update: {},
        create: {
          tenantId: acme.id,
          employeeId: emp.id,
          leaveTypeId: lt.id,
          year: new Date().getFullYear(),
          allocated: lt.daysAllowed,
          used: 0,
          pending: 0,
        },
      });
    }
  }

  // 2 leave requests
  await prisma.leaveRequest.createMany({
    skipDuplicates: true,
    data: [
      {
        tenantId: acme.id,
        employeeId: acmeEmployees[1].id,
        leaveTypeId: acmeLeaveTypes[0].id,
        startDate: new Date(),
        endDate: addMonths(new Date(), 0),
        totalDays: 2,
        reason: 'Family vacation',
        status: 'PENDING',
      },
      {
        tenantId: acme.id,
        employeeId: acmeEmployees[2].id,
        leaveTypeId: acmeLeaveTypes[1].id,
        startDate: subDays(new Date(), 3),
        endDate: subDays(new Date(), 2),
        totalDays: 2,
        reason: 'Medical appointment',
        status: 'APPROVED',
        approvedAt: subDays(new Date(), 4),
      },
    ],
  });

  // 1 open job
  await prisma.job.upsert({
    where: { id: 'acme-job-seed-id' } as any,
    update: {},
    create: {
      id: 'acme-job-seed-id',
      tenantId: acme.id,
      title: 'Senior Software Engineer',
      departmentId: engDept.id,
      description: 'We are looking for an experienced engineer to join our growing team.',
      requirements: '5+ years experience in Node.js/React, strong system design skills.',
      location: 'New York, NY (Hybrid)',
      type: 'FULL_TIME',
      status: 'PUBLISHED',
      salaryMin: 100000,
      salaryMax: 130000,
      currency: 'USD',
      createdById: acmeAdminUser.id,
    },
  });

  // 1 payroll run
  const acmePayroll = await prisma.payrollRun.upsert({
    where: { tenantId_period: { tenantId: acme.id, period: '2024-06' } },
    update: {},
    create: {
      tenantId: acme.id,
      period: '2024-06',
      status: 'PROCESSED',
      totalGross: 791000,
      totalNet: 672350,
      totalTax: 79100,
      processedById: acmeAdminUser.id,
      processedAt: new Date('2024-06-30'),
    },
  });

  console.log('✅ Acme Inc: 10 employees, 2 leave requests, 1 job, 1 payroll run');

  // ─── COMPANY B: BETA CORP ──────────────────────────────────
  const beta = await prisma.tenant.upsert({
    where: { slug: 'beta-corp' },
    update: {},
    create: {
      name: 'Beta Corp',
      slug: 'beta-corp',
      timezone: 'Europe/London',
      subscriptionPlan: 'FREE',
    },
  });

  const betaLeaveTypes = await Promise.all([
    prisma.leaveType.upsert({
      where: { tenantId_name: { tenantId: beta.id, name: 'Annual Leave' } },
      update: {},
      create: { tenantId: beta.id, name: 'Annual Leave', daysAllowed: 25, isPaid: true, carryForward: true, maxCarryDays: 5, color: '#6366f1' },
    }),
    prisma.leaveType.upsert({
      where: { tenantId_name: { tenantId: beta.id, name: 'Sick Leave' } },
      update: {},
      create: { tenantId: beta.id, name: 'Sick Leave', daysAllowed: 10, isPaid: true, color: '#f43f5e' },
    }),
  ]);

  const betaTechDept = await prisma.department.upsert({
    where: { tenantId_name: { tenantId: beta.id, name: 'Technology' } },
    update: {}, create: { tenantId: beta.id, name: 'Technology' },
  });

  const betaAdminUser = await prisma.user.upsert({
    where: { id: 'beta-admin-seed-id' } as any,
    update: {},
    create: {
      id: 'beta-admin-seed-id',
      tenantId: beta.id,
      email: 'admin@beta-corp.com',
      passwordHash: await bcrypt.hash('Admin@1234', 12),
      firstName: 'Sarah',
      lastName: 'Connor',
      role: 'COMPANY_ADMIN',
    },
  });

  const betaEmployeeData = [
    { firstName: 'Sarah', lastName: 'Connor', email: 'sarah@beta-corp.com', jobTitle: 'CEO', salary: 150000 },
    { firstName: 'Mike', lastName: 'Ross', email: 'mike@beta-corp.com', jobTitle: 'Lead Developer', salary: 95000 },
    { firstName: 'Lisa', lastName: 'Park', email: 'lisa@beta-corp.com', jobTitle: 'UX Designer', salary: 70000 },
    { firstName: 'Tom', lastName: 'Hardy', email: 'tom@beta-corp.com', jobTitle: 'Product Manager', salary: 85000 },
    { firstName: 'Nina', lastName: 'Patel', email: 'nina@beta-corp.com', jobTitle: 'Data Analyst', salary: 72000 },
  ];

  const betaEmployees = [];
  for (let i = 0; i < betaEmployeeData.length; i++) {
    const e = betaEmployeeData[i];
    const emp = await prisma.employee.upsert({
      where: { tenantId_email: { tenantId: beta.id, email: e.email } },
      update: {},
      create: {
        tenantId: beta.id,
        employeeCode: `EMP${String(i + 1).padStart(4, '0')}`,
        firstName: e.firstName,
        lastName: e.lastName,
        email: e.email,
        jobTitle: e.jobTitle,
        departmentId: betaTechDept.id,
        hireDate: subMonths(new Date(), 6 - i),
        salary: e.salary,
        currency: 'GBP',
      },
    });
    betaEmployees.push(emp);

    for (const lt of betaLeaveTypes) {
      await prisma.leaveBalance.upsert({
        where: { tenantId_employeeId_leaveTypeId_year: { tenantId: beta.id, employeeId: emp.id, leaveTypeId: lt.id, year: new Date().getFullYear() } },
        update: {},
        create: {
          tenantId: beta.id,
          employeeId: emp.id,
          leaveTypeId: lt.id,
          year: new Date().getFullYear(),
          allocated: lt.daysAllowed,
          used: 0,
          pending: 0,
        },
      });
    }
  }

  // 1 payroll run for Beta
  await prisma.payrollRun.upsert({
    where: { tenantId_period: { tenantId: beta.id, period: '2024-06' } },
    update: {},
    create: {
      tenantId: beta.id,
      period: '2024-06',
      status: 'PAID',
      totalGross: 472000,
      totalNet: 401200,
      totalTax: 47200,
      processedById: betaAdminUser.id,
      processedAt: new Date('2024-06-30'),
    },
  });

  // Onboarding tasks for Beta's newest employee
  const newestEmp = betaEmployees[betaEmployees.length - 1];
  await prisma.onboardingTask.createMany({
    skipDuplicates: true,
    data: [
      { tenantId: beta.id, employeeId: newestEmp.id, title: 'Complete HR paperwork', status: 'COMPLETED', completedAt: new Date() },
      { tenantId: beta.id, employeeId: newestEmp.id, title: 'IT equipment setup', status: 'IN_PROGRESS' },
      { tenantId: beta.id, employeeId: newestEmp.id, title: 'Meet the team', status: 'PENDING' },
      { tenantId: beta.id, employeeId: newestEmp.id, title: 'Review company handbook', status: 'PENDING' },
    ],
  });

  console.log('✅ Beta Corp: 5 employees, 1 payroll run, onboarding tasks');
  console.log('\n🎉 Seed completed!\n');
  console.log('─────────────────────────────────────────────');
  console.log('Login credentials:');
  console.log('  Super Admin: admin@hrms.app / SuperAdmin@123');
  console.log('  Acme Admin:  admin@acme-inc.com / Admin@1234');
  console.log('  Beta Admin:  admin@beta-corp.com / Admin@1234');
  console.log('─────────────────────────────────────────────');
}

main()
  .catch((e) => { console.error('Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
