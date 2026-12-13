# Digital Accounting

Workspace operasional untuk Accounting: Team Task & Workload, Asset 360, Cost Analytics, dan impor snapshot SAP.

## Menjalankan aplikasi

Frontend memakai Next.js. Backend memakai Laravel Go dan PostgreSQL. Next.js meneruskan permintaan `/api` ke server Go dengan URL yang diatur oleh `LARAVEL_GO_URL`. Default-nya `http://127.0.0.1:8000`.

1. Gunakan Node.js 20.19+ dan Go 1.27+. Skrip PowerShell memakai Go di `.tools/go/bin/go.exe` jika tersedia, atau `go` dari PATH.
2. Salin `backend-go/.env.example` menjadi `backend-go/.env` dan isi `DATABASE_URL` PostgreSQL. Untuk database yang sudah dipakai aplikasi, gunakan koneksi yang sama. Isi `LARAVEL_GO_URL` di `.env.local` jika alamat backend berbeda dari default.
3. Dari root proyek, jalankan `.\scripts\backend.ps1 key:generate` dan `.\scripts\backend.ps1 migrate`. Migrasi membuat skema pada database kosong atau mengadopsi tabel yang lama beserta isinya.
4. Untuk database baru, isi `BOOTSTRAP_ADMIN_EMAIL` dan `BOOTSTRAP_ADMIN_PASSWORD` di konfigurasi backend, lalu jalankan `.\scripts\backend.ps1 db:seed`. Database lama dapat langsung memakai akun yang sudah ada.
5. Jalankan `.\scripts\backend.ps1 serve`. Di terminal terpisah, jalankan `npm ci` dan `npm run dev`, lalu buka [localhost:3000](http://localhost:3000). Dengan Go di PATH, perintah Laravel juga dapat dijalankan sebagai `go run . <perintah>` dari `backend-go`.

Setelah pindah dari Auth.js, masuk ulang di `/login` dengan email dan kata sandi yang sama. Command center masih menyediakan data ilustratif. Pembuatan tugas serta pratinjau dan commit impor memanggil Laravel Go.

Untuk Supabase baru, gunakan skema khusus `accounting` yang tidak ditambahkan ke skema Data API. Buat skema tersebut dengan peran PostgreSQL yang dipakai backend, lalu tambahkan `search_path=accounting` sebagai parameter pada `DATABASE_URL` sebelum menjalankan migrasi. Database lama yang sudah memiliki tabel Accounting tetap menggunakan skema asalnya.

## Modul

- **Team Task & Workload** — status New, Assigned, In Progress, Waiting/Blocked, In Review, Completed; penugasan; deadline; effort; kapasitas awal 40 jam/minggu; riwayat aktivitas.
- **Asset 360** — relasi satu aset SAP ke banyak equipment, tanggal efektif mapping, dan pengecualian. Data master SAP tetap tidak diubah.
- **Cost Analytics** — filter GL/CO/MM, MoM/YoY/YTD, pendorong biaya, dan drilldown ke baris transaksi.
- **Data imports** — CSV/XLSX, pratinjau file, saran mapping kolom, validasi, dan commit terkontrol.
- **Team & access** — peran Admin, Manager, dan PIC.

## Proyek

- Ledger Editorial memakai Bright Marine, Jade Green, Porcelain, Vanilla Custard, dan Tomato. Token, peran warna, dan pola komponen tercatat di [DESIGN.md](./DESIGN.md).
- Semua enam modul workspace dan login memakai fondasi shadcn/ui `base-nova` (Base UI) di `src/components/ui/`: Button, Input, Label, Select, Card, Badge, Table, Avatar, Progress, Alert, Skeleton, Collapsible, Tabs, Dialog, dan Sheet. Komponen tetap mengikuti token workspace; tabel mempertahankan struktur HTML semantik dan scroll lokal.
- Aceternity diterapkan sebagai adaptasi lokal di seluruh pengalaman: Card Hover Effect pada permukaan Card, Sidebar dengan highlight navigasi dan gerak label, Carousel pengumuman manual, File Upload dengan tile shared-layout, Tabs MoM/YoY/YTD, dan Stateful Button untuk penyimpanan pekerjaan serta login. Sumber resmi dicantumkan di komponen; animasi menghormati reduced motion. Navigasi mobile memakai shadcn Sheet untuk fokus dan Escape.
- File Upload mendukung pilihan keyboard dan drag/drop satu file CSV/XLSX/XLS maksimal 20 MB, pesan penolakan, penghapusan pilihan, dan mempertahankan berkas ketika pratinjau gagal. Stateful Button mengikuti status request/form yang sebenarnya, tanpa menampilkan tanda berhasil sebelum server mengonfirmasi.
- Registry `@aceternity` sudah dikonfigurasi di `components.json`; komponen tambahan dapat dipasang melalui `npx shadcn add @aceternity/<nama-komponen>`. Jangan menimpa adaptasi lokal tanpa meninjau aksesibilitas dan token desain.
- GSAP menggambar garis pada pergantian modul dan menggerakkan indikator loading. Anime.js memberi umpan balik pada kontrol dan toast, AOS memperkenalkan panel pendukung, dan Swiper menjalankan carousel manual. Lima ilustrasi Lottie lokal menjelaskan alur kerja.
- Pola [UberDesigner](https://uberdesigner.ai/templates/ui-components) di [DESIGN.md](./DESIGN.md) mengatur indikator titik pada ringkasan, penanda menu aktif, kapasitas tim, dan sorotan kolom sumber saat pemetaan impor.
- Empat kartu ringkasan tampil di atas antrean kerja. Pada layar kecil kartu tersusun dalam dua kolom. Dropdown memakai Base UI Select. daisyUI hanya menyediakan indikator tahapan dan loading dengan awalan d-.
- [Animated icons by Lordicon.com](https://lordicon.com/) disimpan lokal dengan ikon statis untuk mode minim gerakan. Pertahankan kredit pada footer dan halaman login. Seret berkas dari komputer memakai dukungan browser. Gunakan dnd kit bila ada fitur seret-lepas di dalam aplikasi.
- Pencarian mendukung Ctrl/Cmd+K. Tugas menjadi daftar ringkas pada layar kecil; drawer navigasi mendukung Escape, focus trap, dan penguncian scroll.
- Detail aset dan filter bekerja pada data contoh. Membuat tugas atau commit impor tetap memerlukan sesi pengguna; pratinjau tidak menyimulasikan keberhasilan penyimpanan.
- Skema PostgreSQL dan migrasi Laravel Go ada di `backend-go/database/migrations/`.
- Peta kode Graphify: `graphify-out/GRAPH_REPORT.md`, `graphify-out/graph.html`, dan `graphify-out/graph.json`.
- Eksplorasi logo (menunggu pilihan arah): `public/brand-exploration/concepts.png` dan file SVG pada folder yang sama.

## Validasi UI

- `npm run build` memeriksa build produksi dan TypeScript.
- `npm run test:e2e -- --workers 2` menjalankan skenario Playwright desktop dan mobile terhadap build produksi. Cakupannya meliputi palet, pencarian, filter, fokus keyboard, modal, toast, login, carousel, ilustrasi, impor, disclosure data grafik, dan responsivitas modul pada 320–1440 px.
- Pengujian memakai Google Chrome yang terpasang (`channel: chrome`) dan menjalankan server sementara di port 3100. Jalankan `npm run build` sebelum pengujian. Request penyimpanan dalam pengujian error di-mock; tes tidak menulis ke database.

Semua angka contoh ditandai sebagai ilustrasi dan tidak berasal dari data perusahaan.
