# Growth Engine — governança P0

Data: 21/12/2026

## Correções

- `organization_id` obrigatório em campanhas, leads, tarefas, métricas, filhos e `agent_logs`.
- FKs compostas com `organization_id`, RLS forçada e políticas por membro; fim do registro nulo compartilhado e da leitura de logs por qualquer autenticado.
- `runAgent` falha fechado sem organização, política, permissão, consentimento, teto diário, risco, idempotência e aprovação humana para risco alto/financeiro. Custo e log são registrados por empresa.
- WhatsApp exige prova de consentimento, ausência de opt-out, janela aberta ou modelo aprovado, governança, idempotência e aprovador diferente. Sem `JARVIS_GROWTH_EXTERNAL_ACTIONS=enabled`, só simula.
- Traffic Manager não cria nem pausa campanha real sem aprovação financeira, conta da mesma organização, teto e ações externas habilitadas. Aumento de orçamento continua recomendação.
- Fila local determinística com estado, logs, custo, deduplicação e isolamento A/B para demonstração.
- Dependências atualizadas e validação por testes, typecheck, lint, build, audit e secrets.

## Banco existente

`supabase/migrations/20261221000000_growth_p0_governance_hardening.sql` é para staging primeiro, com backup e dry-run. Ela recusa adivinhar empresa para linhas órfãs ou logs antigos sem organização; esses registros precisam resolução explícita antes da migration.

Produção não está liberada sem Supabase staging, RLS A/B real, contas oficiais por empresa, modelos aprovados, consentimento e custos reais.
