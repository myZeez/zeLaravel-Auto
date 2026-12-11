# zeLaravel CLI
## CLI Command Specification

**Version:** 1.0  
**Status:** Draft  
**Document Type:** Technical Specification  
**Parent Documents:** PRD v1.0, TAD v1.0, Manifest & Schema Specification v1.0

---

# 1. Pendahuluan

## 1.1 Tujuan

Dokumen ini mendefinisikan standar interaksi pengguna dengan zeLaravel CLI.

Spesifikasi mencakup:

- Struktur command.
- Command arguments.
- Command options.
- Interactive prompts.
- Output terminal.
- Installation preview.
- Confirmation system.
- Error handling.
- Command execution flow.
- Integrasi dengan Manifest Engine.
- Integrasi dengan Generator Engine.
- Project management.

## 1.2 Filosofi CLI

zeLaravel dirancang sebagai developer productivity tool.

Prinsip UX:

1. Simple: perintah mudah dipahami.
2. Consistent: format command konsisten.
3. Interactive: membantu pengguna menentukan konfigurasi.
4. Informative: memberikan informasi proses secara jelas.
5. Safe: tidak melakukan perubahan berisiko tanpa persetujuan.
6. Predictable: hasil command dapat diperkirakan sebelum dieksekusi.

## 1.3 Target Pengguna

- Laravel beginners.
- Laravel developers.
- Full-stack developers.
- Developer yang membangun banyak proyek.
- Tim pengembangan aplikasi.

---

# 2. CLI Identity

## 2.1 Command Alias

Nama utama:

```bash
ze
```

Nama alternatif:

```bash
zeleravel
```

Keduanya menjalankan CLI yang sama.

Contoh:

```bash
ze create my-app
```

atau:

```bash
zeleravel create my-app
```

## 2.2 Terminal Branding

Ketika CLI dijalankan tanpa argument:

```bash
ze
```

Output:

```text
  ┌──────────────────────────────────────┐
  │                                      │
  │           zeLaravel CLI              │
  │       Build Once, Reuse Everywhere  │
  │                                      │
  └──────────────────────────────────────┘

  Version: 1.0.0

  Quick Start:

  ze create <project-name>
  ze init
  ze add <inventory>
  ze list
  ze doctor

  Documentation: https://zeleravel.dev
```

Branding harus sederhana, tidak mengganggu output utama, dan dapat dinonaktifkan menggunakan opsi `--no-banner`.

---

# 3. Command Architecture

Command dikelompokkan menjadi beberapa kategori.

| Category | Commands |
|---|---|
| Project | create, init, info |
| Inventory | add, remove, list, search, show |
| Generator | make |
| Database | db |
| Page Builder | page |
| Theme | theme |
| Maintenance | update, doctor |
| Configuration | config |
| General | help, version |

## 3.1 Global Options

Semua command dapat menggunakan opsi global yang relevan.

| Option | Description |
|---|---|
| --help | Menampilkan bantuan |
| --version | Menampilkan versi CLI |
| --no-interaction | Menonaktifkan interactive prompt |
| --no-banner | Menyembunyikan banner |
| --verbose | Menampilkan detail proses |
| --quiet | Mengurangi output |
| --json | Menghasilkan output JSON |
| --dry-run | Menampilkan rencana tanpa perubahan |

Contoh:

```bash
ze add module.article --dry-run
```

---

# 4. Project Commands

## 4.1 `ze create`

Membuat proyek Laravel baru.

Syntax:

```bash
ze create <project-name>
```

Contoh:

```bash
ze create my-company
```

### Interactive Flow

CLI akan meminta konfigurasi:

```text
  Create New Laravel Project

  Project name:
  > my-company

  Laravel version:
  > Laravel 12

  PHP version:
  > 8.2

  Database:
  > MySQL

  Frontend:
  > Blade + Tailwind CSS

  Starter template:
  > Admin Dashboard

  Authentication:
  > Install authentication module

  Install dependencies?
  > Yes

  Confirm project creation?
  > Yes
```

### Project Options

| Option | Description |
|---|---|
| --laravel | Menentukan versi Laravel |
| --php | Menentukan versi PHP |
| --database | Memilih database |
| --frontend | Memilih frontend stack |
| --template | Memilih starter template |
| --no-auth | Tidak memasang authentication |
| --no-install | Tidak menjalankan dependency installation |
| --force | Mengizinkan penggunaan direktori yang sudah ada dengan pemeriksaan keamanan |

Contoh:

```bash
ze create my-company \
  --laravel=12 \
  --database=mysql \
  --frontend=blade \
  --template=admin
```

### Execution Flow

1. Validasi nama proyek.
2. Periksa environment.
3. Periksa Composer.
4. Periksa PHP version.
5. Periksa direktori tujuan.
6. Tampilkan konfigurasi.
7. Buat proyek Laravel.
8. Instal dependency yang dibutuhkan.
9. Inisialisasi zeLaravel.
10. Instal starter template.
11. Simpan project metadata.
12. Tampilkan hasil.

### Success Output

```text
  ✓ Laravel project created
  ✓ Dependencies installed
  ✓ zeLaravel initialized
  ✓ Admin template installed

  Project created successfully!

  Next steps:

  cd my-company
  php artisan serve
```

---

## 4.2 `ze init`

Menginisialisasi zeLaravel pada proyek Laravel yang sudah tersedia.

Syntax:

```bash
ze init
```

atau:

```bash
ze init <path>
```

Contoh:

```bash
cd my-laravel-project
ze init
```

### Interactive Flow

```text
  Initializing zeLaravel

  Laravel project detected.

  Laravel Version: 12.x
  PHP Version: 8.2
  Frontend: Tailwind CSS

  Database: MySQL

  Initialize zeLaravel metadata?
  > Yes

  Create directory:
  > .zeleravel/

  Continue?
  > Yes
```

### Execution Flow

1. Deteksi Laravel project.
2. Validasi versi Laravel.
3. Deteksi PHP.
4. Deteksi frontend stack.
5. Deteksi konfigurasi database.
6. Buat `.zeleravel/`.
7. Buat `project.json`.
8. Buat `installed.json`.
9. Buat `ownership.json`.
10. Selesaikan inisialisasi.

### Rules

- Tidak boleh mengubah struktur aplikasi secara otomatis.
- Tidak boleh mengganti konfigurasi database.
- Tidak boleh menimpa file existing.
- Jika proyek sudah diinisialisasi, tampilkan status.

---

## 4.3 `ze info`

Menampilkan informasi proyek.

Syntax:

```bash
ze info
```

Output:

```text
  Project Information

  Name: my-company
  Laravel: 12.x
  PHP: 8.2
  Database: MySQL
  Frontend: Blade + Tailwind CSS

  zeLaravel: 1.0.0

  Installed Inventory: 8
  Components: 4
  Modules: 2
  Templates: 1

  Project Status: Healthy
```

---

# 5. Inventory Commands

## 5.1 `ze add`

Memasang inventory ke proyek.

Syntax:

```bash
ze add <inventory-id>
```

Contoh:

```bash
ze add ui.button
ze add module.authentication
ze add module.article
ze add layout.admin
```

### Interactive Flow

```text
  Add Inventory

  Inventory: module.article
  Version: 1.0.0

  Dependencies:

  ✓ layout.admin
  ✓ ui.button
  ✓ ui.input
  ✓ authentication capability

  Files to create: 8
  Migrations to generate: 1
  Packages to install: 0

  Installation Plan:

  [1] Install dependencies
  [2] Install article module
  [3] Generate migration
  [4] Register routes
  [5] Update project metadata

  Continue?
  > Yes
```

### Options

| Option | Description |
|---|---|
| --version | Memilih versi inventory |
| --no-dependencies | Tidak memasang dependency otomatis; gagal jika dependency wajib belum tersedia |
| --dry-run | Preview instalasi |
| --force | Mengizinkan penggantian file setelah pemeriksaan dan konfirmasi |
| --no-interaction | Menjalankan tanpa prompt |

### Rules

- Dependency wajib harus tersedia.
- File conflict harus diperiksa.
- Migration hanya dibuat, bukan langsung dieksekusi.
- Semua perubahan harus tercatat dalam ownership registry.
- Instalasi harus menggunakan transaction system.

### Success Output

```text
  ✓ Dependency resolved
  ✓ Components installed
  ✓ Module installed
  ✓ Routes registered
  ✓ Migration generated
  ✓ Metadata updated

  Inventory installed successfully!

  Run migration manually:

  php artisan migrate
```

---

## 5.2 `ze remove`

Menghapus inventory dari proyek.

Syntax:

```bash
ze remove <inventory-id>
```

Contoh:

```bash
ze remove module.article
```

### Interactive Flow

```text
  Remove Inventory

  Inventory: module.article

  Managed files: 8
  Modified files: 1
  Dependent inventories: 0

  Warning:
  One file has been modified outside zeLaravel.

  What would you like to do?

  > Remove unchanged files only
    Keep all files
    Cancel
```

### Options

```bash
ze remove module.article --dry-run
```

### Rules

- Tidak menghapus file yang tidak dimiliki inventory.
- Tidak menghapus dependency yang masih digunakan.
- Tidak otomatis menghapus tabel database.
- Tidak menghapus migration yang telah dijalankan.
- File modified harus dilindungi.

---

## 5.3 `ze list`

Menampilkan inventory yang tersedia.

Syntax:

```bash
ze list
```

Output:

```text
  Available Inventory

  COMPONENTS

  ui.button
  ui.input
  ui.modal
  ui.card
  ui.table

  MODULES

  module.authentication
  module.article
  module.user-management

  LAYOUTS

  layout.admin
  layout.public

  TEMPLATES

  template.government
  template.company-profile
```

Options:

```bash
ze list --type=module
ze list --type=component
ze list --installed
ze list --available
```

---

## 5.4 `ze search`

Mencari inventory berdasarkan nama, kategori, atau tags.

Syntax:

```bash
ze search <keyword>
```

Contoh:

```bash
ze search dashboard
ze search hero
ze search authentication
```

Output:

```text
  Search Results: dashboard

  1. layout.admin
     Admin dashboard layout

  2. template.admin
     Complete admin dashboard starter

  3. ui.stat-card
     Dashboard statistics card

  Found 3 results.
```

Options:

```bash
ze search dashboard --type=template
```

---

## 5.5 `ze show`

Menampilkan detail inventory.

Syntax:

```bash
ze show <inventory-id>
```

Contoh:

```bash
ze show module.article
```

Informasi:

- Name.
- Description.
- Version.
- Compatibility.
- Dependencies.
- Files.
- Database schema.
- Routes.
- Components.
- Installation status.

---

# 6. Generator Commands

## 6.1 `ze make`

Command utama untuk menghasilkan struktur aplikasi.

Syntax:

```bash
ze make:<type> <name>
```

Supported types:

| Command | Output |
|---|---|
| make:model | Model |
| make:controller | Controller |
| make:migration | Migration |
| make:crud | CRUD module |
| make:module | Functional module |
| make:page | Blade page |
| make:component | UI component |
| make:resource | Complete resource |

### 6.1.1 `ze make:crud`

Membuat CRUD berdasarkan entity.

Contoh:

```bash
ze make:crud Product
```

Interactive Flow:

```text
  CRUD Generator

  Resource Name:
  > Product

  Table Name:
  > products

  Generate Model?
  > Yes

  Generate Controller?
  > Yes

  Generate Views?
  > Yes

  Generate Routes?
  > Yes

  Generate Migration?
  > Yes

  Generate Validation?
  > Yes

  Configure Fields:

  1. name
     Type: string
     Required: Yes

  2. price
     Type: decimal
     Required: Yes

  3. description
     Type: text
     Required: No

  Confirm generation?
  > Yes
```

### Generated Structure

```text
app/
├── Models/
│   └── Product.php
│
└── Http/
    └── Controllers/
        └── ProductController.php

database/
└── migrations/
    └── create_products_table.php

resources/
└── views/
    └── products/
        ├── index.blade.php
        ├── create.blade.php
        ├── edit.blade.php
        └── show.blade.php

routes/
└── zeleravel/
    └── products.php
```

### Options

```bash
ze make:crud Product \
  --fields=name:string,price:decimal,description:text
```

Options:

| Option | Description |
|---|---|
| --fields | Field definitions |
| --model | Generate model |
| --controller | Generate controller |
| --views | Generate views |
| --routes | Generate routes |
| --migration | Generate migration |
| --api | Generate API-oriented CRUD |
| --resource | Generate complete resource |

Generator harus memeriksa file existing sebelum membuat output.

---

## 6.2 `ze make:module`

Membuat functional module.

Contoh:

```bash
ze make:module Inventory
```

Interactive Flow:

```text
  Module Generator

  Module Name:
  > Inventory

  Features:

  [x] Database
  [x] Model
  [x] Controller
  [x] Routes
  [x] Views
  [ ] API
  [ ] Permissions

  Generate module?
  > Yes
```

Output:

```text
app/
├── Models/
├── Http/Controllers/

resources/views/inventory/

routes/zeleravel/inventory.php

database/migrations/
```

Module yang dihasilkan harus memiliki manifest agar dapat dikelola oleh zeLaravel.

---

## 6.3 `ze make:page`

Membuat halaman baru.

Contoh:

```bash
ze make:page about
```

Interactive Flow:

```text
  Page Builder

  Page Name:
  > About

  Select Layout:
  > layout.public

  Add Sections:

  > section.hero.minimal
  > section.feature.grid
  > section.cta.centered

  Generate page?
  > Yes
```

Output:

```text
resources/views/pages/about.blade.php
```

---

## 6.4 `ze make:component`

Membuat UI component baru.

Contoh:

```bash
ze make:component PricingCard
```

Interactive Flow:

```text
  Component Generator

  Component Name:
  > PricingCard

  Component Type:
  > Blade Component

  Variants:
  > Default, Featured

  Generate component?
  > Yes
```

Output:

```text
resources/views/components/pricing-card.blade.php
```

Komponen custom dapat didaftarkan ke inventory lokal proyek apabila pengguna menginginkannya.

---

# 7. Database Commands

Database commands menggunakan namespace:

```bash
ze db
```

## 7.1 `ze db create`

Membuat definisi tabel.

Contoh:

```bash
ze db create products
```

Interactive Flow:

```text
  Database Table Generator

  Table Name:
  > products

  Add Columns:

  id          [id]
  name        [string]
  price       [decimal]
  description [text]
  created_at  [timestamps]

  Generate migration?
  > Yes
```

Output berupa migration Laravel.

## 7.2 `ze db table`

Mengelola definisi tabel.

Contoh:

```bash
ze db table products
```

Fitur:

- Inspect table definition.
- Add column.
- Remove column.
- Modify column.
- Add index.
- Add foreign key.

Operasi destruktif wajib menampilkan peringatan.

## 7.3 `ze db relation`

Membuat relasi antar-model.

Contoh:

```bash
ze db relation User hasMany Article
```

Interactive Flow:

```text
  Relationship Generator

  Model A:
  > User

  Relationship:
  > hasMany

  Model B:
  > Article

  Foreign Key:
  > user_id

  Generate relationship?
  > Yes
```

CLI harus memeriksa model dan tabel terkait sebelum menghasilkan perubahan.

## 7.4 `ze db inspect`

Melihat struktur database.

Contoh:

```bash
ze db inspect
```

atau:

```bash
ze db inspect products
```

Menampilkan:

- Tables.
- Columns.
- Indexes.
- Foreign keys.
- Relationships yang diketahui zeLaravel.

---

# 8. Page Builder Commands

Namespace:

```bash
ze page
```

## 8.1 `ze page create`

Membuat konfigurasi halaman.

```bash
ze page create homepage
```

## 8.2 `ze page add`

Menambahkan section ke halaman.

```bash
ze page add homepage section.hero.minimal
```

## 8.3 `ze page remove`

Menghapus section.

```bash
ze page remove homepage section.hero.minimal
```

## 8.4 `ze page build`

Menghasilkan Blade view berdasarkan konfigurasi.

```bash
ze page build homepage
```

## 8.5 `ze page preview`

Menampilkan ringkasan struktur halaman.

```bash
ze page preview homepage
```

Output:

```text
  Page: Homepage
  Layout: layout.public

  Sections:

  1. section.hero.minimal
  2. section.feature.grid
  3. section.testimonial
  4. section.cta.centered

  Total Sections: 4
  Missing Dependencies: 0
  Status: Ready
```

---

# 9. Theme Commands

Namespace:

```bash
ze theme
```

## 9.1 `ze theme list`

Melihat theme tersedia.

```bash
ze theme list
```

## 9.2 `ze theme apply`

Menggunakan theme.

```bash
ze theme apply theme.default
```

## 9.3 `ze theme create`

Membuat custom theme.

```bash
ze theme create corporate
```

Theme generator menyediakan konfigurasi:

- Colors.
- Typography.
- Spacing.
- Radius.
- Shadows.
- Component tokens.

Theme tidak boleh mengubah source component secara langsung.

---

# 10. Maintenance Commands

## 10.1 `ze update`

Memperbarui inventory.

Contoh:

```bash
ze update module.article
```

atau:

```bash
ze update --all
```

Update Flow:

1. Periksa versi terpasang.
2. Cari versi terbaru yang kompatibel.
3. Bandingkan manifest.
4. Periksa dependency.
5. Periksa file changes.
6. Tampilkan update plan.
7. Buat backup.
8. Minta persetujuan.
9. Terapkan perubahan.
10. Perbarui metadata.

Tidak boleh melakukan overwrite tanpa pemeriksaan ownership dan konflik.

## 10.2 `ze doctor`

Memeriksa kondisi proyek.

Contoh:

```bash
ze doctor
```

Pemeriksaan:

| Check | Description |
|---|---|
| Laravel | Framework compatibility |
| PHP | PHP version |
| Composer | Composer availability |
| Node.js | Node availability |
| NPM | NPM availability |
| Metadata | `.zeleravel/` integrity |
| Inventory | Installed inventory integrity |
| Ownership | File ownership consistency |
| Dependencies | Missing dependencies |
| Routes | Route registration |
| Database | Migration status |
| Frontend | Tailwind/Vite compatibility |

Output:

```text
  zeLaravel Doctor

  ✓ Laravel project detected
  ✓ PHP version compatible
  ✓ Composer available
  ✓ Node.js available
  ✓ Metadata valid
  ✓ Inventory registry valid
  ⚠ 1 migration pending
  ✓ No ownership conflicts

  Result: Healthy with warnings
```

## 10.3 `ze config`

Mengelola konfigurasi zeLaravel.

Contoh:

```bash
ze config list
ze config get frontend
ze config set frontend tailwind
```

Konfigurasi yang mengubah struktur proyek harus melalui validasi.

---

# 11. Interactive Experience Specification

## 11.1 Prompt Types

CLI menggunakan beberapa tipe prompt:

| Prompt | Usage |
|---|---|
| Input | Memasukkan nama |
| Select | Memilih satu opsi |
| Multi-select | Memilih beberapa opsi |
| Confirm | Yes/No |
| Checkbox | Mengaktifkan fitur |
| Editor | Mengedit konfigurasi |

## 11.2 Progress Indicator

Contoh:

```text
  Creating Laravel project...

  [1/5] Checking environment       ✓
  [2/5] Creating Laravel project  ✓
  [3/5] Installing dependencies   ✓
  [4/5] Installing template       ...
  [5/5] Updating metadata         ...

  Completed successfully.
```

## 11.3 Color Semantics

| Color | Meaning |
|---|---|
| Green | Success |
| Red | Error |
| Yellow | Warning |
| Blue | Information |
| Gray | Secondary information |

Warna harus tetap terbaca pada terminal dengan berbagai tema.

CLI harus mendukung `NO_COLOR` dan `--no-color`.

## 11.4 Interactive vs Non-interactive

Interactive:

```bash
ze create my-app
```

Non-interactive:

```bash
ze create my-app \
  --laravel=12 \
  --database=mysql \
  --template=admin \
  --no-interaction
```

Jika informasi wajib tidak diberikan dalam mode non-interactive, command harus gagal dengan pesan yang menjelaskan argument yang kurang.

---

# 12. Installation Plan & Dry Run

Setiap command yang mengubah proyek harus memiliki installation plan.

Contoh:

```bash
ze add module.article --dry-run
```

Output:

```text
  Installation Preview

  Inventory: module.article

  Dependencies:
  - layout.admin
  - ui.button
  - ui.input

  Files:
  + ArticleController.php
  + Article.php
  + articles/index.blade.php
  + articles/create.blade.php

  Database:
  + create_articles_table migration

  Routes:
  + admin.articles.index
  + admin.articles.create
  + admin.articles.store

  No changes have been made.
```

Dry-run wajib:

- Membaca kondisi proyek.
- Menyelesaikan dependency.
- Memeriksa konflik.
- Menghasilkan rencana.
- Tidak menulis file.
- Tidak menjalankan package installation.
- Tidak menjalankan migration.

---

# 13. Transaction & Rollback

Command yang memodifikasi proyek harus menggunakan transaction manager.

## 13.1 Transaction Flow

```text
Start Transaction
       |
       v
Validate Plan
       |
       v
Create Backup
       |
       v
Apply File Changes
       |
       v
Update Metadata
       |
       v
Verify Result
       |
       v
Commit Transaction
```

Jika terjadi kegagalan:

```text
Transaction Failed
       |
       v
Restore Managed Files
       |
       v
Restore Metadata
       |
       v
Report Failure
```

Rollback berlaku untuk perubahan file dan metadata yang dikelola CLI.

Rollback tidak dapat menjamin pembatalan package script eksternal atau perubahan database yang sudah dieksekusi.

Untuk itu:

- Migration tidak dijalankan dalam transaksi instalasi inventory.
- Package installation harus diperlakukan sebagai operasi eksternal.
- Status transaksi harus dicatat.
- Jika rollback tidak sempurna, CLI harus melaporkan tindakan manual yang diperlukan.

---

# 14. Error Handling

CLI menggunakan error code konsisten.

| Code | Description |
|---|---|
| ZL001 | Invalid manifest |
| ZL002 | Inventory not found |
| ZL003 | Incompatible framework |
| ZL004 | Missing dependency |
| ZL005 | Circular dependency |
| ZL006 | File conflict |
| ZL007 | Invalid destination |
| ZL008 | Database schema error |
| ZL009 | Route conflict |
| ZL010 | Project not detected |
| ZL011 | Invalid configuration |
| ZL012 | Transaction failed |
| ZL013 | Package installation failed |
| ZL014 | Unsupported command |
| ZL015 | Permission denied |

Contoh:

```text
  ERROR [ZL010]

  Laravel project not detected.

  Current directory:
  D:/Projects/demo

  Please run this command inside a Laravel project.

  Tip:
  Create a new project using:

  ze create my-app
```

## 14.1 Exit Codes

| Exit Code | Meaning |
|---|---|
| 0 | Success |
| 1 | General error |
| 2 | Invalid arguments |
| 3 | Validation error |
| 4 | Dependency error |
| 5 | File conflict |
| 6 | Transaction failure |
| 7 | Environment error |

---

# 15. JSON Output Mode

CLI mendukung output JSON untuk integrasi dengan automation dan developer tools.

Contoh:

```bash
ze list --json
```

Output:

```json
{
  "success": true,
  "command": "list",
  "data": {
    "inventory": [
      {
        "id": "ui.button",
        "version": "1.0.0",
        "installed": true
      }
    ]
  }
}
```

Ketentuan:

- Output harus berupa JSON valid.
- Progress animation tidak boleh mencemari stdout.
- Error dapat dikirim ke stderr.
- Exit code tetap digunakan.
- Struktur output harus konsisten.

---

# 16. CLI Technology Mapping

Implementasi menggunakan Node.js dan TypeScript.

| Technology | Responsibility |
|---|---|
| Commander.js | Command registration |
| Inquirer.js | Interactive prompts |
| Chalk | Terminal colors |
| Ora | Progress indicators |
| Handlebars | Template rendering |
| Zod | Manifest validation |
| Execa | External process execution |
| Fast-Glob | File discovery |
| Semver | Version compatibility |
| Conf | User-level configuration |

Library yang digunakan harus dievaluasi kompatibilitasnya sebelum implementasi.

## 16.1 Command Directory

```text
packages/cli/src/
│
├── commands/
│   ├── create.ts
│   ├── init.ts
│   ├── info.ts
│   ├── add.ts
│   ├── remove.ts
│   ├── list.ts
│   ├── search.ts
│   ├── show.ts
│   ├── make/
│   │   ├── crud.ts
│   │   ├── module.ts
│   │   ├── page.ts
│   │   └── component.ts
│   │
│   ├── db/
│   ├── page/
│   ├── theme/
│   ├── update.ts
│   ├── doctor.ts
│   └── config.ts
│
├── core/
├── engines/
├── managers/
├── adapters/
├── prompts/
├── formatters/
├── validators/
└── utils/
```

Command handler harus tipis.

Business logic ditempatkan dalam core, engines, dan managers agar dapat diuji tanpa menjalankan terminal.

---

# 17. Command Registration Example

Contoh implementasi sederhana:

```typescript
import { Command } from "commander";

const program = new Command();

program
  .name("ze")
  .description("zeLaravel CLI")
  .version("1.0.0");

program
  .command("create <project-name>")
  .description("Create a new Laravel project")
  .option("--laravel <version>")
  .option("--database <driver>")
  .option("--template <template>")
  .option("--no-interaction")
  .action(async (projectName, options) => {
    // Delegate to CreateProjectService
  });

program
  .command("init")
  .description("Initialize zeLaravel in an existing project")
  .action(async () => {
    // Delegate to InitializeProjectService
  });

program
  .command("add <inventory-id>")
  .description("Install inventory")
  .option("--version <version>")
  .option("--dry-run")
  .action(async (inventoryId, options) => {
    // Delegate to InstallInventoryService
  });

program.parse();
```

Kode ini merupakan contoh pola registrasi, bukan implementasi lengkap seluruh command.

---

# 18. MVP Command Scope

Tidak semua command harus dikembangkan sekaligus.

## Phase 1 — Foundation

Prioritas:

```bash
ze create
ze init
ze info
ze list
ze show
ze search
ze add
ze remove
ze doctor
```

Target:
- CLI berjalan.
- Project detection.
- Manifest parser.
- Inventory registry.
- Dependency resolver.
- File installation.
- Ownership tracking.

## Phase 2 — Generator

```bash
ze make:model
ze make:controller
ze make:migration
ze make:crud
ze make:module
ze make:component
```

Target:
- CRUD generator.
- Database schema generator.
- Relationship generator.
- Route integration.

## Phase 3 — Page Builder

```bash
ze page create
ze page add
ze page remove
ze page build
ze page preview
```

Target:
- Page composition.
- Component registry.
- Data binding.
- Layout integration.

## Phase 4 — Advanced Features

```bash
ze theme
ze update
ze config
ze db inspect
```

Target:
- Theme management.
- Inventory update.
- Project diagnostics.
- Advanced database management.

---

# 19. Acceptance Criteria

CLI Command Specification dinyatakan berhasil diimplementasikan apabila:

### Command System
- Seluruh command dapat didaftarkan.
- Help tersedia.
- Version tersedia.
- Argument dan option tervalidasi.

### Project Management
- Dapat membuat Laravel project.
- Dapat menginisialisasi proyek existing.
- Dapat mendeteksi environment.
- Dapat menampilkan project information.

### Inventory
- Dapat mencari inventory.
- Dapat menampilkan detail inventory.
- Dapat memasang inventory.
- Dapat menghapus inventory secara aman.
- Dapat menyelesaikan dependency.

### Generator
- Dapat menghasilkan CRUD.
- Dapat menghasilkan migration.
- Dapat menghasilkan model dan relationship.
- Dapat menghasilkan Blade component.

### UX
- Interactive prompt berfungsi.
- Dry-run tidak mengubah proyek.
- Error mudah dipahami.
- Progress dapat ditampilkan.
- JSON output valid.

### Security
- Tidak melakukan overwrite tanpa pemeriksaan.
- Tidak menjalankan migration otomatis.
- Tidak menghapus file di luar ownership.
- Mendukung rollback file transaction.
- Memvalidasi path dan input.

---

# 20. Definition of Done

CLI dianggap siap untuk MVP apabila:

1. Dapat diinstal secara global melalui NPM.
2. Perintah `ze --version` berfungsi.
3. Perintah `ze create` menghasilkan proyek Laravel.
4. Perintah `ze init` dapat menginisialisasi proyek existing.
5. Perintah `ze add` dapat memasang inventory.
6. Dependency dapat diselesaikan otomatis.
7. Manifest dapat divalidasi.
8. File ownership dapat dicatat.
9. Konflik file dapat dideteksi.
10. Dry-run dapat menampilkan installation plan.
11. Error handling konsisten.
12. Dokumentasi penggunaan tersedia.

---

# 21. Penutup

CLI Command Specification menjadi pedoman interaksi antara developer dan zeLaravel.

Seluruh command harus mengakses core engine yang sama sehingga tidak terjadi perbedaan perilaku antara satu command dan command lainnya.

Prinsip utamanya:

**One CLI. One Inventory System. One Consistent Workflow.**

Dengan dokumen ini, fondasi spesifikasi produk zeLaravel CLI telah mencakup:

- Product Requirements.
- Technical Architecture.
- Manifest & Schema.
- CLI Commands.

Tahap berikutnya adalah menerjemahkan spesifikasi tersebut menjadi implementation blueprint dan rencana pengembangan MVP.