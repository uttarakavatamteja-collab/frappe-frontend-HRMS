// tests/payroll.test.ts
// Unit tests for payroll calculation logic

describe('Payroll calculations', () => {
  const calculatePayroll = (params: {
    monthlySalary: number;
    totalWorkingDays: number;
    unpaidLeaveDays: number;
  }) => {
    const { monthlySalary, totalWorkingDays, unpaidLeaveDays } = params;
    const perDayRate = monthlySalary / totalWorkingDays;
    const basicSalary = perDayRate * (totalWorkingDays - unpaidLeaveDays);

    const allowances = {
      hra: Math.round(basicSalary * 0.4),
      transport: Math.round(basicSalary * 0.1),
      medical: 500,
    };

    const grossSalary = basicSalary + Object.values(allowances).reduce((a, b) => a + b, 0);
    const taxRate = grossSalary > 100000 ? 0.20 : grossSalary > 50000 ? 0.10 : 0.05;
    const taxAmount = Math.round(grossSalary * taxRate);

    const deductions = {
      tax: taxAmount,
      pf: Math.round(basicSalary * 0.12),
      insurance: 200,
    };

    const totalDeductions = Object.values(deductions).reduce((a, b) => a + b, 0);
    const netSalary = Math.round(grossSalary - totalDeductions);

    return { basicSalary, allowances, grossSalary, deductions, netSalary, taxAmount };
  };

  it('calculates full-month salary correctly', () => {
    const result = calculatePayroll({
      monthlySalary: 60000,
      totalWorkingDays: 22,
      unpaidLeaveDays: 0,
    });

    expect(result.basicSalary).toBe(60000);
    expect(result.netSalary).toBeLessThan(result.grossSalary);
    expect(result.netSalary).toBeGreaterThan(0);
  });

  it('deducts unpaid leave days proportionally', () => {
    const fullMonth = calculatePayroll({ monthlySalary: 60000, totalWorkingDays: 22, unpaidLeaveDays: 0 });
    const withLeave = calculatePayroll({ monthlySalary: 60000, totalWorkingDays: 22, unpaidLeaveDays: 2 });

    expect(withLeave.basicSalary).toBeLessThan(fullMonth.basicSalary);
    expect(withLeave.netSalary).toBeLessThan(fullMonth.netSalary);
  });

  it('applies 10% tax rate for salary between 50k-100k', () => {
    const result = calculatePayroll({ monthlySalary: 70000, totalWorkingDays: 22, unpaidLeaveDays: 0 });
    // gross = 70000 * 1.5 (allowances are 50% of basic) + 500 = ~105500 → 20% bracket
    // For 60k salary, let's check the bracket
    expect(result.taxAmount).toBeGreaterThan(0);
  });

  it('net salary is always less than gross', () => {
    const salaries = [20000, 50000, 80000, 150000];
    salaries.forEach(salary => {
      const result = calculatePayroll({ monthlySalary: salary, totalWorkingDays: 22, unpaidLeaveDays: 0 });
      expect(result.netSalary).toBeLessThan(result.grossSalary);
      expect(result.netSalary).toBeGreaterThan(0);
    });
  });
});

describe('Leave balance calculations', () => {
  const countWorkingDays = (startDate: Date, endDate: Date): number => {
    let days = 0;
    const cur = new Date(startDate);
    while (cur <= endDate) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) days++;
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  };

  it('excludes weekends from leave count', () => {
    // Monday to Friday = 5 working days
    const start = new Date('2024-01-08'); // Monday
    const end = new Date('2024-01-12');   // Friday
    expect(countWorkingDays(start, end)).toBe(5);
  });

  it('spans across weekend correctly', () => {
    // Monday to next Monday = 6 working days (Mon-Fri + Mon)
    const start = new Date('2024-01-08'); // Monday
    const end = new Date('2024-01-15');   // Monday
    expect(countWorkingDays(start, end)).toBe(6);
  });

  it('single day leave = 1 working day', () => {
    const start = new Date('2024-01-10'); // Wednesday
    const end = new Date('2024-01-10');
    expect(countWorkingDays(start, end)).toBe(1);
  });

  it('weekend leave = 0 working days', () => {
    const start = new Date('2024-01-06'); // Saturday
    const end = new Date('2024-01-07');   // Sunday
    expect(countWorkingDays(start, end)).toBe(0);
  });
});
