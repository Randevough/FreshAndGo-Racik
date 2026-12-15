# Fresh & Go Perfume — Custom Perfume E-Commerce & Scent Lab

Aplikasi web e-commerce parfum custom **Fresh & Go Perfume** lengkap dengan **Scent Lab** (racik parfum 3-layer), **Scentpedia**, **Community Vault** (like, remix, publish formula + Creator Credit), **Checkout simulasi**, dan **Mini Admin Dashboard**.

Semua data berjalan di sisi browser (`localStorage`), jadi **tidak perlu setup database atau backend** untuk menjalankannya secara lokal.

---

## Prasyarat

Pastikan di komputer sudah terpasang:
- **Node.js** versi 18 atau lebih baru (disarankan LTS v20/v22+)
- **npm** (otomatis ikut terpasang bersama Node.js)
- **Git**

Cek versi di terminal:
```bash
node -v
npm -v
```

---

## Cara Menjalankan (Local Development)

1. **Clone repository**
   ```bash
   git clone https://github.com/Randevough/FreshAndGo-Racik.git
   cd FreshAndGo-Racik
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Jalankan development server**
   ```bash
   npm run dev
   ```

4. **Buka di browser**
   Buka alamat yang muncul di terminal, biasanya:
   ```text
   http://localhost:5173/
   ```

---

## Perintah Lainnya

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan dev server lokal dengan hot-reload |
| `npm test` | Menjalankan unit test pricing & checkout (`tests/domain.test.mjs`) |
| `npm run build` | Type-check TypeScript (`tsc -b`) dan build produksi ke folder `dist/` |
| `npm run preview` | Menjalankan preview hasil build produksi secara lokal |

---

## Akun Demo

Tidak perlu daftar manual untuk mencoba semua role. Gunakan **Demo Account Switcher** di header/modal login untuk berpindah akun dalam 1 klik:

| Role | Nama | Email | Catatan |
| :--- | :--- | :--- | :--- |
| **Customer** | Rafi Fernanda (`@rafi.f`) | `customer@freshandgo.id` | Belanja katalog, racik parfum, checkout |
| **Creator** | Nadia Putri (`@nadia.scents`) | `creator@freshandgo.id` | Saldo awal Creator Credit `Rp 40.000` |
| **Admin** | Admin Lab Fresh & Go (`@admin.fng`) | `admin@freshandgo.id` | Akses halaman Mini Admin (`#/admin`) |

> **Tip:** Jika ingin mengembalikan semua data (keranjang, pesanan, formula custom) ke kondisi awal, gunakan tombol **Reset Demo Data** di aplikasi atau hapus `localStorage` browser.

---

## Halaman Utama

- `#/` — Landing Page
- `#/katalog` — Katalog 12 Parfum Signature (30 ml / 50 ml / 100 ml)
- `#/scentpedia` — Kamus Note Parfum (Top, Heart, Base Notes)
- `#/scent-lab` — Racik Parfum Custom (3-layer pyramid, live bottle preview & kalkulasi harga)
- `#/community` — Community Vault (jelajah, like, remix, & publish formula)
- `#/cart` & `#/checkout` — Keranjang & simulasi pembayaran
- `#/orders` — Riwayat pesanan & profil
- `#/admin` — Mini Admin Dashboard (login sebagai Admin)

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4
- **Routing & Animasi:** React Router v7 (`HashRouter`), Framer Motion (`LazyMotion`), Phosphor Icons
- **Testing:** Node built-in test runner (`node --test`), Playwright
