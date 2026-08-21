# 🐳 Supabase Local (Docker) — Sem Precisar de Conta na Nuvem

> ⚠️ **Desatualizado após a integração com o `jarvis-core`** (este repositório
> não tem mais banco/identidade próprios — ver `supabase/migrations/README.md`).
> O fluxo abaixo (seed com 5 leads de demonstração) foi escrito para a versão
> anterior, standalone, e precisa ser revisado antes de usar. Se você usa
> Supabase na nuvem (não local), esse aviso não te afeta — siga
> `docs/MVP_COMPLETE.md` ou `DEPLOY_COMPLETE.md` normalmente.

Para testar localmente, você **não precisa** criar um projeto no
supabase.com. O Supabase CLI sobe uma cópia completa (Postgres + Auth +
Storage + Studio) rodando em containers Docker na sua máquina.

---

## Por que usar isso em vez do Supabase na nuvem?

| | Local (Docker) | Nuvem (supabase.com) |
|---|---|---|
| Precisa de internet | Só para baixar as imagens na 1ª vez | Sempre |
| Precisa de conta | Não | Sim |
| Dados de demonstração | Já vêm prontos (seed automático) | Você cadastra na mão |
| Reset rápido | `supabase db reset` (segundos) | Teria que apagar tabelas manualmente |
| Ideal para | Desenvolvimento e testes | Produção / staging compartilhado |

Para produção (deploy real na Vercel), use a versão na nuvem — veja
`DEPLOY_COMPLETE.md`. Este guia é só para o ambiente local.

---

## Pré-requisitos

1. **Docker** rodando ([docker.com/get-started](https://docker.com/get-started))
2. **Supabase CLI** — o script de setup instala sozinho se faltar, ou:
   ```bash
   npm install -g supabase
   ```

---

## Setup automático (recomendado)

Um único comando faz tudo: sobe os containers, aplica o schema + migration +
dados de demonstração, e já escreve os 4 `.env.local`:

```bash
bash setup-supabase-local.sh
```

Ele vai pedir sua `ANTHROPIC_API_KEY` (a única realmente necessária) e os
opcionais (Stripe, WhatsApp, Meta, n8n — pode pular todos com Enter).

Ao final, você terá:
- Supabase rodando localmente
- Banco já populado com **5 leads de demonstração** (diferentes estágios do
  pipeline), 1 campanha ativa, 1 venda fechada
- Os 4 `.env.local` prontos

Depois é só:
```bash
npm run dev
```

---

## Setup manual (se preferir controlar cada passo)

### 1. Subir os containers

```bash
supabase start
```

Primeira vez demora alguns minutos (baixa as imagens Docker). As próximas
são quase instantâneas.

Ao terminar, ele imprime uma tabela com URLs e chaves — guarde:
```
API URL: http://127.0.0.1:54321
anon key: eyJ...
service_role key: eyJ...
Studio URL: http://127.0.0.1:54323
```

(Se perder essa saída, rode `supabase status` a qualquer momento para ver de novo.)

### 2. Aplicar o schema + dados de demonstração

```bash
supabase db reset
```

Isso roda, nesta ordem:
1. `supabase/migrations/20250101000000_initial_schema.sql` (schema completo)
2. `supabase/migrations/20250101000001_fix_null_company_rls.sql` (correção de RLS - tabelas base)
3. `supabase/migrations/20250101000002_fix_null_company_rls_children.sql` (correção de RLS - tabelas filhas)
3. `supabase/seed.sql` (5 leads, 1 campanha, 1 venda — dados de demonstração)

### 3. Preencher os `.env.local`

Em cada um dos 4 apps, use os valores do passo 1:
```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service_role key>
```
(mais o resto das variáveis, como no `LOCAL_TESTING.md`)

---

## Interface visual do banco (Studio)

Acesse **http://localhost:54323** — é uma interface idêntica ao painel do
Supabase na nuvem, rodando localmente. Dá para navegar nas tabelas, rodar
SQL, ver usuários de auth, etc.

## Emails de confirmação de cadastro

Em local, `enable_confirmations = false` está configurado no
`supabase/config.toml` — você consegue logar imediatamente após criar a
conta, sem precisar confirmar email. Mas se quiser ver como o email ficaria,
acesse **http://localhost:54324** (Inbucket, captura tudo que seria enviado).

---

## Comandos úteis

```bash
supabase status       # ver URLs/chaves atuais
supabase stop          # para os containers (dados continuam salvos)
supabase db reset      # apaga tudo e reaplica schema + seed do zero
supabase studio        # abre o Studio no navegador
```

---

## Resetar tudo do zero

Se quiser recomeçar totalmente limpo (containers + volumes):
```bash
supabase stop --no-backup
supabase start
supabase db reset
```

---

## Troubleshooting

### "Cannot connect to the Docker daemon"
Abra o Docker Desktop e espere ele terminar de iniciar antes de rodar `supabase start`.

### Portas 54321-54324 já em uso
Outra instância do Supabase local já está rodando (rode `supabase status`
para confirmar) ou outro programa está usando essas portas. Pare o que
estiver usando, ou edite as portas em `supabase/config.toml`.

### `supabase db reset` demorou/travou
Na primeira vez pode ser normal (baixando imagem do Postgres). Se travar de
verdade, `supabase stop` e tente `supabase start` de novo.
