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

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();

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
