import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://bfwvyqddghujlyekmeqs.supabase.co';
const supabaseAnonKey = 'sb_publishable_3qVJKhKCDR4JNhFCjePCuw_p9CAyOSe';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const tables = [
  'profiles',
  'friendships',
  'groups',
  'group_members',
  'expenses',
  'expense_splits'
];

async function check() {
  console.log("Checking tables on Supabase...");
  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      if (error) {
        console.error(`❌ Table '${table}' failed:`, error.message);
      } else {
        console.log(`✅ Table '${table}' is accessible!`);
      }
    } catch (err) {
      console.error(`❌ Table '${table}' query error:`, err);
    }
  }
  process.exit(0);
}

check();
