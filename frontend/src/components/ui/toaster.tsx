/**
 * Simple Toaster Utility
 * ──────────────────────
 * Basic notification system for success/error messages.
 * Replace with a full toast library (like react-hot-toast) for production.
 */

export const toaster = {
  success: (title: string, message?: string) => {
    console.log(`✅ ${title}${message ? `: ${message}` : ''}`);
    // In a real app, you'd show a toast notification here
    // Example: toast.success(title, { description: message });
  },

  error: (title: string, message?: string) => {
    console.error(`❌ ${title}${message ? `: ${message}` : ''}`);
    // In a real app, you'd show a toast notification here
    // Example: toast.error(title, { description: message });
  },

  info: (title: string, message?: string) => {
    console.info(`ℹ️ ${title}${message ? `: ${message}` : ''}`);
    // In a real app, you'd show a toast notification here
    // Example: toast.info(title, { description: message });
  },
};

export function Toaster() {
  return null; // Replace with full Shadcn toaster if desired
}
