import { Router } from 'express';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware';
import { AppError } from '../../shared/utils/AppError';
import { permissionService } from './permission.service';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get all permissions for the current user
router.get('/permissions', async (req, res) => {
  const userId = req.user!.id;
  const tenantId = req.user!.tenantId;

  const permissions = await permissionService.getUserPermissions(userId, tenantId);
  res.json({ permissions });
});

// Get employees accessible to the current user
router.get('/accessible-employees', async (req, res) => {
  const userId = req.user!.id;
  const tenantId = req.user!.tenantId;

  const employees = await permissionService.getAccessibleEmployees(userId, tenantId);
  res.json({ employees });
});

// Assign permission to a user for an employee (admin only)
router.post(
  '/permissions',
  authorize(['admin']),
  async (req, res) => {
    const { userId, employeeId, permissionType, canViewSalary, canApproveLeave, canMarkAttendance, canManage } = req.body;

    // Basic validation
    if (!userId || !employeeId || !permissionType) {
      throw new AppError('userId, employeeId, and permissionType are required', 400);
    }

    if (!['view', 'manage', 'limited'].includes(permissionType)) {
      throw new AppError('Invalid permission type', 400);
    }

    const permission = await permissionService.assignPermission(
      userId,
      employeeId,
      permissionType,
      req.user!.tenantId,
      {
        canViewSalary,
        canApproveLeave,
        canMarkAttendance,
        canManage,
      }
    );

    res.status(201).json({ permission });
  }
);

// Update permission for a user-employee pair (admin only)
router.put(
  '/permissions/:permissionId',
  authorize(['admin']),
  async (req, res) => {
    const { permissionId } = req.params;
    const updates = req.body;

    // Basic validation
    if (!permissionId) {
      throw new AppError('Permission ID is required', 400);
    }

    if (updates.permissionType && !['view', 'manage', 'limited'].includes(updates.permissionType)) {
      throw new AppError('Invalid permission type', 400);
    }

    const permission = await permissionService.updatePermission(permissionId, updates, req.user!.tenantId);
    res.json({ permission });
  }
);

// Remove permission (admin only)
router.delete(
  '/permissions/:permissionId',
  authorize(['admin']),
  async (req, res) => {
    const { permissionId } = req.params;

    if (!permissionId) {
      throw new AppError('Permission ID is required', 400);
    }

    await permissionService.removePermission(permissionId, req.user!.tenantId);
    res.status(204).send();
  }
);

// Check if user has permission for a specific employee
router.get(
  '/permissions/check/:employeeId',
  async (req, res) => {
    const { employeeId } = req.params;

    if (!employeeId) {
      throw new AppError('Employee ID is required', 400);
    }

    const hasPermission = await permissionService.hasPermission(req.user!.id, employeeId, req.user!.tenantId);
    const permissionDetails = await permissionService.getPermissionDetails(req.user!.id, employeeId, req.user!.tenantId);

    res.json({
      hasPermission,
      permission: permissionDetails,
    });
  }
);

export default router;