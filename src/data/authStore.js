// Synapse Auth & Session Store
// Provides authentication state, Supabase profiles synchronization, and RBAC session persistence
import { useState, useEffect } from 'react';
import { chatStore } from './chatStore';
import { supabase } from './supabaseClient';

const AUTH_STORAGE_KEY = 'synapse_auth_session_v1';

// Seeded Dev Personas matching Supabase DB
export const DEFAULT_PERSONAS = [
  {
    id: 'c1111111-1111-1111-1111-111111111111',
    dbId: 'c1111111-1111-1111-1111-111111111111',
    email: 'sachin@synapse.ai',
    name: 'Sachin Varma',
    role: 'Staff Eng · Systems',
    avatar: 'SV',
    defaultSquadRole: 'owner',
    tagline: 'Squad Owner · Danger Zone Access'
  },
  {
    id: 'c2222222-2222-2222-2222-222222222222',
    dbId: 'c2222222-2222-2222-2222-222222222222',
    email: 'aman@synapse.ai',
    name: 'Aman Sharma',
    role: 'Staff Systems Eng',
    avatar: 'AS',
    defaultSquadRole: 'admin',
    tagline: 'Squad Admin · AI Pool & Approvals'
  },
  {
    id: 'c3333333-3333-3333-3333-333333333333',
    dbId: 'c3333333-3333-3333-3333-333333333333',
    email: 'rahul@synapse.ai',
    name: 'Rahul Sharma',
    role: 'Staff AI Researcher',
    avatar: 'RS',
    defaultSquadRole: 'member',
    tagline: 'Squad Member · Standard Contributor'
  },
  {
    id: 'c4444444-4444-4444-4444-444444444444',
    dbId: 'c4444444-4444-4444-4444-444444444444',
    email: 'priya@synapse.ai',
    name: 'Priya Shah',
    role: 'Staff Product Manager',
    avatar: 'PS',
    defaultSquadRole: 'member',
    tagline: 'Product Lead · Roadmap & GTM'
  },
  {
    id: 'c5555555-5555-5555-5555-555555555555',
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

// Synchronize initial active user with chatStore on startup
if (authState.user && authState.isAuthenticated) {
  if (chatStore.setActiveUser) {
    chatStore.setActiveUser(authState.user.id, authState.user);
  }
  if (chatStore.loadSquadsFromSupabase) {
    chatStore.loadSquadsFromSupabase(authState.user.id);
  }
}

export const authStore = {
  getCurrentUser() {
    return authState.user;
  },

  isAuthenticated() {
    return Boolean(authState.isAuthenticated && authState.user);
  },

  // Log in with credentials, verifying against Supabase profiles
  async login(email, password) {
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      return { success: false, error: 'Email is required' };
    }

    let loggedInUser = null;

    // 1. Check seeded demo personas first
    const foundPersona = DEFAULT_PERSONAS.find(
      (p) => p.email.toLowerCase() === normalizedEmail
    );

    if (foundPersona) {
      loggedInUser = { ...foundPersona };
    } else {
      // 2. Query Supabase profiles table
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .ilike('email', normalizedEmail)
          .maybeSingle();

        if (profile) {
          loggedInUser = {
            id: profile.id,
            dbId: profile.id,
            email: profile.email,
            name: profile.full_name,
            role: profile.role_title || 'Software Engineer',
            avatar: profile.avatar_initials || profile.full_name?.slice(0, 2).toUpperCase() || 'SV',
            defaultSquadRole: 'owner',
            tagline: profile.role_title || 'Software Engineer'
          };
        } else {
          // 3. User does not exist in profiles yet: create new Supabase profile
          const namePart = normalizedEmail.split('@')[0];
          const derivedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
          const derivedInitials = namePart.slice(0, 2).toUpperCase();

          const { data: newProfile, error: insertErr } = await supabase
            .from('profiles')
            .insert({
              email: normalizedEmail,
              full_name: derivedName,
              role_title: 'Software Engineer',
              avatar_initials: derivedInitials,
              is_online: true
            })
            .select()
            .single();

          if (newProfile) {
            loggedInUser = {
              id: newProfile.id,
              dbId: newProfile.id,
              email: newProfile.email,
              name: newProfile.full_name,
              role: newProfile.role_title,
              avatar: newProfile.avatar_initials,
              defaultSquadRole: 'owner',
              tagline: newProfile.role_title
            };
          } else {
            // Local fallback if Supabase insert fails
            loggedInUser = {
              id: `fc28af04-4b74-4d36-94ee-${Date.now().toString().slice(-12)}`,
              dbId: `fc28af04-4b74-4d36-94ee-${Date.now().toString().slice(-12)}`,
              email: normalizedEmail,
              name: derivedName,
              role: 'Software Engineer',
              avatar: derivedInitials,
              defaultSquadRole: 'owner',
              tagline: 'Software Engineer'
            };
          }
        }
      } catch (err) {
        console.warn('Supabase profile login error:', err);
        const namePart = normalizedEmail.split('@')[0];
        loggedInUser = {
          id: `c${Date.now()}`,
          dbId: `c${Date.now()}`,
          email: normalizedEmail,
          name: namePart.charAt(0).toUpperCase() + namePart.slice(1),
          role: 'Software Engineer',
          avatar: namePart.slice(0, 2).toUpperCase(),
          defaultSquadRole: 'owner',
          tagline: 'Software Engineer'
        };
      }
    }

    authState = {
      user: loggedInUser,
      isAuthenticated: true
    };
    emitAuthChange();

    // Sync active user in chat store and fetch their squads
    if (chatStore.setActiveUser) {
      chatStore.setActiveUser(loggedInUser.id, loggedInUser);
    }
    if (chatStore.loadSquadsFromSupabase) {
      chatStore.loadSquadsFromSupabase(loggedInUser.id);
    }

    return { success: true, user: loggedInUser };
  },

  // Register a new user and create their Supabase profile
  async register({ email, password, name, roleTitle }) {
    const trimmedEmail = (email || '').trim().toLowerCase();
    const trimmedName = (name || '').trim() || trimmedEmail.split('@')[0];
    const words = trimmedName.split(' ');
    const initials = words.length > 1
      ? (words[0][0] + words[1][0]).toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();

    let createdUser = null;

    try {
      // Check if profile exists
      const { data: existing } = await supabase
        .from('profiles')
        .select('*')
        .ilike('email', trimmedEmail)
        .maybeSingle();

      if (existing) {
        createdUser = {
          id: existing.id,
          dbId: existing.id,
          email: existing.email,
          name: existing.full_name || trimmedName,
          role: (roleTitle || '').trim() || existing.role_title || 'Software Engineer',
          avatar: existing.avatar_initials || initials,
          defaultSquadRole: 'owner',
          tagline: (roleTitle || '').trim() || existing.role_title || 'Software Engineer'
        };
      } else {
        const { data: newProf, error: insErr } = await supabase
          .from('profiles')
          .insert({
            email: trimmedEmail,
            full_name: trimmedName,
            role_title: (roleTitle || '').trim() || 'Software Engineer',
            avatar_initials: initials,
            is_online: true
          })
          .select()
          .single();

        if (newProf) {
          createdUser = {
            id: newProf.id,
            dbId: newProf.id,
            email: newProf.email,
            name: newProf.full_name,
            role: newProf.role_title,
            avatar: newProf.avatar_initials,
            defaultSquadRole: 'owner',
            isNewUser: true,
            tagline: newProf.role_title
          };
        }
      }
    } catch (e) {
      console.warn('Supabase register error:', e);
    }

    if (!createdUser) {
      createdUser = {
        id: `user-${Date.now()}`,
        dbId: `user-${Date.now()}`,
        email: trimmedEmail,
        name: trimmedName,
        role: (roleTitle || '').trim() || 'Software Engineer',
        avatar: initials,
        defaultSquadRole: 'owner',
        isNewUser: true,
        tagline: (roleTitle || '').trim() || 'Software Engineer'
      };
    }

    authState = {
      user: createdUser,
      isAuthenticated: true
    };
    emitAuthChange();

    if (chatStore.setActiveUser) {
      chatStore.setActiveUser(createdUser.id, createdUser);
    }
    if (chatStore.loadSquadsFromSupabase) {
      chatStore.loadSquadsFromSupabase(createdUser.id);
    }

    return { success: true, user: createdUser };
  },

  // Switch between personas (Used by quick demo buttons on signin screen)
  switchPersona(personaIdOrObj) {
    const target = typeof personaIdOrObj === 'string'
      ? DEFAULT_PERSONAS.find((p) => p.id === personaIdOrObj || p.dbId === personaIdOrObj || p.email.toLowerCase().includes(personaIdOrObj.toLowerCase()))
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
    if (chatStore.loadSquadsFromSupabase) {
      chatStore.loadSquadsFromSupabase(target.id);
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
    if (chatStore.resetUser) {
      chatStore.resetUser();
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
