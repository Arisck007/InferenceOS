import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !anonKey) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, as in .env.example')

/** The only Supabase client in the browser. It holds the public key and the user's session. */
export const supabase = createClient(url, anonKey)
