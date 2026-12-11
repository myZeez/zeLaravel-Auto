# TECHNICAL ARCHITECTURE DOCUMENT
# zeLaravel CLI

**Document Version:** 1.0  
**Project:** zeLaravel CLI  
**Document Type:** Technical Architecture Document (TAD)  
**Status:** Architecture Planning  
**Based on:** Product Requirements Document v1.0

---

# 1. INTRODUCTION

## 1.1. Purpose

Technical Architecture Document ini menjelaskan rancangan teknis dan arsitektur internal zeLaravel CLI.

Dokumen ini menjadi pedoman implementasi untuk developer maupun AI Coding Agent yang bertugas mengembangkan zeLaravel.

Fokus utama dokumen:

1. CLI Architecture.
2. Command Execution System.
3. Component Registry.
4. Manifest System.
5. Dependency Resolution Engine.
6. Template Rendering Engine.
7. File Management Engine.
8. Database Generation Engine.
9. Laravel Integration Engine.
10. Automatic Data Binding.
11. Page Composition Engine.
12. Configuration Management.
13. Testing Architecture.

## 1.2. Architectural Philosophy

zeLaravel menggunakan pendekatan:

**Modular Architecture + Manifest-Driven Generation + Template-Based Code Generation.**

Artinya:

- Setiap komponen memiliki manifest.
- Setiap modul memiliki dependency.
- Setiap template mempunyai struktur yang terdefinisi.
- Generator bekerja berdasarkan konfigurasi.
- Seluruh proses instalasi dikendalikan oleh satu orchestration engine.

Tidak boleh ada ketergantungan langsung antara seluruh generator.

Setiap engine harus mempunyai tanggung jawab yang jelas.

---

# 2. SYSTEM OVERVIEW

## 2.1. High-Level Architecture

Arsitektur utama:

```text
                    USER
                     |
                     v
              zeLaravel CLI
                     |
                     v
              COMMAND ENGINE
                     |
                     v
              APPLICATION CORE
                     |
       +-------------+-------------+
       |             |             |
       v             v             v
   INVENTORY     GENERATOR     PROJECT
   MANAGER       ENGINE        MANAGER
       |             |             |
       |             |             |
       v             v             v
   COMPONENT     TEMPLATE      ENVIRONMENT
   REGISTRY      ENGINE        DETECTOR
       |             |
       +------+------+
              |
              v
       DEPENDENCY ENGINE
              |
              v
       INSTALLATION PLANNER
              |
              v
       INTEGRATION ENGINE
              |
      +-------+-------+
      |       |       |
      v       v       v
   DATABASE  FILE    LARAVEL
   ENGINE    ENGINE  INTEGRATION
      |       |       |
      +-------+-------+
              |
              v
        TARGET PROJECT
```

## 2.2. Main Architectural Layers

Sistem dibagi menjadi beberapa lapisan.

### Layer 1: Interface Layer

Mengelola interaksi pengguna melalui terminal.

Tanggung jawab:

- Menerima command.
- Menampilkan prompt.
- Memvalidasi input.
- Menampilkan progress.
- Menampilkan error.

### Layer 2: Application Layer

Mengatur alur penggunaan fitur.

Tanggung jawab:

- Project creation.
- Component installation.
- Module installation.
- Template installation.
- Page generation.

### Layer 3: Core Engine Layer

Merupakan pusat logika zeLaravel.

Tanggung jawab:

- Dependency resolution.
- Manifest processing.
- Template rendering.
- Installation planning.
- File conflict detection.

### Layer 4: Integration Layer

Menghubungkan hasil generator dengan project Laravel.

Tanggung jawab:

- Database integration.
- Model integration.
- Route integration.
- Frontend integration.
- Configuration integration.

### Layer 5: Storage Layer

Menyimpan seluruh inventory dan konfigurasi.

Tanggung jawab:

- Component templates.
- Module templates.
- Page templates.
- Manifest files.
- Project registry.

---

# 3. TECHNOLOGY ARCHITECTURE

## 3.1. CLI Runtime

Teknologi utama:

| Technology | Responsibility |
|---|---|
| Node.js | Runtime |
| TypeScript | Main Language |
| Commander.js | CLI Command Parser |
| Inquirer.js | Interactive Prompt |
| Chalk | Terminal Styling |
| Ora | Progress Indicator |
| Zod | Schema Validation |
| Handlebars | Template Rendering |
| Execa | Process Execution |
| Fast-Glob | File Discovery |

## 3.2. Target Application

| Technology | Responsibility |
|---|---|
| Laravel | Backend Framework |
| PHP | Backend Language |
| Blade | View Engine |
| Tailwind CSS | Styling |
| Alpine.js | Interaction |
| MySQL | Database |
| Eloquent ORM | ORM |

## 3.3. Architecture Compatibility

CLI harus memiliki mekanisme adapter untuk menangani perbedaan versi Laravel.

Contoh:

```text
Framework Adapter
│
├── Laravel 12 Adapter
├── Laravel 13 Adapter
└── Future Laravel Adapter
```

Setiap adapter bertanggung jawab menangani:

- Project structure.
- Route registration.
- Middleware registration.
- Provider registration.
- Frontend configuration.
- Framework-specific integration.

Generator tidak boleh mengasumsikan semua versi Laravel memiliki struktur file yang sama.

Versi framework yang belum didukung harus ditolak dengan pesan yang jelas, bukan menghasilkan project setengah jadi.

---

# 4. REPOSITORY ARCHITECTURE

## 4.1. Main Repository

```text
zeLaravel/
│
├── packages/
│   │
│   └── cli/
│       │
│       ├── src/
│       │   │
│       │   ├── commands/
│       │   │   ├── create.command.ts
│       │   │   ├── add.command.ts
│       │   │   ├── remove.command.ts
│       │   │   ├── list.command.ts
│       │   │   ├── search.command.ts
│       │   │   ├── info.command.ts
│       │   │   └── doctor.command.ts
│       │   │
│       │   ├── core/
│       │   │   ├── application.ts
│       │   │   ├── context.ts
│       │   │   ├── events.ts
│       │   │   └── errors.ts
│       │   │
│       │   ├── engines/
│       │   │   ├── dependency/
│       │   │   ├── template/
│       │   │   ├── generator/
│       │   │   ├── database/
│       │   │   ├── integration/
│       │   │   ├── installation/
│       │   │   └── page/
│       │   │
│       │   ├── managers/
│       │   │   ├── inventory.manager.ts
│       │   │   ├── project.manager.ts
│       │   │   ├── config.manager.ts
│       │   │   └── file.manager.ts
│       │   │
│       │   ├── adapters/
│       │   │   ├── laravel/
│       │   │   └── frontend/
│       │   │
│       │   ├── validators/
│       │   │
│       │   ├── utils/
│       │   │
│       │   └── index.ts
│       │
│       ├── tests/
│       │
│       └── package.json
│
├── inventory/
│   │
│   ├── components/
│   ├── modules/
│   ├── layouts/
│   ├── sections/
│   └── templates/
│
├── schemas/
│
├── documentation/
│
├── examples/
│
└── package.json
```

## 4.2. Package Responsibility

### CLI Package

Berisi seluruh executable dan engine.

### Inventory

Berisi seluruh aset generator yang dapat dipasang.

### Schemas

Berisi definisi validasi manifest.

### Documentation

Berisi dokumentasi developer dan pengguna.

### Examples

Berisi contoh project hasil generator.

---

# 5. COMMAND EXECUTION ARCHITECTURE

## 5.1. Command Lifecycle

Setiap command harus melewati alur eksekusi standar.

```text
USER INPUT
    |
    v
COMMAND PARSER
    |
    v
INPUT VALIDATION
    |
    v
PROJECT DETECTION
    |
    v
APPLICATION CONTEXT
    |
    v
COMMAND HANDLER
    |
    v
ENGINE EXECUTION
    |
    v
RESULT VALIDATION
    |
    v
TERMINAL OUTPUT
```

## 5.2. Command Handler

Setiap command harus mempunyai handler tersendiri.

Contoh:

```text
commands/
│
├── create.command.ts
├── add.command.ts
├── remove.command.ts
└── list.command.ts
```

Command handler tidak boleh berisi seluruh logika generator.

Tugasnya hanya:

1. Membaca input.
2. Memvalidasi input.
3. Membentuk application context.
4. Memanggil service yang diperlukan.
5. Menampilkan hasil.

## 5.3. Example Command Flow

Command:

```bash
zeleravel add module articles
```

Proses internal:

```text
AddCommand
    |
    v
ProjectManager
    |
    v
InventoryManager
    |
    v
ManifestLoader
    |
    v
DependencyResolver
    |
    v
InstallationPlanner
    |
    v
ConflictDetector
    |
    v
InstallationEngine
    |
    v
ResultReporter
```

---

# 6. COMPONENT REGISTRY ARCHITECTURE

## 6.1. Registry Concept

Component Registry merupakan pusat informasi seluruh inventory zeLaravel.

Registry bertugas mengetahui:

- Nama komponen.
- Kategori.
- Versi.
- Deskripsi.
- Lokasi template.
- Dependency.
- Framework compatibility.
- Installation rules.

Registry tidak langsung melakukan instalasi.

Registry hanya menyediakan informasi untuk engine lainnya.

## 6.2. Registry Structure

```text
Inventory Registry
│
├── UI Components
│
├── Layouts
│
├── Sections
│
├── Modules
│
├── Database Schemas
│
└── Starter Templates
```

## 6.3. Component Identification

Setiap inventory harus memiliki identifier unik.

Contoh:

```text
ui.button
ui.card.statistics
ui.hero.minimal
layout.admin
section.latest-news
module.authentication
module.articles
template.government
```

Identifier digunakan oleh dependency engine dan installation engine.

## 6.4. Inventory Discovery

Registry harus mampu:

1. Membaca direktori inventory.
2. Menemukan manifest.
3. Memvalidasi manifest.
4. Mendaftarkan inventory.
5. Membuat indeks pencarian.
6. Menampilkan inventory yang tersedia.

Pada versi awal, registry bersifat lokal.

Remote registry dapat ditambahkan pada pengembangan berikutnya.

---

# 7. MANIFEST ARCHITECTURE

## 7.1. Manifest Purpose

Manifest adalah file konfigurasi yang menjelaskan bagaimana sebuah inventory harus dipasang.

Setiap komponen, modul, layout, section, dan template wajib mempunyai manifest.

## 7.2. Manifest Structure

Contoh:

```text
inventory/
└── components/
    └── hero/
        └── minimal/
            ├── manifest.json
            └── files/
                └── hero.blade.php
```

## 7.3. Manifest Example

```json
{
  "id": "ui.hero.minimal",
  "name": "Hero Minimal",
  "version": "1.0.0",
  "type": "component",
  "category": "hero",

  "description": "Minimal hero section",

  "compatibility": {
    "laravel": ">=12 <14",
    "tailwind": "4.x"
  },

  "dependencies": {
    "components": [],
    "modules": [],
    "packages": []
  },

  "files": [
    {
      "source": "files/hero.blade.php",
      "destination": "resources/views/components/sections/hero/minimal.blade.php",
      "action": "copy"
    }
  ],

  "configuration": {
    "theme": true,
    "responsive": true
  },

  "database": {
    "schemas": []
  },

  "bindings": [],

  "hooks": []
}
```

Manifest harus divalidasi sebelum digunakan.

## 7.4. Manifest Validation

Validation harus memeriksa:

- ID valid.
- Version valid.
- Type valid.
- Source file tersedia.
- Destination valid.
- Dependency valid.
- Compatibility valid.
- Schema database valid.

Manifest yang tidak valid tidak boleh diproses.

## 7.5. Manifest Security

Manifest tidak boleh menjalankan arbitrary shell command.

Hook yang diperbolehkan harus menggunakan daftar aksi terdefinisi dan tervalidasi.

Source dan destination file harus diperiksa agar tidak dapat mengakses direktori di luar inventory atau project target.

---

# 8. DEPENDENCY RESOLUTION ENGINE

## 8.1. Purpose

Dependency Engine bertugas memahami hubungan antar-inventory.

Contoh:

Articles Module membutuhkan:

- Authentication.
- Article Model.
- Category Model.
- Admin Layout.

Dependency tidak boleh dipasang secara sembarangan.

## 8.2. Dependency Types

### Component Dependency

Komponen yang diperlukan oleh komponen lain.

### Module Dependency

Modul backend yang diperlukan.

### Package Dependency

Dependency Composer atau npm.

### Database Dependency

Schema atau tabel yang diperlukan.

### Framework Dependency

Versi Laravel atau Tailwind yang didukung.

## 8.3. Dependency Resolution Flow

```text
SELECTED INVENTORY
       |
       v
LOAD MANIFEST
       |
       v
READ DEPENDENCIES
       |
       v
CHECK INSTALLED ITEMS
       |
       v
FIND MISSING ITEMS
       |
       v
BUILD DEPENDENCY GRAPH
       |
       v
CHECK CIRCULAR DEPENDENCY
       |
       v
RESOLVE VERSION CONFLICT
       |
       v
GENERATE INSTALLATION PLAN
```

## 8.4. Dependency Graph

Contoh:

```text
Articles Module
      |
      +---- Authentication
      |
      +---- Admin Layout
      |
      +---- Category Schema
      |
      +---- Article Schema
                  |
                  +---- User Relationship
```

## 8.5. Installation Ordering

Engine harus menggunakan topological sorting untuk menentukan urutan pemasangan.

Contoh:

1. Required packages.
2. Database schemas.
3. Models.
4. Backend services.
5. Controllers.
6. Routes.
7. Blade components.
8. Pages.
9. Configuration integration.

Urutan sebenarnya harus ditentukan berdasarkan dependency graph, bukan sekadar daftar tetap.

## 8.6. Circular Dependency

Jika ditemukan circular dependency, instalasi harus dihentikan.

Contoh:

```text
Module A -> Module B
Module B -> Module A
```

CLI menampilkan informasi dependency yang menyebabkan konflik.

---

# 9. INSTALLATION PLANNER

## 9.1. Purpose

Installation Planner merupakan penghubung antara Dependency Engine dan Installation Engine.

Tugasnya membuat rencana perubahan sebelum file benar-benar dibuat.

## 9.2. Installation Plan

Setiap installation plan harus berisi:

```text
Installation Plan
│
├── Inventory Selection
├── Dependencies
├── Files to Create
├── Files to Modify
├── Database Changes
├── Package Changes
├── Route Changes
└── Configuration Changes
```

## 9.3. Preview Mode

Sebelum instalasi, CLI menampilkan:

```text
Installation Preview

Selected:
  Articles Module

Dependencies:
  [✓] Authentication
  [✓] Admin Layout

Files:
  [12] New Files
  [2] Modified Files

Database:
  [2] New Tables

Routes:
  [1] Route File

Packages:
  [0] New Packages

Continue installation? [Y/n]
```

## 9.4. Dry Run

CLI harus mendukung:

```bash
zeleravel add module articles --dry-run
```

Dry run hanya menghitung perubahan.

Tidak boleh mengubah project.

---

# 10. TEMPLATE RENDERING ENGINE

## 10.1. Purpose

Template Engine bertugas menghasilkan file berdasarkan template yang tersedia.

## 10.2. Responsibilities

- Membaca template.
- Memproses variable.
- Menghasilkan file.
- Memvalidasi hasil.
- Menyimpan hasil ke project.

## 10.3. Example

Template:

```blade
<div class="rounded-xl border border-slate-200 bg-white p-6">
    <h3 class="text-lg font-semibold">
        {{ title }}
    </h3>

    <p class="mt-2 text-sm text-slate-500">
        {{ description }}
    </p>
</div>
```

Configuration:

```json
{
  "title": "Total Users",
  "description": "Registered users"
}
```

Output:

Blade component dengan konten sesuai konfigurasi.

## 10.4. Template Rules

1. Template harus terpisah dari engine.
2. Template tidak boleh memiliki ketergantungan pada lokasi repository CLI.
3. Semua variable harus divalidasi.
4. Output harus diperiksa sebelum ditulis.
5. Template harus mendukung versioning.

Catatan: Template Engine hanya mengolah file generator. Sintaks Blade yang dihasilkan harus tetap mengikuti aturan Laravel.

---

# 11. FILE MANAGEMENT ENGINE

## 11.1. Purpose

File Manager bertugas mengelola seluruh perubahan file dalam project target.

Ini merupakan salah satu engine paling kritis.

## 11.2. File Operations

Operation yang didukung:

- CREATE.
- COPY.
- UPDATE.
- APPEND.
- REMOVE.
- MERGE.

Setiap operation harus memiliki strategi conflict handling.

## 11.3. File Ownership

Setiap file yang dibuat oleh zeLaravel harus dicatat dalam registry.

Lokasi:

`.zeleravel/ownership.json`

Contoh:

```json
{
  "files": [
    {
      "path": "resources/views/components/hero.blade.php",
      "owner": "ui.hero.minimal",
      "version": "1.0.0",
      "hash": "sha256-hash",
      "managed": true
    }
  ]
}
```

Hash digunakan untuk mengetahui apakah file telah berubah sejak dibuat.

## 11.4. Conflict Detection

Jika file sudah tersedia:

```text
File Conflict Detected

resources/views/components/hero.blade.php

Existing file:
  Modified by user

Incoming file:
  Hero Minimal v1.1.0

Options:
  1. Skip
  2. Backup and Overwrite
  3. Cancel
```

## 11.5. Safe Update

Ketika pengguna menjalankan update:

1. Bandingkan versi sebelumnya.
2. Periksa hash file.
3. Periksa perubahan pengguna.
4. Identifikasi konflik.
5. Buat backup.
6. Tampilkan preview.
7. Terapkan perubahan setelah persetujuan.

File yang dimodifikasi pengguna tidak boleh ditimpa secara diam-diam.

## 11.6. Transaction System

Instalasi harus mempunyai transaction log.

Contoh:

```text
Transaction
│
├── Prepare
├── Validate
├── Backup
├── Apply Changes
├── Verify
└── Commit
```

Jika proses gagal:

- Perubahan file dapat di-rollback.
- File hasil backup dapat dipulihkan.
- Ownership registry harus tetap konsisten.

Perubahan database yang sudah dijalankan tidak selalu dapat di-rollback secara aman. Karena itu database migration harus menjadi tahap terpisah dan memerlukan persetujuan pengguna.

---

# 12. DATABASE GENERATION ENGINE

## 12.1. Purpose

Database Engine bertugas menghasilkan struktur database Laravel berdasarkan schema yang didefinisikan inventory.

Engine ini tidak boleh langsung mengubah database production.

Tugas utamanya adalah menghasilkan migration, model, dan relationship.

## 12.2. Database Schema Definition

Contoh:

```json
{
  "name": "articles",

  "columns": [
    {
      "name": "id",
      "type": "id"
    },
    {
      "name": "user_id",
      "type": "foreignId",
      "references": "users.id"
    },
    {
      "name": "title",
      "type": "string",
      "length": 255
    },
    {
      "name": "content",
      "type": "longText"
    },
    {
      "name": "status",
      "type": "string",
      "default": "draft"
    },
    {
      "name": "created_at",
      "type": "timestamps"
    }
  ]
}
```

Schema harus divalidasi berdasarkan daftar tipe kolom yang diizinkan.

## 12.3. Relationship Engine

Relationship yang didukung:

| Relationship | Laravel Method |
|---|---|
| One to One | hasOne |
| One to Many | hasMany |
| Belongs To | belongsTo |
| Many to Many | belongsToMany |
| Polymorphic One | morphOne |
| Polymorphic Many | morphMany |
| Polymorphic To | morphTo |

## 12.4. Example Model Generation

```php
class Article extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'content',
        'status'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
```

## 12.5. Schema Validation

Engine harus memeriksa:

- Duplicate table.
- Duplicate column.
- Foreign key target.
- Column compatibility.
- Nullable constraints.
- Unique constraints.
- Index requirements.
- Relationship consistency.

## 12.6. Migration Safety

Generator tidak boleh mengubah database secara langsung saat memasang modul.

Proses:

1. Generate migration.
2. Preview migration.
3. Validate migration.
4. Meminta persetujuan pengguna.
5. Menjalankan migration melalui Artisan.

Destructive migration memerlukan konfirmasi tambahan.

---

# 13. LARAVEL INTEGRATION ENGINE

## 13.1. Purpose

Integration Engine menghubungkan seluruh file hasil generator dengan struktur aplikasi Laravel.

## 13.2. Integration Responsibilities

### Route Integration

Mendaftarkan route ke aplikasi.

### Middleware Integration

Menghubungkan middleware yang diperlukan.

### Model Integration

Mengatur namespace dan relationship.

### Service Integration

Menghubungkan service provider jika diperlukan.

### Frontend Integration

Memastikan Blade dan Tailwind dapat menggunakan komponen yang dipasang.

## 13.3. Route Management

Contoh:

```php
Route::middleware(['auth'])
    ->prefix('admin')
    ->group(function () {

        Route::resource(
            'articles',
            ArticleController::class
        );

    });
```

Route harus dapat dipisahkan berdasarkan modul.

Contoh:

```text
routes/
├── web.php
├── auth.php
└── modules/
    ├── articles.php
    └── users.php
```

Laravel Adapter bertugas mengintegrasikan route modular dengan entry point yang sesuai.

Engine tidak boleh mengasumsikan semua versi Laravel memiliki mekanisme registrasi route yang identik.

## 13.4. Integration Strategy

Prioritas integrasi:

1. Menggunakan mekanisme resmi Laravel.
2. Menggunakan file modular.
3. Menggunakan konfigurasi project.
4. Melakukan perubahan minimal terhadap file utama.

Jika harus mengubah file yang sudah ada, gunakan struktur marker atau perubahan terkontrol.

Jangan menggunakan pencarian dan penggantian teks secara sembarangan.

---

# 14. AUTOMATIC DATA BINDING ENGINE

## 14.1. Purpose

Data Binding Engine bertugas menghubungkan komponen UI dengan sumber data backend.

Komponen UI tidak boleh bergantung langsung pada struktur database.

## 14.2. Architecture

```text
DATABASE
   |
   v
ELOQUENT MODEL
   |
   v
DATA PROVIDER
   |
   v
CONTROLLER
   |
   v
BLADE COMPONENT
   |
   v
USER INTERFACE
```

## 14.3. Data Provider

Setiap komponen yang membutuhkan data dinamis harus mendefinisikan data contract.

Contoh:

```json
{
  "component": "section.latest-news",

  "data": {
    "items": {
      "type": "collection",
      "model": "Article",
      "provider": "LatestNewsProvider",
      "required": true
    }
  }
}
```

Data Provider:

```php
class LatestNewsProvider
{
    public function getData()
    {
        return Article::query()
            ->where('status', 'published')
            ->latest()
            ->limit(6)
            ->get();
    }
}
```

Controller:

```php
public function index(
    LatestNewsProvider $provider
) {
    return view('pages.home', [
        'latestArticles' => $provider->getData()
    ]);
}
```

Blade:

```blade
<x-sections.latest-news
    :items="$latestArticles"
/>
```

## 14.4. Binding Rules

Sistem harus mendukung:

- Static Binding.
- Dynamic Binding.
- Model Binding.
- Custom Provider.
- Collection Binding.

Manifest tidak boleh mengeksekusi arbitrary query atau PHP expression dari sumber yang tidak dipercaya.

Query harus diimplementasikan melalui provider yang tervalidasi.

---

# 15. PAGE COMPOSITION ENGINE

## 15.1. Purpose

Page Engine menggabungkan beberapa komponen menjadi satu halaman.

## 15.2. Page Configuration

Setiap halaman memiliki konfigurasi sendiri.

Contoh:

```json
{
  "name": "home",
  "layout": "public",

  "components": [
    {
      "id": "navbar",
      "component": "layout.navbar",
      "variant": "minimal",
      "order": 1
    },
    {
      "id": "hero",
      "component": "ui.hero",
      "variant": "split",
      "order": 2
    },
    {
      "id": "news",
      "component": "section.latest-news",
      "variant": "grid",
      "order": 3
    },
    {
      "id": "footer",
      "component": "layout.footer",
      "variant": "minimal",
      "order": 4
    }
  ]
}
```

## 15.3. Composition Workflow

```text
PAGE CONFIGURATION
       |
       v
LOAD COMPONENTS
       |
       v
VALIDATE VARIANTS
       |
       v
RESOLVE DEPENDENCIES
       |
       v
RESOLVE DATA BINDINGS
       |
       v
GENERATE BLADE PAGE
       |
       v
VALIDATE OUTPUT
```

## 15.4. Page Generation Rules

- Setiap halaman harus menggunakan layout.
- Setiap komponen harus terdaftar.
- Urutan komponen harus mengikuti konfigurasi.
- Dependency harus diselesaikan.
- Data binding harus tervalidasi.
- Komponen yang tidak ditemukan harus menghasilkan error.

---

# 16. DESIGN SYSTEM ENGINE

## 16.1. Purpose

Menjamin konsistensi visual seluruh komponen.

## 16.2. Design Standards

Default design system:

- Simple.
- Modern.
- Minimalist.
- Clean.
- Responsive.

## 16.3. Design Tokens

Contoh:

```text
design-system/
│
├── colors
├── typography
├── spacing
├── radius
├── shadows
├── breakpoints
└── component-variants
```

## 16.4. Theme Architecture

Tema harus menggunakan CSS variables sebagai sumber konfigurasi warna.

Contoh:

```css
:root {
    --color-primary: 37 99 235;
    --color-background: 255 255 255;
    --color-surface: 248 250 252;
    --color-border: 226 232 240;
}
```

Komponen menggunakan token yang sama.

Dengan begitu, perubahan tema tidak perlu mengubah setiap komponen secara manual.

## 16.5. Theme Variants

Tema awal:

- Blue.
- Emerald.
- Violet.
- Slate.
- Rose.
- Amber.

Setiap tema harus mendukung light mode dan dark mode apabila komponennya mendukung kedua mode tersebut.

---

# 17. PROJECT CONFIGURATION

## 17.1. Project Registry

Setiap project memiliki:

```text
.zeleravel/
│
├── project.json
├── ownership.json
├── installed.json
├── transactions/
├── backups/
└── pages/
```

## 17.2. project.json

Menyimpan:

- Project name.
- Laravel version.
- Frontend stack.
- Design system.
- Theme.
- Generator version.

## 17.3. installed.json

Menyimpan:

- Installed components.
- Installed modules.
- Installed templates.
- Component versions.
- Dependency information.

## 17.4. ownership.json

Mencatat file yang dibuat atau dikelola oleh zeLaravel.

## 17.5. transactions

Menyimpan catatan perubahan setiap instalasi.

## 17.6. Configuration Rules

Project configuration tidak boleh menjadi satu-satunya sumber kebenaran mengenai kondisi project.

CLI harus memeriksa file aktual untuk mendeteksi perubahan manual, file yang hilang, dan konflik.

---

# 18. ERROR HANDLING ARCHITECTURE

Setiap engine harus menggunakan sistem error yang konsisten.

Kategori:

| Error Code | Description |
|---|---|
| ZL001 | Invalid Command |
| ZL002 | Invalid Manifest |
| ZL003 | Dependency Missing |
| ZL004 | Dependency Conflict |
| ZL005 | Circular Dependency |
| ZL006 | File Conflict |
| ZL007 | Database Schema Error |
| ZL008 | Laravel Compatibility Error |
| ZL009 | Template Rendering Error |
| ZL010 | Installation Failed |
| ZL011 | Environment Requirement Missing |
| ZL012 | Permission Error |

Contoh output:

```text
[ERROR] ZL004

Dependency Conflict Detected.

Module:
  Articles

Conflict:
  Authentication version mismatch.

Expected:
  ^1.0

Installed:
  2.0.0

Resolution:
  Review installed module version
  or select a compatible module version.
```

Error harus memberikan informasi yang bisa ditindaklanjuti, bukan sekadar menampilkan stack trace.

---

# 19. SECURITY ARCHITECTURE

Keamanan harus menjadi bagian dari engine sejak awal.

## 19.1. File Security

- Validasi seluruh destination path.
- Cegah path traversal.
- Batasi operasi pada project target.
- Periksa symbolic links.
- Hindari overwrite tanpa izin.

## 19.2. Process Security

- Hindari shell command yang dibentuk langsung dari input pengguna.
- Gunakan process execution dengan argument array.
- Validasi seluruh command parameter.
- Jangan menjalankan hook dari manifest yang tidak dipercaya.

## 19.3. Database Security

- Jangan menyimpan credential database di manifest.
- Jangan menjalankan migration production tanpa persetujuan.
- Hindari destructive query.
- Validasi foreign key.

## 19.4. Inventory Security

- Manifest harus divalidasi.
- Source file harus berada di inventory root.
- File template harus diperiksa.
- Remote inventory di masa depan harus memiliki mekanisme integrity verification.

---

# 20. TESTING ARCHITECTURE

## 20.1. Unit Testing

Menguji setiap engine secara terpisah.

Target:

- Manifest Parser.
- Dependency Resolver.
- Template Engine.
- File Manager.
- Schema Validator.
- Installation Planner.

## 20.2. Integration Testing

Menguji hubungan antar-engine.

Contoh:

- Manifest dengan Dependency Resolver.
- Dependency Resolver dengan Installation Planner.
- Template Engine dengan File Manager.
- Database Engine dengan Laravel Adapter.

## 20.3. End-to-End Testing

Menggunakan project Laravel sementara.

Skenario:

1. Membuat project Laravel.
2. Memasang authentication.
3. Memasang admin layout.
4. Memasang Articles Module.
5. Generate migration.
6. Generate model.
7. Generate CRUD.
8. Menjalankan migration.
9. Memeriksa route.
10. Memeriksa hasil halaman.

## 20.4. Compatibility Testing

Setiap generator harus diuji pada versi framework yang secara eksplisit dinyatakan didukung.

---

# 21. IMPLEMENTATION PRIORITY

Implementasi harus mengikuti dependency arsitektur.

## STAGE 1 — CLI CORE

Target:

- Node.js setup.
- TypeScript configuration.
- Command Engine.
- Environment Detector.
- Project Manager.
- Error Handler.

Output:

CLI dasar dapat dijalankan.

## STAGE 2 — PROJECT GENERATOR

Target:

- Laravel installer.
- Framework adapter.
- Tailwind integration.
- Alpine.js integration.
- Project configuration.

Output:

Project Laravel berhasil dibuat.

## STAGE 3 — INVENTORY ENGINE

Target:

- Manifest parser.
- Manifest validator.
- Inventory discovery.
- Component registry.
- Inventory search.

Output:

CLI dapat membaca dan mencari komponen.

## STAGE 4 — INSTALLATION ENGINE

Target:

- Dependency resolver.
- Installation planner.
- Conflict detector.
- File manager.
- Ownership registry.
- Transaction manager.

Output:

CLI dapat memasang komponen secara aman.

## STAGE 5 — DATABASE ENGINE

Target:

- Schema definition.
- Migration generator.
- Model generator.
- Relationship generator.
- Database validation.

Output:

CLI dapat membuat database structure.

## STAGE 6 — MODULE ENGINE

Target:

- Authentication.
- User Management.
- CRUD Generator.
- Articles Module.

Output:

CLI dapat memasang fitur backend.

## STAGE 7 — PAGE ENGINE

Target:

- Page configuration.
- Component selection.
- Component composition.
- Data binding.
- Blade generation.

Output:

CLI dapat menghasilkan halaman dari komponen.

## STAGE 8 — STARTER TEMPLATES

Target:

- Admin Dashboard.
- Government Profile.
- Company Profile.
- News Portal.
- Portfolio.

Output:

CLI dapat membuat aplikasi menggunakan starter template.

---

# 22. ARCHITECTURAL DECISION RECORDS

Keputusan arsitektur yang menjadi standar awal:

| ID | Decision | Status |
|---|---|---|
| ADR-001 | CLI menggunakan Node.js + TypeScript | Accepted |
| ADR-002 | Backend target menggunakan Laravel | Accepted |
| ADR-003 | Frontend menggunakan Blade | Accepted |
| ADR-004 | Styling menggunakan Tailwind CSS | Accepted |
| ADR-005 | Alpine.js sebagai interaction layer | Accepted |
| ADR-006 | Inventory menggunakan manifest | Accepted |
| ADR-007 | Generator menggunakan template-based architecture | Accepted |
| ADR-008 | Dependency menggunakan graph resolution | Accepted |
| ADR-009 | Database menggunakan migration-first approach | Accepted |
| ADR-010 | File ownership menggunakan hash tracking | Accepted |
| ADR-011 | Page Builder menggunakan JSON configuration | Accepted |
| ADR-012 | Data Binding menggunakan Data Provider | Accepted |
| ADR-013 | Local inventory sebagai sumber awal | Accepted |
| ADR-014 | Remote registry sebagai future development | Planned |

---

# 23. DEFINITION OF DONE

Sebuah engine dianggap selesai apabila:

1. Memiliki tanggung jawab yang jelas.
2. Tidak memiliki ketergantungan yang tidak diperlukan.
3. Memiliki input dan output yang terdefinisi.
4. Memiliki validasi.
5. Memiliki error handling.
6. Memiliki unit test.
7. Memiliki dokumentasi.
8. Tidak merusak project target.
9. Dapat diintegrasikan dengan engine lain.
10. Memenuhi acceptance criteria.

---

# 24. FINAL ARCHITECTURAL PRINCIPLE

Seluruh implementasi zeLaravel harus mengikuti prinsip:

**1. Modular by Design**

Setiap engine memiliki tanggung jawab sendiri.

**2. Manifest Driven**

Seluruh inventory didefinisikan melalui manifest.

**3. Dependency Aware**

Generator harus memahami hubungan antar-komponen.

**4. Safe Installation**

Tidak boleh menimpa kode pengguna secara diam-diam.

**5. Framework Aware**

Generator harus memahami struktur Laravel.

**6. Reusable Components**

Komponen harus dapat digunakan berulang kali.

**7. Consistent Design System**

Seluruh UI mengikuti standar visual zeLaravel.

**8. Predictable Generation**

Input yang sama dengan versi dan konfigurasi yang sama harus menghasilkan output yang konsisten.

**9. Extensible Architecture**

Engine harus memungkinkan penambahan inventory baru tanpa mengubah keseluruhan sistem.

**10. Maintainable Codebase**

Arsitektur harus mudah dipelihara dan dikembangkan.

---

# END OF TECHNICAL ARCHITECTURE DOCUMENT

**zeLaravel CLI**

*Build Once, Reuse Everywhere.*