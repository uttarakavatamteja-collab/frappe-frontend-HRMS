'use client';
import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import frappeClient, { testConnection } from '@/services/api';
import { FRAPPE_BASE_URL, FRAPPE_API } from '@/config/frappe';

// ── Types ───────────────────────────────────────────────────────────────────

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'SUPER_ADMIN' | 'COMPANY_ADMIN' | 'HR_MANAGER' | 'EMPLOYEE';
  avatarUrl?: string;
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  subscriptionPlan: string;
  subscriptionStatus: string;
}

interface AuthState {
  user: User | null;
  tenant: Tenant | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// ── Frappe Role → App Role Mapping ──────────────────────────────────────────

function mapFrappeRole(roles: string[]): User['role'] {
  if (roles.includes('Administrator') || roles.includes('System Manager')) return 'SUPER_ADMIN';
  if (roles.includes('HR Manager')) return 'HR_MANAGER';
  if (roles.includes('HR User')) return 'COMPANY_ADMIN';
  return 'EMPLOYEE';
}

// ── Auth Provider ───────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Fetch logged-in user info from Frappe
  const fetchCurrentUser = useCallback(async (): Promise<boolean> => {
    try {
      // 1. Get logged-in user email
      const loggedUser = await testConnection();

      if (!loggedUser || loggedUser === 'Guest') {
        return false;
      }

      // 2. Get user details (full name, roles)
      const { data: userDoc } = await frappeClient.get(
        `${FRAPPE_API.RESOURCE}/User/${encodeURIComponent(loggedUser)}`,
        { params: { fields: '["name","first_name","last_name","email","user_image","roles"]' } }
      );
      const u = userDoc.data;
      const roles: string[] = (u.roles || []).map((r: any) => r.role);

      // 3. Get company (tenant) info
      let tenantInfo: Tenant = {
        id: 'frappe',
        name: 'I Canan Technology',
        slug: 'i-canan',
        subscriptionPlan: 'ENTERPRISE',
        subscriptionStatus: 'ACTIVE',
      };

      try {
        const { data: companyRes } = await frappeClient.get(
          `${FRAPPE_API.RESOURCE}/Company`,
          { params: { fields: '["name","company_name","company_logo"]', limit_page_length: 1 } }
        );
        if (companyRes.data?.length > 0) {
          const comp = companyRes.data[0];
          tenantInfo = {
            id: comp.name,
            name: comp.company_name || comp.name,
            slug: comp.name.toLowerCase().replace(/\s+/g, '-'),
            logoUrl: comp.company_logo ? `${FRAPPE_BASE_URL}${comp.company_logo}` : undefined,
            subscriptionPlan: 'ENTERPRISE',
            subscriptionStatus: 'ACTIVE',
          };
        }
      } catch {
        // Use default tenant if company fetch fails
      }

      const mappedUser: User = {
        id: u.name,
        email: u.email || u.name,
        firstName: u.first_name || loggedUser.split('@')[0],
        lastName: u.last_name || '',
        role: mapFrappeRole(roles),
        avatarUrl: u.user_image ? `${FRAPPE_BASE_URL}${u.user_image}` : undefined,
      };

      setUser(mappedUser);
      setTenant(tenantInfo);
      return true;
    } catch {
      return false;
    }
  }, []);

  // On mount — check if already authenticated (via token or session cookie)
  useEffect(() => {
    fetchCurrentUser().finally(() => setIsLoading(false));
  }, [fetchCurrentUser]);

  // Login via Frappe session auth
  const login = async (email: string, password: string) => {
    const loginRes = await frappeClient.post(
      `${FRAPPE_API.METHOD}/login`,
      { usr: email, pwd: password }
    );

    if (loginRes.data?.message === 'Logged In' || loginRes.data?.home_page) {
      const success = await fetchCurrentUser();
      if (!success) throw new Error('Login succeeded but failed to fetch user info');
    } else {
      throw new Error(loginRes.data?.message || 'Login failed');
    }
  };

  // Logout from Frappe session
  const logout = async () => {
    try {
      await frappeClient.post(`${FRAPPE_API.METHOD}/logout`);
    } catch {
      // Ignore logout errors
    }
    setUser(null);
    setTenant(null);
    router.push('/auth/login');
  };

  return (
    <AuthContext.Provider value={{
      user, tenant, isLoading,
      isAuthenticated: !!user,
      login, logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hooks ───────────────────────────────────────────────────────────────────

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function useRequireAuth(requiredRoles?: string[]) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/auth/login');
    }
    if (!isLoading && isAuthenticated && requiredRoles && !requiredRoles.includes(user!.role)) {
      router.push('/dashboard');
    }
  }, [isLoading, isAuthenticated, user, router]);

  return { user, isLoading };
}
