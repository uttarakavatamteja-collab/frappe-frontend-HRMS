/**
 * Frappe API Client
 * ─────────────────
 * Reusable Axios instance pre-configured for Frappe REST API.
 *
 * Features:
 *  • Automatic Authorization header on every request
 *  • Generic CRUD helper for any DocType
 *  • Connection test via `frappe.auth.get_logged_user`
 *  • Structured error handling with FrappeApiError
 */

import axios, {
  AxiosInstance,
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';

import {
  FRAPPE_BASE_URL,
  FRAPPE_AUTH_TOKEN,
  FRAPPE_API,
} from '@/config/frappe';

// ── Custom Error Class ──────────────────────────────────────────────────────

export class FrappeApiError extends Error {
  /** HTTP status code (e.g. 401, 404, 500) */
  public readonly status: number | undefined;
  /** Raw server-side exception message from Frappe */
  public readonly serverMessage: string | undefined;
  /** Full list of exception strings returned by Frappe */
  public readonly exceptions: string[];
  /** The original Axios error for advanced debugging */
  public readonly originalError: AxiosError;

  constructor(axiosError: AxiosError<any>) {
    const status = axiosError.response?.status;
    const data = axiosError.response?.data;

    // Frappe returns errors as `{ exc_type, exception, _server_messages }` or `{ message }`
    let serverMessage: string | undefined;
    let exceptions: string[] = [];

    if (data) {
      // _server_messages is a JSON-encoded array of JSON-encoded strings
      if (data._server_messages) {
        try {
          const messages: string[] = JSON.parse(data._server_messages);
          exceptions = messages.map((m) => {
            try {
              return JSON.parse(m).message ?? m;
            } catch {
              return m;
            }
          });
          serverMessage = exceptions.join(' | ');
        } catch {
          serverMessage = String(data._server_messages);
        }
      } else if (data.message) {
        serverMessage = data.message;
      } else if (data.exception) {
        serverMessage = data.exception;
      }
    }

    const displayMessage =
      serverMessage ?? axiosError.message ?? 'Unknown Frappe API error';

    super(displayMessage);
    this.name = 'FrappeApiError';
    this.status = status;
    this.serverMessage = serverMessage;
    this.exceptions = exceptions;
    this.originalError = axiosError;

    // Maintain proper prototype chain
    Object.setPrototypeOf(this, FrappeApiError.prototype);
  }
}

// ── Axios Instance ──────────────────────────────────────────────────────────

const frappeClient: AxiosInstance = axios.create({
  baseURL: FRAPPE_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: true,
  timeout: 30_000, // 30 s
});

// Attach token to every request
frappeClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (FRAPPE_AUTH_TOKEN && config.headers) {
      config.headers.Authorization = FRAPPE_AUTH_TOKEN;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Transform Axios errors → FrappeApiError
frappeClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<any>) => {
    // Network / timeout errors
    if (!error.response) {
      console.error('[frappe-api] Network error:', error.message);
    }
    return Promise.reject(new FrappeApiError(error));
  },
);

export default frappeClient;

// ── Connection Test ─────────────────────────────────────────────────────────

/**
 * Test the connection & authentication against the Frappe instance.
 * Calls `frappe.auth.get_logged_user` which returns the logged-in user's email.
 *
 * @returns The email/username of the authenticated user.
 * @throws {FrappeApiError} if the request fails.
 */
export async function testConnection(): Promise<string> {
  const { data } = await frappeClient.get(
    `${FRAPPE_API.METHOD}/frappe.auth.get_logged_user`,
  );
  return data.message; // e.g. "administrator" or "user@example.com"
}

// ── Generic DocType CRUD Helper ─────────────────────────────────────────────

export interface FrappeListParams {
  /** Frappe filter array, e.g. [["status","=","Active"]] */
  filters?: any[];
  /** Fields to return, e.g. ["name","employee_name","department"] */
  fields?: string[];
  /** Sort field */
  order_by?: string;
  /** Number of records to return (default 20) */
  limit_page_length?: number;
  /** Starting offset */
  limit_start?: number;
  /** Additional params forwarded as-is */
  [key: string]: any;
}

export interface FrappeDocResponse<T = any> {
  data: T;
}

/**
 * Fetch a paginated list of documents for a given DocType.
 *
 * @example
 *   const employees = await getDocList('Employee', {
 *     fields: ['name', 'employee_name', 'department'],
 *     filters: [['status', '=', 'Active']],
 *     limit_page_length: 50,
 *   });
 */
export async function getDocList<T = any>(
  doctype: string,
  params: FrappeListParams = {},
): Promise<T[]> {
  const formattedParams: Record<string, any> = { ...params };
  if (Array.isArray(params.filters)) {
    formattedParams.filters = JSON.stringify(params.filters);
  }
  if (Array.isArray(params.fields)) {
    formattedParams.fields = JSON.stringify(params.fields);
  }
  
  const { data } = await frappeClient.get(
    `${FRAPPE_API.RESOURCE}/${encodeURIComponent(doctype)}`,
    { params: formattedParams },
  );
  return data.data as T[];
}

/**
 * Fetch a single document by DocType and name (ID).
 *
 * @example
 *   const emp = await getDoc('Employee', 'HR-EMP-00001');
 */
export async function getDoc<T = any>(
  doctype: string,
  name: string,
): Promise<T> {
  const { data } = await frappeClient.get(
    `${FRAPPE_API.RESOURCE}/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`,
  );
  return data.data as T;
}

/**
 * Create a new document for a given DocType.
 *
 * @example
 *   const newEmp = await createDoc('Employee', {
 *     employee_name: 'Jane Doe',
 *     company: 'My Company',
 *     date_of_birth: '1990-01-15',
 *     date_of_joining: '2024-01-01',
 *     gender: 'Female',
 *   });
 */
export async function createDoc<T = any>(
  doctype: string,
  doc: Record<string, any>,
): Promise<T> {
  const { data } = await frappeClient.post(
    `${FRAPPE_API.RESOURCE}/${encodeURIComponent(doctype)}`,
    doc,
  );
  return data.data as T;
}

/**
 * Update an existing document.
 *
 * @example
 *   await updateDoc('Employee', 'HR-EMP-00001', { department: 'Engineering' });
 */
export async function updateDoc<T = any>(
  doctype: string,
  name: string,
  updates: Record<string, any>,
): Promise<T> {
  const { data } = await frappeClient.put(
    `${FRAPPE_API.RESOURCE}/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`,
    updates,
  );
  return data.data as T;
}

/**
 * Delete a document by DocType and name.
 *
 * @example
 *   await deleteDoc('Employee', 'HR-EMP-00001');
 */
export async function deleteDoc(
  doctype: string,
  name: string,
): Promise<{ message: string }> {
  const { data } = await frappeClient.delete(
    `${FRAPPE_API.RESOURCE}/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`,
  );
  return data;
}

/**
 * Call a whitelisted server-side method (RPC).
 *
 * @example
 *   const result = await callMethod('hrms.api.get_employee_leave_balance', {
 *     employee: 'HR-EMP-00001',
 *   });
 */
export async function callMethod<T = any>(
  method: string,
  args: Record<string, any> = {},
): Promise<T> {
  const { data } = await frappeClient.post(
    `${FRAPPE_API.METHOD}/${method}`,
    args,
  );
  return data.message as T;
}

// ── Export the Axios instance as 'api' for compatibility ───────────────────

export const api = frappeClient;
