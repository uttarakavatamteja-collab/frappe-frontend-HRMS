import { prisma } from '../../shared/config/database';
import { AppError } from '../../shared/utils/AppError';

export const permissionService = {
  /**
   * Assign permission to a user to access/manage an employee
   */
  async assignPermission(
    userId: string,
    employeeId: string,
    permissionType: 'view' | 'manage' | 'limited',
    tenantId: string,
    data?: {
      canManage?: boolean;
      canViewSalary?: boolean;
      canApproveLeave?: boolean;
      canMarkAttendance?: boolean;
    }
  ) {
    // Verify user and employee exist in the same tenant
    const user = await prisma.user.findFirst({
      where: { id: userId, tenantId },
    });
    if (!user) throw new AppError('User not found', 404);

    const employee = await prisma.employee.findFirst({
      where: { id: employeeId, tenantId },
    });
    if (!employee) throw new AppError('Employee not found', 404);

    // Map permission type to enum
    const permissionTypeEnum = permissionType === 'view' ? 'VIEW' :
                              permissionType === 'manage' ? 'MANAGE' : 'EDIT';

    // Check if permission already exists
    const existing = await prisma.userPermission.findUnique({
      where: { userId_employeeId: { userId, employeeId } },
    });

    if (existing) {
      // Update existing permission
      return prisma.userPermission.update({
        where: { userId_employeeId: { userId, employeeId } },
        data: {
          permissionType: permissionTypeEnum,
          canManage: data?.canManage ?? existing.canManage,
          canViewSalary: data?.canViewSalary ?? existing.canViewSalary,
          canApproveLeave: data?.canApproveLeave ?? existing.canApproveLeave,
          canMarkAttendance: data?.canMarkAttendance ?? existing.canMarkAttendance,
        },
      });
    }

    // Create new permission
    return prisma.userPermission.create({
      data: {
        userId,
        employeeId,
        tenantId,
        permissionType: permissionTypeEnum,
        canManage: data?.canManage ?? false,
        canViewSalary: data?.canViewSalary ?? false,
        canApproveLeave: data?.canApproveLeave ?? false,
        canMarkAttendance: data?.canMarkAttendance ?? true,
      },
    });
  },

  /**
   * Get list of employees that a user has permission to access
   */
  async getAccessibleEmployees(userId: string, tenantId: string) {
    const permissions = await prisma.userPermission.findMany({
      where: {
        userId,
        tenantId,
      },
      include: {
        employee: {
          include: {
            department: true,
            manager: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
        },
      },
    });

    return permissions;
  },

  /**
   * Check if a user has permission to access a specific employee
   */
  async hasPermission(
    userId: string,
    employeeId: string,
    tenantId: string,
    requiredPermission?: string
  ): Promise<boolean> {
    const permission = await prisma.userPermission.findFirst({
      where: {
        userId,
        employeeId,
        tenantId,
      },
    });

    if (!permission) return false;

    // Check if user can mark attendance
    if (requiredPermission === 'canMarkAttendance') {
      return permission.canMarkAttendance;
    }

    // Check if user can manage employee
    if (requiredPermission === 'canManage') {
      return permission.canManage;
    }

    // Check if user can view salary
    if (requiredPermission === 'canViewSalary') {
      return permission.canViewSalary;
    }

    // Check if user can approve leave
    if (requiredPermission === 'canApproveLeave') {
      return permission.canApproveLeave;
    }

    return true;
  },

  /**
   * Remove user permission
   */
  async removePermission(userId: string, employeeId: string) {
    return prisma.userPermission.delete({
      where: { userId_employeeId: { userId, employeeId } },
    });
  },

  /**
   * Get all permissions for a user
   */
  async getUserPermissions(userId: string, tenantId: string) {
    return prisma.userPermission.findMany({
      where: { userId, tenantId },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            jobTitle: true,
            departmentId: true,
          },
        },
      },
    });
  },

  /**
   * Update permission for a user-employee pair
   */
  async updatePermission(permissionId: string, updates: any, tenantId: string) {
    const permission = await prisma.userPermission.findFirst({
      where: { id: permissionId, tenantId },
    });

    if (!permission) {
      throw new AppError('Permission not found', 404);
    }

    // Map permission type if provided
    if (updates.permissionType) {
      updates.permissionType = updates.permissionType === 'view' ? 'VIEW' :
                              updates.permissionType === 'manage' ? 'MANAGE' : 'EDIT';
    }

    return prisma.userPermission.update({
      where: { id: permissionId },
      data: updates,
    });
  },

  /**
   * Get detailed permission information for a user-employee pair
   */
  async getPermissionDetails(userId: string, employeeId: string, tenantId: string) {
    return prisma.userPermission.findFirst({
      where: {
        userId,
        employeeId,
        tenantId,
      },
    });
  },

  /**
   * Remove permission by ID
   */
  async removePermission(permissionId: string, tenantId: string) {
    const permission = await prisma.userPermission.findFirst({
      where: { id: permissionId, tenantId },
    });

    if (!permission) {
      throw new AppError('Permission not found', 404);
    }

    return prisma.userPermission.delete({
      where: { id: permissionId },
    });
  },
};
