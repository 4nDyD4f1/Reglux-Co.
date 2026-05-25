if (sessionStorage.getItem("regluxco_admin") !== "true") location.href = "login.html";

const money = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value || 0);
let products = [];
let orders = JSON.parse(localStorage.getItem("regluxco_orders") || "[]");

async function loadProducts() {
  const saved = localStorage.getItem("regluxco_products");
  if (saved) {
    products = JSON.parse(saved);
  } else {
    products = await fetch("../data/products.json").then((response) => response.json()).catch(() => []);
    saveProducts();
  }
}

function saveProducts() {
  localStorage.setItem("regluxco_products", JSON.stringify(products));
}

function saveOrders() {
  localStorage.setItem("regluxco_orders", JSON.stringify(orders));
}

// =========================================================================
// FUNGSI BARIS VARIAN DINAMIS (UKURAN & HARGA)
// =========================================================================
function createVariantRow(size = "", price = "") {
  const container = document.querySelector("#variantContainer");
  if (!container) return;

  const row = document.createElement("div");
  row.className = "variant-row";
  row.style.display = "flex";
  row.style.gap = "10px";
  row.style.marginBottom = "8px";
  
  // Menambahkan opsi Dewasa dan Anak langsung di pilihan varian
  row.innerHTML = `
    <select class="variant-size" required style="flex: 1; padding: 6px;">
      <option value="">Pilih Kelompok & Ukuran</option>
      <optgroup label="Dewasa">
        <option value="Dewasa - S" ${size === "Dewasa - S" ? "selected" : ""}>Dewasa - S</option>
        <option value="Dewasa - M" ${size === "Dewasa - M" ? "selected" : ""}>Dewasa - M</option>
        <option value="Dewasa - L" ${size === "Dewasa - L" ? "selected" : ""}>Dewasa - L</option>
        <option value="Dewasa - XL" ${size === "Dewasa - XL" ? "selected" : ""}>Dewasa - XL</option>
        <option value="Dewasa - XXL" ${size === "Dewasa - XXL" ? "selected" : ""}>Dewasa - XXL</option>
      </optgroup>
      <optgroup label="Anak-Anak">
        <option value="Anak - S" ${size === "Anak - S" ? "selected" : ""}>Anak - S (4-5 Thn)</option>
        <option value="Anak - M" ${size === "Anak - M" ? "selected" : ""}>Anak - M (6-7 Thn)</option>
        <option value="Anak - L" ${size === "Anak - L" ? "selected" : ""}>Anak - L (8-9 Thn)</option>
        <option value="Anak - XL" ${size === "Anak - XL" ? "selected" : ""}>Anak - XL (10-11 Thn)</option>
        <option value="Anak - XXL" ${size === "Anak - XXL" ? "selected" : ""}>Anak - XXL (12-13 Thn)</option>
      </optgroup>
    </select>
    <input type="number" class="variant-price" required placeholder="Harga (Contoh: 150000)" value="${price}" style="flex: 2; padding: 6px;" min="0">
    <button type="button" class="btn red remove-variant" style="padding: 4px 10px; font-size: 12px;">Hapus</button>
  `;
  
  row.querySelector(".remove-variant").addEventListener("click", () => {
    if (container.querySelectorAll(".variant-row").length > 1) {
      row.remove();
    } else {
      alert("Produk minimal harus memiliki 1 varian!");
    }
  });
  
  container.appendChild(row);
}

function renderStats() {
  document.querySelector("#statOrders").textContent = orders.length;
  document.querySelector("#statProducts").textContent = products.length;
  document.querySelector("#statRevenue").textContent = money(orders.reduce((sum, order) => sum + Number(order.total || 0), 0));
}

function renderProducts() {
  document.querySelector("#productTable").innerHTML = `
    <table>
      <thead><tr><th>Produk</th><th>Varian Warna</th><th>Varian Ukuran & Harga</th><th>Stok</th><th>Aksi</th></tr></thead>
      <tbody>${products.map((item) => {
        const variantList = item.variants 
          ? item.variants.map(v => `• ${v.size}: ${money(v.price)}`).join("<br>")
          : `${item.sizes?.join(", ")} (Base: ${money(item.price)})`;

        return `
        <tr>
          <td><strong>${item.name}</strong><br><span class="badge blue" style="font-size:10px; padding:2px 6px;">${item.badge || "No Badge"}</span> — <span class="muted">${item.category}</span></td>
          <td>${item.colors.join(", ")}</td>
          <td>${variantList}</td>
          <td>${item.stock} pcs</td>
          <td><button class="btn secondary edit-product" data-id="${item.id}">Edit</button> <button class="btn red delete-product" data-id="${item.id}">Hapus</button></td>
        </tr>`;
      }).join("")}</tbody>
    </table>
  `;
}

function renderOrders() {
  document.querySelector("#orderTable").innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Pelanggan</th><th>Pesanan</th><th>Alamat</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${orders.map((item) => `
        <tr>
          <td>${item.id}<br><span class="muted">${new Date(item.date).toLocaleString("id-ID")}</span></td>
          <td><strong>${item.name}</strong><br>${item.phone}</td>
          <td>${item.product}<br>${item.size}/${item.color} x ${item.qty}</td>
          <td>${item.village}, ${item.district}, ${item.regency}</td>
          <td>${money(item.total)}</td>
          <td><select class="status-select" data-id="${item.id}"><option ${item.status === "proses" ? "selected" : ""}>proses</option><option ${item.status === "selesai" ? "selected" : ""}>selesai</option></select></td>
        </tr>`).join("") || `<tr><td colspan="6">Belum ada pesanan.</td></tr>`}</tbody>
    </table>
  `;
}

function download(filename, text) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows) {
  const headers = ["id", "date", "name", "phone", "product", "qty", "total", "payment", "status"];
  const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [headers.join(","), ...rows.map((row) => headers.map((key) => escape(row[key])).join(","))].join("\n");
}

// =========================================================================
// EVENT LISTENERS UTAMA
// =========================================================================
document.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (tab) {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".admin-view").forEach((view) => { view.hidden = view.id !== tab.dataset.tab; });
  }

  // Edit Produk
  const edit = event.target.closest(".edit-product");
  if (edit) {
    const product = products.find((item) => item.id === edit.dataset.id);
    const form = document.querySelector("#productForm");
    
    form.elements["id"].value = product.id;
    form.elements["name"].value = product.name;
    form.elements["category"].value = product.category;
    form.elements["badge"].value = product.badge;
    form.elements["image"].value = product.image;
    form.elements["description"].value = product.description;
    form.elements["stock"].value = product.stock;
    form.elements["colors"].value = product.colors.join(", ");
    
    // Render ulang baris varian ukuran saat edit
    document.querySelector("#variantContainer").innerHTML = "";
    if (product.variants && product.variants.length > 0) {
      product.variants.forEach(v => createVariantRow(v.size, v.price));
    } else if (product.sizes) {
      product.sizes.forEach(s => createVariantRow(s, product.price));
    } else {
      createVariantRow();
    }
    
    scrollTo({ top: 0, behavior: "smooth" });
  }

  // Hapus Produk
  const del = event.target.closest(".delete-product");
  if (del && confirm("Hapus produk ini?")) {
    products = products.filter((item) => item.id !== del.dataset.id);
    saveProducts();
    renderProducts();
    renderStats();
  }
});

// Submit Form Produk
document.querySelector("#productForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form).entries());
  
  const variantRows = form.querySelectorAll(".variant-row");
  const variants = [];
  variantRows.forEach(row => {
    const size = row.querySelector(".variant-size").value;
    const price = Number(row.querySelector(".variant-price").value);
    if (size && price) {
      variants.push({ size, price });
    }
  });

  if (variants.length === 0) {
    alert("Mohon isi minimal satu varian ukuran dan harga!");
    return;
  }

  const product = {
    id: data.id || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    name: data.name,
    category: data.category,
    badge: data.badge || "",
    image: data.image,
    description: data.description,
    stock: Number(data.stock),
    colors: data.colors.split(",").map((item) => item.trim()).filter(Boolean),
    variants: variants,
    sizes: variants.map(v => v.size),
    price: variants[0].price
  };

  products = products.filter((item) => item.id !== product.id);
  products.unshift(product);
  saveProducts();
  
  form.reset();
  document.querySelector("#productForm [name=id]").value = "";
  document.querySelector("#variantContainer").innerHTML = "";
  createVariantRow();
  
  renderProducts();
  renderStats();
});

document.addEventListener("change", (event) => {
  const select = event.target.closest(".status-select");
  if (!select) return;
  const order = orders.find((item) => item.id === select.dataset.id);
  order.status = select.value;
  saveOrders();
});

document.querySelector("#exportJson").addEventListener("click", () => download("regluxco-orders.json", JSON.stringify(orders, null, 2)));
document.querySelector("#exportCsv").addEventListener("click", () => download("regluxco-orders.csv", toCsv(orders)));
document.querySelector("#seedOrders").addEventListener("click", () => {
  orders.unshift({
    id: `RX-${Date.now()}`,
    date: new Date().toISOString(),
    status: "proses",
    name: "Raka Demo",
    phone: "081234567890",
    product: products[0]?.name || "Midnight Core Hoodie",
    size: "L",
    color: "Hitam",
    qty: 1,
    total: products[0]?.price || 249000,
    payment: "COD",
    village: "Dago",
    district: "Coblong",
    regency: "Kota Bandung",
    province: "Jawa Barat"
  });
  saveOrders();
  renderOrders();
  renderStats();
});
document.querySelector("#logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("regluxco_admin");
  location.href = "login.html";
});

// =========================================================================
// RUN/INISIALISASI AWAL HALAMAN
// =========================================================================
loadProducts().then(() => {
  // Pasang event klik ke tombol tambah varian secara aman setelah DOM siap
  document.querySelector("#addVariantBtn")?.addEventListener("click", () => createVariantRow());
  
  // Kosongkan kontainer lalu suntik baris pertama default
  const container = document.querySelector("#variantContainer");
  if (container) {
    container.innerHTML = "";
    createVariantRow();
  }

  renderStats();
  renderProducts();
  renderOrders();
});