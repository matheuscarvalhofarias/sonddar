# Sonddar Sat — site institucional

Site institucional da **Sonddar Sat**, empresa de rastreamento veicular de Brasília/DF: monitoramento em tempo real, bloqueio remoto e recuperação de veículos, com atendimento 24h.

**Demo:** https://matheuscarvalhofarias.github.io/sonddar/

![Mockup da plataforma Sonddar](assets/sonddar-mockup.jpg)

## Stack

- HTML, CSS e JavaScript puro (sem framework e sem etapa de build)
- [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) para o mini mapa em tema dark
- Ícones [Iconify](https://iconify.design/) vendorizados em `assets/vendor/` (sem dependência de npm em runtime)
- Vídeo de hero comprimido (24 MB → 3,2 MB) com `autoplay muted loop playsinline`

## Performance

PageSpeed Insights (18/12/2026), mobile e desktop: **100 em Performance, Acessibilidade, Boas Práticas e SEO** — LCP de 0,9s, CLS 0 e TBT 0ms no mobile.

## Como rodar

Abra o `index.html` em um navegador, ou sirva a pasta com qualquer servidor estático:

```bash
npx serve .
```

## Estrutura

```
index.html      página única (hero, soluções, recursos, plataforma, sobre, contato)
styles.css      estilos
script.js       interações e mini mapa Mapbox
assets/         imagens, vídeo do hero e ícones vendorizados
robots.txt      SEO
sitemap.xml     SEO
```

## Contatos e links

Os links de WhatsApp, área do cliente e endereço usam os dados públicos da Sonddar Sat. Confira esses dados antes de publicar em produção.
