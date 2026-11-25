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
import { idbStorage } from './indexedDB.js';

const QUEUE_STORAGE_KEY = 'synapse_offline_sync_queue_v1';

class SyncManager {
  constructor() {
    this.userId = null;
    this.unsubscribeChannel = null;
    this.presenceSubscription = null;
    this.squadRoomUnsubscribe = null;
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

  // Set currently active conversation and subscribe to scoped room channel
  setActiveChat(chatId) {
    if (this.activeChatId === chatId) return;
    
    // Clean up previous room subscription
    if (this.squadRoomUnsubscribe) {
      try {
        this.squadRoomUnsubscribe();
      } catch (e) {
        console.warn('Error closing squad room channel:', e);
      }
      this.squadRoomUnsubscribe = null;
    }

    this.activeChatId = chatId;

    // Scoped subscription: only active conversation receives high-frequency updates
    if (chatId && this.isOnline) {
      this.squadRoomUnsubscribe = apiService.sync.subscribeToSquadRoom(chatId, {
        onInsert: (payload) => chatStore.handleGlobalMessageDelta(payload, this.activeChatId),
        onUpdate: (payload) => chatStore.handleGlobalMessageDelta(payload, this.activeChatId),
        onDelete: (payload) => chatStore.handleGlobalMessageDelta(payload, this.activeChatId)
      });
    }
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
      chatStore.loadSquadsFromSupabase(userId);
      this.startRealtimeSubscription();
      this.flushQueue();

      // Zero-DB in-memory Presence Tracking
      const authUser = authStore.getCurrentUser();
      this.presenceSubscription = apiService.sync.subscribeToPresence(
        userId,
        authUser,
        {
          onSync: (state) => {
            // Memory presence synchronized across connected clients
            this.emitChange();
          }
        }
      );
    }

    if (typeof window !== 'undefined') {
      this.beforeUnloadHandler = () => {
        if (this.userId) {
          apiService.auth?.setOfflineBeacon?.(this.userId);
          this.presenceSubscription?.untrack?.();
        }
      };
      window.addEventListener('beforeunload', this.beforeUnloadHandler);
      window.addEventListener('pagehide', this.beforeUnloadHandler);

      this.visibilityHandler = () => {
        if (!this.userId) return;
        const isVisible = document.visibilityState === 'visible';
        if (isVisible) {
          const u = authStore.getCurrentUser();
          this.presenceSubscription?.channel?.track?.({
            userId: this.userId,
            name: u?.name || 'User',
            onlineAt: new Date().toISOString()
          });
        } else {
          this.presenceSubscription?.untrack?.();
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

    if (this.squadRoomUnsubscribe) {
      try {
        this.squadRoomUnsubscribe();
      } catch (e) {}
      this.squadRoomUnsubscribe = null;
    }

    if (this.presenceSubscription) {
      try {
        this.presenceSubscription.untrack?.();
        this.presenceSubscription.unsubscribe?.();
      } catch (e) {}
      this.presenceSubscription = null;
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

  // Handle online/offline network transitions with delta synchronization
  async handleNetworkChange(online) {
    this.isOnline = online;
    if (online) {
      this.status = 'syncing';
      this.emitChange();

      // 1. Re-establish Realtime WebSocket channel & presence
      this.startRealtimeSubscription();

      // 2. Flush pending mutations queued while offline from IndexedDB
      await this.flushQueue();

      // 3. Reconnection Delta Sync: fetch only messages created after lastSyncedAt
      if (this.userId) {
        if (this.activeChatId && this.lastSyncedAt) {
          try {
            const { data: deltaMsgs } = await apiService.messages.getMessagesDelta(
              this.activeChatId,
              this.lastSyncedAt,
              this.userId
            );
            if (Array.isArray(deltaMsgs) && deltaMsgs.length > 0) {
              for (const msg of deltaMsgs) {
                chatStore.addMessage(this.activeChatId, msg);
              }
            }
          } catch (e) {
            console.warn('Delta sync error:', e);
          }
        }

        await chatStore.loadSquadsFromSupabase(this.userId);
        this.status = 'connected';
        this.lastSyncedAt = new Date().toISOString();
        this.emitChange();
      } else {
        this.status = 'connected';
        this.emitChange();
      }
    } else {
      this.status = 'offline';
      try {
        this.presenceSubscription?.untrack?.();
      } catch (e) {}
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

  // Get current queue from IndexedDB (with localStorage migration fallback)
  async getQueue() {
    try {
      const idbQueue = await idbStorage.getQueue();
      if (idbQueue && idbQueue.length > 0) return idbQueue;

      // Migrate legacy localStorage queue if present
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            for (const item of parsed) {
              await idbStorage.enqueueAction(item);
            }
            localStorage.removeItem(QUEUE_STORAGE_KEY);
            return parsed;
          }
        }
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  // Queue an action to be executed (or executed immediately if online)
  async queueAction(type, payload) {
    if (this.isOnline) {
      return this.executeAction(type, payload);
    }

    // Enqueue for later replay in high-capacity IndexedDB
    const actionItem = {
      id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type,
      payload,
      createdAt: new Date().toISOString()
    };
    await idbStorage.enqueueAction(actionItem);
    this.emitChange();
    return { success: true, queued: true };
  }

  // Replay all pending offline items sequentially from IndexedDB
  async flushQueue() {
    if (this.isFlushing || !this.isOnline) return;
    this.isFlushing = true;

    try {
      const queue = await this.getQueue();
      if (!queue || queue.length === 0) {
        this.isFlushing = false;
        return;
      }

      this.status = 'syncing';
      this.emitChange();

      for (const item of queue) {
        try {
          const res = await this.executeAction(item.type, item.payload);
          if (!res?.error) {
            // Remove successful action from queue
            await idbStorage.removeQueueItem(item.id);
          }
        } catch (err) {
          console.warn('Error flushing queue item:', item.id, err);
        }
      }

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

