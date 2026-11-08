import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || 'https://outbmonhyuxstqgcgnix.supabase.co';
export const SUPABASE_ANON_KEY = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91dGJtb25oeXV4c3RxZ2Nnbml4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1OTg5ODEsImV4cCI6MjEwOTE3NDk4MX0.WDZc3M-NV8ocVHFp6O3o814Udus-FFSu_u2FajXYJe4';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  }
});
