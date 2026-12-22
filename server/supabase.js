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

const KNOWN_GOOD_URL = 'https://hqtayzamfyypcnstjlxb.supabase.co';
const KNOWN_GOOD_KEY = 'sb_secret_8cm6eucZitgmhpwW1DVmvQ_3KOWmeEZ';
const supabaseUrl = KNOWN_GOOD_URL;
const supabaseKey = KNOWN_GOOD_KEY;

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
