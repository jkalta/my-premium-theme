class QuickAddDrawer {
  constructor() {
    this.drawer      = document.getElementById('quick-add-drawer');
    this.overlay     = document.getElementById('drawer-overlay');
    this.searchInput = document.getElementById('quick-add-search');
    this.results     = document.getElementById('quick-add-results');
    this.cartBubble  = document.getElementById('cart-count');
    this.timer       = null;
    this.bindEvents();
  }

  bindEvents() {
    document.querySelectorAll('[data-quick-add-trigger]')
      .forEach(btn => btn.addEventListener('click', () => this.open()));

    this.overlay.addEventListener('click', () => this.close());

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close();
    });

    this.searchInput.addEventListener('input', e => {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.search(e.target.value.trim()), 300);
    });
  }

  open() {
    this.drawer.classList.add('is-open');
    this.overlay.classList.add('is-visible');
    setTimeout(() => this.searchInput.focus(), 150);
  }

  close() {
    this.drawer.classList.remove('is-open');
    this.overlay.classList.remove('is-visible');
    this.searchInput.value = '';
    this.results.innerHTML = '';
  }

  async search(query) {
    if (query.length < 2) {
      this.results.innerHTML = '';
      return;
    }

    this.results.innerHTML = '<p class="qa-loading">Searching…</p>';

    try {
      // Step 1: Predictive search to find matching products
      const params = new URLSearchParams({
        'q': query,
        'resources[type]': 'product',
        'resources[limit]': '6'
      });

      const res  = await fetch(`/search/suggest.json?${params}`);
      if (!res.ok) throw new Error(`Search failed: ${res.status}`);

      const data     = await res.json();
      const products = data?.resources?.results?.products ?? [];
      console.log('Raw search data:', JSON.stringify(data));  // ADD THIS
      console.log('Products found:', products.length);  

      if (products.length === 0) {
        this.results.innerHTML = '<p class="qa-empty">No products found.</p>';
        return;
      }

      // Step 2: For each product, fetch its first available variant ID
      const enriched = await Promise.all(
        products.map(async (p) => {
          try {
            // Strip query params from URL before fetching product JSON
            const cleanUrl = p.url.split('?')[0];
            const pRes  = await fetch(`${cleanUrl}.js`);
            const pData = await pRes.json();
            console.log('Product JSON for', p.title, ':', pData.variants);
            return {
              title:     p.title,
              image:     p.featured_image?.url ?? p.image,
              price:     p.price,
              url:       cleanUrl,
              variantId: pData.variants?.[0]?.id ?? null
            };
          } catch (err) {
            console.error('Failed to fetch product:', p.url, err);
            return {
              title:     p.title,
              image:     p.featured_image?.url ?? p.image,
              price:     p.price,
              url:       p.url.split('?')[0],
              variantId: null
            };
          }
        })
      );

      this.results.innerHTML = enriched.map(p => {
        const image = p.image ?? '';
        const imgTag = image
          ? `<img src="${image}" alt="${p.title}" loading="lazy">`
          : `<div class="qa-no-img"></div>`;

        return `
          <div class="qa-row">
            ${imgTag}
            <div class="qa-info">
              <span class="qa-title">${p.title}</span>
              <span class="qa-price">${p.price}</span>
            </div>
            <button class="qa-btn"
              data-variant-id="${p.variantId}"
              data-product-url="${p.url}"
              onclick="window.quickAdd.addToCart(this)">
              Add
            </button>
          </div>
        `;
      }).join('');

    } catch (err) {
      console.error('Quick-add search error:', err);
      this.results.innerHTML = '<p class="qa-empty">Something went wrong. Try again.</p>';
    }
  }

  async addToCart(btn) {
    const variantId = btn.dataset.variantId;
    console.log('Variant ID:', variantId); // ADD THIS LINE

    // If no variant ID resolved, go to product page as last resort
    if (!variantId || variantId === 'null') {
      window.location.href = btn.dataset.productUrl;
      return;
    }

    btn.textContent = 'Adding…';
    btn.disabled = true;

    try {
      const res = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: parseInt(variantId), quantity: 1 })
      });

      if (!res.ok) throw new Error('Cart add failed');

      await this.refreshCartCount();
      btn.textContent = '✓ Added';
      setTimeout(() => {
        btn.textContent = 'Add';
        btn.disabled = false;
      }, 2000);

    } catch (err) {
      console.error('Add to cart error:', err);
      btn.textContent = 'Error';
      setTimeout(() => {
        btn.textContent = 'Add';
        btn.disabled = false;
      }, 2000);
    }
  }

  async refreshCartCount() {
    try {
      const cart = await (await fetch('/cart.js')).json();
      if (this.cartBubble) {
        this.cartBubble.textContent = cart.item_count;
        this.cartBubble.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }],
          { duration: 400, easing: 'ease-in-out' }
        );
      }
    } catch (err) {
      console.error('Cart refresh error:', err);
    }
  }
}

window.quickAdd = new QuickAddDrawer();