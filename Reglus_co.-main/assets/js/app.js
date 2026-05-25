const config = window.STORE_CONFIG;
const rupiah = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const qs = new URLSearchParams(location.search);
let products = [];
let selectedProduct = null;

// Daftar 38 Provinsi Resmi di Indonesia
const indonesiaProvinces = [
  "Aceh", "Bali", "Banten", "Bengkulu", "DI Yogyakarta", "DKI Jakarta", 
  "Gorontalo", "Jambi", "Jawa Barat", "Jawa Tengah", "Jawa Timur", 
  "Kalimantan Barat", "Kalimantan Selatan", "Kalimantan Tengah", "Kalimantan Timur", "Kalimantan Utara",
  "Kepulauan Bangka Belitung", "Kepulauan Riau", "Lampung", "Maluku", "Maluku Utara",
  "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Papua", "Papua Barat", "Papua Barat Daya", 
  "Papua Pegunungan", "Papua Selatan", "Papua Tengah", "Riau", "Sulawesi Barat", 
  "Sulawesi Selatan", "Sulawesi Tengah", "Sulawesi Tenggara", "Sulawesi Utara", 
  "Sumatera Barat", "Sumatera Selatan", "Sumatera Utara"
];

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Gagal memuat ${path}`);
  return response.json();
}

function localProducts() {
  const saved = localStorage.getItem("regluxco_products");
  return saved ? JSON.parse(saved) : null;
}

async function initData() {
  const baseProducts = await loadJson("data/products.json").catch(() => loadJson("../data/products.json"));
  products = localProducts() || baseProducts;
}

function productCard(product) {
  let displayPrice = product.price;
  if (product.variants && product.variants.length > 0) {
    displayPrice = product.variants[0].price;
  }

  return `
    <article class="product-card">
      <a class="product-photo" href="product.html?id=${product.id}">
        <img src="${product.image}" alt="${product.name}">
      </a>
      <div class="product-body">
        <div class="product-meta">
          <span class="badge">${product.badge || product.category}</span>
          <span class="price">${rupiah(displayPrice)}</span>
        </div>
        <div>
          <h3>${product.name}</h3>
          <p class="muted">${product.description}</p>
        </div>
        <button class="btn order-btn" data-id="${product.id}">Pesan</button>
      </div>
    </article>
  `;
}

function renderProducts(list = products, target = "#productGrid") {
  const grid = document.querySelector(target);
  if (!grid) return;
  grid.innerHTML = list.map(productCard).join("");
}

function setupCatalogFilters() {
  const search = document.querySelector("#searchInput");
  const category = document.querySelector("#categoryFilter");
  if (!search || !category) return;
  const categories = [...new Set(products.map((item) => item.category))];
  category.innerHTML = `<option value="">Semua model</option>${categories.map((item) => `<option>${item}</option>`).join("")}`;
  const apply = () => {
    const term = search.value.toLowerCase();
    const cat = category.value;
    renderProducts(products.filter((item) => {
      const matchTerm = `${item.name} ${item.description} ${item.colors.join(" ")}`.toLowerCase().includes(term);
      return matchTerm && (!cat || item.category === cat);
    }));
  };
  search.addEventListener("input", apply);
  category.addEventListener("change", apply);
}

// Variabel global untuk menyimpan pilihan user di halaman detail sebelum checkout (DUPLIKASI SUDAH DIHAPUS)
let selectedTypeFromDetail = "Dewasa"; 
let selectedColorFromDetail = "";
let selectedSizeFromDetail = "";

function renderDetail() {
  const host = document.querySelector("#productDetail");
  if (!host) return;
  
  const product = products.find((item) => item.id === qs.get("id")) || products[0];
  if (!product) return;
  document.title = `${product.name} - ${config.storeName}`;
  
  selectedColorFromDetail = product.colors[0] || "";

  const hasVariants = product.variants && product.variants.length > 0;
  
  let availableTypes = ["Dewasa"];
  if (hasVariants) {
    const types = product.variants.map(v => v.size.split(" - ")[0]);
    availableTypes = [...new Set(types)];
    if (!availableTypes.includes(selectedTypeFromDetail)) {
      selectedTypeFromDetail = availableTypes[0];
    }
  }

  function getFilteredSizes() {
    if (!hasVariants) return (product.sizes || []).map(s => ({ displaySize: s, fullSize: s, price: product.price }));
    
    return product.variants
      .filter(v => v.size.startsWith(selectedTypeFromDetail))
      .map(v => {
        const rawSize = v.size.split(" - ")[1] || v.size;
        return {
          displaySize: rawSize.split(" ")[0], // Membersihkan teks kurung umur agar tombol bulatnya pas kecil
          fullSize: v.size,
          price: v.price
        };
      });
  }

  let activeSizes = getFilteredSizes();
  selectedSizeFromDetail = activeSizes[0]?.fullSize || "";
  let displayPrice = activeSizes[0]?.price || product.price;

  function updateDetailHTML() {
    activeSizes = getFilteredSizes();
    
    host.innerHTML = `
      <div class="detail-photo"><img src="${product.image}" alt="${product.name}"></div>
      <section class="panel">
        ${product.badge ? `<span class="badge new-arrival" style="background:#ccff00; color:#000; font-weight:bold; padding:4px 8px; border-radius:10px; font-size:12px;">${product.badge}</span>` : ""}
        <h1 style="margin-top:10px; font-size:28px;">${product.name}</h1>
        <h2 id="detailPrice" style="font-size:24px; margin: 10px 0;">${rupiah(displayPrice)}</h2>
        <p class="muted" style="margin-bottom:20px; line-height:1.5;">${product.description}</p>
        
        ${hasVariants && availableTypes.length > 1 ? `
          <h3>Kategori Size</h3>
          <div class="swatches type-swatches" style="display:flex; gap:8px; margin-bottom:15px;">
            ${availableTypes.map(type => `
              <button class="chip type-chip" data-type="${type}" style="cursor:pointer; padding:6px 16px; border:1px solid #ccc; border-radius:20px; background:${selectedTypeFromDetail === type ? '#000' : '#fff'}; color:${selectedTypeFromDetail === type ? '#fff' : '#000'}; font-weight:bold;">${type}</button>
            `).join("")}
          </div>
        ` : ""}

        <h3>Warna</h3>
        <div class="swatches color-swatches" style="display:flex; gap:8px; margin-bottom:15px;">
          ${product.colors.map(item => `
            <button class="chip color-chip" data-color="${item}" style="cursor:pointer; padding:6px 16px; border:1px solid #ccc; border-radius:20px; background:${selectedColorFromDetail === item ? '#000' : '#fff'}; color:${selectedColorFromDetail === item ? '#fff' : '#000'};">${item}</button>
          `).join("")}
        </div>
        
        <h3>Ukuran</h3>
        <div class="swatches size-swatches" style="display:flex; gap:8px; margin-bottom:15px;">
          ${activeSizes.map(v => `
            <button class="chip size-chip" data-fullsize="${v.fullSize}" data-price="${v.price}" style="cursor:pointer; padding:6px 16px; border:1px solid #ccc; border-radius:20px; background:${selectedSizeFromDetail === v.fullSize ? '#000' : '#fff'}; color:${selectedSizeFromDetail === v.fullSize ? '#fff' : '#000'};">${v.displaySize}</button>
          `).join("")}
        </div>
        
        <p class="muted" style="margin-bottom:15px;">Stok estimasi: ${product.stock} pcs</p>
        <button class="btn order-btn" data-id="${product.id}" style="width:100%; background:#000; color:#fff; font-weight:bold; padding:12px; border-radius:8px; cursor:pointer;">Pesan via WhatsApp</button>
      </section>
    `;

    initDetailEvents();
  }

  function initDetailEvents() {
    host.querySelectorAll(".type-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        selectedTypeFromDetail = chip.dataset.type;
        const newSizes = getFilteredSizes();
        selectedSizeFromDetail = newSizes[0]?.fullSize || "";
        displayPrice = newSizes[0]?.price || product.price;
        updateDetailHTML();
      });
    });

    host.querySelectorAll(".color-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        selectedColorFromDetail = chip.dataset.color;
        updateDetailHTML();
      });
    });

    host.querySelectorAll(".size-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        selectedSizeFromDetail = chip.dataset.fullsize;
        displayPrice = Number(chip.dataset.price);
        updateDetailHTML();
      });
    });

    host.querySelector(".order-btn")?.addEventListener("click", () => {
      openOrder(product.id);
    });
  }

  updateDetailHTML();
}

function fillSelect(select, values, placeholder) {
  select.innerHTML = `<option value="">${placeholder}</option>${values.map((value) => {
    return `<option value="${value}">${value}</option>`;
  }).join("")}`;
  select.disabled = values.length === 0;
}

function setupRegionDropdowns() {
  const province = document.querySelector("#province");
  if (!province) return;
  fillSelect(province, indonesiaProvinces, "Pilih provinsi");
}

function openOrder(productId) {
  selectedProduct = products.find((item) => item.id === productId);
  if (!selectedProduct) return;
  
  let currentPrice = selectedProduct.price;
  if (selectedProduct.variants && selectedProduct.variants.length > 0) {
    const matchVariant = selectedProduct.variants.find(v => v.size === selectedSizeFromDetail);
    if (matchVariant) currentPrice = matchVariant.price;
  }
  
  document.querySelector("#modalProduct").textContent = `${selectedProduct.name} - ${rupiah(currentPrice)}`;
  
  const sizeSelect = document.querySelector("#size");
  const colorSelect = document.querySelector("#color");

  const sizeValues = (selectedProduct.variants && selectedProduct.variants.length > 0)
    ? selectedProduct.variants.map(v => v.size)
    : (selectedProduct.sizes || []);
    
  const colorValues = selectedProduct.colors || [];

  if (sizeSelect) {
    sizeSelect.innerHTML = `<option value="">Pilih ukuran</option>` + sizeValues.map((value) => {
      const isSelected = value === selectedSizeFromDetail ? "selected" : "";
      return `<option value="${value}" ${isSelected}>${value}</option>`;
    }).join("");
    sizeSelect.disabled = sizeValues.length === 0;
  }

  if (colorSelect) {
    colorSelect.innerHTML = `<option value="">Pilih warna</option>` + colorValues.map((value) => {
      const isSelected = value === selectedColorFromDetail ? "selected" : "";
      return `<option value="${value}" ${isSelected}>${value}</option>`;
    }).join("");
    colorSelect.disabled = colorValues.length === 0;
  }
  
  sizeSelect?.addEventListener("change", () => {
    let modalPrice = selectedProduct.price;
    if (selectedProduct.variants && selectedProduct.variants.length > 0) {
      const mV = selectedProduct.variants.find(v => v.size === sizeSelect.value);
      if (mV) modalPrice = mV.price;
    }
    document.querySelector("#modalProduct").textContent = `${selectedProduct.name} - ${rupiah(modalPrice)}`;
  });

  document.querySelector("#qty").value = 1;
  document.querySelector("#orderModal").classList.add("open");
}

function closeOrder() {
  document.querySelector("#orderModal")?.classList.remove("open");
}

function saveOrder(order) {
  const orders = JSON.parse(localStorage.getItem("regluxco_orders") || "[]");
  orders.unshift(order);
  localStorage.setItem("regluxco_orders", JSON.stringify(orders));
}

function setupOrderModal() {
  const modal = document.querySelector("#orderModal");
  const form = document.querySelector("#orderForm");
  if (!modal || !form) return;
  setupRegionDropdowns();
  
  document.addEventListener("click", (event) => {
    const orderButton = event.target.closest(".order-btn");
    if (orderButton && !document.querySelector("#productDetail")) openOrder(orderButton.dataset.id);
    if (event.target.matches("[data-close]")) closeOrder();
  });
  
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeOrder();
  });
  
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    
    // PERBAIKAN: Hitung harga mengikuti varian ukuran yang dipilih di form modal saat checkout
    let itemPrice = selectedProduct.price;
    if (selectedProduct.variants && selectedProduct.variants.length > 0) {
      const matchV = selectedProduct.variants.find(v => v.size === data.size);
      if (matchV) itemPrice = matchV.price;
    }

    const total = itemPrice * Number(data.qty || 1);
    const order = {
      id: `RX-${Date.now()}`,
      date: new Date().toISOString(),
      status: "proses",
      product: selectedProduct.name,
      price: itemPrice,
      total,
      ...data
    };
    
    saveOrder(order);
    const text = [
      `Halo ${config.storeName}, saya mau pesan:`,
      `Produk: ${order.product}`,
      `Ukuran/Warna: ${order.size} / ${order.color}`,
      `Jumlah: ${order.qty}`,
      `Total estimasi: ${rupiah(total)}`,
      `Nama: ${order.name}`,
      `HP: ${order.phone}`,
      `Alamat: ${order.address}, ${order.village}, ${order.district}, ${order.regency}, ${order.province}`,
      `Pembayaran: ${order.payment}`,
      order.note ? `Catatan: ${order.note}` : ""
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank");
    closeOrder();
    form.reset();
  });
}

function mountShared() {
  document.querySelectorAll("[data-store-name]").forEach((node) => { node.textContent = config.storeName; });
  document.querySelectorAll("[data-wa-link]").forEach((node) => { node.href = `https://wa.me/${config.whatsappNumber}`; });
  const year = document.querySelector("#year");
  if (year) year.textContent = new Date().getFullYear();
}

document.addEventListener("DOMContentLoaded", async () => {
  await initData();
  mountShared();
  renderProducts(products.slice(0, 4), "#featuredGrid");
  renderProducts();
  setupCatalogFilters();
  renderDetail();
  setupOrderModal();
});