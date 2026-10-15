import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY;

export const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false }
    })
  : null;

export const isSupabaseConfigured = () => Boolean(supabase);

if (isSupabaseConfigured()) {
  console.log('[Database] Connected to Supabase Cloud PostgreSQL!');
} else {
  console.log('[Database] Supabase credentials not set, using fast persistent local JSON storage (fallback mode).');
}
