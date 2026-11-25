-- ============================================================================
-- cleanup_proposed.sql
-- Proposed cleanup script for legacy demo/mock/simulated rows in Supabase DB.
--
-- SAFETY NOTICE:
--   - DO NOT run automatically. Review every SELECT preview below first.
--   - All table and column names match src/data/apiService.js queries.
--   - Demo persona UUIDs originate from removed DEFAULT_PERSONAS definitions
--     and simulated messages originated from sender_id = 'synapse-ai'.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PREVIEW TARGET ROWS BEFORE DELETING ANY DATA
-- ----------------------------------------------------------------------------

SELECT id, email, username, full_name, created_at
FROM public.profiles
WHERE id IN (
  'c1111111-1111-1111-1111-111111111111',
  'c2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'c4444444-4444-4444-4444-444444444444',
  'c5555555-5555-5555-5555-555555555555'
)
   OR email IN (
  'sachin@synapse.ai',
  'aman@synapse.ai',
  'rahul@synapse.ai',
  'priya@synapse.ai',
  'neha@synapse.ai'
);

SELECT id, squad_id, sender_id, sender_name, is_agent, agent_id, created_at
FROM public.messages
WHERE sender_id = 'synapse-ai'
   OR is_agent = true
   OR sender_id IN (
     'c1111111-1111-1111-1111-111111111111',
     'c2222222-2222-2222-2222-222222222222',
     'c3333333-3333-3333-3333-333333333333',
     'c4444444-4444-4444-4444-444444444444',
     'c5555555-5555-5555-5555-555555555555'
   );

SELECT squad_id, user_id, role
FROM public.squad_members
WHERE user_id IN (
  'c1111111-1111-1111-1111-111111111111',
  'c2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'c4444444-4444-4444-4444-444444444444',
  'c5555555-5555-5555-5555-555555555555'
);

SELECT id, title, type, owner_id, created_at
FROM public.squads
WHERE owner_id IN (
  'c1111111-1111-1111-1111-111111111111',
  'c2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'c4444444-4444-4444-4444-444444444444',
  'c5555555-5555-5555-5555-555555555555'
);

-- ----------------------------------------------------------------------------
-- 2. PROPOSED CLEANUP STATEMENTS (UNCOMMENT AFTER REVIEWING PREVIEW OUTPUT)
--    Wrap inside a transaction and inspect row counts before COMMIT.
-- ----------------------------------------------------------------------------

/*
BEGIN;

-- A. Delete simulated AI / demo persona messages
DELETE FROM public.messages
WHERE sender_id = 'synapse-ai'
   OR is_agent = true
   OR sender_id IN (
     'c1111111-1111-1111-1111-111111111111',
     'c2222222-2222-2222-2222-222222222222',
     'c3333333-3333-3333-3333-333333333333',
     'c4444444-4444-4444-4444-444444444444',
     'c5555555-5555-5555-5555-555555555555'
   );

-- B. Remove demo persona memberships from squads
DELETE FROM public.squad_members
WHERE user_id IN (
  'c1111111-1111-1111-1111-111111111111',
  'c2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'c4444444-4444-4444-4444-444444444444',
  'c5555555-5555-5555-5555-555555555555'
);

-- C. Remove empty/test squads owned exclusively by legacy demo personas
DELETE FROM public.squads
WHERE owner_id IN (
  'c1111111-1111-1111-1111-111111111111',
  'c2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'c4444444-4444-4444-4444-444444444444',
  'c5555555-5555-5555-5555-555555555555'
);

-- D. Remove legacy demo persona profiles
DELETE FROM public.profiles
WHERE id IN (
  'c1111111-1111-1111-1111-111111111111',
  'c2222222-2222-2222-2222-222222222222',
  'c3333333-3333-3333-3333-333333333333',
  'c4444444-4444-4444-4444-444444444444',
  'c5555555-5555-5555-5555-555555555555'
)
   OR email IN (
  'sachin@synapse.ai',
  'aman@synapse.ai',
  'rahul@synapse.ai',
  'priya@synapse.ai',
  'neha@synapse.ai'
);

-- Change to COMMIT; only after verifying affected rows look right.
ROLLBACK;
*/
