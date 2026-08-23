# 🚀 Publicação Automática de Carrossel

## Fluxo completo, sem clique manual

```
Content Strategist (arco narrativo)
    ↓
Copywriter (texto de cada slide + legenda)
    ↓
Creative Agent (estilo visual + nota por slide)
    ↓
generateImage() por slide (OpenAI gpt-image-2 / Gemini Imagen)
    ↓
Upload de cada imagem para o Supabase Storage (Platform Data Layer,
via jarvis-core) — necessário porque a Meta Graph API exige URL
pública, não aceita base64
    ↓
publishCarouselToInstagram() ou publishCarouselToFacebook()
(Meta Graph API — fluxo real de 3 etapas: criar item de carrossel por
imagem, criar container-pai, publicar)
    ↓
Post real no ar
```

Tudo isso acontece com **um único clique** em "Gerar carrossel", se a
opção "Automatizar tudo" estiver marcada.

## Onde configurar

**`apps/content-studio/.env.local`**:
```
META_ACCESS_TOKEN=            # o mesmo token usado no campaign-manager
META_BUSINESS_ACCOUNT_ID=     # ID da conta comercial do Instagram, ou da Página do Facebook
JARVIS_SERVICE_KEY=           # idêntica à do jarvis-core e dos outros apps
```

Sem essas variáveis, a geração de texto/imagem continua funcionando
normalmente — só a publicação automática fica indisponível, com uma
mensagem de erro clara na tela (não trava o resto do fluxo).

## Como conseguir as credenciais da Meta

1. Acesse [developers.facebook.com](https://developers.facebook.com) →
   crie um app do tipo "Business"
2. Adicione o produto **Instagram Graph API** (ou Marketing API, se for
   publicar em Página do Facebook)
3. Gere um **token de acesso de longa duração** vinculado à sua Página/
   Conta Comercial do Instagram
4. `META_BUSINESS_ACCOUNT_ID`:
   - Para Instagram: o **Instagram Business Account ID** (não é o
     username, é um número — pegue via Graph API Explorer ou nas
     configurações da conta comercial)
   - Para Facebook: o **ID da Página**

⚠️ Isso é uma integração real, publicando de verdade na conta configurada
— teste primeiro numa conta de testes, não na conta principal do negócio,
até confiar no fluxo.

## Limites da API respeitados

- Carrossel: mínimo 2, máximo 10 imagens (limite da própria Meta Graph
  API — o sistema recusa e avisa antes de tentar, se sair desse
  intervalo)
- Se alguma imagem falhar ao gerar, o sistema segue com as que
  funcionaram (desde que sobrem pelo menos 2) — os erros de cada slide
  ficam registrados na resposta (`uploadErrors`)

## Onde as imagens ficam armazenadas

Bucket público `content-images` no Supabase Storage do projeto do
`jarvis-core` (criado automaticamente na primeira publicação, se ainda
não existir). As imagens ficam publicamente acessíveis por link — é
assim que a Meta consegue buscá-las para processar o carrossel.

## Modo manual (sem automação total)

Se preferir revisar antes de publicar: **não marque** "Automatizar
tudo". O carrossel e as imagens são gerados normalmente, e aparece um
botão **"Publicar agora"** — só habilitado depois de gerar pelo menos 2
imagens — pra você decidir quando publicar de verdade.
