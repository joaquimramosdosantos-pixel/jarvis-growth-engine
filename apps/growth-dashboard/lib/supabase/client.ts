// lib/supabase/client.ts
import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase do lado do navegador — criado de forma preguiçosa
 * (só na primeira vez que algum método é chamado). Necessário porque o
 * Next.js pré-renderiza páginas (mesmo "use client") durante o build —
 * se a variável de ambiente não estivesse disponível naquele momento
 * específico, quebrava o build inteiro. Mesmo bug e mesma correção já
 * aplicados no cliente do lado do servidor (lib/supabase/server.ts).
 */
let _client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!_client) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error(
        "Supabase não configurado: faltam NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_ANON_KEY nas variáveis de ambiente."
      );
    }

    _client = createClient(supabaseUrl, supabaseAnonKey);
  }
  return _client;
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getClient() as unknown as Record<string | symbol, unknown>)[prop];
  },
});
