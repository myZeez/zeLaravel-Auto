# zeLaravel CLI
## Manifest & Schema Specification
**Version:** 1.0  
**Status:** Draft  
**Document Type:** Technical Specification  
**Parent Documents:** PRD v1.0, TAD v1.0

---

# 1. Pendahuluan

## 1.1 Tujuan

Manifest & Schema Specification mendefinisikan standar struktur data yang digunakan zeLaravel CLI untuk mengelola seluruh inventory.

Manifest berfungsi sebagai instruksi deklaratif yang menjelaskan:

- Identitas komponen atau modul.
- Versi dan kompatibilitas.
- Dependencies.
- File yang perlu dibuat atau dipasang.
- Struktur database.
- Model dan relasi.
- Routes dan middleware.
- UI components dan variants.
- Data bindings.
- Page composition.
- Design tokens.
- Asset dan package requirements.

Dengan pendekatan ini, CLI tidak perlu memahami setiap komponen melalui kode khusus. CLI cukup membaca manifest, memvalidasinya, menyelesaikan dependencies, lalu menjalankan generator yang sesuai.

## 1.2 Prinsip Desain

1. **Manifest-driven:** seluruh inventory dikendalikan melalui manifest.
2. **Declarative:** manifest mendeskripsikan hasil yang diinginkan, bukan menjalankan kode bebas.
3. **Reusable:** satu inventory dapat digunakan oleh berbagai proyek Laravel.
4. **Versioned:** setiap inventory memiliki versi.
5. **Validated:** seluruh manifest harus lolos validasi sebelum diproses.
6. **Dependency-aware:** dependency harus diselesaikan sebelum instalasi.
7. **Safe by default:** tidak boleh ada eksekusi PHP atau JavaScript arbitrer dari manifest.
8. **Update-aware:** perubahan inventory harus dapat dideteksi dan dikelola.
9. **Framework-compatible:** manifest harus mendukung adapter untuk perbedaan versi Laravel.

---

# 2. Standar Identitas Inventory

## 2.1 Inventory Types

zeLaravel CLI menggunakan beberapa jenis inventory:

| Type | Deskripsi | Contoh |
|---|---|---|
| component | UI component | Button, Hero, Navbar |
| section | Page section | Hero Section, CTA |
| layout | Struktur halaman | Admin Layout |
| module | Functional module | Authentication |
| template | Starter page/project | Government Profile |
| theme | Design system | Blue Corporate |

## 2.2 Naming Convention

Setiap inventory wajib memiliki ID unik.

Format:

`{type}.{category}.{name}`

Contoh:

```text
ui.button
ui.input
ui.modal

section.hero.minimal
section.hero.split
section.cta.centered

layout.admin
layout.public

module.authentication
module.user-management
module.article

template.government
template.company-profile

theme.default
theme.dark
```

Ketentuan:

- Menggunakan lowercase.
- Menggunakan tanda hubung untuk pemisah kata.
- Tidak menggunakan spasi.
- ID tidak boleh berubah setelah dirilis.
- ID yang sudah digunakan tidak boleh digunakan ulang untuk inventory berbeda.

## 2.3 Inventory Metadata

Setiap inventory wajib mempunyai informasi dasar:

```json
{
  "id": "ui.button",
  "name": "Button",
  "type": "component",
  "description": "Reusable button component",
  "version": "1.0.0",
  "author": "zeLaravel",
  "tags": ["ui", "button", "action"]
}
```

---

# 3. Struktur Direktori Inventory

Struktur direktori standar:

```text
inventory/
│
├── components/
│   ├── ui/
│   │   ├── button/
│   │   │   ├── manifest.json
│   │   │   └── files/
│   │   │       └── button.blade.php
│   │   │
│   │   └── card/
│   │
│   └── data/
│       ├── data-table/
│       └── stat-card/
│
├── sections/
│   ├── hero/
│   │   ├── minimal/
│   │   ├── split/
│   │   └── gradient/
│
├── layouts/
│   ├── admin/
│   └── public/
│
├── modules/
│   ├── authentication/
│   ├── user-management/
│   └── article/
│
├── templates/
│   ├── government/
│   ├── company-profile/
│   └── portfolio/
│
└── themes/
    └── default/
```

Setiap inventory memiliki `manifest.json` sebagai sumber informasi utama.

Folder `files/` berisi file template yang akan dipasang atau diproses oleh generator.

---

# 4. Standar Manifest

## 4.1 Struktur Utama

Manifest memiliki struktur standar berikut:

```json
{
  "$schema": "https://zeleravel.dev/schemas/manifest-v1.json",

  "id": "module.article",
  "name": "Article Management",
  "type": "module",
  "version": "1.0.0",

  "description": "Article management module",

  "author": "zeLaravel",

  "compatibility": {
    "zeleravel": "^1.0.0",
    "laravel": "^12.0",
    "php": "^8.2"
  },

  "tags": [
    "content",
    "article",
    "management"
  ],

  "dependencies": {},

  "files": [],

  "database": {},

  "models": [],

  "routes": {},

  "components": [],

  "bindings": [],

  "assets": {},

  "packages": [],

  "configuration": {},

  "capabilities": []
}
```

Tidak semua properti wajib digunakan oleh setiap inventory.

Contohnya, UI component sederhana tidak membutuhkan konfigurasi database.

## 4.2 Required Properties

| Property | Required | Description |
|---|---|---|
| id | Yes | Unique inventory ID |
| name | Yes | Display name |
| type | Yes | Inventory type |
| version | Yes | Inventory version |
| description | Yes | Inventory description |
| compatibility | Yes | Framework compatibility |
| dependencies | Yes | Dependency declaration |
| files | Yes | File operations |
| author | No | Inventory author |
| tags | No | Search keywords |

Property yang tidak digunakan harus dapat dihilangkan atau menggunakan nilai kosong sesuai schema.

---

# 5. Versioning System

zeLaravel CLI menggunakan Semantic Versioning.

Format:

`MAJOR.MINOR.PATCH`

Contoh:

```text
1.0.0
1.0.1
1.1.0
2.0.0
```

Aturan:

| Version Change | Meaning |
|---|---|
| MAJOR | Breaking changes |
| MINOR | New backward-compatible features |
| PATCH | Bug fixes |

## 5.1 Compatibility

Contoh:

```json
{
  "compatibility": {
    "zeleravel": "^1.0.0",
    "laravel": "^12.0",
    "php": "^8.2"
  }
}
```

CLI wajib memeriksa kompatibilitas sebelum melakukan instalasi.

Jika versi Laravel tidak sesuai, proses instalasi harus dihentikan dengan pesan yang jelas.

## 5.2 Inventory Version Lock

Inventory yang telah dipasang harus mencatat versi spesifiknya.

Contoh:

```json
{
  "installed": {
    "module.article": {
      "version": "1.0.0",
      "installed_at": "2026-12-11"
    }
  }
}
```

Tujuannya agar update inventory tidak secara otomatis mengubah seluruh file proyek.

---

# 6. Dependency Specification

## 6.1 Jenis Dependency

zeLaravel CLI mendukung dependency berikut:

| Type | Description |
|---|---|
| inventory | Inventory lain |
| package | Composer atau NPM package |
| capability | Kemampuan yang dibutuhkan |
| framework | Requirement framework |
| database | Database engine atau fitur |
| asset | Asset tambahan |

## 6.2 Contoh Dependency

```json
{
  "dependencies": {
    "inventory": [
      {
        "id": "ui.button",
        "version": "^1.0.0"
      },
      {
        "id": "ui.input",
        "version": "^1.0.0"
      },
      {
        "id": "layout.admin",
        "version": "^1.0.0"
      }
    ],

    "packages": [
      {
        "manager": "composer",
        "name": "laravel/framework",
        "version": "^12.0"
      }
    ],

    "capabilities": [
      "authentication",
      "database"
    ]
  }
}
```

## 6.3 Dependency Resolution

Sebelum instalasi, CLI harus:

1. Membaca manifest utama.
2. Mengidentifikasi seluruh dependency.
3. Memeriksa inventory yang sudah terpasang.
4. Memeriksa versi dependency.
5. Mendeteksi circular dependency.
6. Membentuk dependency graph.
7. Menentukan urutan instalasi.
8. Menampilkan installation plan.

Contoh:

```text
module.article
    |
    ├── module.authentication
    |
    ├── layout.admin
    |
    ├── ui.button
    |
    └── ui.input
```

Jika dependency tidak tersedia, CLI harus memberi tahu inventory yang hilang.

CLI tidak boleh melanjutkan instalasi dengan dependency wajib yang belum terpenuhi.

---

# 7. File Operations Specification

Bagian ini mengatur bagaimana manifest menentukan file yang akan dibuat, dipasang, atau dikelola.

## 7.1 Supported Operations

| Operation | Description |
|---|---|
| copy | Menyalin file |
| render | Memproses template |
| create | Membuat file baru |
| append | Menambahkan konten |
| merge | Menggabungkan struktur data |
| remove | Menghapus file yang dimiliki inventory |

## 7.2 File Declaration

Contoh:

```json
{
  "files": [
    {
      "source": "files/views/index.blade.php",
      "destination": "resources/views/articles/index.blade.php",
      "operation": "render",
      "group": "views",
      "required": true
    },
    {
      "source": "files/views/create.blade.php",
      "destination": "resources/views/articles/create.blade.php",
      "operation": "copy",
      "group": "views",
      "required": true
    }
  ]
}
```

## 7.3 Destination Rules

Destination harus menggunakan relative path dari root proyek Laravel.

Contoh yang diperbolehkan:

```text
app/Models/Article.php
app/Http/Controllers/ArticleController.php
resources/views/articles/index.blade.php
routes/zeleravel/articles.php
database/migrations/
```

Path traversal seperti berikut harus ditolak:

```text
../../.env
../../../config/app.php
```

Manifest tidak boleh menulis file di luar root proyek.

## 7.4 File Conflict

Jika destination sudah ada, CLI harus memeriksa:

- Apakah file dimiliki zeLaravel?
- Apakah file pernah dimodifikasi pengguna?
- Apakah hash file berubah?
- Apakah file berasal dari inventory lain?

Pilihan tindakan:

```text
[1] Skip
[2] Backup and Replace
[3] Merge (if supported)
[4] Cancel Installation
```

Default: `Cancel Installation` untuk konflik yang berpotensi menghilangkan perubahan pengguna.

---

# 8. Database Schema Specification

Database generator merupakan salah satu fitur utama zeLaravel CLI.

Manifest harus mampu mendefinisikan tabel, kolom, index, foreign key, dan relasi.

## 8.1 Database Structure

```json
{
  "database": {
    "tables": []
  }
}
```

## 8.2 Table Declaration

Contoh:

```json
{
  "database": {
    "tables": [
      {
        "name": "articles",
        "columns": [],
        "indexes": [],
        "foreign_keys": []
      }
    ]
  }
}
```

## 8.3 Column Specification

Contoh:

```json
{
  "columns": [
    {
      "name": "id",
      "type": "id"
    },
    {
      "name": "title",
      "type": "string",
      "length": 255,
      "nullable": false
    },
    {
      "name": "content",
      "type": "longText",
      "nullable": true
    },
    {
      "name": "status",
      "type": "enum",
      "values": [
        "draft",
        "published",
        "archived"
      ],
      "default": "draft"
    },
    {
      "name": "published_at",
      "type": "timestamp",
      "nullable": true
    },
    {
      "name": "created_at",
      "type": "timestamps"
    }
  ]
}
```

## 8.4 Supported Column Types

| Type | Description |
|---|---|
| id | Auto-incrementing primary key |
| uuid | UUID |
| ulid | ULID |
| string | VARCHAR |
| text | TEXT |
| longText | LONGTEXT |
| integer | INTEGER |
| bigInteger | BIGINT |
| unsignedInteger | UNSIGNED INTEGER |
| boolean | BOOLEAN |
| decimal | DECIMAL |
| float | FLOAT |
| double | DOUBLE |
| date | DATE |
| dateTime | DATETIME |
| timestamp | TIMESTAMP |
| json | JSON |
| enum | ENUM |
| foreignId | Foreign key column |
| timestamps | created_at, updated_at |
| softDeletes | deleted_at |

Tipe data harus diterjemahkan oleh Laravel adapter agar kompatibel dengan database yang didukung.

## 8.5 Column Attributes

Atribut yang dapat digunakan:

```json
{
  "name": "email",
  "type": "string",
  "length": 255,
  "nullable": false,
  "unique": true,
  "index": true,
  "default": null,
  "comment": "User email address"
}
```

Tidak semua atribut berlaku untuk setiap tipe kolom. Validator harus memeriksa kombinasi yang tidak valid.

## 8.6 Index Declaration

```json
{
  "indexes": [
    {
      "name": "articles_status_index",
      "type": "index",
      "columns": ["status"]
    },
    {
      "name": "articles_slug_unique",
      "type": "unique",
      "columns": ["slug"]
    }
  ]
}
```

Supported index types:

- index
- unique
- fullText
- spatial, jika didukung database adapter.

## 8.7 Foreign Key

```json
{
  "foreign_keys": [
    {
      "column": "user_id",
      "references": {
        "table": "users",
        "column": "id"
      },
      "on_delete": "cascade",
      "on_update": "cascade"
    }
  ]
}
```

CLI harus memvalidasi bahwa tabel dan kolom referensi tersedia.

## 8.8 Table Options

```json
{
  "name": "articles",
  "options": {
    "timestamps": true,
    "soft_deletes": true
  }
}
```

---

# 9. Model & Relationship Specification

Manifest dapat mendefinisikan model dan relasi Eloquent.

## 9.1 Model Declaration

```json
{
  "models": [
    {
      "name": "Article",
      "table": "articles",
      "namespace": "App\\Models",
      "fillable": [
        "user_id",
        "title",
        "slug",
        "content",
        "status"
      ],
      "casts": {
        "published_at": "datetime"
      }
    }
  ]
}
```

## 9.2 Supported Relationships

| Relationship | Laravel Method |
|---|---|
| hasOne | hasOne() |
| belongsTo | belongsTo() |
| hasMany | hasMany() |
| belongsToMany | belongsToMany() |
| morphOne | morphOne() |
| morphMany | morphMany() |
| morphTo | morphTo() |
| morphToMany | morphToMany() |

## 9.3 Relationship Declaration

Contoh Article memiliki User:

```json
{
  "models": [
    {
      "name": "Article",
      "table": "articles",
      "relationships": [
        {
          "name": "author",
          "type": "belongsTo",
          "model": "App\\Models\\User",
          "foreign_key": "user_id"
        }
      ]
    }
  ]
}
```

Contoh User memiliki banyak Article:

```json
{
  "models": [
    {
      "name": "User",
      "relationships": [
        {
          "name": "articles",
          "type": "hasMany",
          "model": "App\\Models\\Article",
          "foreign_key": "user_id"
        }
      ]
    }
  ]
}
```

Model yang sudah ada tidak boleh ditimpa secara otomatis.

Jika model target sudah ada, CLI harus menawarkan opsi untuk menambahkan relasi melalui file integrasi terpisah atau meminta konfirmasi untuk melakukan perubahan.

---

# 10. Route Specification

Routes didefinisikan secara deklaratif.

## 10.1 Route Declaration

```json
{
  "routes": {
    "file": "routes/zeleravel/articles.php",
    "group": {
      "prefix": "admin/articles",
      "middleware": [
        "web",
        "auth"
      ],
      "name": "admin.articles."
    },
    "items": [
      {
        "method": "GET",
        "uri": "/",
        "action": "ArticleController@index",
        "name": "index"
      },
      {
        "method": "GET",
        "uri": "/create",
        "action": "ArticleController@create",
        "name": "create"
      },
      {
        "method": "POST",
        "uri": "/",
        "action": "ArticleController@store",
        "name": "store"
      }
    ]
  }
}
```

## 10.2 Route Integration

Route tidak boleh disisipkan menggunakan manipulasi teks sembarangan pada `routes/web.php`.

Pendekatan utama:

- Membuat file route khusus inventory.
- Mendaftarkan file melalui service provider atau mekanisme adapter Laravel.
- Memastikan registrasi tidak ganda.
- Memeriksa konflik nama route.
- Memeriksa konflik URI dan HTTP method.

Contoh:

```text
routes/
└── zeleravel/
    ├── articles.php
    └── users.php
```

Registrasi dilakukan melalui integration layer yang sesuai dengan versi Laravel.

## 10.3 Route Validation

CLI harus memeriksa:

- Controller tersedia.
- Action tersedia.
- Middleware valid.
- Route name tidak bentrok.
- HTTP method valid.
- URI tidak mengandung path berbahaya.

---

# 11. UI Component Specification

UI component harus memiliki kontrak yang konsisten.

## 11.1 Component Declaration

Contoh manifest button:

```json
{
  "id": "ui.button",
  "name": "Button",
  "type": "component",
  "version": "1.0.0",

  "component": {
    "framework": "blade",
    "tag": "x-ui.button",

    "variants": [
      "primary",
      "secondary",
      "outline",
      "danger",
      "ghost"
    ],

    "sizes": [
      "sm",
      "md",
      "lg"
    ],

    "props": {
      "variant": {
        "type": "string",
        "default": "primary"
      },
      "size": {
        "type": "string",
        "default": "md"
      },
      "disabled": {
        "type": "boolean",
        "default": false
      }
    }
  }
}
```

## 11.2 Component File

Contoh:

```text
files/
└── button.blade.php
```

Output:

```text
resources/views/components/ui/button.blade.php
```

## 11.3 Component Contract

Setiap component wajib mendefinisikan:

- Component ID.
- Component tag.
- Props.
- Default values.
- Variants.
- Required dependencies.
- File output.
- Framework compatibility.

Component harus dapat digunakan tanpa harus mengetahui struktur internal inventory lainnya.

---

# 12. Data Binding Specification

Data binding menghubungkan UI dengan data backend.

Tujuannya agar ketika pengguna memasang suatu page atau component, CLI dapat mengetahui kebutuhan data yang harus tersedia.

## 12.1 Binding Declaration

```json
{
  "bindings": [
    {
      "id": "article.list",
      "provider": "ArticleDataProvider",
      "method": "paginate",
      "target": "articles",
      "parameters": {
        "per_page": 10
      }
    }
  ]
}
```

## 12.2 Provider Registry

Data provider harus didaftarkan melalui sistem registry.

Contoh:

```text
ArticleDataProvider
UserDataProvider
DashboardDataProvider
CategoryDataProvider
```

Provider hanya boleh menggunakan class dan method yang telah diizinkan.

Manifest tidak boleh mendefinisikan:

- Arbitrary PHP expression.
- Arbitrary SQL query.
- Dynamic class execution.
- Arbitrary shell command.
- Dynamic method execution tanpa registry.

## 12.3 Binding Output

Contoh penggunaan pada Blade:

```blade
@foreach ($articles as $article)
    <h2>{{ $article->title }}</h2>
@endforeach
```

CLI bertanggung jawab memastikan data provider telah terhubung dengan controller atau mekanisme data delivery yang sesuai.

---

# 13. Page Composition Specification

Page composition memungkinkan pengguna menyusun halaman dari inventory yang tersedia.

## 13.1 Page Configuration

Contoh:

```json
{
  "page": {
    "id": "home",
    "name": "Homepage",
    "layout": "layout.public",

    "sections": [
      {
        "component": "section.hero.minimal",
        "props": {
          "title": "Welcome to Our Website",
          "subtitle": "Building a Better Future"
        }
      },
      {
        "component": "section.feature.grid",
        "props": {
          "columns": 3
        }
      },
      {
        "component": "section.cta.centered"
      }
    ]
  }
}
```

## 13.2 Composition Rules

- Setiap section harus memiliki inventory ID valid.
- Props harus mengikuti kontrak component.
- Dependency component harus diselesaikan.
- Layout harus tersedia.
- Urutan section mengikuti konfigurasi.
- Section dapat memiliki data binding.
- Page configuration harus divalidasi sebelum dirender.

## 13.3 Output

Page configuration akan diubah menjadi Blade view.

Contoh:

```text
resources/views/pages/home.blade.php
```

Page builder tidak boleh membuat dependency tersembunyi. Seluruh dependency harus tercatat dalam installation plan.

---

# 14. Design System Specification

zeLaravel CLI menggunakan sistem desain terpusat agar seluruh komponen memiliki tampilan konsisten.

## 14.1 Theme Declaration

```json
{
  "theme": {
    "id": "theme.default",
    "name": "Default Theme",

    "tokens": {
      "colors": {
        "primary": "#2563EB",
        "secondary": "#475569",
        "background": "#FFFFFF",
        "surface": "#F8FAFC",
        "text": "#0F172A",
        "border": "#E2E8F0"
      },

      "radius": {
        "sm": "6px",
        "md": "8px",
        "lg": "12px"
      },

      "spacing": {
        "sm": "8px",
        "md": "16px",
        "lg": "24px"
      },

      "typography": {
        "font_family": "Inter"
      }
    }
  }
}
```

## 14.2 Theme Rules

- Component menggunakan token, bukan nilai warna yang ditulis berulang.
- Theme dapat diganti tanpa mengubah struktur component.
- Variant tetap mengikuti design system.
- Custom theme harus melewati validasi.
- Tailwind CSS harus menggunakan integrasi yang sesuai dengan versi proyek.

---

# 15. Assets & Package Specification

## 15.1 Assets

Contoh:

```json
{
  "assets": {
    "files": [
      {
        "source": "files/assets/logo.svg",
        "destination": "public/zeleravel/logo.svg"
      }
    ]
  }
}
```

Asset harus menggunakan relative path dan melewati pemeriksaan keamanan file.

## 15.2 Package Requirements

```json
{
  "packages": [
    {
      "manager": "npm",
      "name": "lucide",
      "version": "^0.468.0",
      "required": false
    }
  ]
}
```

Supported package managers:

- Composer.
- NPM.

CLI harus menampilkan package yang akan dipasang sebelum menjalankan package manager.

Package yang membutuhkan perubahan besar pada frontend stack harus ditandai secara eksplisit.

---

# 16. Lifecycle & Hooks

Untuk versi pertama, zeLaravel CLI tidak menyediakan eksekusi kode bebas dari manifest.

Lifecycle yang didukung:

| Stage | Description |
|---|---|
| before_validate | Sebelum validasi |
| after_validate | Setelah validasi |
| before_install | Sebelum instalasi |
| after_install | Setelah instalasi |
| before_remove | Sebelum penghapusan |
| after_remove | Setelah penghapusan |

Lifecycle hanya menjalankan aksi internal yang telah diizinkan.

Contoh deklarasi:

```json
{
  "hooks": {
    "after_install": [
      {
        "action": "register_inventory"
      }
    ]
  }
}
```

Contoh di atas bukan eksekusi kode arbitrer. `register_inventory` harus merupakan aksi internal yang terdaftar dalam CLI.

Untuk MVP, hook dapat dibatasi pada aksi internal sederhana.

---

# 17. Project Metadata & Registry

## 17.1 Canonical Metadata Directory

Semua metadata zeLaravel disimpan dalam:

```text
.zeleravel/
│
├── project.json
├── installed.json
├── ownership.json
│
├── transactions/
├── backups/
└── pages/
```

Direktori `.zeleravel/` menjadi sumber utama metadata proyek.

Tidak ada kebutuhan membuat `.zeleravel.json` sebagai registry kedua.

## 17.2 project.json

```json
{
  "zeleravel_version": "1.0.0",
  "project_name": "my-laravel-app",

  "framework": {
    "name": "laravel",
    "version": "12.0"
  },

  "frontend": {
    "css": "tailwindcss",
    "version": "4"
  },

  "database": {
    "driver": "mysql"
  }
}
```

## 17.3 installed.json

```json
{
  "inventory": {
    "ui.button": {
      "version": "1.0.0",
      "installed_at": "2026-12-11"
    },

    "module.article": {
      "version": "1.0.0",
      "installed_at": "2026-12-11"
    }
  }
}
```

## 17.4 ownership.json

File ini mencatat kepemilikan file oleh inventory.

```json
{
  "files": [
    {
      "path": "resources/views/components/ui/button.blade.php",
      "inventory": "ui.button",
      "version": "1.0.0",
      "hash": "sha256:example",
      "status": "managed"
    }
  ]
}
```

Ownership registry digunakan untuk:

- Update inventory.
- Remove inventory.
- Conflict detection.
- Backup.
- Integrity checking.

---

# 18. Migration & Database Safety

Database generator harus menerapkan prinsip keamanan berikut.

## 18.1 Migration Generation

Setiap perubahan database harus menghasilkan Laravel migration.

Contoh output:

```text
database/migrations/
└── 2026_12_11_000001_create_articles_table.php
```

## 18.2 Migration Rules

1. Migration tidak boleh dieksekusi otomatis saat instalasi module.
2. CLI harus menampilkan migration yang akan dibuat.
3. Eksekusi migration membutuhkan persetujuan eksplisit pengguna.
4. Migration yang sudah dijalankan tidak boleh dihapus sembarangan.
5. Perubahan struktur database harus menggunakan migration baru.
6. Migration harus mengikuti adapter Laravel dan database target.
7. Nama tabel dan kolom harus diperiksa untuk mencegah konflik.

## 18.3 Destructive Operations

Operasi berikut membutuhkan konfirmasi tambahan:

- Drop table.
- Drop column.
- Rename column.
- Mengubah tipe kolom yang berpotensi menghilangkan data.
- Menghapus foreign key.
- Mengubah nullable menjadi non-nullable.

CLI harus memberikan peringatan sebelum menghasilkan atau menjalankan perubahan destruktif.

---

# 19. Update & Remove Specification

## 19.1 Update Inventory

Ketika inventory diperbarui, CLI harus:

1. Membaca versi sebelumnya.
2. Membaca versi baru.
3. Membandingkan file.
4. Memeriksa perubahan dependency.
5. Memeriksa perubahan database.
6. Memeriksa file yang telah dimodifikasi pengguna.
7. Membuat backup jika diperlukan.
8. Menampilkan update plan.
9. Meminta konfirmasi.
10. Menjalankan perubahan.

Update tidak boleh menimpa perubahan pengguna tanpa persetujuan.

## 19.2 Remove Inventory

Ketika inventory dihapus:

- Hanya file yang dimiliki inventory tersebut yang boleh dipertimbangkan untuk dihapus.
- File yang telah dimodifikasi pengguna harus dipertahankan atau memerlukan konfirmasi khusus.
- File yang digunakan inventory lain tidak boleh dihapus.
- Database table tidak boleh otomatis di-drop.
- Migration yang sudah dijalankan tidak boleh dihapus sebagai bagian dari remove biasa.

## 19.3 Dependency Protection

Jika inventory A membutuhkan inventory B, maka B tidak dapat dihapus selama A masih terpasang.

CLI harus menampilkan dependency yang menghalangi penghapusan.

---

# 20. Validation Specification

Setiap manifest harus melewati beberapa tahap validasi.

## 20.1 Validation Layers

| Layer | Validation |
|---|---|
| Syntax | JSON valid |
| Schema | Struktur sesuai schema |
| Identity | ID dan type valid |
| Version | Versi sesuai format |
| Compatibility | Framework kompatibel |
| Dependency | Dependency tersedia |
| Files | Source dan destination valid |
| Database | Struktur tabel valid |
| Relationships | Relasi valid |
| Routes | Route tidak konflik |
| Components | Props sesuai kontrak |
| Security | Tidak ada aksi berbahaya |

## 20.2 Validation Errors

Contoh:

```text
[ZL001] Invalid manifest format.
[ZL002] Inventory ID already exists.
[ZL003] Unsupported inventory version.
[ZL004] Framework compatibility mismatch.
[ZL005] Missing dependency.
[ZL006] Circular dependency detected.
[ZL007] Invalid file destination.
[ZL008] File conflict detected.
[ZL009] Invalid database schema.
[ZL010] Invalid relationship declaration.
[ZL011] Route conflict detected.
[ZL012] Unsupported manifest action.
```

Pesan error harus menjelaskan:

- Lokasi kesalahan.
- Penyebab.
- Inventory terkait.
- Saran perbaikan.

---

# 21. Schema Validation Technology

Untuk implementasi CLI berbasis Node.js dan TypeScript, validasi menggunakan Zod.

Contoh sederhana:

```typescript
import { z } from "zod";

export const InventoryManifestSchema = z.object({
  id: z.string().regex(
    /^[a-z0-9-]+(\.[a-z0-9-]+)+$/
  ),

  name: z.string().min(1),

  type: z.enum([
    "component",
    "section",
    "layout",
    "module",
    "template",
    "theme"
  ]),

  version: z.string().regex(
    /^\d+\.\d+\.\d+$/
  ),

  description: z.string(),

  compatibility: z.object({
    zeleravel: z.string(),
    laravel: z.string(),
    php: z.string()
  }),

  dependencies: z.record(
    z.string(),
    z.unknown()
  ).optional(),

  files: z.array(
    z.object({
      source: z.string(),
      destination: z.string(),
      operation: z.enum([
        "copy",
        "render",
        "create",
        "append",
        "merge",
        "remove"
      ]),
      required: z.boolean().default(true)
    })
  )
});
```

Catatan:

Contoh ini merupakan validasi dasar, bukan schema final seluruh manifest.

Implementasi final harus memiliki schema terpisah untuk:

- ComponentManifest.
- ModuleManifest.
- LayoutManifest.
- SectionManifest.
- TemplateManifest.
- ThemeManifest.

Setiap jenis inventory dapat memiliki aturan khusus.

---

# 22. Complete Manifest Example

Contoh berikut menggambarkan module Article Management.

File:

```text
inventory/modules/article/manifest.json
```

Isi:

```json
{
  "$schema": "https://zeleravel.dev/schemas/manifest-v1.json",

  "id": "module.article",
  "name": "Article Management",
  "type": "module",
  "version": "1.0.0",

  "description": "Article management module",

  "author": "zeLaravel",

  "compatibility": {
    "zeleravel": "^1.0.0",
    "laravel": "^12.0",
    "php": "^8.2"
  },

  "tags": [
    "article",
    "content",
    "cms"
  ],

  "dependencies": {
    "inventory": [
      {
        "id": "layout.admin",
        "version": "^1.0.0"
      },
      {
        "id": "ui.button",
        "version": "^1.0.0"
      },
      {
        "id": "ui.input",
        "version": "^1.0.0"
      }
    ],

    "capabilities": [
      "database",
      "authentication"
    ]
  },

  "files": [
    {
      "source": "files/ArticleController.php",
      "destination": "app/Http/Controllers/ArticleController.php",
      "operation": "render",
      "required": true
    },
    {
      "source": "files/index.blade.php",
      "destination": "resources/views/articles/index.blade.php",
      "operation": "render",
      "required": true
    }
  ],

  "database": {
    "tables": [
      {
        "name": "articles",

        "options": {
          "timestamps": true,
          "soft_deletes": true
        },

        "columns": [
          {
            "name": "id",
            "type": "id"
          },
          {
            "name": "user_id",
            "type": "foreignId"
          },
          {
            "name": "title",
            "type": "string",
            "length": 255
          },
          {
            "name": "slug",
            "type": "string",
            "length": 255,
            "unique": true
          },
          {
            "name": "content",
            "type": "longText",
            "nullable": true
          },
          {
            "name": "status",
            "type": "enum",
            "values": [
              "draft",
              "published"
            ],
            "default": "draft"
          }
        ],

        "foreign_keys": [
          {
            "column": "user_id",
            "references": {
              "table": "users",
              "column": "id"
            },
            "on_delete": "cascade"
          }
        ]
      }
    ]
  },

  "models": [
    {
      "name": "Article",
      "table": "articles",

      "fillable": [
        "user_id",
        "title",
        "slug",
        "content",
        "status"
      ],

      "relationships": [
        {
          "name": "author",
          "type": "belongsTo",
          "model": "App\\Models\\User",
          "foreign_key": "user_id"
        }
      ]
    }
  ],

  "routes": {
    "file": "routes/zeleravel/articles.php",

    "group": {
      "prefix": "admin/articles",
      "middleware": [
        "web",
        "auth"
      ],
      "name": "admin.articles."
    },

    "items": [
      {
        "method": "GET",
        "uri": "/",
        "action": "ArticleController@index",
        "name": "index"
      },
      {
        "method": "GET",
        "uri": "/create",
        "action": "ArticleController@create",
        "name": "create"
      },
      {
        "method": "POST",
        "uri": "/",
        "action": "ArticleController@store",
        "name": "store"
      }
    ]
  },

  "bindings": [
    {
      "id": "article.list",
      "provider": "ArticleDataProvider",
      "method": "paginate",
      "target": "articles"
    }
  ],

  "capabilities": [
    "article-management",
    "content-management"
  ]
}
```

Contoh ini merupakan gambaran kontrak manifest. Implementasi harus tetap memvalidasi seluruh referensi, dependency, dan struktur database sebelum menghasilkan file.

---

# 23. Acceptance Criteria

Manifest & Schema Specification dianggap berhasil diimplementasikan apabila:

### Manifest Engine
- Dapat membaca manifest JSON.
- Dapat memvalidasi manifest.
- Dapat mengidentifikasi jenis inventory.
- Dapat memeriksa versi.
- Dapat mendeteksi manifest yang tidak valid.

### Dependency Engine
- Dapat membaca dependency.
- Dapat menyelesaikan dependency graph.
- Dapat mendeteksi circular dependency.
- Dapat mendeteksi dependency yang hilang.
- Dapat menentukan urutan instalasi.

### File Engine
- Dapat memproses file declaration.
- Dapat membuat file.
- Dapat merender template.
- Dapat mendeteksi konflik.
- Dapat mencatat file ownership.

### Database Engine
- Dapat menghasilkan migration.
- Dapat menghasilkan model.
- Dapat menghasilkan relationship.
- Dapat memvalidasi foreign key.
- Tidak menjalankan migration tanpa persetujuan.

### UI & Page Engine
- Dapat membaca component declaration.
- Dapat memvalidasi props dan variants.
- Dapat menyusun halaman dari beberapa section.
- Dapat menghasilkan Blade view.

### Security
- Tidak menjalankan arbitrary code dari manifest.
- Menolak path traversal.
- Memvalidasi destination.
- Mencegah penghapusan file yang bukan milik inventory.
- Melindungi perubahan pengguna.

---

# 24. Testing Specification

Pengujian minimal harus mencakup:

| Test Case | Expected Result |
|---|---|
| Valid manifest | Passed |
| Invalid JSON | Rejected |
| Duplicate inventory ID | Rejected |
| Unsupported version | Rejected |
| Missing dependency | Rejected |
| Circular dependency | Rejected |
| Invalid destination | Rejected |
| Existing file conflict | Confirmation required |
| Invalid column type | Rejected |
| Invalid foreign key | Rejected |
| Duplicate route name | Rejected |
| Unknown component props | Rejected |
| Arbitrary code declaration | Rejected |
| Remove shared dependency | Blocked |

Pengujian harus mencakup unit test, integration test, dan end-to-end test pada proyek Laravel contoh.

---

# 25. Implementation Priority

Urutan implementasi yang direkomendasikan:

| Priority | Feature |
|---|---|
| P0 | Manifest parser |
| P0 | Manifest validator |
| P0 | Inventory registry |
| P0 | Version compatibility |
| P0 | Dependency resolver |
| P0 | File declaration |
| P0 | File ownership |
| P1 | Database schema |
| P1 | Model generator |
| P1 | Relationship generator |
| P1 | Route declaration |
| P1 | Component declaration |
| P2 | Data binding |
| P2 | Page composition |
| P2 | Theme declaration |
| P3 | Advanced lifecycle |
| P3 | Inventory update engine |

P0 harus selesai sebelum fitur generator kompleks mulai dikembangkan.

---

# 26. Architectural Decisions

Keputusan teknis yang ditetapkan melalui dokumen ini:

| ID | Decision |
|---|---|
| ADR-001 | JSON sebagai format manifest |
| ADR-002 | Zod sebagai validator utama |
| ADR-003 | Semantic Versioning |
| ADR-004 | Manifest-driven inventory |
| ADR-005 | `.zeleravel/` sebagai metadata directory |
| ADR-006 | File ownership registry |
| ADR-007 | Declarative database schema |
| ADR-008 | Dedicated route files |
| ADR-009 | Explicit data provider registry |
| ADR-010 | No arbitrary code execution |
| ADR-011 | Migration requires explicit approval |
| ADR-012 | Laravel adapter for framework compatibility |

---

# 27. Penutup

Manifest & Schema Specification menjadi kontrak utama antara inventory dan zeLaravel CLI.

Dengan standar ini, komponen, modul, template, database, dan halaman dapat dikelola menggunakan satu sistem yang konsisten.

Prinsip utamanya:

**Define Once. Validate First. Resolve Dependencies. Generate Safely. Reuse Everywhere.**

Dokumen ini menjadi dasar implementasi Manifest Engine, Inventory Registry, Dependency Resolver, dan Generator Engine.