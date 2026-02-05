import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

// service_role = acesso total (ignora RLS). anon = acesso limitado. Obtenha service_role em Configurações da API.
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseKey) {
  throw new Error('Defina SUPABASE_SERVICE_ROLE_KEY no .env. Para inserir dados, use a service role (Configurações da API no Supabase).');
}

const supabase = createClient(
  requireEnv('SUPABASE_URL'),
  supabaseKey,
  { auth: { persistSession: false } }
);

export default supabase;