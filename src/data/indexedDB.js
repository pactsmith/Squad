// Native Promise-Wrapped IndexedDB Storage Adapter for Synapse Squad Workspace
// Provides high-capacity asynchronous persistence (500MB+) for chats, message streams,
// read watermarks, and offline mutation queues, completely eliminating localStorage 5MB quota exhaustion.

const DB_NAME = 'synapse_workspace_db_v1';
const DB_VERSION = 1;

class IndexedDBStorage {
  constructor() {
    this.db = null;
    this.initPromise = null;
    this.memoryFallback = {
      squads: new Map(),
      messages: new Map(),
      queue: [],
      meta: new Map()
    };
  }

  isSupported() {
    return typeof window !== 'undefined' && 'indexedDB' in window;
  }

  async getDB() {
    if (this.db) return this.db;
    if (!this.isSupported()) return null;

    if (!this.initPromise) {
      this.initPromise = new Promise((resolve) => {
        try {
          const request = window.indexedDB.open(DB_NAME, DB_VERSION);

          request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // 1. Squads store
            if (!db.objectStoreNames.contains('squads')) {
              db.createObjectStore('squads', { keyPath: 'id' });
            }

            // 2. Messages store with compound and single indexes
            if (!db.objectStoreNames.contains('messages')) {
              const msgStore = db.createObjectStore('messages', { keyPath: 'id' });
              msgStore.createIndex('squad_id', 'squad_id', { unique: false });
              msgStore.createIndex('created_at', 'created_at', { unique: false });
              // Compound index for cursor pagination: squad_id + created_at
              msgStore.createIndex('squad_created', ['squad_id', 'created_at'], { unique: false });
            }

            // 3. Offline mutation queue store
            if (!db.objectStoreNames.contains('offline_queue')) {
              const qStore = db.createObjectStore('offline_queue', { keyPath: 'id' });
              qStore.createIndex('createdAt', 'createdAt', { unique: false });
            }

            // 4. Metadata store (last_synced_at, read watermarks)
            if (!db.objectStoreNames.contains('sync_meta')) {
              db.createObjectStore('sync_meta', { keyPath: 'key' });
            }
          };

          request.onsuccess = (event) => {
            this.db = event.target.result;
            resolve(this.db);
          };

          request.onerror = (err) => {
            console.warn('IndexedDB failed to open, using memory fallback:', err);
            resolve(null);
          };
        } catch (e) {
          console.warn('IndexedDB initialization threw error, using fallback:', e);
          resolve(null);
        }
      });
    }

    return this.initPromise;
  }

  async clearUserCache() {
    this.memoryFallback.squads.clear();
    this.memoryFallback.messages.clear();
    this.memoryFallback.queue = [];
    this.memoryFallback.meta.clear();

    const db = await this.getDB();
    if (!db) return true;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(['squads', 'messages', 'offline_queue', 'sync_meta'], 'readwrite');
        tx.objectStore('squads').clear();
        tx.objectStore('messages').clear();
        tx.objectStore('offline_queue').clear();
        tx.objectStore('sync_meta').clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  // ==========================================
  // SQUADS CRUD
  // ==========================================

  async getAllSquads() {
    const db = await this.getDB();
    if (!db) return Array.from(this.memoryFallback.squads.values());

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('squads', 'readonly');
        const store = tx.objectStore('squads');
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve(Array.from(this.memoryFallback.squads.values()));
      } catch {
        resolve(Array.from(this.memoryFallback.squads.values()));
      }
    });
  }

  async putSquad(squad) {
    if (!squad || !squad.id) return;
    this.memoryFallback.squads.set(squad.id, squad);

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('squads', 'readwrite');
        const store = tx.objectStore('squads');
        store.put(squad);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async putSquads(squadsList) {
    if (!Array.isArray(squadsList) || squadsList.length === 0) return;
    squadsList.forEach((s) => s && s.id && this.memoryFallback.squads.set(s.id, s));

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('squads', 'readwrite');
        const store = tx.objectStore('squads');
        for (const s of squadsList) {
          if (s && s.id) store.put(s);
        }
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async deleteSquad(squadId) {
    if (!squadId) return;
    this.memoryFallback.squads.delete(squadId);
    await this.deleteSquadMessages(squadId);

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('squads', 'readwrite');
        tx.objectStore('squads').delete(squadId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  // ==========================================
  // MESSAGES CRUD & CURSOR PAGINATION
  // ==========================================

  async getSquadMessages(squadId, { limit = 30, beforeCursor = null } = {}) {
    if (!squadId) return [];

    const db = await this.getDB();
    if (!db) {
      // Memory fallback query
      const all = Array.from(this.memoryFallback.messages.values())
        .filter((m) => (m.squadId === squadId || m.squad_id === squadId))
        .sort((a, b) => new Date(b.createdAt || b.created_at).getTime() - new Date(a.createdAt || a.created_at).getTime());

      let filtered = all;
      if (beforeCursor) {
        const beforeTime = new Date(beforeCursor).getTime();
        filtered = all.filter((m) => new Date(m.createdAt || m.created_at).getTime() < beforeTime);
      }
      return filtered.slice(0, limit).reverse();
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('messages', 'readonly');
        const store = tx.objectStore('messages');
        const index = store.index('squad_id');
        const req = index.getAll(squadId);

        req.onsuccess = () => {
          const list = req.result || [];
          // Sort descending by created_at for cursor slice
          list.sort((a, b) => new Date(b.createdAt || b.created_at).getTime() - new Date(a.createdAt || a.created_at).getTime());

          let filtered = list;
          if (beforeCursor) {
            const beforeTime = new Date(beforeCursor).getTime();
            filtered = list.filter((m) => new Date(m.createdAt || m.created_at).getTime() < beforeTime);
          }

          const sliced = filtered.slice(0, limit);
          // Return chronological array (oldest to newest)
          resolve(sliced.reverse());
        };

        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  async putMessage(msg) {
    if (!msg || !msg.id) return;
    const normalized = {
      ...msg,
      squad_id: msg.squadId || msg.squad_id,
      created_at: msg.createdAt || msg.created_at || new Date().toISOString()
    };
    this.memoryFallback.messages.set(normalized.id, normalized);

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('messages', 'readwrite');
        tx.objectStore('messages').put(normalized);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async putMessages(messagesList) {
    if (!Array.isArray(messagesList) || messagesList.length === 0) return;

    const normalizedList = messagesList.filter(Boolean).map((msg) => {
      const norm = {
        ...msg,
        squad_id: msg.squadId || msg.squad_id,
        created_at: msg.createdAt || msg.created_at || new Date().toISOString()
      };
      if (norm.id) this.memoryFallback.messages.set(norm.id, norm);
      return norm;
    });

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('messages', 'readwrite');
        const store = tx.objectStore('messages');
        for (const m of normalizedList) {
          if (m && m.id) store.put(m);
        }
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async deleteMessage(messageId) {
    if (!messageId) return;
    this.memoryFallback.messages.delete(messageId);

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('messages', 'readwrite');
        tx.objectStore('messages').delete(messageId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async deleteSquadMessages(squadId) {
    if (!squadId) return;
    for (const [id, m] of this.memoryFallback.messages.entries()) {
      if (m.squad_id === squadId || m.squadId === squadId) {
        this.memoryFallback.messages.delete(id);
      }
    }

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('messages', 'readwrite');
        const store = tx.objectStore('messages');
        const index = store.index('squad_id');
        const req = index.openKeyCursor(IDBKeyRange.only(squadId));

        req.onsuccess = (event) => {
          const cursor = event.target.result;
          if (cursor) {
            store.delete(cursor.primaryKey);
            cursor.continue();
          }
        };

        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  // ==========================================
  // OFFLINE QUEUE
  // ==========================================

  async getQueue() {
    const db = await this.getDB();
    if (!db) return [...this.memoryFallback.queue];

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('offline_queue', 'readonly');
        const req = tx.objectStore('offline_queue').getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([...this.memoryFallback.queue]);
      } catch {
        resolve([...this.memoryFallback.queue]);
      }
    });
  }

  async enqueueAction(action) {
    if (!action || !action.id) return;
    this.memoryFallback.queue.push(action);

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('offline_queue', 'readwrite');
        tx.objectStore('offline_queue').put(action);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async removeQueueItem(actionId) {
    if (!actionId) return;
    this.memoryFallback.queue = this.memoryFallback.queue.filter((q) => q.id !== actionId);

    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('offline_queue', 'readwrite');
        tx.objectStore('offline_queue').delete(actionId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async clearQueue() {
    this.memoryFallback.queue = [];
    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('offline_queue', 'readwrite');
        tx.objectStore('offline_queue').clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  // ==========================================
  // SYNC METADATA (last_synced_at, delta cursors)
  // ==========================================

  async getMeta(key) {
    if (!key) return null;
    const db = await this.getDB();
    if (!db) return this.memoryFallback.meta.get(key) || null;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('sync_meta', 'readonly');
        const req = tx.objectStore('sync_meta').get(key);
        req.onsuccess = () => resolve(req.result?.value || null);
        req.onerror = () => resolve(this.memoryFallback.meta.get(key) || null);
      } catch {
        resolve(this.memoryFallback.meta.get(key) || null);
      }
    });
  }

  async setMeta(key, value) {
    if (!key) return;
    this.memoryFallback.meta.set(key, value);
    const db = await this.getDB();
    if (!db) return;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('sync_meta', 'readwrite');
        tx.objectStore('sync_meta').put({ key, value, updatedAt: new Date().toISOString() });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  // ==========================================
  // STORAGE STATS & CACHE PURGE OPERATIONS
  // ==========================================

  async getStats() {
    const db = await this.getDB();
    if (!db) {
      return {
        squadsCount: this.memoryFallback.squads.size,
        messagesCount: this.memoryFallback.messages.size,
        queueCount: this.memoryFallback.queue.length,
        metaCount: this.memoryFallback.meta.size
      };
    }

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(['squads', 'messages', 'offline_queue', 'sync_meta'], 'readonly');
        let squadsCount = 0;
        let messagesCount = 0;
        let queueCount = 0;
        let metaCount = 0;

        const squadsReq = tx.objectStore('squads').count();
        squadsReq.onsuccess = () => { squadsCount = squadsReq.result || 0; };

        const msgsReq = tx.objectStore('messages').count();
        msgsReq.onsuccess = () => { messagesCount = msgsReq.result || 0; };

        const queueReq = tx.objectStore('offline_queue').count();
        queueReq.onsuccess = () => { queueCount = queueReq.result || 0; };

        const metaReq = tx.objectStore('sync_meta').count();
        metaReq.onsuccess = () => { metaCount = metaReq.result || 0; };

        tx.oncomplete = () => {
          resolve({ squadsCount, messagesCount, queueCount, metaCount });
        };
        tx.onerror = () => {
          resolve({
            squadsCount: this.memoryFallback.squads.size,
            messagesCount: this.memoryFallback.messages.size,
            queueCount: this.memoryFallback.queue.length,
            metaCount: this.memoryFallback.meta.size
          });
        };
      } catch {
        resolve({
          squadsCount: this.memoryFallback.squads.size,
          messagesCount: this.memoryFallback.messages.size,
          queueCount: this.memoryFallback.queue.length,
          metaCount: this.memoryFallback.meta.size
        });
      }
    });
  }

  async clearMessages() {
    this.memoryFallback.messages.clear();
    const db = await this.getDB();
    if (!db) return true;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction('messages', 'readwrite');
        tx.objectStore('messages').clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async clearAllCache() {
    this.memoryFallback.messages.clear();
    this.memoryFallback.queue = [];
    this.memoryFallback.meta.clear();

    const db = await this.getDB();
    if (!db) return true;

    return new Promise((resolve) => {
      try {
        const tx = db.transaction(['messages', 'offline_queue', 'sync_meta'], 'readwrite');
        tx.objectStore('messages').clear();
        tx.objectStore('offline_queue').clear();
        tx.objectStore('sync_meta').clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }
}

export const idbStorage = new IndexedDBStorage();
