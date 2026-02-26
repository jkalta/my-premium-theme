# LuxeFit — Custom Shopify Liquid Theme

A high-performance, bespoke Shopify storefront built from scratch using Liquid, JSON templates, and Vanilla JavaScript. Part 1 of a two-part full-stack Shopify platform.

> **Live Store:** [luxefit-dev.myshopify.com](https://luxefit-dev.myshopify.com)
> **Part 2 — Inventory Intelligence App:** [github.com/jkalta/inventory-intelligence](https://github.com/jkalta/inventory-intelligence)




## Overview

This is not a modified template — it is a ground-up custom theme built to demonstrate modular Shopify architecture, AJAX cart interactions, Metafields integration, and performance-first image loading.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Templating | Shopify Liquid |
| Page Architecture | JSON Templates + Section files |
| Styling | Custom CSS with design tokens |
| JavaScript | Vanilla JS — no frameworks |
| APIs | Shopify Cart AJAX API, Predictive Search API |
| Fonts | Cormorant Garamond + Jost (Google Fonts) |
| Hosting | Shopify CDN |
| CI/CD | GitHub → Shopify Theme Integration |

---

## Features

### 1. Modular JSON Template Architecture
Each page is defined by a JSON template that wires independent section files together. Sections are fully configurable in the Shopify Theme Editor without touching code.

```
templates/
├── index.json         ← home-hero + featured-products
├── collection.json    ← collection-grid
├── product.json       ← product-hero + technical-specs + related-products
└── cart.json          ← cart-page
```

### 2. Quick-Add to Cart Drawer
A slide-in drawer triggered from any page that:
- Hits `/search/suggest.json` with 300ms debounce
- Strips query params from URLs before fetching `/products/handle.js`
- Resolves real variant IDs for each search result
- Adds to cart via `/cart/add.js` with no page reload
- Animates the cart bubble count on success

```javascript
async search(query) {
  const res  = await fetch(`/search/suggest.json?q=${query}&resources[type]=product`);
  const data = await res.json();

  // Enrich each result with real variant ID
  const enriched = await Promise.all(
    products.map(async (p) => {
      const cleanUrl = p.url.split('?')[0]; // strip query params
      const pData    = await (await fetch(`${cleanUrl}.js`)).json();
      return { ...p, variantId: pData.variants?.[0]?.id };
    })
  );
}
```

### 3. Technical Specifications via Metafields
Product specs stored in `product.metafields.custom.specs` as pipe-separated values, rendered as a clean table:

```liquid
{%- assign specs = product.metafields.custom.specs.value | split: '|' -%}
{%- for spec in specs -%}
  {%- assign parts = spec | split: ': ' -%}
  <div class="specs-row">
    <span class="specs-label">{{ parts[0] }}</span>
    <span class="specs-value">{{ parts[1] }}</span>
  </div>
{%- endfor -%}
```

### 4. Performance Optimizations (LCP < 1.2s)
- Hero image preloaded via `<link rel="preload">` on product pages only
- `fetchpriority="high"` on the LCP image element
- Responsive `srcset` with 640w and 1200w variants
- `defer` on all JavaScript — zero parser-blocking scripts
- All styles served via Shopify CDN — no external requests
- Lazy loading on all below-fold images

```liquid
{%- if template == 'product' -%}
  <link rel="preload" as="image" href="{{ hero_img }}">
{%- endif -%}

<img
  src="{{ img_lg }}"
  srcset="{{ img_sm }} 640w, {{ img_lg }} 1200w"
  sizes="(max-width: 768px) 100vw, 50vw"
  fetchpriority="high"
  loading="eager"
  decoding="sync">
```

---

## Pages

| Page | Template | Sections |
|---|---|---|
| Homepage | `index.json` | `home-hero`, `featured-products` |
| All Products | `collection.json` | `collection-grid` |
| Product | `product.json` | `product-hero`, `technical-specs`, `related-products` |
| Cart | `cart.json` | `cart-page` |

---

## File Structure

```
my-premium-theme/
├── assets/
│   ├── theme.css              ← Global styles, design tokens, all page styles
│   ├── quick-add.css          ← Drawer + cart bubble styles
│   └── quick-add.js           ← Predictive search + AJAX cart logic
├── layout/
│   └── theme.liquid           ← HTML shell, header, footer, drawer markup
├── sections/
│   ├── home-hero.liquid       ← Homepage hero banner
│   ├── featured-products.liquid
│   ├── collection-grid.liquid
│   ├── product-hero.liquid    ← Product image, title, price, ATC button
│   ├── technical-specs.liquid ← Metafields-powered specs table
│   ├── related-products.liquid
│   └── cart-page.liquid       ← Cart items, summary, checkout
├── templates/
│   ├── index.json
│   ├── collection.json
│   ├── product.json
│   └── cart.json
└── config/
    └── settings_schema.json
```

---

## Design System

| Token | Value | Usage |
|---|---|---|
| `--black` | `#0a0a0a` | Header, footer background |
| `--charcoal` | `#1a1a1a` | Primary buttons, body text |
| `--gold` | `#c9a84c` | Logo, accents, CTAs |
| `--gold-light` | `#e8c96d` | Hover states |
| `--ivory` | `#faf8f4` | Page background |
| `--font-display` | Cormorant Garamond | Headings, product titles |
| `--font-body` | Jost | Navigation, body text |

---

## Local Development

```bash
# Install Shopify CLI
npm install -g @shopify/cli @shopify/theme

# Authenticate
shopify auth login --store luxefit-dev.myshopify.com

# Start local dev server with hot reload
shopify theme dev --store luxefit-dev.myshopify.com
```

---

## CI/CD Pipeline

Every push to `main` automatically deploys to the Shopify store via the native GitHub integration — no build step required.

```
Local changes
    ↓
git push origin main
    ↓
Shopify detects push via GitHub integration
    ↓
Theme files updated on luxefit-dev.myshopify.com
    ↓
Live within seconds
```

**Setup:** Shopify Admin → Online Store → Themes → Add Theme → Connect from GitHub

---

## Metafield Setup

To add Technical Specifications to any product:

1. **Shopify Admin → Settings → Custom data → Products → Add definition**
   - Name: `Specs`
   - Namespace and key: `custom.specs`
   - Type: Single line text
2. **Admin → Products → any product → scroll to bottom → Specs field**
3. Enter pipe-separated values:
   ```
   Weight: 1.4 kg|Length: 159 cm|Width: 26 cm|Material: Carbon Fibre|Flex: Medium
   ```

---

## Related Project

This theme is Part 1 of a two-part full-stack Shopify platform.

**Part 2 — Inventory Intelligence App** monitors this store's inventory in real time. When stock drops below 5 units on any product it automatically raises the price by 10% via GraphQL, adds a `low-stock` tag, and logs every change to a PostgreSQL audit trail.

→ [View the Inventory Intelligence App](https://github.com/jkalta/inventory-intelligence)
→ [View Proof of Backend Working](https://github.com/jkalta/inventory-intelligence#proof-of-work)
