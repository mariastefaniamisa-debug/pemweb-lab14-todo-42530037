# TaskFlow — Praktikum Pemrograman Web Pertemuan 14

Aplikasi Full-Stack Todo List sesuai Modul Praktikum Pertemuan 14: RESTful JSON API, Fetch API CRUD, dan Pengolahan UI Dinamis.

## Teknologi
Node.js, Express, MySQL, mysql2, dotenv, HTML, CSS, Vanilla JavaScript ES6+.

## Struktur
```text
pemweb-lab14-todo-[NIM]/
├── config/database.js
├── public/index.html
├── public/css/style.css
├── public/js/app.js
├── .env.example
├── .gitignore
├── database.sql
├── app.js
├── package.json
└── README.md
```

## Instalasi
1. Pastikan Node.js LTS (v20+) dan MySQL aktif.
2. Buat database dan tabel dengan menjalankan `database.sql` melalui phpMyAdmin / MySQL Workbench.
3. Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial MySQL lokal.
4. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
5. Buka `http://localhost:3000`.

## Kontrak API
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/tasks?q=&status=all` | Daftar tugas, pencarian, filter, ringkasan |
| GET | `/api/tasks/:id` | Detail tugas |
| POST | `/api/tasks` | Tambah tugas |
| PUT | `/api/tasks/:id` | Edit tugas / toggle selesai |
| DELETE | `/api/tasks/:id` | Hapus tugas |

Format respons JSON menggunakan properti `sukses`, `pesan`, dan `data` (serta `summary` pada daftar).

## Lab Challenge yang dipilih
Penanda tenggat waktu pintar (Overdue Highlight): tugas belum selesai dengan `due_date` sebelum tanggal lokal hari ini diberi label merah **Terlambat**. Tugas selesai tidak diberi label terlambat.

## Keamanan dan perilaku UI
- Query SQL menggunakan parameter `?` (Prepared Statements).
- Validasi ID, judul, kategori, prioritas, tanggal, dan status dilakukan di server.
- `express.json()` membaca request body JSON.
- Frontend mengecek `res.ok`, menangani error, menampilkan Loading / Empty / Error + Retry / Success.
- Debounce 300 ms dan `latestRequestId` mencegah respons pencarian lama menimpa hasil terbaru.
- `textContent`, `createElement`, dan `DocumentFragment` menghindari injeksi HTML.
- Event Delegation digunakan pada daftar tugas.
- Tombol submit dinonaktifkan selama request berlangsung.

## Catatan
Nama folder/repository akhir harus disesuaikan menjadi `pemweb-lab14-todo-[NIM]`. Jangan mengunggah `.env` atau `node_modules/` ke GitHub.
