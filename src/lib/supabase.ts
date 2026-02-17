import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/** Публичный клиент (anon key) — для клиентских компонентов, чтение каталога */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/** Серверный клиент (service_role key) — для API routes, запись в Storage и БД */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
