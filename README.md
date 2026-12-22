# Gebug Izar

Game arcade pukul-pukulan di browser. Izar nongol dari lubang-lubang arena, kursor atau jarimu jadi palu, dan kamu punya 45 detik buat ngumpulin skor sebanyak-banyaknya.

Dibuat murni dengan HTML, CSS, dan JavaScript tanpa build step, tanpa dependensi eksternal, dan tanpa CDN. Semua path relatif, jadi bisa langsung dibuka lewat `file://` maupun GitHub Pages. Bisa dimainkan di desktop (mouse dan keyboard) maupun ponsel dan tablet (sentuh).

## Fitur

- Kepala Izar memakai foto asli dari `assets/izar-face.png` (PNG transparan 840x840) yang digambar apa adanya tanpa bingkai, tanpa lingkaran, dan tanpa latar tambahan.
- Arena 3x3 dengan panggung potret 5:8, lampu pasar malam, dan lubang tanah bergaya kartun.
- Tiga jenis Izar:
  - Izar biasa: +10 poin.
  - Izar emas (mahkota dan cahaya keemasan): +30 poin, peluang 14% setelah 2 detik, maksimal satu di arena.
  - Izar ngambek (sumbu dan tanda merah): -20 poin (skor tidak bisa minus), memutus kombo. Peluang 14% setelah 5 detik, maksimal satu di arena.
- Kombo: setiap pukulan yang kena menambah rentetan. Kelipatan naik tiap 4 pukulan (x1 sampai x5) dan reset kalau meleset, kena Izar ngambek, atau telat 2,6 detik. Izar yang lolos masuk tidak memutus kombo.
- Waktu serangan makin cepat dan durasi nongol makin singkat seiring waktu. Maksimal 3 Izar aktif, dan lubang yang sama tidak muncul dua kali berturut-turut.
- Efek suara disintesis dengan WebAudio, tanpa file audio. Pengaturan suara disimpan di `localStorage`.
- Rekor terbaik disimpan di `localStorage`, lengkap dengan lencana "REKOR BARU!", konfeti, dan fanfare.
- Julukan sesuai skor: Masih Gugup, Tukang Pukul, Tangan Kilat, Raja Gebug, Legenda Gebug.
- Efek partikel, popup skor, guncangan layar, dan kilatan merah di canvas.
- Palu mengikuti kursor di desktop, mengikuti tombol angka dan QWE/ASD/ZXC di keyboard, dan muncul sebentar di titik ketukan saat bermain di layar sentuh.
- Responsif: ponsel potret memakai panggung selebar layar, tablet dan desktop menyesuaikan. Ponsel lanskap menampilkan petunjuk untuk memutar ke mode potret dan otomatis menjeda permainan.
- Jeda otomatis saat tab disembunyikan atau jendela kehilangan fokus.
- Menghormati `prefers-reduced-motion`.

## Kontrol

| Aksi | Mouse / sentuh | Keyboard |
| --- | --- | --- |
| Mulai dari menu | Klik / ketuk "MULAI GEBUG" | `Spasi` atau `Enter` |
| Gebug Izar | Klik / ketuk Izar yang nongol | `1`-`9`, `Q W E / A S D / Z X C` sesuai posisi lubang |
| Jeda / lanjut | Tombol jeda di kanan atas | `P` atau `Esc` |
| Ulangi | Tombol "GEBUG LAGI" / "ULANG DARI AWAL" | `R` (saat jeda atau game over), atau `Spasi` / `Enter` di game over |
| Suara nyala / mati | Tombol speaker di kiri atas | `M` |
| Kembali ke menu | Tombol "KEMBALI KE MENU" | - |

Catatan:

- Pukulan ke lubang kosong dianggap meleset dan memutus kombo. Klik di luar lubang hanya menghasilkan suara ayunan tanpa memutus kombo.
- Tombol angka dan huruf memetakan 9 lubang dari kiri atas ke kanan bawah.
- Di layar sentuh, sentuhan di luar tombol saat bermain langsung memukul lubang yang disentuh.

## Skor dan julukan

| Skor akhir | Julukan |
| --- | --- |
| 3400 ke atas | LEGENDA GEBUG |
| 2000 - 3399 | RAJA GEBUG |
| 1200 - 1999 | TANGAN KILAT |
| 550 - 1199 | TUKANG PUKUL |
| Di bawah 550 | MASIH GUGUP |

Kombo maksimal x5. Skor 0 mendapat catatan khusus di layar hasil.

## Menjalankan secara lokal

Buka `index.html` langsung di browser, atau jalankan server statis sederhana:

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Deploy ke GitHub Pages

1. Buat repositori baru di GitHub dan unggah seluruh isi folder ini ke branch `main`.
2. Di repositori, buka **Settings > Pages**.
3. Pada **Build and deployment**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Simpan. Situs akan tersedia di `https://<username>.github.io/<nama-repo>/`.

Tidak perlu konfigurasi tambahan karena game tidak memakai framework, bundler, atau environment variable.

## Struktur folder

```text
.
├── index.html              # Struktur halaman, ikon SVG, overlay UI
├── css/
│   └── style.css           # Tampilan, animasi, dan penyesuaian layar kecil
├── js/
│   └── game.js             # Logika game, render canvas, suara, input
├── assets/
│   ├── izar-face.png       # Foto kepala Izar (PNG transparan 840x840)
│   └── fonts/              # Bungee dan Fredoka (woff2) + lisensi OFL
├── favicon.png
├── apple-touch-icon.png
├── .nojekyll
└── README.md
```

## Aset dan lisensi

- Foto kepala Izar: `assets/izar-face.png`, dari foto pribadi pemilik proyek.
- Font **Bungee** dan **Fredoka** didistribusikan di bawah SIL Open Font License 1.1. Salinan lisensi ada di `assets/fonts/OFL-Bungee.txt` dan `assets/fonts/OFL-Fredoka.txt`.
- Seluruh grafis arena, lubang, palu, ikon, partikel, dan efek suara dibuat langsung di kode.

## Catatan pengembangan

Game menyediakan objek debug di `window.__gebugizar` untuk pengujian manual atau otomatis:

```js
window.__gebugizar.state     // 'menu' | 'playing' | 'paused' | 'gameover'
window.__gebugizar.score
window.__gebugizar.timeLeft
window.__gebugizar.elapsed
window.__gebugizar.combo     // kelipatan aktif (1-5)
window.__gebugizar.streak
window.__gebugizar.maxCombo
window.__gebugizar.hits
window.__gebugizar.bombsHit
window.__gebugizar.best
window.__gebugizar.holes     // [{ state, type, progress }, ...] untuk 9 lubang
window.__gebugizar.start()   // mulai permainan
window.__gebugizar.pause()
window.__gebugizar.resume()
window.__gebugizar.menu()
window.__gebugizar.whack(4)  // pukul lubang indeks 0-8; hasil 'hit' | 'gold' | 'bomb' | 'miss' | null
```

`localStorage` key yang dipakai: `gebugizar.best.v1` untuk rekor dan `gebugizar.muted.v1` untuk status suara.
