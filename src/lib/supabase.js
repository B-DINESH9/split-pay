import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('your-supabase-project')) {
  console.warn(
    'Split Pay Warning: Supabase credentials are missing or placeholders. Please update your .env file.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
