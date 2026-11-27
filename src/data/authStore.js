// Synapse Auth & Session Store
// Backed by Supabase Authentication (signInWithPassword, signUp, onAuthStateChange) and profiles table
import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { chatStore } from './chatStore';
import { apiService } from './apiService';
import { syncManager } from './syncManager';
import { idbStorage } from './indexedDB';

function loadInitialAuth() {
  return {
    user: null,
    isAuthenticated: false,
    isInitializing: Boolean(isSupabaseConfigured),
    accessToken: null
  };
}

let authState = loadInitialAuth();
const authListeners = new Set();

function emitAuthChange() {
  for (const listener of authListeners) {
    listener();
  }
}

function mapProfileToUser(authUser, profile = null) {
  const meta = authUser?.user_metadata || {};
  const email = profile?.email || authUser?.email || '';
  const fallbackName = meta.full_name || email.split('@')[0] || 'User';
  const name = profile?.full_name || fallbackName;
  const words = name.trim().split(/\s+/).filter(Boolean);
  const fallbackAvatar = words.length > 1
    ? (words[0][0] + words[1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase() || 'U';

  return {
    id: authUser.id,
    dbId: authUser.id,
    email,
    username: profile?.username || meta.username || email.split('@')[0] || '',
    name,
    role: profile?.role_title || meta.role_title || 'Software Engineer',
    avatar: profile?.avatar_initials || fallbackAvatar,
    avatarUrl: profile?.avatar_url || null,
    bio: profile?.bio || '',
    preferences: profile?.preferences || {},
    tagline: profile?.bio || profile?.role_title || meta.role_title || 'Software Engineer'
  };
}

async function hydrateFromSession(session) {
  if (!session?.user) {
    const hadUser = Boolean(authState.user);
    authState = {
      user: null,
      isAuthenticated: false,
      isInitializing: false,
      accessToken: null
    };
    if (hadUser) {
      syncManager.destroy?.({ skipOfflineUpdate: true });
      if (supabase?.removeAllChannels) {
        supabase.removeAllChannels().catch(() => {});
      }
      if (chatStore.resetUser) {
        chatStore.resetUser();
      }
    }
    emitAuthChange();
    return null;
  }

  const authUser = session.user;
  const previousUserId = authState.user?.id;
  if (previousUserId && previousUserId !== authUser.id) {
    syncManager.destroy?.({ skipOfflineUpdate: true });
    if (supabase?.removeAllChannels) {
      await supabase.removeAllChannels().catch(() => {});
    }
    if (chatStore.resetUser) {
      chatStore.resetUser();
    }
    await idbStorage.clearUserCache?.().catch(() => {});
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem('synapse_auth_session_v1');
      } catch {}
    }
    await idbStorage.clearUserCache?.().catch(() => {});
  }
  let profile = null;

  try {
    const { data: byId } = await apiService.auth.getProfileById(authUser.id);
    profile = byId;

    if (!profile && authUser.email) {
      const { data: byEmail } = await apiService.auth.getProfileByEmail(authUser.email);
      profile = byEmail;
    }

    if (!profile && authUser.email) {
      const meta = authUser.user_metadata || {};
      const emailPrefix = authUser.email.split('@')[0] || 'user';
      const cleanUsername = (meta.username || emailPrefix).toLowerCase().replace(/[^a-z0-9_]/g, '');
      const fullName = meta.full_name || emailPrefix;
      const { data: created } = await apiService.auth.upsertProfile({
        id: authUser.id,
        email: authUser.email,
        username: cleanUsername,
        full_name: fullName,
        role_title: meta.role_title || 'Software Engineer'
      });
      if (created) profile = created;
    }
  } catch (err) {
    console.warn('Could not load user profile during session hydration:', err);
  }

  const mappedUser = mapProfileToUser(authUser, profile);
  authState = {
    user: mappedUser,
    isAuthenticated: true,
    isInitializing: false,
    accessToken: session.access_token || null
  };
  emitAuthChange();

  if (chatStore.setActiveUser) {
    chatStore.setActiveUser(mappedUser.id, mappedUser);
  }
  if (chatStore.loadSquadsFromSupabase) {
    chatStore.loadSquadsFromSupabase(mappedUser.id);
  }

  return mappedUser;
}

if (typeof window !== 'undefined' && isSupabaseConfigured && supabase) {
  supabase.auth.getSession()
    .then(({ data }) => {
      if (data?.session) {
        hydrateFromSession(data.session);
      } else if (!authState.user) {
        hydrateFromSession(null);
      } else {
        authState = { ...authState, isInitializing: false };
        emitAuthChange();
      }
    })
    .catch((err) => {
      console.warn('Supabase getSession error:', err);
      authState = { ...authState, isInitializing: false };
      emitAuthChange();
    });

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') {
      hydrateFromSession(null);
    } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
      hydrateFromSession(session);
    }
  });
} else {
  authState = { ...authState, isInitializing: false };
}

export const authStore = {
  getCurrentUser() {
    return authState.user;
  },

  getAccessToken() {
    return authState.accessToken;
  },

  isAuthenticated() {
    return Boolean(authState.isAuthenticated && authState.user);
  },

  isInitializing() {
    return Boolean(authState.isInitializing);
  },

  // Sign in using Supabase Auth (supports email, or @username resolved via profiles lookup)
  async login(identifier, password) {
    const rawInput = (identifier || '').trim();
    if (!rawInput) {
      return { success: false, error: 'Email or @username is required.' };
    }
    if (!password) {
      return { success: false, error: 'Password is required.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, error: 'Supabase is not configured. Check your .env file.' };
    }

    let targetEmail = rawInput.toLowerCase();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail);

    if (!looksLikeEmail) {
      // TODO: Replace client-side username-to-email lookup with a dedicated server-side RPC once profiles RLS restricts unauthenticated reads
      try {
        const cleanIdentifier = rawInput.toLowerCase().replace(/^@/, '');
        const { data: profile } = await apiService.auth.getProfileByUsernameOrEmail(cleanIdentifier);
        if (!profile?.email) {
          return {
            success: false,
            error: `Account "@${cleanIdentifier}" not found. Try signing in with your email address.`
          };
        }
        targetEmail = profile.email.toLowerCase();
      } catch (err) {
        return { success: false, error: 'Please sign in with your registered email address.' };
      }
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password
      });

      if (error) {
        return {
          success: false,
          error: error.message || 'Invalid login credentials.'
        };
      }

      const user = await hydrateFromSession(data.session || { user: data.user });
      return { success: true, user };
    } catch (err) {
      return { success: false, error: err.message || 'Unable to sign in.' };
    }
  },

  // Register a new user via Supabase Auth signUp() and create/sync their profile
  async register({ email, username, password, name, roleTitle }) {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, error: 'Supabase is not configured. Check your .env file.' };
    }

    const trimmedEmail = (email || '').trim().toLowerCase();
    const cleanUsername = (username || trimmedEmail.split('@')[0] || '')
      .trim()
      .toLowerCase()
      .replace(/^@/, '')
      .replace(/[^a-z0-9_]/g, '');
    const trimmedName = (name || '').trim() || cleanUsername;
    const trimmedRole = (roleTitle || '').trim() || 'Software Engineer';

    if (!trimmedEmail) {
      return { success: false, error: 'Work email is required.' };
    }
    if (!cleanUsername) {
      return { success: false, error: 'Please choose a valid unique username.' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    const words = trimmedName.split(/\s+/).filter(Boolean);
    const initials = words.length > 1
      ? (words[0][0] + words[1][0]).toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();

    try {
      // Best-effort uniqueness check for username
      const { data: userConflict } = await apiService.auth.getProfileByUsernameOrEmail(cleanUsername);
      if (userConflict && userConflict.email?.toLowerCase() !== trimmedEmail) {
        return { success: false, error: `Username "@${cleanUsername}" is already taken. Please choose another.` };
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            username: cleanUsername,
            full_name: trimmedName,
            role_title: trimmedRole
          }
        }
      });

      if (error) {
        return { success: false, error: error.message || 'Registration failed.' };
      }

      if (data?.user && data?.session) {
        await apiService.auth.upsertProfile({
          id: data.user.id,
          email: trimmedEmail,
          username: cleanUsername,
          full_name: trimmedName,
          role_title: trimmedRole,
          avatar_initials: initials
        });
        const user = await hydrateFromSession(data.session);
        return { success: true, user };
      }

      if (data?.user && !data?.session) {
        return {
          success: false,
          needsEmailConfirmation: true,
          message: 'Account created! Please check your email inbox to confirm your address before signing in.'
        };
      }

      return { success: false, error: 'Could not complete registration.' };
    } catch (err) {
      return { success: false, error: err.message || 'Registration failed.' };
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
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('synapse_auth_session_v1');
        const parsed = raw ? JSON.parse(raw) : {};
        localStorage.setItem('synapse_auth_session_v1', JSON.stringify({
          ...parsed,
          user: authState.user
        }));
      } catch (e) {}
    }
    emitAuthChange();
    if (authState.user.id) {
      await apiService.auth.updatePreferences(authState.user.id, merged).catch(console.warn);
    }
  },

  async refreshProfile(userId = authState.user?.id) {
    if (!userId || !isSupabaseConfigured) return null;
    try {
      const { data: profile, error } = await apiService.auth.getProfileById(userId);
      if (profile && !error && authState.user) {
        const updatedUser = {
          ...authState.user,
          id: profile.id,
          dbId: profile.id,
          email: profile.email,
          username: profile.username || authState.user?.username,
          name: profile.full_name,
          role: profile.role_title || 'Software Engineer',
          bio: profile.bio || '',
          avatar: profile.avatar_initials || (profile.full_name || 'U').slice(0, 2).toUpperCase(),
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
        authState = { ...authState, user: previousUser };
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
        authState = { ...authState, user: confirmedUser };
        emitAuthChange();
        if (chatStore.setActiveUser) {
          chatStore.setActiveUser(userId, confirmedUser);
        }
        return { success: true, user: confirmedUser };
      }

      return { success: true, user: optimisticUser };
    } catch (err) {
      authState = { ...authState, user: previousUser };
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

  async logout() {
    const prevUserId = authState.user?.id;
    if (prevUserId) {
      await apiService.auth?.setOnlineStatus?.(prevUserId, false)?.catch?.(() => {});
    }

    // Clear all active Realtime channels and in-memory chat state before revoking session
    syncManager.destroy?.({ skipOfflineUpdate: true });
    if (supabase?.removeAllChannels) {
      try {
        await supabase.removeAllChannels();
      } catch (e) {
        console.warn('Error removing Supabase channels on logout:', e);
      }
    }
    if (chatStore.resetUser) {
      chatStore.resetUser();
    }
    await idbStorage.clearUserCache?.().catch(() => {});
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem('synapse_auth_session_v1');
      } catch {}
    }

    try {
      if (supabase) {
        await supabase.auth.signOut();
      }
    } catch (e) {
      console.warn('Supabase signOut error:', e);
    }

    authState = {
      user: null,
      isAuthenticated: false,
      isInitializing: false,
      accessToken: null
    };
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
