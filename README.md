# zeLaravel CLI

**Build Once, Reuse Everywhere.**

**zeLaravel CLI** (`ze` / `zeleravel`) adalah *Laravel Development Accelerator* berbasis arsitektur modular & *manifest-driven* yang dibangun dengan **Node.js + TypeScript** untuk mempercepat pengembangan aplikasi **Laravel 12** dengan stack **Blade, Tailwind CSS 4, Alpine.js, dan MySQL**.

Repository: https://github.com/myZeez/zeLaravel-Auto

---

## Fitur Utama

- **Project Generator (`ze create`)** — Membuat project Laravel 12 lengkap dengan konfigurasi Tailwind CSS 4, Alpine.js, design tokens, modul authentication opsional, dan starter template.
- **Component & Module Inventory (`ze list`, `ze search`, `ze show`, `ze add`, `ze remove`)** — 33 inventory siap pakai (UI components, layouts, landing sections, backend modules, starter templates, dan themes).
- **Dependency Graph Resolution** — Resolusi dependency otomatis secara topologis, deteksi *circular dependency* (`ZL005`), cek kompatibilitas SemVer, serta proteksi reverse-dependency saat `remove`.
- **Safe File Ownership & Transactions** — Pelacakan hash SHA-256 di `.zeleravel/ownership.json`, deteksi konflik file yang sudah dimodifikasi user, backup otomatis, `--dry-run`, dan rollback transaksi jika gagal.
- **Database & Relationship Engine (`ze db`)** — Generator migration deklaratif, model Eloquent, injeksi relasi aman tanpa menimpa kode user, serta `ze db inspect`. Migration **tidak pernah dieksekusi otomatis** tanpa persetujuan user.
- **CRUD & Code Generators (`ze make:*`)** — `make:crud`, `make:model`, `make:controller`, `make:migration`, `make:module`, `make:component`, `make:page`, `make:resource`.
- **Declarative Page Builder (`ze page`)** — Susun halaman dari section inventory secara deklaratif lengkap dengan *Data Provider* binding & modular route.
- **Design System Theme Engine (`ze theme`)** — Tema berbasis CSS variables + Tailwind CSS v4 `@theme` (6 preset bawaan + custom theme).
- **Diagnostics & Automation (`ze doctor`, `--json`)** — Pemeriksaan environment, metadata, ownership, serta mode output JSON untuk CI/automation.

---

## Prasyarat Sistem

Agar dapat berjalan di laptop mana pun (Windows, macOS, Linux):

| Tool | Versi Minimal | Kebutuhan |
|---|---|---|
| **Node.js** | `>= 20.0.0` | Wajib untuk menjalankan CLI |
| **NPM** | `>= 10.0.0` | Wajib untuk instalasi package |
| **PHP** | `>= 8.2` | Wajib untuk project Laravel |
| **Composer** | `>= 2.x` | Wajib untuk `ze create` (instalasi Laravel) |
| **Git** | Opsional | Clone repository |

---

## Instalasi di Laptop Lain

### Cara 1 — Clone dari GitHub (Direkomendasikan)

```bash
git clone https://github.com/myZeez/zeLaravel-Auto.git
cd zeLaravel-Auto
npm install
npm run build
```

Pasang alias global `ze` dan `zeleravel` agar bisa dipanggil dari folder mana saja:

```bash
cd packages/cli
npm link
```

Verifikasi instalasi:

```bash
ze --version
ze doctor
```

> **Catatan khusus Windows PowerShell:** Jika muncul error `running scripts is disabled on this system` saat menjalankan `npm` atau `ze`, jalankan sekali di PowerShell:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```
> Atau gunakan Command Prompt (`cmd`) / `npm.cmd`.

---

### Cara 2 — Installer Offline 1 File (`.tgz`)

Cocok untuk memasang di laptop lain tanpa clone source code:

1. Buat bundle self-contained (sudah mencakup `dist/`, `inventory/`, dan `schemas/`):
   ```bash
   npm run pack:cli
   ```
   Akan dihasilkan file `zeleravel-1.0.0.tgz`.
2. Kirim file `.tgz` tersebut ke laptop tujuan, lalu install secara global:
   ```bash
   npm install -g ./zeleravel-1.0.0.tgz
   ze --version
   ```

---

## Panduan Penggunaan Cepat

### 1. Membuat Project Laravel Baru
```bash
# Mode interaktif
ze create

# Mode langsung dengan opsi
ze create my-app --laravel=12 --database=mysql --template=admin

# Preview tanpa membuat file (dry-run)
ze create my-app --template=admin --dry-run
```

### 2. Inisialisasi di Project Laravel Existing
```bash
cd my-laravel-project
ze init
ze info
```

### 3. Mengelola Inventory (Component, Module, Template)
```bash
ze list
ze list --type=module
ze search dashboard
ze show module.article

# Preview rencana instalasi (tanpa mengubah file)
ze add module.article --dry-run

# Pasang modul beserta seluruh dependency-nya secara otomatis
ze add module.article

# Hapus inventory secara aman (migration & file modifikasi user dilindungi)
ze remove module.article
```

### 4. Generator CRUD & Database
```bash
ze make:crud Product --fields=name:string,price:decimal,description:text:nullable
ze make:component PricingCard --variants=default,featured

ze db create invoices --columns=code:string,total:decimal
ze db relation User hasMany Product
ze db inspect
```

### 5. Page Builder & Theme Engine
```bash
ze page create homepage --layout=layout.public
ze page add homepage section.hero.minimal
ze page add homepage section.latest-news
ze page preview homepage
ze page build homepage

ze theme list
ze theme apply emerald
ze theme create corporate --primary=#0F766E
ze theme apply corporate
```

### 6. Maintenance & Konfigurasi
```bash
ze doctor
ze update --all
ze config list
ze config set theme violet
```

---

## Global Options

Semua command mendukung opsi global berikut:

| Option | Deskripsi |
|---|---|
| `--dry-run` | Menampilkan rencana perubahan tanpa memodifikasi file |
| `--json` | Output JSON terstruktur untuk integrasi/otomasi |
| `--no-interaction` | Menonaktifkan prompt interaktif |
| `--no-banner` | Menyembunyikan terminal banner |
| `--no-color` | Menonaktifkan warna terminal (juga mendukung env `NO_COLOR`) |
| `--verbose` | Menampilkan detail diagnostik |
| `--quiet` | Meminimalkan output terminal |
| `--force` | Mengizinkan overwrite konflik file (tetap membuat backup) |
| `--cwd <dir>` | Menentukan direktori kerja target |

---

## Daftar Built-in Inventory (33 Item)

- **UI & Data Components (8):** `ui.button`, `ui.input`, `ui.badge`, `ui.alert`, `ui.modal`, `ui.card`, `ui.stat-card`, `ui.table`
- **Layouts (3):** `layout.admin`, `layout.public`, `layout.auth`
- **Sections (6):** `section.hero.minimal`, `section.hero.split`, `section.hero.gradient`, `section.feature.grid`, `section.latest-news`, `section.cta.centered`
- **Backend Modules (4):** `module.authentication`, `module.user-management`, `module.role-permission`, `module.article`
- **Starter Templates (6):** `template.admin`, `template.government`, `template.company-profile`, `template.news-portal`, `template.portfolio`, `template.inventory`
- **Themes (6):** `theme.default` (Blue), `theme.emerald`, `theme.violet`, `theme.slate`, `theme.rose`, `theme.amber`

---

## Aplikasi Desktop Windows (`zeLaravel Studio`)

Selain CLI terminal, repository ini juga menyediakan **zeLaravel Studio** (`packages/desktop`) — aplikasi desktop Windows berbasis **Electron** dengan **Full-Stack Visual Project Studio** (gaya Figma):

- **Setup Awal Lengkap (1 Alur Jadi Semua):** atur nama database, driver (`MySQL`/`SQLite`/`PostgreSQL`), host/port/username/password, pilih halaman utama (`Landing Page /` atau langsung `Login /login` — tidak lagi jatuh ke halaman `welcome` bawaan Laravel), buat akun Admin & Auth otomatis, serta langsung jalankan `php artisan migrate --force --seed`.
- **Unified 3-Zone Visual Canvas & Tarik Kabel (Figma + Node Graph):**
  - **Kiri (Landing Page `/`):** tambah, urutkan, dan edit *Hero Full Image* (dengan slider overlay & preset foto), *Hero Split*, *Hero Minimal*, *Picture Cards*, *Feature Cards*, *Stats Strip*, *Gallery*, *Latest News*, dan *CTA Banner*.
  - **Tengah (Database Schema Graph):** lihat & tambah tabel beserta kolom dan *foreign key*-nya secara visual.
  - **Kanan (Admin Dashboard `/admin`):** atur modul manajemen Admin (*Landing Page CMS*, *User Management*, *Articles*, *KPI Cards*, *CRUD Manager*).
  - **Interactive Drag-and-Drop Cables (SVG Bezier):** tarik kabel antar **2 tabel** atau antar **2 komponen** untuk otomatis membentuk **Relasi Tabel Database** (`1:N hasMany/belongsTo`, `1:1 hasOne`, `N:M belongsToMany` + pivot migration + method Eloquent dua arah), serta tarik kabel **Landing ↔ Database ↔ Admin** untuk data binding dinamis & CRUD otomatis!
- **Confirm & Incremental Update Mode (Aman untuk Project Existing):** setelah project dibuat atau dibuka kembali, `.zeleravel/blueprint.json` otomatis dimuat ke kanvas. Tambah section, tabel, atau kabel baru kapan saja lalu klik **Confirm & Apply Changes** — dialog konfirmasi akan memastikan update berjalan secara inkremental (menjaga `APP_KEY` & data existing, tidak menduplikasi migration, menambah tabel/relasi baru, lalu langsung `migrate --force --seed`).
- **1-Klik Server & Browser Launcher:** jalankan `php artisan serve` langsung dari dalam aplikasi untuk membuka `http://127.0.0.1:8000`.
- Dilengkapi juga dengan **Inventory Store** (33 item + preview *dry-run*), **CRUD & Generators**, **Database & Relations**, **Page Builder**, **Theme Switcher**, dan **Doctor Diagnostics**.

### Menjalankan dalam Mode Development
```bash
npm install
npm run desktop:start
```

### Build Menjadi Windows Installer (Inno Setup `.exe`) & Portable `.exe`
```bash
# 1. Build Windows Installer via Inno Setup 6 (rekomendasi untuk install di PC/laptop lain):
# Output: packages/desktop/release/zeLaravel-Studio-1.0.0-Setup.exe
npm run desktop:inno

# 2. Atau build 1 file Portable (tanpa install, langsung klik 2x):
# Output: packages/desktop/release/zeLaravel-Studio-1.0.0-Windows-Portable.exe
npm run desktop:win
```

Installer **`zeLaravel-Studio-1.0.0-Setup.exe`** (dibuat dari [installer/zeLaravel-Studio.iss](installer/zeLaravel-Studio.iss)) sudah mencakup seluruh engine `zeLaravel` beserta 33 built-in `inventory/` dan `schemas/`, shortcut Desktop & Start Menu, pilihan install tanpa wajib hak Administrator, serta Windows Uninstaller — tinggal kirim & install di laptop/PC Windows mana pun (tanpa perlu install Node.js; cukup PHP & Composer untuk menjalankan project Laravel).

---

## Struktur Repository

```text
zeLaravel-Auto/
├── packages/
│   ├── cli/               # Source TypeScript CLI (`ze` & `zeleravel`)
│   │   ├── src/
│   │   │   ├── adapters/  # Laravel 12+ framework adapter
│   │   │   ├── commands/  # Thin CLI command handlers
│   │   │   ├── core/      # Application, Context, Errors, Events
│   │   │   ├── engines/   # Dependency, Template, Installation, Database, Page, Theme, Generator
│   │   │   ├── managers/  # Environment, Project, Inventory, File, Config
│   │   │   ├── validators/# Zod manifest & security validator
│   │   │   └── utils/     # Path security, output formatter, string helpers
│   │   ├── scripts/       # Self-contained asset bundler
│   │   └── tests/         # Unit, integration, & E2E Vitest suites
│   └── desktop/           # Windows Desktop GUI App (Electron — zeLaravel Studio)
│       ├── src/
│       │   ├── main.ts    # Electron main process & IPC handlers
│       │   ├── preload.cjs# Secure contextBridge API
│       │   └── renderer/  # Studio UI (Visual Canvas, Cables, Workspace, Inventory, CRUD, DB, Page, Theme, Doctor)
│       └── scripts/       # Icon generator (.ico/.png), asset copier, Inno Setup compiler, dev launcher
├── installer/             # Inno Setup 6 Windows Installer script (zeLaravel-Studio.iss)
├── inventory/             # 33 built-in manifest-driven assets
├── schemas/               # JSON Schema v1 definitions
└── package.json           # NPM workspaces monorepo config
```

---

## Development & Testing

```bash
# Build TypeScript + bundle assets
npm run build

# Typecheck tanpa emit
npm run typecheck

# Jalankan seluruh unit, integration, & E2E tests (21 test cases)
npm test
```

## Lisensi

MIT
