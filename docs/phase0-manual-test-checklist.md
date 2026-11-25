# Phase 0 Client Security Manual Test Checklist (Two Users, Two Squads)

Verify client-side Realtime isolation, RPC delete error handling, PostgREST query escaping, and authenticated session enforcement using two test accounts in separate browser profiles (e.g. Chrome Window + Incognito Window):

- **User A:** Signed in (`userA@example.com`), member of **Squad 1** (NOT a member of Squad 2).
- **User B:** Signed in (`userB@example.com`), member of **Squad 2** (NOT a member of Squad 1).

---

## 1. Pre-Check: Environment & Session Guard
1. Confirm `.env` contains valid `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Start the app (`npm run dev`), open Chrome DevTools (**Network** -> **WS** and **Fetch/XHR** + **Console**).
3. Before signing in (on `AuthScreen`):
   - Confirm no requests are sent to `/rest/v1/squads`, `/rest/v1/squad_members`, `/rest/v1/messages`, or `/storage/v1/object/avatars`.
   - Confirm zero WebSocket Realtime subscriptions to `public:messages` exist.

---

## 2. Scoped Realtime Subscriptions & Cross-Squad Isolation
1. **Sign in as User A** in Window 1 (`Squad 1` active) and **User B** in Window 2 (`Squad 2` active).
2. Inspect the Supabase Realtime WebSocket join messages (`phx_join`) in Window 1's **Network → WS** frames:
   - `account-sync-<userA_id>-...`: Only subscribes to `squad_members` with `filter: "user_id=eq.<userA_id>"` and `profiles` `UPDATE`.
   - `squad-scope-<squad1_id>-...` / `squad-messages-<squad1_id>-...`: Only subscribes to `squads` (`id=eq.<squad1_id>`) and `messages` (`squad_id=eq.<squad1_id>`).
   - Confirm there is **NO** unfiltered `{ event: "*", schema: "public", table: "messages" }` subscription.
3. **Send a message from User B in Squad 2** (Window 2):
   - Confirm User A (Window 1) receives **zero** `postgres_changes` WebSocket frames for Squad 2 and sees nothing added to UI or console.
4. **Switch Squads in Window 1** (if User A belongs to Squad 1 and Squad 1B):
   - Open Squad 1B -> inspect WS frames and confirm `phx_leave` is sent for the old `squad-messages-<squad1_id>` channel and `phx_join` is sent for `squad-messages-<squad1B_id>`.
5. **Remove User A from Squad 1B** (via Squad Governance in another session):
   - Confirm Window 1 receives `DELETE` on `squad_members`, removes Squad 1B from chat list, and leaves the corresponding `squad-scope-<squad1B_id>` channel.

---

## 3. Delete-for-Me RPC Failure & Retry UI (No `deleted_for` Direct Table Fallback)
1. In Window 1 (User A in Squad 1), open DevTools **Network** tab and block URL pattern `*rpc/delete_message_for_user*` (and `*rpc/delete_multiple_messages_for_user*`).
2. Right-click a message -> **Delete** -> **Delete for me**:
   - Confirm Network tab shows the failed `POST /rest/v1/rpc/delete_message_for_user` call.
   - Confirm **NO** `GET` or `PATCH /rest/v1/messages?id=eq.<msg_id>` request updating `deleted_for` is sent.
   - Confirm the message remains visible in the chat stream (not silently hidden locally).
   - Confirm the error toast appears with the error message and a **Retry** button.
3. Unblock `*rpc/delete_message_for_user*` in DevTools and click **Retry** inside the toast:
   - Confirm the RPC succeeds (`200`/`204`), the message disappears for User A, and remains visible for another Squad 1 member (if present).
4. Repeat steps 1–3 using multi-message selection (**Select** -> select 2 messages -> **Delete** -> **Delete for me**) to verify `delete_multiple_messages_for_user` error toast + **Retry**.

---

## 4. Query Filter Escaping (Profile Search & Add Member)
1. Open **Start Personal Chat** (`StartDirectChatModal`), **Squad Settings → Add Member** (`AccidentDetectionChat`), and **Calls → Contacts** (`CallsWorkspace`).
2. Enter inputs containing PostgREST filter metacharacters and SQL LIKE wildcards:
   - `a,email.ilike.%`
   - `(username.eq.admin)`
   - `%_%`
   - `@user_name`
3. Confirm in **Network → Fetch/XHR**:
   - Profile search uses separate `username=ilike...`, `full_name=ilike...`, `email=ilike...` parameters (no unescaped `.or(...)` query string).
   - Wildcards `%` / `_` are escaped (`\%` / `\_`) and search fails safely with `"No matching ..."` instead of throwing HTTP 400 PostgREST parse errors or returning unintended users.

---

## 5. Authenticated Session Enforcement & Logout Cleanup
1. Click profile avatar → **Sign Out** in Window 1 (`NavigationRail` → `authStore.logout()`).
2. Confirm:
   - `setOnlineStatus(userId, false)` runs before `signOut()`, and tab close (`setOfflineBeacon`) does **not** send an unauthenticated `Bearer <ANON_KEY>` request when `accessToken` is null.
   - All active WebSocket Realtime channels close (`phx_leave` / WS teardown).
   - `AuthScreen` renders immediately and in-memory chats (`chatStore.getChats()`) are empty.
3. Now **Sign in as User B** in Window 1 (same browser tab after logout):
   - Confirm zero leftover squads or messages from User A appear.
   - Confirm only User B's squads and scoped `squad_id=eq.<id>` subscriptions initialize.
