// lib/supabase/server.ts
import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase com service role — usar SOMENTE em API routes (server-side).
 *
 * Criado de forma preguiçosa (só na primeira vez que algum método é
 * chamado, não na importação do módulo) — evita que o processo de build
 * da Vercel quebre ao analisar rotas que nem chegam a ser executadas
 * ("Collecting page data" importa todo mundo, mesmo sem usar). Mesmo bug
 * e mesma correção já aplicados no jarvis-core.
 */
let _client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!_client) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error(
        "Supabase não configurado: faltam NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente."
      );
    }

    _client = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });
  }
  return _client;
}

export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getClient() as unknown as Record<string | symbol, unknown>)[prop];
  },
});
