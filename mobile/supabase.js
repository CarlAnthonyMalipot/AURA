import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://ytebohwnbnagppqzrrpw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl0ZWJvaHduYm5hZ3BwcXpycnB3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MTY0MjAsImV4cCI6MjA5NTE5MjQyMH0.aplK7jLZtYsJwzKrPpR-FWAiTDnSyk2-mYOA09VAL0E';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
