/* ========================================================================= */
/* MR. JAK'S SMASH BURGER – MALMÖ (app.js)                                   */
/* ========================================================================= */

(() => {
  'use strict';

  /* -----------------------------------------------------------------------
   * 1. SUPABASE YAPILANDIRMASI (Gelecekteki canlı veritabanı bağlantısı)
   * --------------------------------------------------------------------- */
  const SUPABASE_URL = 'https://DIN-PROJEKT-ID.supabase.co';
  const SUPABASE_ANON_KEY = 'DIN-SUPABASE-ANON-NYCKEL';
  const CART_STORAGE_KEY = 'mr_jaks_malmo_cart_v1';

  let supabaseClient = null;
  if (
    window.supabase &&
    typeof window.supabase.createClient === 'function' &&
    !SUPABASE_URL.includes('DIN-PROJEKT-ID') &&
    !SUPABASE_ANON_KEY.includes('DIN-SUPABASE-ANON-NYCKEL')
  ) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  /* -----------------------------------------------------------------------
   * 2. ÖZELLEŞTİRME SEÇENEKLERİ (Soğan / Malzeme / Sos / Ekstra)
   * --------------------------------------------------------------------- */
  const CUSTOMIZATION_GROUPS_BY_CATEGORY = {
    'Smash Burgare': [
      {
        id: 'onion',
        title: 'Lök & tillbehör på burgaren',
        type: 'single',
        options: [
          { id: 'med-lok', label: 'Med lök & saltgurka', price_delta_sek: 0, defaultSelected: true },
          { id: 'utan-lok', label: 'Utan lök', price_delta_sek: 0 },
          { id: 'utan-gurka', label: 'Utan saltgurka', price_delta_sek: 0 },
          { id: 'extra-picklad-rod', label: 'Extra picklad rödlök', price_delta_sek: 8 }
        ]
      },
      {
        id: 'sauce',
        title: 'Såspreferens',
        type: 'single',
        options: [
          { id: 'standard-jak', label: 'Standard JAK-sås', price_delta_sek: 0, defaultSelected: true },
          { id: 'extra-jak', label: 'Extra JAK-sås', price_delta_sek: 10 },
          { id: 'tryffelmajo', label: 'Tryffelmajo', price_delta_sek: 12 },
          { id: 'chili-majo', label: 'Chili-majo', price_delta_sek: 12 },
          { id: 'utan-sas', label: 'Utan sås', price_delta_sek: 0 }
        ]
      },
      {
        id: 'extras',
        title: 'Extra pålägg & bröd',
        type: 'multi',
        options: [
          { id: 'extra-cheddar', label: 'Extra cheddar', price_delta_sek: 15 },
          { id: 'extra-patty', label: 'Extra smash-kött (90g)', price_delta_sek: 35 },
          { id: 'extra-jalapeno', label: 'Extra jalapeño', price_delta_sek: 10 },
          { id: 'glutenfritt-brod', label: 'Glutenfritt bröd', price_delta_sek: 15 }
        ]
      }
    ],
    'Loaded Fries': [
      {
        id: 'fries-topping',
        title: 'Lök & hetta',
        type: 'single',
        options: [
          { id: 'standard-topp', label: 'Standard topping', price_delta_sek: 0, defaultSelected: true },
          { id: 'utan-lok-fries', label: 'Utan lök', price_delta_sek: 0 },
          { id: 'extra-jalapeno-fries', label: 'Extra jalapeño', price_delta_sek: 10 }
        ]
      },
      {
        id: 'fries-sauce',
        title: 'Extra sås & ost',
        type: 'multi',
        options: [
          { id: 'extra-cheddar-sas', label: 'Extra varm cheddarsås', price_delta_sek: 15 },
          { id: 'extra-jak-fries', label: 'Extra JAK-sås', price_delta_sek: 10 },
          { id: 'tryffelmajo-fries', label: 'Tryffelmajo på sidan', price_delta_sek: 12 }
        ]
      }
    ],
    'Tillbehör & Såser': [
      {
        id: 'dip-note',
        title: 'Servering',
        type: 'single',
        options: [
          { id: 'standard-dip', label: 'Standard servering', price_delta_sek: 0, defaultSelected: true },
          { id: 'dubbel-portion', label: 'Dubbel portion', price_delta_sek: 20 }
        ]
      }
    ],
    'Shakes & Dryck': [
      {
        id: 'drink-choice',
        title: 'Val & smak',
        type: 'single',
        options: [
          { id: 'standard-drink', label: 'Standard servering', price_delta_sek: 0, defaultSelected: true },
          { id: 'utan-is', label: 'Utan is', price_delta_sek: 0 },
          { id: 'laktosfri-shake', label: 'Laktosfri bas (shakes)', price_delta_sek: 10 }
        ]
      }
    ]
  };

  /* -----------------------------------------------------------------------
   * 3. YEREL İSVEÇÇE MENÜ YEDEK VERİSİ & ÖZEL SVG MUTFAK GÖRSELLERİ
   * --------------------------------------------------------------------- */
  const FALLBACK_MENU_ITEMS = [
    {
      id: 'jak-original',
      name: 'The Original JAK Smash',
      category: 'Smash Burgare',
      price_sek: 129,
      tag: 'Bästsäljare',
      is_spicy: false,
      description:
        'Dubbel smashad skånsk högrev, dubbel lagrad cheddar, krispig saltgurka, finhackad gul lök och hemlagad JAK-sås i rostat potatisbröd.',
      image_url: 'assets/images/burger_classic_jak_1796990172051.jpg',
      svg_type: 'burger'
    },
    {
      id: 'malmo-hot-chili',
      name: 'Malmö Hot Chili Smash',
      category: 'Smash Burgare',
      price_sek: 139,
      tag: 'Stark',
      is_spicy: true,
      description:
        'Dubbel nötpuck med smält pepper jack-ost, färsk skivad jalapeño, krispig schalottenlök och rökig chiliglaze.',
      image_url: 'assets/images/burger_spicy_chili_1796990172355.jpg',
      svg_type: 'burger'
    },
    {
      id: 'truffle-shroom',
      name: 'Truffle & Shroom Smash',
      category: 'Smash Burgare',
      price_sek: 149,
      tag: 'Kockens Val',
      is_spicy: false,
      description:
        'Karamelliserad svensk högrev, smält gruyèreost, smörstekta skogschampinjoner, rostad vitlökstryffelmajo och rucola.',
      image_url: 'assets/images/burger_truffle_shroom_1796990173294.jpg',
      svg_type: 'burger'
    },
    {
      id: 'green-crispy-smash',
      name: 'Green Crispy Smash',
      category: 'Smash Burgare',
      price_sek: 135,
      tag: 'Vegetariskt Alternativ',
      is_spicy: false,
      description:
        'Krispigt smashad växtbaserad biff med smält cheddar, söt karamelliserad lök, picklad rödlök och klassisk JAK-sås.',
      image_url: '',
      svg_type: 'veggie-burger'
    },
    {
      id: 'loaded-jak-fries',
      name: 'Loaded JAK Smash Fries',
      category: 'Loaded Fries',
      price_sek: 89,
      tag: 'Bästsäljare',
      is_spicy: false,
      description:
        'Krispiga pommes med skal, varm cheddarsås, hackat krispigt smash-kött, picklad rödlök, jalapeños och JAK-sås.',
      image_url: 'assets/images/loaded_smash_fries_1796990175603.jpg',
      svg_type: 'fries'
    },
    {
      id: 'cheddar-bacon-fries',
      name: 'Crispy Cheddar Fries',
      category: 'Loaded Fries',
      price_sek: 59,
      tag: 'Vegetariskt Alternativ',
      is_spicy: false,
      description:
        'Dubbelstekta krispiga pommes kryddade med flingsalt och serverade med vår varma, lena lagrade cheddarsås och gräslök.',
      image_url: '',
      svg_type: 'cheddar-fries'
    },
    {
      id: 'jak-sauce-dip',
      name: 'Hemlagad JAK-Sås',
      category: 'Tillbehör & Såser',
      price_sek: 22,
      tag: 'Kockens Val',
      is_spicy: false,
      description:
        'En generös dippskål med vår krämiga signatursås på rostad vitlök, dillgurka och rökig paprika.',
      image_url: '',
      svg_type: 'dip-classic'
    },
    {
      id: 'truffle-chili-duo',
      name: 'Tryffelmajo & Chili-Dipp',
      category: 'Tillbehör & Såser',
      price_sek: 35,
      tag: 'Stark',
      is_spicy: true,
      description:
        'Kombinationspaket med rostad vitlökstryffelmajo och kryddig jalapeño-sås. Perfekt till pommes och extra dopp.',
      image_url: '',
      svg_type: 'dip-spicy'
    },
    {
      id: 'salted-caramel-shake',
      name: 'Salted Caramel Vanilla Shake',
      category: 'Shakes & Dryck',
      price_sek: 69,
      tag: 'Bästsäljare',
      is_spicy: false,
      description:
        'Tjock hantverksshake på äkta vaniljstångsglass, vispad grädde, flingsalt och len saltkaramellsås.',
      image_url: 'assets/images/vanilla_caramel_shake_1796990175162.jpg',
      svg_type: 'shake'
    },
    {
      id: 'craft-lemonade-cola',
      name: 'Hantverkscola & Citronlemonad',
      category: 'Shakes & Dryck',
      price_sek: 39,
      tag: 'Kyld Dryck',
      is_spicy: false,
      description:
        'Iskall ekologisk craft-cola eller färskpressad citronlemonad med mynta (33 cl). Ange smakval i kommentaren.',
      image_url: '',
      svg_type: 'drink'
    }
  ];

  function buildCulinarySvg(type) {
    const palettes = {
      'veggie-burger': `
        <svg viewBox="0 0 320 240" width="100%" height="100%" aria-hidden="true">
          <defs>
            <radialGradient id="vgBg" cx="50%" cy="48%" r="58%">
              <stop offset="0%" stop-color="#2a2315"/>
              <stop offset="100%" stop-color="#121212"/>
            </radialGradient>
          </defs>
          <rect width="320" height="240" fill="url(#vgBg)"/>
          <ellipse cx="160" cy="186" rx="88" ry="14" fill="#090909" opacity="0.7"/>
          <path d="M92 108 C92 66, 228 66, 228 108 Z" fill="#D98A36"/>
          <path d="M88 112 Q125 124 160 112 Q195 124 232 112 L226 122 L94 122 Z" fill="#4E9F3D"/>
          <path d="M86 122 L234 122 L228 136 L194 130 L162 142 L130 130 L92 136 Z" fill="#FFB800"/>
          <rect x="86" y="134" width="148" height="18" rx="6" fill="#4B3222"/>
          <path d="M94 154 L226 154 C226 172, 212 178, 160 178 C108 178, 94 172, 94 154 Z" fill="#C97B2A"/>
          <circle cx="132" cy="88" r="2.2" fill="#F5E6C4"/>
          <circle cx="164" cy="80" r="2.2" fill="#F5E6C4"/>
          <circle cx="192" cy="90" r="2.2" fill="#F5E6C4"/>
        </svg>`,
      'cheddar-fries': `
        <svg viewBox="0 0 320 240" width="100%" height="100%" aria-hidden="true">
          <defs>
            <radialGradient id="cfBg" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stop-color="#2b210e"/>
              <stop offset="100%" stop-color="#121212"/>
            </radialGradient>
          </defs>
          <rect width="320" height="240" fill="url(#cfBg)"/>
          <ellipse cx="160" cy="188" rx="86" ry="12" fill="#090909" opacity="0.75"/>
          <g fill="#E5A93B" stroke="#B67818" stroke-width="1.5">
            <rect x="110" y="64" width="14" height="86" rx="4" transform="rotate(-12 117 107)"/>
            <rect x="132" y="52" width="14" height="94" rx="4" transform="rotate(-4 139 99)"/>
            <rect x="154" y="48" width="14" height="98" rx="4"/>
            <rect x="176" y="56" width="14" height="92" rx="4" transform="rotate(6 183 102)"/>
            <rect x="196" y="68" width="14" height="84" rx="4" transform="rotate(14 203 110)"/>
          </g>
          <path d="M96 128 L224 128 L208 178 L112 178 Z" fill="#232323" stroke="#3B3B3B" stroke-width="2"/>
          <path d="M116 126 Q142 146 164 130 Q186 148 206 126" fill="none" stroke="#FFB800" stroke-width="8" stroke-linecap="round"/>
        </svg>`,
      'dip-classic': `
        <svg viewBox="0 0 320 240" width="100%" height="100%" aria-hidden="true">
          <rect width="320" height="240" fill="#141414"/>
          <circle cx="160" cy="120" r="68" fill="#231B12" stroke="#362818" stroke-width="2"/>
          <circle cx="160" cy="120" r="52" fill="#E89238"/>
          <path d="M132 108 Q160 92 186 112" fill="none" stroke="#FFB800" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
          <circle cx="144" cy="126" r="3" fill="#4E9F3D"/>
          <circle cx="176" cy="116" r="2.5" fill="#FF4D00"/>
          <circle cx="162" cy="136" r="2.5" fill="#4E9F3D"/>
        </svg>`,
      'dip-spicy': `
        <svg viewBox="0 0 320 240" width="100%" height="100%" aria-hidden="true">
          <rect width="320" height="240" fill="#141414"/>
          <circle cx="118" cy="122" r="46" fill="#24201A" stroke="#383228" stroke-width="2"/>
          <circle cx="118" cy="122" r="34" fill="#E6D8B8"/>
          <circle cx="114" cy="118" r="2.2" fill="#262626"/>
          <circle cx="126" cy="128" r="2.2" fill="#262626"/>
          <circle cx="204" cy="122" r="46" fill="#291612" stroke="#45221A" stroke-width="2"/>
          <circle cx="204" cy="122" r="34" fill="#D93D1A"/>
          <circle cx="196" cy="116" r="3" fill="#FFB800"/>
          <circle cx="212" cy="128" r="3" fill="#4E9F3D"/>
        </svg>`,
      'drink': `
        <svg viewBox="0 0 320 240" width="100%" height="100%" aria-hidden="true">
          <defs>
            <radialGradient id="drBg" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stop-color="#271D12"/>
              <stop offset="100%" stop-color="#121212"/>
            </radialGradient>
          </defs>
          <rect width="320" height="240" fill="url(#drBg)"/>
          <ellipse cx="160" cy="196" rx="52" ry="9" fill="#090909" opacity="0.7"/>
          <path d="M124 62 L196 62 L184 188 L136 188 Z" fill="rgba(255,255,255,0.06)" stroke="#525252" stroke-width="2"/>
          <path d="M128 96 L192 96 L182 184 L138 184 Z" fill="#D97706" opacity="0.88"/>
          <rect x="142" y="106" width="18" height="18" rx="3" fill="rgba(255,255,255,0.28)" transform="rotate(14 151 115)"/>
          <rect x="164" y="124" width="16" height="16" rx="3" fill="rgba(255,255,255,0.24)" transform="rotate(-10 172 132)"/>
          <circle cx="188" cy="76" r="18" fill="#FFB800" opacity="0.9"/>
          <line x1="176" y1="36" x2="164" y2="144" stroke="#F5F5F5" stroke-width="4" stroke-linecap="round"/>
        </svg>`
    };
    return palettes[type] || palettes['burger'];
  }

  /* -----------------------------------------------------------------------
   * 4. UYGULAMA DURUMU (State) VE DOM REFERANSLARI
   * --------------------------------------------------------------------- */
  const state = {
    menuItems: [],
    activeCategory: 'Alla',
    cart: [],
    pickupType: 'upphamtning',
    customizingItem: null,
    selectedOptions: {}
  };

  const menuGridEl = document.getElementById('menu-grid');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const headerCartCountEl = document.getElementById('header-cart-count');
  const cartDrawerEl = document.getElementById('cart-drawer');
  const drawerBackdropEl = document.getElementById('drawer-backdrop');
  const cartItemsContainerEl = document.getElementById('cart-items-container');
  const cartUpsellContainerEl = document.getElementById('cart-upsell-container');
  const cartSubtotalEl = document.getElementById('cart-subtotal');
  const toastRegionEl = document.getElementById('toast-region');

  function loadCartFromStorage() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCartToStorage() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Gizli sekme veya kota sınırında sessiz geç
    }
  }

  /* -----------------------------------------------------------------------
   * 5. ASENKRON MENÜ YÜKLEME (Supabase'e hazır + Yedek Veri)
   * --------------------------------------------------------------------- */
  async function fetchMenuItems() {
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('menu_items')
          .select('*')
          .eq('is_available', true)
          .order('sort_order', { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
          return data;
        }
      } catch (err) {
        console.warn('[Mr. JAK] Kunde inte hämta meny från Supabase, använder lokal meny:', err);
      }
    }
    return FALLBACK_MENU_ITEMS;
  }

  /* -----------------------------------------------------------------------
   * 6. MENÜ RENDER VE KATEGORİ FİLTRELEME
   * --------------------------------------------------------------------- */
  function renderMenu() {
    const filtered =
      state.activeCategory === 'Alla'
        ? state.menuItems
        : state.menuItems.filter((item) => item.category === state.activeCategory);

    if (filtered.length === 0) {
      menuGridEl.innerHTML =
        '<div class="menu-status">Inga produkter hittades i denna kategori just nu.</div>';
      return;
    }

    menuGridEl.innerHTML = filtered
      .map((item) => {
        const mediaContent = item.image_url
          ? `
            <img
              src="${item.image_url}"
              alt="${item.name}"
              loading="lazy"
              referrerpolicy="no-referrer"
              onerror="this.style.display='none'; this.nextElementSibling.classList.add('is-visible');"
            />
            <div class="img-fallback">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#FFB800" stroke-width="1.8" aria-hidden="true">
                <path d="M4 11h16M5 11a7 7 0 0 1 14 0M5 15h14M6 15v2a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-2" />
              </svg>
              <span>${item.name}</span>
            </div>`
          : `<div class="svg-artwork">${buildCulinarySvg(item.svg_type)}</div>`;

        const tagClass = item.is_spicy ? 'card-meta-tag is-spicy' : 'card-meta-tag';

        return `
          <article class="menu-card">
            <div class="card-media">
              ${mediaContent}
            </div>
            <div class="card-body">
              <div class="card-meta">
                <span>${item.category}</span>
                ${
                  item.tag
                    ? `<span aria-hidden="true">·</span><span class="${tagClass}">${item.tag}</span>`
                    : ''
                }
              </div>
              <h3 class="card-title">${item.name}</h3>
              <p class="card-desc">${item.description}</p>
              <div class="card-footer">
                <span class="card-price tabular-nums">${item.price_sek} kr</span>
                <button
                  type="button"
                  class="btn-add"
                  data-customize-id="${item.id}"
                  aria-label="Anpassa och lägg till ${item.name}"
                >
                  Anpassa &amp; lägg till
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* -----------------------------------------------------------------------
   * 7. ÜRÜN ÖZELLEŞTİRME MODALI (Soğan / Malzeme / Sos / Ekstra)
   * --------------------------------------------------------------------- */
  function getGroupsForItem(menuItem) {
    return CUSTOMIZATION_GROUPS_BY_CATEGORY[menuItem.category] || [];
  }

  function calculateCustomizedUnitPrice(menuItem, selectedOptionsMap) {
    let total = menuItem.price_sek;
    const groups = getGroupsForItem(menuItem);

    groups.forEach((group) => {
      const chosenSet = selectedOptionsMap[group.id] || new Set();
      chosenSet.forEach((optId) => {
        const found = group.options.find((o) => o.id === optId);
        if (found) {
          total += found.price_delta_sek;
        }
      });
    });

    return total;
  }

  function collectSelectedCustomizationDetails(menuItem, selectedOptionsMap) {
    const groups = getGroupsForItem(menuItem);
    const details = [];

    groups.forEach((group) => {
      const chosenSet = selectedOptionsMap[group.id] || new Set();
      chosenSet.forEach((optId) => {
        const found = group.options.find((o) => o.id === optId);
        if (found) {
          const isNeutralDefault = found.defaultSelected && found.price_delta_sek === 0;
          if (!isNeutralDefault) {
            details.push({
              group_id: group.id,
              option_id: found.id,
              label: found.label,
              price_delta_sek: found.price_delta_sek
            });
          }
        }
      });
    });

    return details;
  }

  function renderCustomizeModalOptions() {
    const item = state.customizingItem;
    if (!item) return;

    const groups = getGroupsForItem(item);
    const container = document.getElementById('customize-options-container');

    container.innerHTML = groups
      .map((group) => {
        const chosenSet = state.selectedOptions[group.id] || new Set();
        const hint = group.type === 'multi' ? ' (flera val)' : '';

        return `
          <div>
            <div class="customize-group-title">${group.title}${hint}</div>
            <div class="option-grid">
              ${group.options
                .map((opt) => {
                  const isSelected = chosenSet.has(opt.id);
                  const deltaText =
                    opt.price_delta_sek > 0 ? `+${opt.price_delta_sek} kr` : 'Ingår';

                  return `
                    <button
                      type="button"
                      class="option-pill${isSelected ? ' is-selected' : ''}"
                      data-group-id="${group.id}"
                      data-group-type="${group.type}"
                      data-option-id="${opt.id}"
                      aria-pressed="${String(isSelected)}"
                    >
                      <span>${opt.label}</span>
                      <span class="option-delta tabular-nums">${deltaText}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    const unitPrice = calculateCustomizedUnitPrice(item, state.selectedOptions);
    document.getElementById('customize-unit-price').textContent = `${unitPrice} kr`;
  }

  function openCustomizeModal(itemId) {
    const menuItem = state.menuItems.find((m) => m.id === itemId);
    if (!menuItem) return;

    state.customizingItem = menuItem;
    state.selectedOptions = {};

    const groups = getGroupsForItem(menuItem);
    groups.forEach((group) => {
      const set = new Set();
      group.options.forEach((opt) => {
        if (opt.defaultSelected) {
          set.add(opt.id);
        }
      });
      state.selectedOptions[group.id] = set;
    });

    document.getElementById('customize-modal-category').textContent = menuItem.category;
    document.getElementById('customize-modal-title').textContent = menuItem.name;
    document.getElementById('customize-modal-desc').textContent = menuItem.description;

    renderCustomizeModalOptions();
    openModal('customize-modal');
  }

  /* -----------------------------------------------------------------------
   * 8. SEPET YÖNETİMİ, ÇAPRAZ SATIŞ VE KAYAN PANEL KONTROLÜ
   * --------------------------------------------------------------------- */
  function buildCartLineKey(menuItemId, customizations) {
    const optPart = customizations
      .map((c) => `${c.option_id}:${c.price_delta_sek}`)
      .sort()
      .join('|');
    return `${menuItemId}__${optPart || 'standard'}`;
  }

  function getCartTotalCount() {
    return state.cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  function getCartTotalSek() {
    return state.cart.reduce((sum, item) => sum + item.unit_price_sek * item.quantity, 0);
  }

  function addCustomizedItemToCart(menuItem, customizations) {
    const extraSek = customizations.reduce((acc, c) => acc + c.price_delta_sek, 0);
    const unitPriceSek = menuItem.price_sek + extraSek;
    const lineKey = buildCartLineKey(menuItem.id, customizations);

    const existing = state.cart.find((c) => c.line_key === lineKey);
    if (existing) {
      existing.quantity += 1;
    } else {
      state.cart.push({
        line_key: lineKey,
        menu_item_id: menuItem.id,
        name: menuItem.name,
        base_price_sek: menuItem.price_sek,
        unit_price_sek: unitPriceSek,
        quantity: 1,
        customizations
      });
    }

    saveCartToStorage();
    renderCart();
    showToast(`${menuItem.name} (${unitPriceSek} kr) lades till i beställningen.`, true);
  }

  function quickAddStandardItem(itemId) {
    const menuItem = state.menuItems.find((m) => m.id === itemId);
    if (!menuItem) return;
    addCustomizedItemToCart(menuItem, []);
  }

  function updateCartQuantity(lineKey, delta) {
    const index = state.cart.findIndex((c) => c.line_key === lineKey);
    if (index === -1) return;

    state.cart[index].quantity += delta;
    if (state.cart[index].quantity <= 0) {
      state.cart.splice(index, 1);
    }
    saveCartToStorage();
    renderCart();
  }

  function removeFromCart(lineKey) {
    state.cart = state.cart.filter((c) => c.line_key !== lineKey);
    saveCartToStorage();
    renderCart();
  }

  function renderCartUpsell() {
    if (state.cart.length === 0) {
      cartUpsellContainerEl.innerHTML = '';
      return;
    }

    const upsellIds = ['jak-sauce-dip', 'truffle-chili-duo', 'salted-caramel-shake'];
    const upsellItems = upsellIds
      .map((id) => state.menuItems.find((m) => m.id === id))
      .filter(Boolean);

    if (upsellItems.length === 0) {
      cartUpsellContainerEl.innerHTML = '';
      return;
    }

    cartUpsellContainerEl.innerHTML = `
      <div class="upsell-box">
        <div class="upsell-title">Lägg till extra sås eller shake?</div>
        <div class="upsell-list">
          ${upsellItems
            .map(
              (u) => `
              <div class="upsell-row">
                <span>${u.name} <strong class="tabular-nums">(${u.price_sek} kr)</strong></span>
                <button type="button" class="upsell-btn" data-quick-add="${u.id}">+ Lägg till</button>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderCart() {
    const totalCount = getCartTotalCount();
    const totalSek = getCartTotalSek();

    headerCartCountEl.textContent = String(totalCount);
    cartSubtotalEl.textContent = `${totalSek} kr`;

    if (state.cart.length === 0) {
      cartItemsContainerEl.innerHTML = `
        <div class="cart-empty">
          <p>Din varukorg är tom just nu.</p>
          <button type="button" class="btn-secondary" id="empty-browse-btn">
            Välj från menyn
          </button>
        </div>
      `;
      cartUpsellContainerEl.innerHTML = '';
      const browseBtn = document.getElementById('empty-browse-btn');
      if (browseBtn) {
        browseBtn.addEventListener('click', () => {
          closeCartDrawer();
          document.getElementById('meny').scrollIntoView({ behavior: 'smooth' });
        });
      }
      return;
    }

    cartItemsContainerEl.innerHTML = `
      <div class="cart-items">
        ${state.cart
          .map((item) => {
            const optsHtml =
              item.customizations && item.customizations.length > 0
                ? `<ul class="cart-item-options">
                    ${item.customizations
                      .map((c) => {
                        const pricePart =
                          c.price_delta_sek > 0 ? ` (+${c.price_delta_sek} kr)` : '';
                        return `<li>${c.label}${pricePart}</li>`;
                      })
                      .join('')}
                   </ul>`
                : '';

            return `
              <div class="cart-item">
                <div class="cart-item-top">
                  <div>
                    <div class="cart-item-name">${item.name}</div>
                    ${optsHtml}
                  </div>
                  <span class="cart-item-price tabular-nums">${item.unit_price_sek * item.quantity} kr</span>
                </div>
                <div class="cart-item-bottom">
                  <div class="qty-stepper" aria-label="Antal för ${item.name}">
                    <button type="button" class="qty-btn" data-qty-key="${item.line_key}" data-delta="-1" aria-label="Minska antal">-</button>
                    <span class="qty-value tabular-nums">${item.quantity}</span>
                    <button type="button" class="qty-btn" data-qty-key="${item.line_key}" data-delta="1" aria-label="Öka antal">+</button>
                  </div>
                  <button type="button" class="remove-item-btn" data-remove-key="${item.line_key}">
                    Ta bort
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    renderCartUpsell();
  }

  function openCartDrawer() {
    cartDrawerEl.classList.add('is-open');
    drawerBackdropEl.classList.add('is-open');
    cartDrawerEl.setAttribute('aria-hidden', 'false');
    drawerBackdropEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    cartDrawerEl.classList.remove('is-open');
    drawerBackdropEl.classList.remove('is-open');
    cartDrawerEl.setAttribute('aria-hidden', 'true');
    drawerBackdropEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* -----------------------------------------------------------------------
   * 9. SİPARİŞ GÖNDERİMİ (Supabase orders tablosu & Kasa/Yazıcı JSON)
   * --------------------------------------------------------------------- */
  function generateOrderCode() {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `JAK-${randomNum}`;
  }

  async function submitOrderToBackend(orderPayload) {
    console.info('[Mr. JAK POS / Supabase Order Payload]', JSON.stringify(orderPayload, null, 2));

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('orders')
        .insert([orderPayload])
        .select()
        .single();

      if (error) {
        throw error;
      }
      return data || orderPayload;
    }

    return orderPayload;
  }

  function openOrderConfirmationModal(orderData) {
    document.getElementById('modal-order-code').textContent = orderData.order_code;
    document.getElementById('modal-order-total').textContent = `${orderData.total_sek} kr`;

    const pickupLabel =
      orderData.pickup_type === 'ata_har' ? 'Äta på plats' : 'Hämta i restaurang';

    document.getElementById('modal-customer-summary').textContent =
      `${orderData.customer_name} (${orderData.customer_phone}) · ${pickupLabel}` +
      (orderData.pickup_note ? ` · Notering: ${orderData.pickup_note}` : '');

    document.getElementById('modal-receipt-lines').innerHTML = orderData.items
      .map((item) => {
        const customText =
          item.customizations && item.customizations.length > 0
            ? `<div style="font-size: 0.78125rem; color: var(--accent-cheddar); margin-top: 2px;">${item.customizations
                .map((c) => c.label)
                .join(', ')}</div>`
            : '';

        return `
          <li class="receipt-line">
            <div>
              <span><strong>${item.quantity} ×</strong> ${item.name}</span>
              ${customText}
            </div>
            <span class="tabular-nums">${item.line_total_sek} kr</span>
          </li>
        `;
      })
      .join('');

    document.getElementById('modal-json-preview').textContent = JSON.stringify(
      orderData,
      null,
      2
    );

    openModal('order-modal');
  }

  /* -----------------------------------------------------------------------
   * 10. MODALLAR & SAĞ ALT BİLDİRİM (TOAST) YARDIMCILARI
   * --------------------------------------------------------------------- */
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function showToast(message, isAccent = false) {
    const toast = document.createElement('div');
    toast.className = `toast-item${isAccent ? ' is-accent' : ''}`;
    toast.innerHTML = `<span>${message}</span>`;
    toastRegionEl.appendChild(toast);

    window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
      window.setTimeout(() => toast.remove(), 200);
    }, 3400);
  }

  /* -----------------------------------------------------------------------
   * 11. OLAY DİNLEYİCİLERİ VE BAŞLANGIÇ KURULUMU
   * --------------------------------------------------------------------- */
  function setupEventListeners() {
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        filterTabs.forEach((t) => {
          t.classList.remove('is-active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('is-active');
        tab.setAttribute('aria-selected', 'true');
        state.activeCategory = tab.dataset.category || 'Alla';
        renderMenu();
      });
    });

    // Menü kartlarındaki "Anpassa & lägg till" delegasyonu
    menuGridEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-customize-id]');
      if (!btn) return;
      openCustomizeModal(btn.dataset.customizeId);
    });

    // Özelleştirme modalı içindeki seçenek tıklamaları
    document.getElementById('customize-options-container').addEventListener('click', (event) => {
      const pill = event.target.closest('.option-pill');
      if (!pill || !state.customizingItem) return;

      const groupId = pill.dataset.groupId;
      const groupType = pill.dataset.groupType;
      const optionId = pill.dataset.optionId;

      if (!state.selectedOptions[groupId]) {
        state.selectedOptions[groupId] = new Set();
      }
      const set = state.selectedOptions[groupId];

      if (groupType === 'single') {
        set.clear();
        set.add(optionId);
      } else {
        if (set.has(optionId)) {
          set.delete(optionId);
        } else {
          set.add(optionId);
        }
      }

      renderCustomizeModalOptions();
    });

    // Özelleştirmeyi onayla ve sepete ekle
    document.getElementById('customize-confirm-btn').addEventListener('click', () => {
      if (!state.customizingItem) return;
      const details = collectSelectedCustomizationDetails(
        state.customizingItem,
        state.selectedOptions
      );
      addCustomizedItemToCart(state.customizingItem, details);
      closeModal('customize-modal');
    });

    // Sepet içi artırma / azaltma / silme delegasyonu
    cartItemsContainerEl.addEventListener('click', (event) => {
      const qtyBtn = event.target.closest('[data-qty-key]');
      if (qtyBtn) {
        updateCartQuantity(qtyBtn.dataset.qtyKey, Number(qtyBtn.dataset.delta));
        return;
      }
      const removeBtn = event.target.closest('[data-remove-key]');
      if (removeBtn) {
        removeFromCart(removeBtn.dataset.removeKey);
      }
    });

    // Çapraz satış hızlı ekleme
    cartUpsellContainerEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-quick-add]');
      if (!btn) return;
      quickAddStandardItem(btn.dataset.quickAdd);
    });

    document.getElementById('open-cart-btn').addEventListener('click', openCartDrawer);
    document.getElementById('close-cart-btn').addEventListener('click', closeCartDrawer);
    drawerBackdropEl.addEventListener('click', closeCartDrawer);

    document.getElementById('hero-order-btn').addEventListener('click', () => {
      if (state.cart.length > 0) {
        openCartDrawer();
      } else {
        document.getElementById('meny').scrollIntoView({ behavior: 'smooth' });
        showToast('Välj dina burgare i menyn för att starta en beställning.', true);
      }
    });

    const mobileBtn = document.getElementById('mobile-menu-toggle');
    const mobilePanel = document.getElementById('mobile-nav-panel');
    mobileBtn.addEventListener('click', () => {
      const isOpen = mobilePanel.classList.toggle('is-open');
      mobileBtn.setAttribute('aria-expanded', String(isOpen));
    });
    mobilePanel.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobilePanel.classList.remove('is-open');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.querySelectorAll('.pickup-option').forEach((optionBtn) => {
      optionBtn.addEventListener('click', () => {
        document.querySelectorAll('.pickup-option').forEach((b) => {
          b.classList.remove('is-selected');
          b.setAttribute('aria-checked', 'false');
        });
        optionBtn.classList.add('is-selected');
        optionBtn.setAttribute('aria-checked', 'true');
        state.pickupType = optionBtn.dataset.pickup || 'upphamtning';
      });
    });

    document.getElementById('submit-order-btn').addEventListener('click', async () => {
      if (state.cart.length === 0) {
        showToast('Lägg till minst en produkt innan du skickar beställningen.');
        return;
      }

      const nameInput = document.getElementById('checkout-name');
      const phoneInput = document.getElementById('checkout-phone');
      const noteInput = document.getElementById('checkout-note');
      const nameErr = document.getElementById('checkout-name-error');
      const phoneErr = document.getElementById('checkout-phone-error');

      nameErr.textContent = '';
      phoneErr.textContent = '';

      const customerName = nameInput.value.trim();
      const customerPhone = phoneInput.value.trim();
      const pickupNote = noteInput.value.trim();

      let valid = true;
      if (customerName.length < 2) {
        nameErr.textContent = 'Ange ditt namn (minst 2 tecken).';
        valid = false;
      }
      if (!/^[+\d\s-]{7,18}$/.test(customerPhone)) {
        phoneErr.textContent = 'Ange ett giltigt svenskt telefonnummer.';
        valid = false;
      }
      if (!valid) return;

      const submitBtn = document.getElementById('submit-order-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Skickar beställning…';

      const orderPayload = {
        order_code: generateOrderCode(),
        items: state.cart.map((item) => ({
          menu_item_id: item.menu_item_id,
          name: item.name,
          base_price_sek: item.base_price_sek,
          unit_price_sek: item.unit_price_sek,
          quantity: item.quantity,
          line_total_sek: item.unit_price_sek * item.quantity,
          customizations: item.customizations || []
        })),
        total_sek: getCartTotalSek(),
        customer_name: customerName,
        customer_phone: customerPhone,
        pickup_type: state.pickupType,
        pickup_note: pickupNote || null,
        status: 'mottagen',
        created_at: new Date().toISOString()
      };

      try {
        const savedOrder = await submitOrderToBackend(orderPayload);
        state.cart = [];
        saveCartToStorage();
        renderCart();
        nameInput.value = '';
        phoneInput.value = '';
        noteInput.value = '';
        closeCartDrawer();
        openOrderConfirmationModal(savedOrder);
        showToast(`Beställning ${savedOrder.order_code} mottagen!`, true);
      } catch (error) {
        console.error('[Mr. JAK] Orderfel:', error);
        showToast('Kunde inte skicka beställningen. Försök igen.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Skicka Beställning';
      }
    });

    document.querySelectorAll('.faq-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const item = trigger.closest('.faq-item');
        const isOpen = item.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(isOpen));
      });
    });

    document.getElementById('copy-address-btn').addEventListener('click', async () => {
      const address = 'Limvägen 2 i Arlöv , 232 37 Arlöv';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(address);
        }
        showToast('Adressen kopierades: Limvägen 2  Arlöv .', true);
      } catch {
        showToast('Adress: Södra Förstadsgatan 42, 211 43 Malmö.');
      }
    });

    const contactForm = document.getElementById('contact-form');
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const nameEl = document.getElementById('contact-name');
      const phoneEl = document.getElementById('contact-phone');
      const msgEl = document.getElementById('contact-message');
      const pickupEl = document.getElementById('contact-pickup');

      const nameErr = document.getElementById('contact-name-error');
      const phoneErr = document.getElementById('contact-phone-error');
      const msgErr = document.getElementById('contact-message-error');

      nameErr.textContent = '';
      phoneErr.textContent = '';
      msgErr.textContent = '';

      let isValid = true;
      if (nameEl.value.trim().length < 2) {
        nameErr.textContent = 'Vänligen fyll i ditt namn.';
        isValid = false;
      }
      if (!/^[+\d\s-]{7,18}$/.test(phoneEl.value.trim())) {
        phoneErr.textContent = 'Vänligen ange ett giltigt telefonnummer.';
        isValid = false;
      }
      if (msgEl.value.trim().length < 5) {
        msgErr.textContent = 'Skriv ett kort meddelande om din förfrågan.';
        isValid = false;
      }
      if (!isValid) return;

      console.info('[Mr. JAK Kontaktförfrågan]', {
        name: nameEl.value.trim(),
        phone: phoneEl.value.trim(),
        topic: pickupEl.value,
        message: msgEl.value.trim(),
        created_at: new Date().toISOString()
      });

      contactForm.reset();
      showToast('Tack! Vi har tagit emot ditt meddelande och återkommer inom kort.', true);
    });

    document.getElementById('open-allergen-btn').addEventListener('click', () => {
      openModal('allergen-modal');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) {
          closeModal(backdrop.id);
        }
      });
    });

    document.querySelectorAll('[data-social]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const platform = link.dataset.social;
        showToast(`Följ @mrjaksmalmo på ${platform} för veckans burgare.`, true);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeCartDrawer();
        closeModal('customize-modal');
        closeModal('order-modal');
        closeModal('allergen-modal');
      }
    });
  }

  /* -----------------------------------------------------------------------
   * 12. INTERSECTION OBSERVER (Yumuşak Görünüm Animasyonları)
   * --------------------------------------------------------------------- */
  function setupScrollReveals() {
    const revealEls = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));

    window.setTimeout(() => {
      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) {
          el.classList.add('is-visible');
        }
      });
    }, 250);
  }

  /* -----------------------------------------------------------------------
   * 13. UYGULAMA BAŞLATMA (Init)
   * --------------------------------------------------------------------- */
  async function initApp() {
    state.cart = loadCartFromStorage();
    setupEventListeners();
    setupScrollReveals();
    renderCart();

    state.menuItems = await fetchMenuItems();
    renderMenu();
  }

  document.addEventListener('DOMContentLoaded', initApp);
})();
