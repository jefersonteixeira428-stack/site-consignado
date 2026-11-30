# Consigna+ — Landing page de captura (consignado)

Site estático, sem build e sem dependências. Abre direto no navegador ou em qualquer
hospedagem estática (Netlify, Vercel, Cloudflare Pages, GitHub Pages, Hostinger).

```
consignado/
├── index.html                  # landing page
├── politica-de-privacidade.html
├── assets/
│   ├── styles.css
│   └── app.js                  # config + formulário + WhatsApp
└── README.md
```

---

## 1. Trocar o número do WhatsApp (obrigatório)

Abra `assets/app.js` e edite o topo:

```js
const CONFIG = {
  whatsapp: '5564992300734',        // 55 + DDD + número, só dígitos
  whatsappLabel: '(64) 99230-0734', // como aparece no rodapé
  ...
};
```

Um único ponto muda todos os botões: header, cards, faixa final, botão flutuante e rodapé.

## 2. O que o formulário faz

1. Valida nome, WhatsApp (10–11 dígitos), modalidade e o aceite da LGPD.
2. Salva o lead em `localStorage` (`consigna_leads`, últimos 200) — backup local no navegador.
3. Se `CONFIG.webhook` estiver preenchido, envia o lead em JSON via `POST`.
4. Abre o WhatsApp com a mensagem já montada:

```
Olá! Vim pelo site e quero simular um empréstimo consignado.

Nome: Maria Silva
WhatsApp: (11) 98888-7777
Modalidade: Consignado INSS
Valor desejado: R$ 5.000

Origem: seusite.com.br
```

Cada card de modalidade também tem botão que abre o WhatsApp com texto específico.

### Receber leads fora do WhatsApp

Preencha `CONFIG.webhook` com um endpoint que aceite `POST` JSON:

| Opção | Como |
|---|---|
| Google Sheets | Apps Script com `doPost` gravando na planilha |
| n8n / Make / Zapier | Webhook node → planilha, CRM ou Telegram |
| Formspree | `https://formspree.io/f/SEU_ID` |
| Backend próprio | `POST /leads` devolvendo 200 |

Payload enviado:

```json
{
  "nome": "Maria Silva",
  "tel": "(11) 98888-7777",
  "modalidade": "Consignado INSS",
  "valor": "R$ 5.000",
  "lgpd": true,
  "ts": "2026-11-30T12:00:00.000Z",
  "page": "https://seusite.com.br/",
  "ref": "https://google.com/",
  "utm": "utm_source=google&utm_medium=cpc"
}
```

## 3. Analytics e pixel (opcional)

No mesmo `CONFIG`:

```js
ga4: 'G-XXXXXXXXXX',
metaPixel: '000000000000000',
```

Eventos disparados: `lead_submit` (com modalidade e valor) e `whatsapp_click`.
Sem ID preenchido, nenhum script de terceiro é carregado.

## 4. Rodar localmente

```bash
# opção 1 — abrir direto
start index.html

# opção 2 — servidor local (recomendado para testar o formulário)
python -m http.server 5173
# http://localhost:5173
```

## 5. Publicar

| Plataforma | Passo |
|---|---|
| Netlify Drop | arraste a pasta `consignado` em app.netlify.com/drop |
| Vercel | `npx vercel --prod` dentro da pasta |
| Cloudflare Pages | upload direto ou conecte o repositório |
| GitHub Pages | commit na branch `gh-pages`, Settings → Pages |
| Hospedagem tradicional | suba os arquivos via FTP para `public_html` |

Depois de publicar: configure o domínio, ative HTTPS e atualize as URLs absolutas
(OG tags e canonical) se quiser SEO.

## 6. Antes de anunciar — checklist

- [ ] Número de WhatsApp real em `CONFIG.whatsapp`
- [ ] CNPJ, razão social e endereço no rodapé (substituir placeholders)
- [ ] E-mail de contato e do DPO reais
- [ ] Revisar a Política de Privacidade com apoio jurídico
- [ ] Confirmar taxas e condições reais com os bancos parceiros
- [ ] Revisar os números de prova social (+12 mil, 4,9/5) ou remover
- [ ] Google Ads: campanhas de crédito consignado exigem informações de taxa e
      identificação do correspondente — conferir a política de serviços financeiros
- [ ] Testar o formulário no celular (Android e iPhone)
- [ ] Testar o link `wa.me` com o número no formato internacional

## 7. Pontos de atenção

**Placeholders que precisam ser trocados:** telefone, e-mail, CNPJ, endereço e os
números de prova social. Os textos de taxa estão genéricos de propósito — publicidade
de crédito no Brasil precisa informar taxa, prazo e CET de forma clara; não invente
número, pegue com o banco parceiro.

**Anti-golpe:** o site afirma que nada é cobrado antecipadamente. Mantenha isso
verdadeiro — pedido de PIX antes da liberação é o golpe mais comum no setor e
destrói a reputação do domínio.

**WhatsApp:** se o volume crescer, migre para a API oficial (Cloud API) e mantenha
este formulário como entrada; o `wa.me` continua funcionando como fallback.

## 8. Personalização rápida

| O que mudar | Onde |
|---|---|
| Cores | `:root` em `assets/styles.css` (`--navy`, `--wa`, `--accent`) |
| Nome da marca | `index.html` (`.brand__text`) e `assets/app.js` não usa marca |
| Modalidades | `<select id="modalidade">` e os cards em `#modalidades` |
| Perguntas do FAQ | bloco `<details class="faq">` |
| Textos do hero | seção `.hero__copy` |

---

Sem etapa de build: editar arquivo → recarregar página. Se publicar via CDN,
invalide o cache ao trocar `styles.css` ou `app.js`.
