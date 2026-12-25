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

## Rodar localmente

Como é um app estático, basta abrir `index.html` no navegador ou servir a pasta:

```bash
python3 -m http.server 4173
```

Depois acesse `http://localhost:4173`.

## Próxima etapa para dados ao vivo

Os portais são abertos por links parametrizados, pois scraping direto no navegador é bloqueado por CORS e pode contrariar os termos de uso de cada portal. Para resultados reais dentro do app, conecte um backend a APIs autorizadas, feeds de imobiliárias ou integrações de parceiros, mantendo as credenciais no servidor.
