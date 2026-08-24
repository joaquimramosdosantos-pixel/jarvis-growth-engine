# 🎵 Integração com TikTok

## Dois registros diferentes — não confundir

Diferente da Meta (Instagram + Facebook no mesmo App), o TikTok tem
**duas plataformas de desenvolvedor separadas**, cada uma com seu
próprio cadastro e credenciais:

| Objetivo | Onde cadastrar | Usado por |
|---|---|---|
| Publicar conteúdo (vídeos) | [developers.tiktok.com](https://developers.tiktok.com) → produto "Content Posting API" | `content-studio` |
| Anúncios pagos | [ads.tiktok.com](https://ads.tiktok.com) → Business Center → Marketing API | `campaign-manager` |

## ⚠️ Restrição importante do Content Posting API

Apps novos no TikTok Developers nascem **"não auditados"**. Nesse
estado, só é possível publicar vídeos como **privado** (`SELF_ONLY` —
só quem está logado na conta vê). Publicação **pública** só funciona
depois que o TikTok aprova o app numa auditoria — processo que não
está sob nosso controle e pode levar semanas.

Isso não é um bug do código — é uma trava da própria plataforma,
pensada para evitar spam de apps recém-criados. `publishVideoToTikTok()`
já usa `SELF_ONLY` como padrão por esse motivo — só mude pra
`PUBLIC_TO_EVERYONE` depois de confirmar que o app foi auditado.

## Variáveis de ambiente

**`content-studio/.env.local`** (publicação de conteúdo):
```
TIKTOK_ACCESS_TOKEN=
```

**`campaign-manager/.env.local`** (anúncios):
```
TIKTOK_ADVERTISER_ID=
TIKTOK_MARKETING_ACCESS_TOKEN=
```

## O que já está implementado

- `publishVideoToTikTok()` (`packages/ai-core/publish-content.ts`) —
  publica vídeo via Content Posting API (fluxo assíncrono: inicia a
  publicação, consulta o status; não espera o processamento terminar)
- `createTikTokAdCampaign()`, `getTikTokAdInsights()`,
  `updateTikTokCampaignStatus()` (`packages/ai-core/tiktok-ads-client.ts`)
  — mesmo padrão do cliente da Meta
- `planAndCreateTikTokAdCampaign()` (`packages/ai-core/manage-traffic.ts`)
  — Traffic Manager Agent escolhe objetivo/orçamento, cria a campanha
  **sempre pausada** (`DISABLE`) por segurança, igual à Meta
- `/api/ads/create` no `campaign-manager` aceita `platform: "tiktok"`
  no corpo da requisição (padrão continua sendo `"meta"` se omitido)

## O que falta (depende das contas/auditoria, não é código pendente)

- Testar publicação real (precisa do app aprovado, ou aceitar
  `SELF_ONLY` para testes)
- UI no `content-studio` pra escolher TikTok como canal do carrossel/vídeo
  (hoje só Instagram/Facebook aparecem no seletor de canal)
- Passar as chamadas de TikTok pelo Governance Engine da mesma forma que
  o carrossel do Instagram/Facebook já passa (`content.publish`,
  `ads.create`) — a integração em si não muda, só falta conectar o fio
