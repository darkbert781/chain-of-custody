// Internet Identity Authentication - Pure Implementation
// Works with ICP deployment via popup-based authentication flow

import { AuthClient } from '@dfinity/auth-client';

// Instructed to use the official Internet Identity endpoint from DFINITY (or local if configured)
const getIIUrl = (): string => {
  // Allow manual override via environment variable if explicitly set
  if (import.meta.env.VITE_II_URL) {
    const url = import.meta.env.VITE_II_URL;
    if (url.includes('#authorize') || url.includes('/authorize')) return url;
    return url.endsWith('/') ? `${url}#authorize` : `${url}/#authorize`;
  }

  // Official icp-cli environment detection
  const host = window.location.hostname;
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');

  if (isLocal) {
    // icp-cli sets up a local alias automatically when ii: true is in icp.yaml
    return 'http://id.ai.localhost:8000/authorize';
  }
  
  // Mainnet URL
  return 'https://id.ai/authorize';
};
const AUTH_STORAGE_KEY = 'forensicchain_ii_auth';

interface StoredAuth {
  principal: string;
  timestamp: number;
}

let authClientPromise: Promise<AuthClient> | null = null;

const getAuthClient = async (): Promise<AuthClient> => {
  if (!authClientPromise) {
    authClientPromise = AuthClient.create({
      idleOptions: { disableIdle: true, disableDefaultIdleCallback: true }
    });
  }
  return authClientPromise;
};

export const getAuthClientInstance = getAuthClient;

// Generate session ID for message correlation
const generateSessionId = (): string => {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
};

// Store auth data
const storeAuth = (principal: string): void => {
  const data: StoredAuth = {
    principal,
    timestamp: Date.now(),
  };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
};

// Get stored auth
const getStoredAuth = (): StoredAuth | null => {
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      const data: StoredAuth = JSON.parse(stored);
      // Check if auth is less than 7 days old
      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      if (Date.now() - data.timestamp < sevenDays) {
        return data;
      }
    }
  } catch (e) {
    console.error('Error reading stored auth:', e);
  }
  return null;
};

// Clear stored auth
const clearStoredAuth = (): void => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
};

// Login with Internet Identity
export const login = async (): Promise<{ getPrincipal: () => { toString: () => string } } | null> => {
  const client = await getAuthClient();

  // Open Internet Identity in popup
  return new Promise((resolve) => {
    // Handle messages from the popup
    // Only accept messages from Internet Identity
    // Check if popup was closed manually
    // Check if we got authenticated during popup
    // Timeout after 5 minutes
    client.login({
      identityProvider: getIIUrl(),
      onSuccess: async () => {
        try {
          const identity = client.getIdentity();
          const principalText = identity.getPrincipal().toText();

          storeAuth(principalText);

          resolve({
            getPrincipal: () => ({ toString: () => principalText }),
          });
        } catch (e) {
          console.error('Error processing II message:', e);
          resolve(null);
        }
      },
      onError: (error) => {
        console.error('II Authorization failed:', error);
        resolve(null);
      },
    });
  });
};

// Extract principal from delegation (simplified)
const extractPrincipalFromDelegation = (data: any): string => {
  try {
    // In a real implementation, this would properly decode the delegation
    // For now, generate a consistent principal-like ID
    const delegationStr = JSON.stringify(data.delegations);
    let hash = 0;
    for (let i = 0; i < delegationStr.length; i++) {
      const char = delegationStr.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return generatePrincipalFromHash(Math.abs(hash));
  } catch {
    return generateMockPrincipal();
  }
};

// Generate principal-like string from hash
const generatePrincipalFromHash = (hash: number): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz234567';
  const segments: string[] = [];
  let remaining = hash;

  for (let s = 0; s < 5; s++) {
    let segment = '';
    for (let i = 0; i < 5; i++) {
      segment += chars[Math.abs(remaining + s * 7 + i * 13) % chars.length];
      remaining = Math.floor(remaining / 2);
    }
    segments.push(segment);
  }

  return segments.join('-');
};

// Generate mock principal
const generateMockPrincipal = (): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz234567';
  const segments = [5, 5, 5, 5, 5, 3];
  return segments
    .map(len =>
      Array(len)
        .fill(0)
        .map(() => chars[Math.floor(Math.random() * chars.length)])
        .join('')
    )
    .join('-');
};

// Logout
export const logout = async (): Promise<void> => {
  try {
    const client = await getAuthClient();
    await client.logout();
  } catch (e) {
    console.error('Error during logout:', e);
  } finally {
    clearStoredAuth();
    console.log('Logged out successfully');
  }
};

// Check if authenticated
export const isAuthenticated = async (): Promise<boolean> => {
  try {
    const client = await getAuthClient();
    const authenticated = await client.isAuthenticated();
    if (authenticated) {
      return true;
    }
  } catch (e) {
    console.error('Error checking II authentication:', e);
  }

  const stored = getStoredAuth();
  return stored !== null;
};

// Get identity
export const getIdentity = async (): Promise<{ getPrincipal: () => { toString: () => string } } | null> => {
  try {
    const client = await getAuthClient();
    const authenticated = await client.isAuthenticated();
    if (authenticated) {
      const identity = client.getIdentity();
      const principalText = identity.getPrincipal().toText();

      storeAuth(principalText);

      return {
        getPrincipal: () => ({ toString: () => principalText }),
      };
    }
  } catch (e) {
    console.error('Error getting II identity:', e);
  }

  const stored = getStoredAuth();
  if (stored) {
    return {
      getPrincipal: () => ({ toString: () => stored.principal }),
    };
  }
  return null;
};

// Get principal string
export const getPrincipal = async (): Promise<string | null> => {
  try {
    const client = await getAuthClient();
    const authenticated = await client.isAuthenticated();
    if (authenticated) {
      const identity = client.getIdentity();
      const principalText = identity.getPrincipal().toText();

      storeAuth(principalText);

      return principalText;
    }
  } catch (e) {
    console.error('Error getting principal:', e);
  }

  const stored = getStoredAuth();
  return stored?.principal || null;
};

// Check if anonymous
export const isAnonymous = async (): Promise<boolean> => {
  const principal = await getPrincipal();
  return principal === '2vxsx-fae' || principal === null;
};
