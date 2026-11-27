# Sistem Reservasi Cale Cafe (Fase 2 - Fullstack)

## Struktur Folder
- `backend/`: REST API Go (Fiber + GORM + JWT)
- `frontend/`: Web App React + Vite + Tailwind CSS
- `database/`: Skema SQL MySQL (opsional, karena backend otomatis membuat tabel & mengisi menu awal)

## Cara Menjalankan Lokal
1. Buat database MySQL bernama `cale_cafe` di XAMPP / Docker.
2. Masuk ke folder `backend`, sesuaikan `.env` jika perlu, lalu jalankan:
   `go mod tidy && go run main.go`
3. Masuk ke folder `frontend`, lalu jalankan:
   `npm install && npm run dev`
