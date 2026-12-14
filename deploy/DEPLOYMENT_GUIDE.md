# Panduan CI/CD, Nginx Reverse Proxy, Rate Limit, & HTTPS (AWS EC2)

## 1. Setup GitHub Secrets untuk Continuous Deployment (CD)

Buka repository GitHub Anda -> **Settings -> Secrets and variables -> Actions -> New repository secret**, lalu tambahkan:

| Secret Name | Nilai |
| :--- | :--- |
| `SSH_HOST` | `3.106.210.208` |
| `SSH_USERNAME` | `ubuntu` *(sesuaikan dengan user SSH EC2 Anda)* |
| `SSH_KEY` | Isi lengkap file private key `.pem` EC2 Anda (`-----BEGIN ...-----` sampai `-----END ...-----`) |
| `APP_DIR` | Path absolut folder proyek di EC2, contoh: `/home/ubuntu/treads-api` |

Setelah itu:
- Setiap **Pull Request** ke branch `main` akan menjalankan [.github/workflows/ci.yml](../.github/workflows/ci.yml) (ESLint + Migrasi Postgres + seluruh automated test).
- Setiap **Push / Merge** ke branch `main` akan menjalankan [.github/workflows/cd.yml](../.github/workflows/cd.yml) (verifikasi test -> deploy otomatis ke AWS EC2 -> `npm run migrate up` -> restart PM2).

---

## 2. Mendapatkan Domain Gratis untuk HTTPS

Karena Let's Encrypt membutuhkan nama domain (tidak bisa untuk IP mentah), Anda bisa menggunakan salah satu opsi gratis berikut yang diarahkan ke IP `3.106.210.208`:

1. **DuckDNS (Direkomendasikan — Gratis & stabil untuk Let's Encrypt)**
   - Buka https://www.duckdns.org, login dengan GitHub/Google.
   - Buat subdomain (misalnya `forum-api-aprijal.duckdns.org`) dan isi IP `3.106.210.208`.
2. **sslip.io (Tanpa daftar, langsung aktif)**
   - Domain otomatis: `3-106-210-208.sslip.io` (langsung mengarah ke `3.106.210.208`).

> **Pastikan AWS EC2 Security Group** membuka **Inbound Rules** untuk port **80 (HTTP)** dan **443 (HTTPS)** dari `0.0.0.0/0`.

---

## 3. Install Nginx + Pasang Reverse Proxy & Rate Limit (90 req/menit)

Jalankan di server AWS EC2 via SSH:

```bash
# 1. Install Nginx
sudo apt update && sudo apt install -y nginx

# 2. Salin konfigurasi Nginx dari proyek
sudo cp ~/treads-api/deploy/nginx-forum-api.conf /etc/nginx/sites-available/forum-api

# 3. Ganti YOUR_DOMAIN_HERE dengan domain Anda (contoh: forum-api-aprijal.duckdns.org)
sudo sed -i 's/YOUR_DOMAIN_HERE/forum-api-aprijal.duckdns.org/g' /etc/nginx/sites-available/forum-api

# 4. Aktifkan site dan nonaktifkan default
sudo ln -sf /etc/nginx/sites-available/forum-api /etc/nginx/sites-enabled/forum-api
sudo rm -f /etc/nginx/sites-enabled/default

# 5. Uji konfigurasi dan reload Nginx
sudo nginx -t && sudo systemctl reload nginx
```

---

## 4. Pasang Sertifikat HTTPS Gratis (Let's Encrypt / Certbot)

```bash
# 1. Install Certbot + plugin Nginx
sudo apt install -y certbot python3-certbot-nginx

# 2. Terbitkan sertifikat SSL & konfigurasi HTTPS otomatis (ganti dengan domain Anda)
sudo certbot --nginx -d forum-api-aprijal.duckdns.org

# 3. Verifikasi auto-renewal
sudo certbot renew --dry-run
```

---

## 5. Verifikasi HTTPS & Rate Limit (90 req/menit pada `/threads`)

1. **Cek HTTPS:**
   ```bash
   curl -i https://forum-api-aprijal.duckdns.org/threads/thread-tidak-ada
   ```
   Harus kembali `HTTP/2 404` dengan `{"status":"fail","message":"thread tidak ditemukan"}`.

2. **Cek Rate Limit ketat (`90r/m` tanpa `burst`/`nodelay` pada `/threads`):**
   ```bash
   for i in $(seq 1 5); do
     code=$(curl -s -o /dev/null -w "%{http_code}" https://aprijal-threads.duckdns.org/threads/thread-tidak-ada)
     echo "Req #$i -> HTTP $code"
   done
   ```
   Request pertama diteruskan ke Express (`404`), dan request beruntun yang melebihi batas `90r/m` (~1 request per 0,67 detik) akan langsung ditolak Nginx dengan **`HTTP 429 Too Many Requests`**.
