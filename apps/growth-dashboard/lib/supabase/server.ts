// lib/supabase/server.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string;

/**
 * Cliente Supabase com service role — usar SOMENTE em API routes (server-side).
 * Necessário para inserir leads públicos (sem sessão de usuário) e para
 * bypassar RLS quando os agentes IA gravam resultados de qualificação.
 */
export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});
