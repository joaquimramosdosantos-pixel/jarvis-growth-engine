# Growth Engine — staging e deploy seguros

Data: 21/12/2026.

## Decisão de banco

O Jarvis-labs é a fonte canônica do Supabase staging. Ele já contém as tabelas Growth integradas com prefixo `growth_`, governança, aprovações e custo por empresa.

Não aplique neste mesmo projeto o schema antigo deste repositório nem `20261221000000_growth_p0_governance_hardening.sql` sem uma decisão de mapeamento revisada. Este repositório usa tabelas sem prefixo, como `campaigns`, `leads` e `agent_logs`; aplicar os dois modelos no mesmo banco duplica o domínio e mistura fontes de verdade.

Se for necessário testar o schema antigo isolado, use outro projeto Supabase descartável, sem dados reais, com backup ou recriação garantida, dry-run revisado e resolução explícita de linhas órfãs. Nunca produção.

## Ações externas desligadas

- `JARVIS_GROWTH_EXTERNAL_ACTIONS` deve ficar ausente ou diferente de `enabled` em staging e Preview.
- Não cadastre chaves reais de Meta, WhatsApp, Google Ads, TikTok, Stripe, Asaas, e-mail ou IA no Preview inicial.
- WhatsApp continua simulado até consentimento, opt-out, janela ou modelo aprovado, governança, aprovação humana diferente e custo real estarem provados.
- Traffic Manager não cria nem pausa campanha real sem aprovação financeira humana, conta da mesma organização e teto.
- `SUPABASE_SERVICE_ROLE_KEY`, se um dia for necessária, é somente servidor de staging, nunca navegador e nunca `NEXT_PUBLIC_`.

## Cuidado com cron

`apps/growth-dashboard/vercel.json` declara cron diário para `/api/cron/follow-ups`. Não importe esse app na Vercel nem faça Preview dele até o cron ser removido, desligado ou revisado com segredo, idempotência, consentimento e aprovação. O primeiro Preview é o Jarvis-labs.

## Variáveis futuras, sem valores

Somente quando a integração correspondente for aprovada e testada em staging: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, URLs públicas dos apps, `CRON_SECRET` e credenciais oficiais por empresa guardadas no cofre do provedor. Nenhuma credencial no chat, no repositório ou em captura.

## Critério para avançar

Staging do labs aprovado, RLS A/B real, mapeamento de tabelas Growth decidido, cron revisado, contas oficiais por empresa, modelos aprovados e aprovação manual de Carlos. Sem isso, sem deploy de produção, campanha ou mensagem real.
