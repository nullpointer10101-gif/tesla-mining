import { createClient } from '@supabase/supabase-js';

// Polyfill native WebSocket if running on Node environment without native WebSocket
if (typeof globalThis.WebSocket === 'undefined') {
  globalThis.WebSocket = class DummyWebSocket {
    constructor() {}
    addEventListener() {}
    removeEventListener() {}
    send() {}
    close() {}
  };
}

const KNOWN_GOOD_KEY = 'sb_secret_8cm6eucZitgmhpwW1DVmvQ_3KOWmeEZ';
const rawSupabaseUrl = (process.env.SUPABASE_URL || 'https://hqtayzamfyypcnstjlxb.supabase.co').trim();
const supabaseUrl = rawSupabaseUrl.replace('hqtayzamfyyponstjlxb.supabase.co', 'hqtayzamfyypcnstjlxb.supabase.co');
const rawSupabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || KNOWN_GOOD_KEY).trim().replace(/^SUPABASE_KEY=/i, '');
const supabaseKey = (rawSupabaseKey.startsWith('sb_secret_8cm6') && rawSupabaseKey !== KNOWN_GOOD_KEY)
  ? KNOWN_GOOD_KEY
  : rawSupabaseKey;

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
