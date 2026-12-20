import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && key && !url.startsWith('apna_') && !url.includes('your-project') && !key.startsWith('your-'));
export const supabase = createClient(
  isConfigured ? url! : 'https://placeholder.supabase.co',
  isConfigured ? key! : 'placeholder-key', {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}
);
