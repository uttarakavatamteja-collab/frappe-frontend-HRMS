'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { backendApi } from '@/services/backendApi';
import { Button } from '@/components/ui/button';
import { Plus, Edit, Trash2 } from 'lucide-react';

interface Permission {
  id: string;
  userId: string;
  employeeId: string;
  permissionType: 'VIEW' | 'EDIT' | 'MANAGE';
  canViewSalary: boolean;
  canApproveLeave: boolean;
  canMarkAttendance: boolean;
  canManage: boolean;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    jobTitle: string;
  };
}

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
}

export default function PermissionsPage() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    userId: '',
    employeeId: '',
    permissionType: 'view' as 'view' | 'manage' | 'limited',
    canViewSalary: false,
    canApproveLeave: false,
    canMarkAttendance: true,
    canManage: false,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [permissionsRes, usersRes, employeesRes] = await Promise.all([
        backendApi.get('/users/permissions'),
        backendApi.get('/users'),
        backendApi.get('/employees'),
      ]);

      setPermissions(permissionsRes.data.permissions || []);
      setUsers(usersRes.data.users || []);
      setEmployees(employeesRes.data.employees || []);
      setMessage('');
    } catch (error: any) {
      console.error('Failed to load permissions data:', error);
      setMessage('Failed to load permissions data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPermission) {
        await backendApi.put(`/users/permissions/${editingPermission.id}`, formData);
        setMessage('Permission updated successfully');
      } else {
        await backendApi.post('/users/permissions', formData);
        setMessage('Permission created successfully');
      }
      setShowModal(false);
      setEditingPermission(null);
      resetForm();
      setTimeout(() => loadData(), 500);
    } catch (error: any) {
      console.error('Failed to save permission:', error);
      setMessage('Failed to save permission');
    }
  };

  const handleEdit = (permission: Permission) => {
    setEditingPermission(permission);
    setFormData({
      userId: permission.userId,
      employeeId: permission.employeeId,
      permissionType: permission.permissionType.toLowerCase() as 'view' | 'manage' | 'limited',
      canViewSalary: permission.canViewSalary,
      canApproveLeave: permission.canApproveLeave,
      canMarkAttendance: permission.canMarkAttendance,
      canManage: permission.canManage,
    });
    setShowModal(true);
  };

  const handleDelete = async (permissionId: string) => {
    if (!window.confirm('Are you sure you want to delete this permission?')) return;

    try {
      await backendApi.delete(`/users/permissions/${permissionId}`);
      setMessage('Permission deleted successfully');
      setTimeout(() => loadData(), 500);
    } catch (error: any) {
      console.error('Failed to delete permission:', error);
      setMessage('Failed to delete permission');
    }
  };

  const resetForm = () => {
    setFormData({
      userId: '',
      employeeId: '',
      permissionType: 'view',
      canViewSalary: false,
      canApproveLeave: false,
      canMarkAttendance: true,
      canManage: false,
    });
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Permissions</h1>
          <p className="text-gray-600">Manage user access to employee data and actions</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Permission
        </Button>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.includes('Failed') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
          {message}
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {permissions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No permissions found</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-700">Employee</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-700">Permission Type</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-700">Capabilities</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {permissions.map((permission) => (
                <tr key={permission.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-gray-900">
                        {permission.employee?.firstName} {permission.employee?.lastName}
                      </p>
                      <p className="text-sm text-gray-500">{permission.employee?.email}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                      permission.permissionType === 'MANAGE' ? 'bg-green-100 text-green-800' :
                      permission.permissionType === 'EDIT' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {permission.permissionType}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {permission.canViewSalary && <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">Salary</span>}
                      {permission.canApproveLeave && <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">Leave</span>}
                      {permission.canMarkAttendance && <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Attendance</span>}
                      {permission.canManage && <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Manage</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => handleEdit(permission)}
                        className="text-indigo-600 hover:text-indigo-700 p-1"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(permission.id)}
                        className="text-red-600 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-bold mb-4">
              {editingPermission ? 'Edit Permission' : 'Add Permission'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">User</label>
                <select
                  value={formData.userId}
                  onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select a user</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.firstName} {u.lastName} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select an employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Permission Type</label>
                <select
                  value={formData.permissionType}
                  onChange={(e) => setFormData({ ...formData, permissionType: e.target.value as 'view' | 'manage' | 'limited' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="view">View</option>
                  <option value="limited">Limited</option>
                  <option value="manage">Manage</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Capabilities</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.canViewSalary}
                      onChange={(e) => setFormData({ ...formData, canViewSalary: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">Can view salary information</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.canApproveLeave}
                      onChange={(e) => setFormData({ ...formData, canApproveLeave: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">Can approve leave requests</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.canMarkAttendance}
                      onChange={(e) => setFormData({ ...formData, canMarkAttendance: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">Can mark attendance</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.canManage}
                      onChange={(e) => setFormData({ ...formData, canManage: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700">Can manage employee data</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingPermission(null);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  {editingPermission ? 'Update' : 'Create'} Permission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface Permission {
  id: string;
  userId: string;
  employeeId: string;
  permissionType: 'VIEW' | 'EDIT' | 'MANAGE';
  canViewSalary: boolean;
  canApproveLeave: boolean;
  canMarkAttendance: boolean;
  canManage: boolean;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    jobTitle: string;
  };
}

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
}

export default function PermissionsPage() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [formData, setFormData] = useState({
    userId: '',
    employeeId: '',
    permissionType: 'view' as 'view' | 'manage' | 'limited',
    canViewSalary: false,
    canApproveLeave: false,
    canMarkAttendance: true,
    canManage: false,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [permissionsRes, usersRes, employeesRes] = await Promise.all([
        backendApi.get('/users/permissions'),
        backendApi.get('/users'), // Assuming there's a users endpoint
        backendApi.get('/employees'),
      ]);

      setPermissions(permissionsRes.data.permissions);
      setUsers(usersRes.data.users || []);
      setEmployees(employeesRes.data.employees || []);
    } catch (error) {
      toast.error('Failed to load permissions data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPermission) {
        await backendApi.put(`/users/permissions/${editingPermission.id}`, formData);
        toast.success('Permission updated successfully');
      } else {
        await backendApi.post('/users/permissions', formData);
        toast.success('Permission created successfully');
      }
      setShowModal(false);
      setEditingPermission(null);
      resetForm();
      loadData();
    } catch (error) {
      toast.error('Failed to save permission');
    }
  };

  const handleEdit = (permission: Permission) => {
    setEditingPermission(permission);
    setFormData({
      userId: permission.userId,
      employeeId: permission.employeeId,
      permissionType: permission.permissionType.toLowerCase() as 'view' | 'manage' | 'limited',
      canViewSalary: permission.canViewSalary,
      canApproveLeave: permission.canApproveLeave,
      canMarkAttendance: permission.canMarkAttendance,
      canManage: permission.canManage,
    });
    setShowModal(true);
  };

  const handleDelete = async (permissionId: string) => {
    if (!confirm('Are you sure you want to delete this permission?')) return;

    try {
      await backendApi.delete(`/users/permissions/${permissionId}`);
      toast.success('Permission deleted successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to delete permission');
    }
  };

  const resetForm = () => {
    setFormData({
      userId: '',
      employeeId: '',
      permissionType: 'view',
      canViewSalary: false,
      canApproveLeave: false,
      canMarkAttendance: true,
      canManage: false,
    });
  };

  const columns = [
    {
      key: 'employee',
      header: 'Employee',
      render: (permission: Permission) => (
        <div>
          <div className="font-medium">
            {permission.employee.firstName} {permission.employee.lastName}
          </div>
          <div className="text-sm text-gray-500">{permission.employee.email}</div>
        </div>
      ),
    },
    {
      key: 'permissionType',
      header: 'Permission Type',
      render: (permission: Permission) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          permission.permissionType === 'MANAGE' ? 'bg-green-100 text-green-800' :
          permission.permissionType === 'EDIT' ? 'bg-blue-100 text-blue-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {permission.permissionType}
        </span>
      ),
    },
    {
      key: 'capabilities',
      header: 'Capabilities',
      render: (permission: Permission) => (
        <div className="flex flex-wrap gap-1">
          {permission.canViewSalary && <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">Salary</span>}
          {permission.canApproveLeave && <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">Leave</span>}
          {permission.canMarkAttendance && <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Attendance</span>}
          {permission.canManage && <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Manage</span>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (permission: Permission) => (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleEdit(permission)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDelete(permission.id)}
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Permissions</h1>
          <p className="text-gray-600">Manage user access to employee data and actions</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Permission
        </Button>
      </div>

      <DataTable
        data={permissions}
        columns={columns}
        emptyMessage="No permissions found"
      />

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingPermission(null);
          resetForm();
        }}
        title={editingPermission ? 'Edit Permission' : 'Add Permission'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="userId">User</Label>
            <Select
              value={formData.userId}
              onValueChange={(value) => setFormData({ ...formData, userId: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a user" />
              </SelectTrigger>
              <SelectContent>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.firstName} {user.lastName} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="employeeId">Employee</Label>
            <Select
              value={formData.employeeId}
              onValueChange={(value) => setFormData({ ...formData, employeeId: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select an employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map((employee) => (
                  <SelectItem key={employee.id} value={employee.id}>
                    {employee.firstName} {employee.lastName} ({employee.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="permissionType">Permission Type</Label>
            <Select
              value={formData.permissionType}
              onValueChange={(value: 'view' | 'manage' | 'limited') => setFormData({ ...formData, permissionType: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="view">View</SelectItem>
                <SelectItem value="limited">Limited</SelectItem>
                <SelectItem value="manage">Manage</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Capabilities</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canViewSalary"
                  checked={formData.canViewSalary}
                  onCheckedChange={(checked) => setFormData({ ...formData, canViewSalary: !!checked })}
                />
                <Label htmlFor="canViewSalary">Can view salary information</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canApproveLeave"
                  checked={formData.canApproveLeave}
                  onCheckedChange={(checked) => setFormData({ ...formData, canApproveLeave: !!checked })}
                />
                <Label htmlFor="canApproveLeave">Can approve leave requests</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canMarkAttendance"
                  checked={formData.canMarkAttendance}
                  onCheckedChange={(checked) => setFormData({ ...formData, canMarkAttendance: !!checked })}
                />
                <Label htmlFor="canMarkAttendance">Can mark attendance</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="canManage"
                  checked={formData.canManage}
                  onCheckedChange={(checked) => setFormData({ ...formData, canManage: !!checked })}
                />
                <Label htmlFor="canManage">Can manage employee data</Label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowModal(false);
                setEditingPermission(null);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editingPermission ? 'Update' : 'Create'} Permission
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}