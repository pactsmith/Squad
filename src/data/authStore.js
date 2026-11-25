// Synapse Auth & Session Store
// Provides authentication state, Supabase profiles synchronization, and RBAC session persistence
import { useState, useEffect } from 'react';
import { chatStore } from './chatStore';
import { apiService } from './apiService';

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
  setTimeout(() => {
    if (authStore?.refreshProfile && authState.user?.id) {
      authStore.refreshProfile(authState.user.id);
    }
  }, 0);
}

export const authStore = {
  getCurrentUser() {
    return authState.user;
  },

  isAuthenticated() {
    return Boolean(authState.isAuthenticated && authState.user);
  },

  // Log in with credentials, verifying against Supabase profiles via centralized apiService
  async login(identifier, password) {
    const rawInput = (identifier || '').trim();
    if (!rawInput) {
      return { success: false, error: 'Email or Username is required' };
    }
    const cleanIdentifier = rawInput.toLowerCase().replace(/^@/, '');

    let loggedInUser = null;

    // 1. Check seeded demo personas first (by email or username)
    const foundPersona = DEFAULT_PERSONAS.find(
      (p) => p.email.toLowerCase() === cleanIdentifier || (p.username && p.username.toLowerCase() === cleanIdentifier)
    );

    if (foundPersona) {
      loggedInUser = { ...foundPersona };
    } else {
      // 2. Query Supabase profiles table via centralized apiService
      try {
        const { data: profile } = await apiService.auth.getProfileByUsernameOrEmail(cleanIdentifier);

        if (profile) {
          loggedInUser = {
            id: profile.id,
            dbId: profile.id,
            email: profile.email,
            username: profile.username || cleanIdentifier,
            name: profile.full_name,
            role: profile.role_title || 'Software Engineer',
            avatar: profile.avatar_initials || profile.full_name?.slice(0, 2).toUpperCase() || 'SV',
            avatarUrl: profile.avatar_url || null,
            bio: profile.bio || '',
            defaultSquadRole: 'owner',
            preferences: profile.preferences || {},
            tagline: profile.bio || profile.role_title || 'Software Engineer'
          };
        } else {
          return { success: false, error: `Account "${rawInput}" not found. Please register a new account.` };
        }
      } catch (err) {
        console.warn('apiService auth login error:', err);
        return { success: false, error: 'Unable to connect to authentication service.' };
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

  // Register a new user and create their Supabase profile via centralized apiService
  async register({ email, username, password, name, roleTitle }) {
    const trimmedEmail = (email || '').trim().toLowerCase();
    const cleanUsername = (username || trimmedEmail.split('@')[0] || '').trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '');
    const trimmedName = (name || '').trim() || cleanUsername;
    const words = trimmedName.split(' ');
    const initials = words.length > 1
      ? (words[0][0] + words[1][0]).toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();

    if (!cleanUsername) {
      return { success: false, error: 'Please choose a valid unique username.' };
    }

    let createdUser = null;

    try {
      // Check if username is already taken
      const { data: userConflict } = await apiService.auth.getProfileByUsernameOrEmail(cleanUsername);
      if (userConflict && userConflict.email.toLowerCase() !== trimmedEmail) {
        return { success: false, error: `Username "@${cleanUsername}" is already taken. Please choose another.` };
      }

      const { data: newProf, error: regError } = await apiService.auth.upsertProfile({
        email: trimmedEmail,
        username: cleanUsername,
        full_name: trimmedName,
        role_title: (roleTitle || '').trim() || 'Software Engineer',
        avatar_initials: initials
      });

      if (regError) {
        return { success: false, error: regError.message || 'Registration failed.' };
      }

      if (newProf) {
        createdUser = {
          id: newProf.id,
          dbId: newProf.id,
          email: newProf.email,
          username: newProf.username || cleanUsername,
          name: newProf.full_name,
          role: newProf.role_title,
          avatar: newProf.avatar_initials,
          defaultSquadRole: 'owner',
          preferences: {},
          isNewUser: true,
          tagline: newProf.role_title
        };
      }
    } catch (e) {
      console.warn('apiService auth register error:', e);
      return { success: false, error: e.message || 'Registration failed' };
    }

    if (!createdUser) {
      return { success: false, error: 'Could not create account.' };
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

  async updatePreferences(newPreferences) {
    if (!authState.user) return;
    const merged = { ...(authState.user.preferences || {}), ...newPreferences };
    authState = {
      ...authState,
      user: {
        ...authState.user,
        preferences: merged
      }
    };
    emitAuthChange();
    if (authState.user.id) {
      await apiService.auth.updatePreferences(authState.user.id, merged).catch(console.warn);
    }
  },

  async refreshProfile(userId = authState.user?.id) {
    if (!userId) return null;
    try {
      const { data: profile, error } = await apiService.auth.getProfileById(userId);
      if (profile && !error) {
        const updatedUser = {
          ...authState.user,
          id: profile.id,
          dbId: profile.id,
          email: profile.email,
          username: profile.username || authState.user?.username,
          name: profile.full_name,
          role: profile.role_title || 'Software Engineer',
          bio: profile.bio || '',
          avatar: profile.avatar_initials || (profile.full_name || 'ME').slice(0, 2).toUpperCase(),
          avatarUrl: profile.avatar_url || null,
          preferences: {
            ...(authState.user?.preferences || {}),
            ...((profile.preferences && typeof profile.preferences === 'object') ? profile.preferences : {})
          }
        };
        authState = {
          ...authState,
          user: updatedUser,
          isAuthenticated: true
        };
        emitAuthChange();
        if (chatStore.setActiveUser) {
          chatStore.setActiveUser(updatedUser.id, updatedUser);
        }
        return updatedUser;
      }
    } catch (e) {
      console.warn('Could not refresh profile from Supabase:', e);
    }
    return null;
  },

  async updateProfile(updates) {
    if (!authState.user) return { success: false, error: 'User not authenticated' };
    const userId = authState.user.id || authState.user.dbId;

    const previousUser = { ...authState.user };
    const optimisticUser = {
      ...authState.user,
      ...(updates.name ? { name: updates.name } : {}),
      ...(updates.username ? { username: updates.username.trim().toLowerCase().replace(/^@/, '') } : {}),
      ...(updates.role ? { role: updates.role } : {}),
      ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
      ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl } : {}),
      ...(updates.avatar ? { avatar: updates.avatar } : {})
    };

    authState = {
      ...authState,
      user: optimisticUser
    };
    emitAuthChange();
    if (chatStore.setActiveUser) {
      chatStore.setActiveUser(userId, optimisticUser);
    }

    try {
      const { data: updatedProfile, error } = await apiService.auth.updateProfile(userId, updates);
      if (error) {
        authState = {
          ...authState,
          user: previousUser
        };
        emitAuthChange();
        if (chatStore.setActiveUser) {
          chatStore.setActiveUser(userId, previousUser);
        }
        return { success: false, error: error.message || error };
      }

      if (updatedProfile) {
        const confirmedUser = {
          ...optimisticUser,
          id: updatedProfile.id,
          name: updatedProfile.full_name,
          username: updatedProfile.username,
          role: updatedProfile.role_title,
          bio: updatedProfile.bio || '',
          avatar: updatedProfile.avatar_initials,
          avatarUrl: updatedProfile.avatar_url || null,
          preferences: updatedProfile.preferences || optimisticUser.preferences || {}
        };
        authState = {
          ...authState,
          user: confirmedUser
        };
        emitAuthChange();
        if (chatStore.setActiveUser) {
          chatStore.setActiveUser(userId, confirmedUser);
        }
        return { success: true, user: confirmedUser };
      }

      return { success: true, user: optimisticUser };
    } catch (err) {
      authState = {
        ...authState,
        user: previousUser
      };
      emitAuthChange();
      return { success: false, error: err.message };
    }
  },

  handleProfileDelta(payload) {
    if (!authState.user) return;
    const { new: newRecord } = payload;
    if (!newRecord) return;
    if (newRecord.id === authState.user.id) {
      authState = {
        ...authState,
        user: {
          ...authState.user,
          name: newRecord.full_name || authState.user.name,
          username: newRecord.username || authState.user.username,
          role: newRecord.role_title || authState.user.role,
          bio: newRecord.bio !== undefined ? newRecord.bio : (authState.user.bio || ''),
          avatar: newRecord.avatar_initials || authState.user.avatar,
          avatarUrl: newRecord.avatar_url || null,
          preferences: newRecord.preferences || authState.user.preferences || {}
        }
      };
      emitAuthChange();
    }
  },

  logout() {
    const prevUserId = authState.user?.id;
    if (prevUserId) {
      apiService.auth?.setOnlineStatus?.(prevUserId, false)?.catch?.(() => {});
    }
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
