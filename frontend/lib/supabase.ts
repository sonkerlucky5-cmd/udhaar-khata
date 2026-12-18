import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && key && !url.startsWith('apna_'));
export const supabase = createClient(
  isConfigured ? url! : 'https://placeholder.supabase.co',
  isConfigured ? key! : 'placeholder-key'
);
