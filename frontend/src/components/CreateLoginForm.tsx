/**
 * Create Login Form Component
 * ───────────────────────────
 * Modal form for creating new employee login accounts in Frappe HRMS.
 * Pre-fills employee data and handles user creation with employee linking.
 */

'use client';

import React, { useState } from 'react';
import { createUser, updateEmployeeUserLink, generateUsername, validateCreateUserPayload } from '@/services/userService';
import type { CreateLoginFormProps, Employee, CreateUserPayload } from '@/types/user';
import { toaster } from '@/components/ui/toaster';

// ──────────────────────────────────────────────
// COMPONENT
// ──────────────────────────────────────────────

export const CreateLoginForm: React.FC<CreateLoginFormProps> = ({
  employee,
  onSuccess,
  onCancel,
}) => {
  // ──────────────────────────────────────────────
  // STATE
  // ──────────────────────────────────────────────

  const [formData, setFormData] = useState<CreateUserPayload>({
    email: employee.company_email || employee.personal_email || '',
    first_name: employee.first_name || '',
    last_name: employee.last_name || '',
    username: generateUsername(employee),
    role_profile_name: 'Employee', // Default role
    send_welcome_email: 1, // Default to send email
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ──────────────────────────────────────────────
  // EVENT HANDLERS
  // ──────────────────────────────────────────────

  const handleInputChange = (field: keyof CreateUserPayload, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    try {
      validateCreateUserPayload(formData);
    } catch (err) {
      if (err instanceof Error) {
        // Map validation errors to specific fields
        if (err.message.includes('email')) {
          newErrors.email = err.message;
        } else if (err.message.includes('First name')) {
          newErrors.first_name = err.message;
        } else if (err.message.includes('Last name')) {
          newErrors.last_name = err.message;
        } else if (err.message.includes('Username')) {
          newErrors.username = err.message;
        }
      }
    }

    // Additional client-side validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!formData.email.includes('@')) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create the user
      const newUser = await createUser(formData);

      // Step 2: Link the user to the employee
      await updateEmployeeUserLink(employee.name, newUser.name);

      // Success
      toaster.success(
        'Success',
        `Login account created for ${employee.employee_name}. ${
          formData.send_welcome_email ? 'Welcome email sent.' : ''
        }`
      );

      onSuccess();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create login account';

      // Handle specific Frappe errors
      if (errorMessage.includes('Duplicate Entry') || errorMessage.includes('already exists')) {
        if (errorMessage.includes('email')) {
          setErrors({ email: 'This email is already registered' });
        } else if (errorMessage.includes('username')) {
          setErrors({ username: 'This username is already taken' });
        } else {
          toaster.error('Error', 'A user with this email or username already exists');
        }
      } else {
        toaster.error('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  // ──────────────────────────────────────────────
  // RENDER
  // ──────────────────────────────────────────────

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Employee Info Header */}
      <div className="bg-gray-50 p-3 rounded-lg">
        <h4 className="font-medium text-gray-900">Creating login for:</h4>
        <p className="text-sm text-gray-600">
          {employee.employee_name} (ID: {employee.name})
        </p>
      </div>

      {/* Email Field */}
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
          Email Address *
        </label>
        <input
          type="email"
          id="email"
          value={formData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.email ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="employee@company.com"
          required
        />
        {errors.email && (
          <p className="mt-1 text-sm text-red-600">{errors.email}</p>
        )}
      </div>

      {/* Username Field */}
      <div>
        <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
          Username *
        </label>
        <input
          type="text"
          id="username"
          value={formData.username}
          onChange={(e) => handleInputChange('username', e.target.value)}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.username ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="john.doe"
          required
        />
        {errors.username && (
          <p className="mt-1 text-sm text-red-600">{errors.username}</p>
        )}
        <p className="mt-1 text-xs text-gray-500">
          Suggested: {generateUsername(employee)}
        </p>
      </div>

      {/* First Name Field */}
      <div>
        <label htmlFor="first_name" className="block text-sm font-medium text-gray-700 mb-1">
          First Name *
        </label>
        <input
          type="text"
          id="first_name"
          value={formData.first_name}
          onChange={(e) => handleInputChange('first_name', e.target.value)}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.first_name ? 'border-red-500' : 'border-gray-300'
          }`}
          required
        />
        {errors.first_name && (
          <p className="mt-1 text-sm text-red-600">{errors.first_name}</p>
        )}
      </div>

      {/* Last Name Field */}
      <div>
        <label htmlFor="last_name" className="block text-sm font-medium text-gray-700 mb-1">
          Last Name *
        </label>
        <input
          type="text"
          id="last_name"
          value={formData.last_name}
          onChange={(e) => handleInputChange('last_name', e.target.value)}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.last_name ? 'border-red-500' : 'border-gray-300'
          }`}
          required
        />
        {errors.last_name && (
          <p className="mt-1 text-sm text-red-600">{errors.last_name}</p>
        )}
      </div>

      {/* Role Profile */}
      <div>
        <label htmlFor="role_profile_name" className="block text-sm font-medium text-gray-700 mb-1">
          Role Profile
        </label>
        <select
          id="role_profile_name"
          value={formData.role_profile_name}
          onChange={(e) => handleInputChange('role_profile_name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="Employee">Employee</option>
          <option value="HR User">HR User</option>
        </select>
        <p className="mt-1 text-xs text-gray-500">
          Determines the user's permissions in the system
        </p>
      </div>

      {/* Send Email Checkbox */}
      <div className="flex items-center">
        <input
          type="checkbox"
          id="send_welcome_email"
          checked={formData.send_welcome_email === 1}
          onChange={(e) => handleInputChange('send_welcome_email', e.target.checked ? 1 : 0)}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
        <label htmlFor="send_welcome_email" className="ml-2 block text-sm text-gray-700">
          Send welcome email with login credentials
        </label>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Creating...' : 'Create Login'}
        </button>
      </div>
    </form>
  );
};

export default CreateLoginForm;
