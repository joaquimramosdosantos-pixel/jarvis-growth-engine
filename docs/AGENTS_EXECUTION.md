# 🤖 Agentes IA em Execução — Como Funciona

## packages/ai-core

Camada que conecta as definições de agentes (`/agents/*`) à API da Anthropic.

### Arquivos

- **`client.ts`** — chamada crua à API da Anthropic (`callAnthropic`)
- **`run-agent.ts`** — executa um agente com uma task específica (`runAgent`)
- **`qualify-lead.ts`** — usa o `LeadQualifierAgent` para dar score a um lead (`qualifyLead`)

### Exemplo de uso

```ts
import { runAgent } from "@jarvis/ai-core";
import { CopywriterAgent } from "../../agents/copywriter";

const result = await runAgent({
  agent: CopywriterAgent,
  taskDescription: "Escreva uma legenda para Instagram sobre nosso novo plano Pro",
});

console.log(result.output);
```

### Variável necessária

```
ANTHROPIC_API_KEY=sk-ant-...
```

---

## Fluxo de Captação de Lead (implementado)

```
Formulário público (/capture)
    ↓
POST /api/leads
    ↓
1. Insere lead na tabela `leads` (status: new)
    ↓
2. Chama qualifyLead() → Lead Qualifier Agent (Claude API)
    ↓
3. Atualiza lead com score + tier (status: qualifying)
    ↓
4. Registra a qualificação em `lead_interactions`
```

### Rotas

- **`/capture`** — formulário público (nome, email, telefone, empresa, cargo, mensagem)
- **`/api/leads`** (POST) — cria o lead e dispara qualificação automática

### Variáveis necessárias (além das já existentes)

```
SUPABASE_SERVICE_ROLE_KEY=...   # necessário para inserir lead sem sessão de usuário
ANTHROPIC_API_KEY=...           # necessário para a qualificação automática
```

⚠️ A qualificação é **best-effort**: se a IA falhar, o lead é salvo do mesmo jeito (com score 0 / tier padrão), sem bloquear o formulário.

---

## Testar localmente

```bash
cd apps/growth-dashboard
npm install
npm run dev
```

Acesse `http://localhost:3001/capture`, preencha e envie. Depois confira em `http://localhost:3001` (dashboard) — o lead deve aparecer na tabela e no pipeline.
