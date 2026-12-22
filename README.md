# Web Form Pendaftaran Mahasiswa dan Panel Admin SEMNASTI

Aplikasi fullstack untuk pendaftaran peserta Seminar Nasional Teknik Informatika (SEMNASTI) dan pengelolaan data peserta oleh administrator. Project ini merupakan kelanjutan aplikasi UTS untuk mata kuliah Sistem Operasi.

Client menyediakan formulir pendaftaran. Panel admin menyediakan autentikasi, dashboard statistik, pencarian, detail, edit dan penghapusan pendaftar, serta export Excel. Kedua aplikasi menggunakan identitas visual Neo-Brutalism dengan warna kuning, krem, border hitam, hard shadow, Space Grotesk, Space Mono, dan aset font yang dibundel secara lokal.

## Arsitektur

```text
Frontend Client ── /api ─────────┐
React + Vite (5173)             │
                                ├── Express (127.0.0.1:3000) ── MySQL
Frontend Admin ── /api/admin ───┘                              db_so_app
React + Vite (5174)
```

| Aplikasi | Development | Production |
| --- | --- | --- |
| Client | http://localhost:5173 | http://maulana.local |
| Admin | http://localhost:5174 | http://admin.maulana.local |
| Backend | http://localhost:3000 | http://127.0.0.1:3000 |

Vite menyediakan proxy `/api` pada development. Nginx menyajikan dua build frontend dan meneruskan request API pada production. Express menggunakan connection pool MySQL bersama untuk data pendaftaran, akun administrator, dan sesi.

## Technology stack

| Bagian | Teknologi |
| --- | --- |
| Frontend | React 19.3.1, Vite 8.4.4, Tailwind CSS 4.3.3, JavaScript ES Modules |
| Admin | React Router 7.18.8, Lucide React, Chart.js |
| Font | Fontsource Space Grotesk dan Space Mono |
| Backend | Node.js, Express 4, mysql2, Helmet, CORS, express-rate-limit |
| Authentication | express-session, penyimpanan sesi MySQL, Node.js scrypt |
| Export | write-excel-file |
| Development | ESLint, Nodemon, Concurrently |
| Production | Ubuntu Server, Nginx, BIND9, MySQL, Systemd |

Gunakan Node.js 22 versi 22.13 atau lebih baru dalam seri 22, npm, serta MySQL 8 yang aktif. Versi dependensi terpasang dikunci pada `package-lock.json` masing-masing aplikasi.

## Struktur project

```text
apk2/
├── backend/
│   ├── migrations/       # Migration SQL tambahan untuk admin
│   ├── middleware/       # Session, autentikasi, dan CSRF
│   ├── routes/
│   │   ├── admin/        # Auth, dashboard, participants, export
│   │   ├── health.js
│   │   └── responden.js
│   ├── scripts/          # Migration dan pembuatan akun admin
│   ├── tests/            # Integration test pada MySQL lokal
│   ├── utils/            # Validasi, hashing, tanggal, dan query
│   ├── db.js
│   ├── index.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/              # Form pendaftaran UTS
│   ├── vite.config.js
│   └── package.json
├── admin/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/   # UI, layout, dashboard, peserta
│   │   ├── contexts/     # State autentikasi
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── utils/
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
├── .gitignore
├── package.json
└── README.md
```

## Instalasi dan konfigurasi

### 1. Instal dependensi

Dari direktori root project, jalankan perintah berikut.

```bash
npm ci
npm run install:all
```

### 2. Siapkan MySQL

Pastikan database yang akan digunakan telah tersedia pada MySQL. Database production adalah `db_so_app`. Untuk development, `DB_NAME` mengikuti database lokal yang dipilih pada konfigurasi backend.

#### Struktur tabel `responden` existing

| Kolom | Tipe | Constraint |
| --- | --- | --- |
| id | INT | Auto increment, primary key |
| nama_lengkap | VARCHAR(100) | NOT NULL |
| nim | VARCHAR(20) | NOT NULL, UNIQUE |
| email | VARCHAR(100) | NOT NULL, UNIQUE |
| no_hp | VARCHAR(20) | NOT NULL |
| program_studi | VARCHAR(50) | NOT NULL |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

Tabel `responden` menggunakan InnoDB dan `utf8mb4`. Backend menjalankan inisialisasi tabel existing pada saat startup apabila tabel belum tersedia.

### 3. Konfigurasi environment backend

Buat `backend/.env` berdasarkan `backend/.env.example` pada instalasi pertama. Pertahankan konfigurasi database lokal yang telah diisi apabila project sudah berjalan sebelumnya.

```dotenv
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=db_so_app
NODE_ENV=development

ADMIN_ORIGINS=http://localhost:5174,http://127.0.0.1:5174
ADMIN_SESSION_SECRET=
ADMIN_SESSION_TTL_HOURS=8
ADMIN_COOKIE_SECURE=false
```

| Variabel | Keterangan |
| --- | --- |
| `PORT` | Port Express, default 3000 |
| `DB_*` | Koneksi dan database MySQL aktif |
| `NODE_ENV` | Mode development atau production |
| `ADMIN_ORIGINS` | Origin admin yang diizinkan, dipisah koma |
| `ADMIN_SESSION_SECRET` | Secret session dengan panjang minimum 32 byte |
| `ADMIN_SESSION_TTL_HOURS` | Masa berlaku sesi dalam jam, default 8 |
| `ADMIN_COOKIE_SECURE` | `false` untuk HTTP lokal, `true` untuk HTTPS |

Gunakan perintah berikut untuk menghasilkan secret acak yang kuat.

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Masukkan hasilnya ke `ADMIN_SESSION_SECRET` pada `.env`. Seluruh file environment berisi kredensial diabaikan Git. Aplikasi frontend menggunakan URL API relatif dan konfigurasi deployment diberikan melalui proxy.

### 4. Database migration

```bash
npm run db:migrate
```

Migration `backend/migrations/001_admin_tables.sql` membuat tabel `admins` dan `admin_sessions` secara idempotent pada database yang ditentukan oleh `DB_NAME`.

`admins` berisi ID, nama, username unik, email unik, password hash, serta waktu pembuatan dan pembaruan akun. `admin_sessions` menyimpan session ID, waktu kedaluwarsa, dan data sesi. Data pendaftaran UTS tetap tersimpan pada tabel `responden`.

### 5. Inisialisasi administrator

```bash
npm run admin:create
```

Masukkan nama administrator, username, email, password minimal 8 karakter, dan konfirmasi password melalui prompt terminal. Input password disembunyikan, password disimpan dalam bentuk hash scrypt dengan salt acak, dan username atau email duplikat ditolak.

Buka `http://localhost:5174/login` dan gunakan username atau email akun yang dibuat.

## Development commands

| Command dari root project | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan backend, client, dan admin bersamaan |
| `npm run dev:backend` | Menjalankan backend dengan Nodemon |
| `npm run dev:client` | Menjalankan client pada port 5173 |
| `npm run dev:admin` | Menjalankan admin pada port 5174 |
| `npm run db:migrate` | Menjalankan migration admin |
| `npm run admin:create` | Membuat akun administrator |
| `npm run test:backend` | Menjalankan integration test pada database lokal |

Kedua Vite server memakai `strictPort` dan meneruskan `/api` ke `http://127.0.0.1:3000`. Native config loader Vite digunakan untuk kompatibilitas dengan environment Windows dan konfigurasi JavaScript ESM ini.

## Build commands

```bash
npm run build:client
npm run build:admin
```

Atau build keduanya dengan perintah berikut.

```bash
npm run build
```

Output tersedia pada `frontend/dist` dan `admin/dist`. Kedua build menyertakan CSS, JavaScript, icon, dan font lokal yang diperlukan saat runtime. `npm start` menjalankan Express pada port 3000 dan mempertahankan static fallback client existing apabila build client tersedia.

## API documentation

### API pendaftaran publik

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/api/health` | Status koneksi database |
| POST | `/api/responden` | Menyimpan pendaftaran baru |

#### Payload pendaftaran

```json
{
  "nama_lengkap": "Peserta Uji",
  "nim": "Z99.2099.00001",
  "email": "peserta-uji@example.invalid",
  "no_hp": "081234567890",
  "program_studi": "Teknik Informatika"
}
```

Validasi yang digunakan meliputi panjang nama 3–100 karakter, format NIM huruf besar dan angka, alamat email valid, nomor HP berawalan 08 dengan 10–13 digit, dan program studi yang tersedia. Pendaftaran berhasil mengembalikan HTTP 201. Input tidak valid mengembalikan 422, sedangkan NIM atau email yang telah terdaftar mengembalikan 409.

Rate limit pendaftaran adalah 100 request per 5 menit per IP. Payload JSON dibatasi hingga 10 KB.

### API administrator

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/admin/login` | Login dengan username/email dan password |
| POST | `/api/admin/logout` | Mengakhiri sesi administrator |
| GET | `/api/admin/me` | Identitas administrator dan CSRF token |
| GET | `/api/admin/dashboard` | Statistik, tren 7 hari, distribusi prodi dan 5 pendaftar terbaru |
| GET | `/api/admin/participants` | Daftar peserta dengan pagination |
| GET | `/api/admin/participants/program-studi` | Pilihan program studi dari database |
| GET | `/api/admin/participants/export` | Download XLSX seluruh hasil filter |
| GET | `/api/admin/participants/:id` | Detail peserta |
| PATCH | `/api/admin/participants/:id` | Memperbarui biodata peserta |
| DELETE | `/api/admin/participants/:id` | Penghapusan peserta |

Login menerima JSON dengan dua field.

```json
{
  "identifier": "username-atau-email",
  "password": "password-akun"
}
```

Login dan `/me` mengembalikan `data.admin` (ID, nama, username, email) dan `data.csrfToken`. Session ID dikirim melalui cookie `semnasti.admin` yang `HttpOnly`, host-only, `SameSite=Strict`, dan memiliki path `/api/admin`. Browser mengirim cookie melalui request same-origin.

Seluruh endpoint setelah login membutuhkan sesi yang masih berlaku. Request perubahan data membutuhkan `Origin` yang diizinkan. Logout, edit, dan delete juga membutuhkan header `X-CSRF-Token` dari login atau `/me`. Untuk pengujian langsung menggunakan HTTP client, sertakan cookie sesi dan origin admin yang dikonfigurasi. Rate limit login membatasi lima percobaan gagal selama 15 menit per IP.

Format response JSON menggunakan `success`, `message` bila diperlukan, `data` untuk hasil, dan `errors` untuk validasi. Status yang digunakan meliputi HTTP 400 untuk parameter tidak valid, 401 untuk autentikasi, 403 untuk akses atau CSRF, 404 untuk data tidak ditemukan, 409 untuk duplikasi NIM atau email, 422 untuk validasi input, 429 untuk rate limit, dan 500/503 untuk kegagalan server atau layanan database.

#### Edit pendaftar

Endpoint detail mengembalikan `programStudiOptions` berisi program studi yang tersedia untuk form edit. Kirim `PATCH /api/admin/participants/:id` dengan field biodata yang ingin diubah (`nama_lengkap`, `nim`, `email`, `no_hp`, atau `program_studi`).

```json
{
  "no_hp": "081234567890",
  "program_studi": "Sistem Informasi"
}
```

Field yang dikirim menggunakan validasi pendaftaran existing. Response berhasil menggunakan HTTP 200, dan daftar peserta diperbarui setelah penyimpanan. ID dan waktu pendaftaran merupakan metadata pendaftaran.

#### Query daftar pendaftar dan export

| Parameter | Nilai | Keterangan |
| --- | --- | --- |
| `page` | Bilangan bulat positif, default 1 | Halaman aktif |
| `limit` | 10, 25, atau 50, default 10 | Jumlah data per halaman |
| `search` | Teks maksimal 100 karakter | Cari nama, NIM, atau email |
| `program_studi` | Nama prodi aktual | Filter program studi |
| `from` | YYYY-MM-DD | Tanggal awal (inklusif) |
| `to` | YYYY-MM-DD | Tanggal akhir (inklusif) |
| `sort` | `newest`, `oldest`, `name-asc`, `name-desc` | Pengurutan data |

```http
GET /api/admin/participants?page=1&limit=10&search=maul&sort=newest
GET /api/admin/participants?program_studi=Teknik%20Informatika&from=2026-12-01&to=2026-12-31&sort=name-asc
GET /api/admin/participants/export?search=maul&sort=newest
```

Daftar pendaftar mengembalikan `data` dan `pagination` yang berisi `total`, `totalPages`, `page`, dan `limit`. Export menerapkan search, filter, serta sorting yang sama pada seluruh hasil, dengan header kolom yang jelas dan nama file `pendaftar-YYYY-MM-DD.xlsx`.

Statistik, filter tanggal, format waktu pendaftaran, dan tanggal export menggunakan zona waktu Asia/Jakarta (WIB). Grafik menampilkan tujuh tanggal kalender termasuk hari ini dan mengisi tanggal tanpa pendaftaran dengan nol. Nilai input peserta ditulis sebagai teks pada file Excel sehingga NIM dan angka nol pada nomor HP tetap terjaga.

## Pengujian

Jalankan perintah pengujian berikut pada database development lokal yang sudah dimigrasikan dan dikonfigurasi.

```bash
npm run test:backend
npm --prefix frontend run lint
npm --prefix admin run lint
npm run build
```

Integration test menggunakan akun dan peserta sintetis dengan identitas unik, memeriksa API publik, login, sesi, CSRF, rate limit, statistik, kombinasi filter dan sorting, pagination, detail, edit, export, dan delete, kemudian membersihkan akun serta peserta uji berdasarkan identitas fixture tersebut.

Untuk pengujian UI, jalankan `npm run dev`, buka form client dan panel admin, lakukan pendaftaran peserta uji dari client, periksa perubahan statistik dan tabel pada admin, lalu uji filter, detail, edit, export, penghapusan peserta uji, logout, refresh halaman yang terproteksi, dan layout pada ukuran layar desktop serta mobile.

## Production deployment pada Ubuntu Server

### Direktori deployment

```text
/var/www/maulana.local/
├── frontend/dist/
├── admin/dist/
└── backend/
```

1. Build kedua frontend dan letakkan output pada direktori `dist` masing-masing.
2. Instal dependensi production backend dengan `npm ci --omit=dev` dari folder backend.
3. Konfigurasikan `backend/.env` dengan database `db_so_app`, `NODE_ENV=production`, secret session yang kuat, dan `ADMIN_ORIGINS=http://admin.maulana.local` untuk lingkungan lab HTTP.
4. Jalankan migration dan inisialisasi administrator sebelum memulai panel admin.
5. Atur record DNS BIND9 untuk `maulana.local` dan `admin.maulana.local` menuju `192.168.165.9`.
6. Gunakan service Express existing `backend-so.service` dengan working directory backend. Express mendengarkan pada `127.0.0.1:3000`.

### Virtual host Nginx

```nginx
server {
    listen 80;
    server_name maulana.local;
    root /var/www/maulana.local/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 80;
    server_name admin.maulana.local;
    root /var/www/maulana.local/admin/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

`try_files` menyediakan SPA fallback sehingga refresh route seperti `/dashboard` dan `/participants` tetap dilayani oleh aplikasi admin. Header `Host` diteruskan sesuai request browser agar pemeriksaan host admin berfungsi, dan `X-Forwarded-Proto` diperlukan saat menggunakan HTTPS di belakang reverse proxy.

Untuk lingkungan HTTPS, ubah `ADMIN_ORIGINS` agar menggunakan `https://admin.maulana.local` dan tetapkan `ADMIN_COOKIE_SECURE=true`. HTTP pada jaringan lab mengirimkan kredensial dan informasi peserta tanpa enkripsi transport. Gunakan HTTPS untuk perlindungan transport ketika layanan digunakan di luar lingkungan lab.

Setelah menguji konfigurasi Nginx pada server, gunakan service Systemd existing untuk menjalankan backend dan sajikan kedua aplikasi melalui masing-masing virtual host.
