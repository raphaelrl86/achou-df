# Achou DF

Aplicação front-end de busca unificada de imóveis para Brasília e Distrito Federal.

## O que já funciona

- Alternância entre comprar e alugar.
- Filtros por localização, tipo, faixa de preço, quartos e região.
- Ordenação por relevância e preço.
- Cards de imóveis demonstrativos para apresentar a experiência.
- Favoritos persistidos no navegador com `localStorage`.
- Links de busca para DFimóveis, 61 Imóveis, Imoble, OLX, ZAP Imóveis e QuintoAndar.
- Layout responsivo para desktop e celular.

## Backend seguro

O app agora inclui `backend/server.py`, que:

- expõe `GET /api/search` e `GET /api/health`;
- consulta somente endpoints configurados pelo operador (`PROPERTY_FEED_URLS` e `PARTNER_API_URL`);
- normaliza feeds JSON de imobiliárias e respostas comuns de APIs de parceiros;
- envia filtros de Brasília para a API parceira;
- mantém `PARTNER_API_TOKEN` exclusivamente no servidor;
- aplica timeout e cache curto para proteger o app e os provedores;
- não faz scraping de portais nem contorna autenticação ou termos de uso.

Copie `.env.example` para `.env` no servidor e preencha apenas integrações para as quais você tenha autorização contratual. Exemplo:

```bash
PROPERTY_FEED_URLS=https://parceiro.exemplo.com/feed.json
PARTNER_API_URL=https://api.parceiro.exemplo.com/v1/properties
PARTNER_API_TOKEN=token-do-servidor
```

## Rodar localmente

Como é um app estático, basta abrir `index.html` no navegador ou servir a pasta:

```bash
python3 backend/server.py
```

Depois acesse `http://localhost:4173`.

## Próxima etapa para dados ao vivo

Sem endpoints configurados, o front-end usa os cards demonstrativos para permitir desenvolvimento e demonstração. Para resultados reais, conecte feeds/API autorizados no `.env`; os portais públicos continuam disponíveis como links de descoberta, sem scraping direto no navegador.
