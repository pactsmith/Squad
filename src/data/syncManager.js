// Cross-Device Synchronization Manager for Synapse / Squad
// Provides Telegram / Discord / WhatsApp-grade realtime cross-device synchronization
// Manages:
// 1. Unified Realtime WebSocket subscription for squad_members, squads, messages, and profiles
// 2. Offline change queuing with localStorage persistence and automatic background replay
// 3. Network reconnection recovery and delta resynchronization
// 4. Zero duplicate message insertion and multi-device state consistency

import { apiService } from './apiService';
import { chatStore } from './chatStore';
import { authStore } from './authStore';

const QUEUE_STORAGE_KEY = 'synapse_offline_sync_queue_v1';

class SyncManager {
  constructor() {
    this.userId = null;
    this.unsubscribeChannel = null;
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    this.status = 'idle'; // 'idle' | 'connecting' | 'connected' | 'syncing' | 'offline'
    this.lastSyncedAt = null;
    this.listeners = new Set();
    this.isFlushing = false;
    this.activeChatId = null;
    this.heartbeatTimer = null;
    this.beforeUnloadHandler = null;
    this.visibilityHandler = null;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleNetworkChange(true));
      window.addEventListener('offline', () => this.handleNetworkChange(false));
    }
  }

  // Set currently active conversation so unread badges aren't applied to currently viewed chat
  setActiveChat(chatId) {
    this.activeChatId = chatId;
  }

  // Initialize sync for the active authenticated user
  init(userId) {
    if (!userId) return;
    if (this.userId === userId && this.unsubscribeChannel) return;

    this.destroy();
    this.userId = userId;
    this.status = this.isOnline ? 'connecting' : 'offline';
    this.emitChange();

    if (this.isOnline) {
      this.startRealtimeSubscription();
      this.flushQueue();
      // Set user online status in Supabase profiles
      apiService.auth?.setOnlineStatus?.(userId, true)?.catch?.(console.warn);
      
      // Periodic heartbeat keeps last_seen_at fresh while active
      this.heartbeatTimer = setInterval(() => {
        if (this.userId && this.isOnline && typeof document !== 'undefined' && !document.hidden) {
          apiService.auth?.setOnlineStatus?.(this.userId, true)?.catch?.(() => {});
        }
      }, 60000);
    }

    if (typeof window !== 'undefined') {
      this.beforeUnloadHandler = () => {
        if (this.userId) {
          apiService.auth?.setOfflineBeacon?.(this.userId);
        }
      };
      window.addEventListener('beforeunload', this.beforeUnloadHandler);
      window.addEventListener('pagehide', this.beforeUnloadHandler);

      this.visibilityHandler = () => {
        if (!this.userId) return;
        if (document.visibilityState === 'visible') {
          apiService.auth?.setOnlineStatus?.(this.userId, true)?.catch?.(() => {});
        } else {
          apiService.auth?.setOnlineStatus?.(this.userId, true)?.catch?.(() => {});
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  // Tear down active subscriptions and mark user offline
  destroy() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    if (typeof window !== 'undefined') {
      if (this.beforeUnloadHandler) {
        window.removeEventListener('beforeunload', this.beforeUnloadHandler);
        window.removeEventListener('pagehide', this.beforeUnloadHandler);
        this.beforeUnloadHandler = null;
      }
      if (this.visibilityHandler) {
        document.removeEventListener('visibilitychange', this.visibilityHandler);
        this.visibilityHandler = null;
      }
    }

    if (this.userId) {
      const closingUserId = this.userId;
      apiService.auth?.setOnlineStatus?.(closingUserId, false)?.catch?.(() => {});
    }

    if (this.unsubscribeChannel) {
      try {
        this.unsubscribeChannel();
      } catch (e) {
        console.warn('Error unsubscribing sync channel:', e);
      }
      this.unsubscribeChannel = null;
    }
    this.userId = null;
    this.status = 'idle';
    this.emitChange();
  }

  // Handle online/offline network transitions
  handleNetworkChange(online) {
    this.isOnline = online;
    if (online) {
      this.status = 'syncing';
      this.emitChange();
      if (this.userId) {
        apiService.auth?.setOnlineStatus?.(this.userId, true)?.catch?.(() => {});
      }
      // 1. Re-establish Realtime WebSocket channel
      this.startRealtimeSubscription();
      // 2. Flush pending mutations queued while offline
      this.flushQueue().then(() => {
        // 3. Refresh squad & chat delta from Supabase
        if (this.userId) {
          chatStore.loadSquadsFromSupabase(this.userId).then(() => {
            this.status = 'connected';
            this.lastSyncedAt = new Date().toISOString();
            this.emitChange();
          });
        } else {
          this.status = 'connected';
          this.emitChange();
        }
      });
    } else {
      this.status = 'offline';
      if (this.userId) {
        apiService.auth?.setOnlineStatus?.(this.userId, false)?.catch?.(() => {});
      }
      this.emitChange();
    }
  }

  // Subscribe to consolidated Supabase Realtime multi-table stream
  startRealtimeSubscription() {
    if (!this.userId || !this.isOnline) return;

    if (this.unsubscribeChannel) {
      try {
        this.unsubscribeChannel();
      } catch (e) {}
      this.unsubscribeChannel = null;
    }

    this.unsubscribeChannel = apiService.sync.subscribeToAccountSync(this.userId, {
      // 1. Changes to squad memberships (pinned, archived, muted, unread, cleared_at, joined/left)
      onMemberChange: (payload) => {
        chatStore.handleMemberDelta(payload);
        this.lastSyncedAt = new Date().toISOString();
        this.emitChange();
      },

      // 2. Changes to squad identity, governance, permanent agents, or connected tools
      onSquadChange: (payload) => {
        chatStore.handleSquadDelta(payload);
        this.lastSyncedAt = new Date().toISOString();
        this.emitChange();
      },

      // 3. Live messages across any conversation
      onGlobalMessage: (payload) => {
        chatStore.handleGlobalMessageDelta(payload, this.activeChatId);
        this.lastSyncedAt = new Date().toISOString();
        this.emitChange();
      },

      // 4. User profile & preferences updates across devices
      onProfileChange: (payload) => {
        authStore.handleProfileDelta(payload);
        this.lastSyncedAt = new Date().toISOString();
        this.emitChange();
      },

      // 5. Contact / member profile presence & last seen updates across conversations
      onMemberProfileChange: (payload) => {
        chatStore.handleProfileDelta(payload);
        this.lastSyncedAt = new Date().toISOString();
        this.emitChange();
      },

      // 5. Connection status updates from Supabase Realtime
      onStatusChange: (realtimeStatus) => {
        if (realtimeStatus === 'SUBSCRIBED') {
          this.status = 'connected';
          this.lastSyncedAt = new Date().toISOString();
        } else if (realtimeStatus === 'CLOSED' || realtimeStatus === 'TIMED_OUT' || realtimeStatus === 'CHANNEL_ERROR') {
          if (this.isOnline) {
            this.status = 'connecting';
          } else {
            this.status = 'offline';
          }
        }
        this.emitChange();
      }
    });
  }

  // Get current queue from localStorage
  getQueue() {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  // Save queue to localStorage
  saveQueue(queue) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.warn('Could not save offline queue:', e);
    }
  }

  // Queue an action to be executed (or executed immediately if online)
  async queueAction(type, payload) {
    if (this.isOnline) {
      return this.executeAction(type, payload);
    }

    // Enqueue for later replay
    const queue = this.getQueue();
    const actionItem = {
      id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type,
      payload,
      createdAt: new Date().toISOString()
    };
    queue.push(actionItem);
    this.saveQueue(queue);
    this.emitChange();
    return { success: true, queued: true };
  }

  // Replay all pending offline items sequentially
  async flushQueue() {
    if (this.isFlushing || !this.isOnline) return;
    this.isFlushing = true;

    try {
      const queue = this.getQueue();
      if (queue.length === 0) {
        this.isFlushing = false;
        return;
      }

      this.status = 'syncing';
      this.emitChange();

      const remaining = [];
      for (const item of queue) {
        try {
          const res = await this.executeAction(item.type, item.payload);
          if (res?.error) {
            // Keep in queue if failed
            remaining.push(item);
          }
        } catch (err) {
          remaining.push(item);
        }
      }

      this.saveQueue(remaining);
      this.status = 'connected';
      this.lastSyncedAt = new Date().toISOString();
      this.emitChange();
    } finally {
      this.isFlushing = false;
    }
  }

  // Execute a single queued action against Supabase
  async executeAction(type, payload) {
    switch (type) {
      case 'SEND_MESSAGE':
        return apiService.messages.sendMessage(payload);
      case 'UPDATE_CHAT_STATE':
        return apiService.squads.updateMemberChatState(payload.squadId, payload.userId, payload.updates);
      case 'UPDATE_PREFERENCES':
        return apiService.auth.updatePreferences(payload.userId, payload.preferences);
      case 'CLEAR_CHAT':
        return apiService.squads.clearChatForUser(payload.squadId, payload.userId);
      default:
        return { success: true };
    }
  }

  // Subscribe to sync state changes
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emitChange() {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (e) {
        console.warn('Sync listener error:', e);
      }
    }
  }

  // Snapshot of current sync state
  getSnapshot() {
    return {
      isOnline: this.isOnline,
      status: this.status,
      pendingCount: this.getQueue().length,
      lastSyncedAt: this.lastSyncedAt
    };
  }
}

export const syncManager = new SyncManager();

