// Synapse Auth & Session Store
// Provides authentication state, persona switching, and seamless bridge to Supabase Auth
import { useState, useEffect } from 'react';
import { chatStore } from './chatStore';
import { supabase } from './supabaseClient';

const AUTH_STORAGE_KEY = 'synapse_auth_session_v1';

// Seeded Dev Personas matching Supabase DB
export const DEFAULT_PERSONAS = [
  {
    id: 'h-sachin',
    dbId: 'c1111111-1111-1111-1111-111111111111',
    email: 'sachin@synapse.ai',
    name: 'Sachin Varma',
    role: 'Staff Eng · Systems',
    avatar: 'SV',
    defaultSquadRole: 'owner',
    tagline: 'Squad Owner · Danger Zone Access'
  },
  {
    id: 'h-aman',
    dbId: 'c2222222-2222-2222-2222-222222222222',
    email: 'aman@synapse.ai',
    name: 'Aman Sharma',
    role: 'Staff Systems Eng',
    avatar: 'AS',
    defaultSquadRole: 'admin',
    tagline: 'Squad Admin · AI Pool & Approvals'
  },
  {
    id: 'h-rahul',
    dbId: 'c3333333-3333-3333-3333-333333333333',
    email: 'rahul@synapse.ai',
    name: 'Rahul Sharma',
    role: 'Staff AI Researcher',
    avatar: 'RS',
    defaultSquadRole: 'member',
    tagline: 'Squad Member · Standard Contributor'
  },
  {
    id: 'h-priya',
    dbId: 'c4444444-4444-4444-4444-444444444444',
    email: 'priya@synapse.ai',
    name: 'Priya Shah',
    role: 'Staff Product Manager',
    avatar: 'PS',
    defaultSquadRole: 'member',
    tagline: 'Product Lead · Roadmap & GTM'
  },
  {
    id: 'h-neha',
    dbId: 'c5555555-5555-5555-5555-555555555555',
    email: 'neha@synapse.ai',
    name: 'Neha Kapoor',
    role: 'Staff Systems Architect',
    avatar: 'NK',
    defaultSquadRole: 'member',
    tagline: 'Systems Architect · Edge Telemetry'
  }
];

function loadInitialAuth() {
  if (typeof window === 'undefined') return { user: null, isAuthenticated: false };
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.user && parsed.isAuthenticated) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Could not load auth from localStorage:', e);
  }
  return { user: null, isAuthenticated: false };
}

let authState = loadInitialAuth();
let authListeners = new Set();

function emitAuthChange() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState));
    } catch (e) {
      console.warn('Could not persist auth to localStorage:', e);
    }
  }
  for (const listener of authListeners) {
    listener();
  }
}

export const authStore = {
  getCurrentUser() {
    return authState.user;
  },

  isAuthenticated() {
    return Boolean(authState.isAuthenticated && authState.user);
  },

  // Log in with credentials or persona
  login(email, password) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    
    // Check if matching any default persona
    const foundPersona = DEFAULT_PERSONAS.find(
      (p) => p.email.toLowerCase() === normalizedEmail
    );

    let loggedInUser;
    if (foundPersona) {
      loggedInUser = { ...foundPersona };
    } else {
      // General user login
      const name = email.split('@')[0];
      const initials = name.slice(0, 2).toUpperCase();
      loggedInUser = {
        id: `h-${Date.now()}`,
        dbId: null,
        email: normalizedEmail,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        role: 'Software Engineer',
        avatar: initials,
        defaultSquadRole: 'member',
        tagline: 'Squad Contributor'
      };
    }

    authState = {
      user: loggedInUser,
      isAuthenticated: true
    };
    emitAuthChange();

    // Sync active user in chat store
    if (chatStore.setActiveUser) {
      chatStore.setActiveUser(loggedInUser.id, loggedInUser);
    }

    return { success: true, user: loggedInUser };
  },

  // Register a new user
  register({ email, password, name, roleTitle }) {
    const trimmedEmail = (email || '').trim().toLowerCase();
    const trimmedName = (name || '').trim() || trimmedEmail.split('@')[0];
    const words = trimmedName.split(' ');
    const initials = words.length > 1
      ? (words[0][0] + words[1][0]).toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();

    const newUser = {
      id: `h-user-${Date.now()}`,
      dbId: null,
      email: trimmedEmail,
      name: trimmedName,
      role: (roleTitle || '').trim() || 'Software Engineer',
      avatar: initials,
      defaultSquadRole: 'owner',
      isNewUser: true,
      tagline: (roleTitle || '').trim() || 'Software Engineer'
    };

    authState = {
      user: newUser,
      isAuthenticated: true
    };
    emitAuthChange();

    if (chatStore.setActiveUser) {
      chatStore.setActiveUser(newUser.id, newUser);
    }

    // Async sync to Supabase profiles
    try {
      supabase.from('profiles').upsert({
        email: trimmedEmail,
        full_name: trimmedName,
        role_title: newUser.role,
        avatar_initials: initials,
        is_online: true
      }).then(() => {}).catch(() => {});
    } catch {}

    return { success: true, user: newUser };
  },

  // Quick switch between personas (Owner, Admin, Member)
  switchPersona(personaIdOrObj) {
    const target = typeof personaIdOrObj === 'string'
      ? DEFAULT_PERSONAS.find((p) => p.id === personaIdOrObj || p.name.toLowerCase().includes(personaIdOrObj.toLowerCase()))
      : personaIdOrObj;

    if (!target) return;

    authState = {
      user: { ...target },
      isAuthenticated: true
    };
    emitAuthChange();

    if (chatStore.setActiveUser) {
      chatStore.setActiveUser(target.id, target);
    }
  },

  logout() {
    authState = {
      user: null,
      isAuthenticated: false
    };
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      } catch (e) {
        console.warn('Could not remove auth session:', e);
      }
    }
    emitAuthChange();
  },

  subscribe(listener) {
    authListeners.add(listener);
    return () => authListeners.delete(listener);
  }
};

// React hook for authStore
export function useAuthStore(selector = (s) => s) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = authStore.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  return selector(authStore);
}

