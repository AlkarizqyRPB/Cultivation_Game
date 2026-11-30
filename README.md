🌌 Cultivation Tower
Journey to the 100th Floor

🧘‍♂️ Tentang Game
Cultivation Tower adalah game web sederhana bergenre idle-RPG dengan mekanik cultivation klasik.
Pemain berperan sebagai seorang kultivator yang mencoba menaklukkan 100 lantai misterius dari sebuah menara kuno.
Setiap lantai menyimpan tantangan, cerita, dan kekuatan baru. Akankah kamu mampu mencapai puncaknya dan mengungkap rahasia terdalam Tower?


Gameplay-nya sangat sederhana:
Cultivate – Kumpulkan energi/qi dengan menekan tombol ini untuk mengisi progress bar.
Breakthrough – Saat qi sudah penuh, lakukan breakthrough untuk naik ke level kekuatan berikutnya.
Gain Stat – Dapatkan atribut acak:
Power 💪
Agility ⚡
Luck 🍀
Cek Syarat Lantai – Beberapa lantai memerlukan atribut tertentu untuk bisa dilalui. Misalnya: Power ≥ 50
Naik ke Lantai Berikutnya – Jika syarat terpenuhi, kamu dapat naik dan melanjutkan perjalanan.

🎮 How To Play? 
- Tekan tombol Cultivate untuk mengisi progress bar. 
- Setelah penuh, lakukan Breakthrough. 
- Dapatkan stat acak (Power, Agility, Luck). 
- Cek syarat lantai (misalnya butuh Power ≥ 50). 
- Jika syarat terpenuhi → lanjut ke lantai berikutnya.


🗺️ Narasi & Dunia
Setiap lantai berada di dimensi yang berbeda, menghadirkan perubahan drastis dalam suasana dan tantangan.
Menara memiliki 100 lantai. Lantai 1–5 ditulis manual, lantai 6–100 dibuat otomatis per zona (Aula Kabut, Taman Batu Kuno, dst.).

✨ Fitur
- 🧘 Cultivate → Breakthrough → Get Stat → naik lantai (syarat stat ditampilkan di panel lantai)
- 🎁 Bonus hadiah saat Get Stat (peluang naik seiring LUCK)
- 📦 Peti event di 12 lantai acak (berbeda tiap permainan baru; Lantai 5 tetap peti spesial)
- 🏪 Toko otomatis terbuka tiap 10 lantai, dibayar dengan 💎 Batu Roh
- 🎒 Inventory: pil dan hadiah dipakai manual, termasuk 🎯 Pil Penguat Pilihan (pilih stat sendiri)
- 💾 Auto-save (localStorage) dan Reincarnation (reset)
- 📱 Tampilan responsif untuk HP

📁 Struktur File
- index.html – tampilan
- style.css – gaya
- data.js – SEMUA konten & angka: CONFIG, lantai, ITEMS, tabel hadiah, isi toko
- script.js – logika game (state, render, aksi, save/load)

🛠️ Cara Mengembangkan
- Tambah/ubah item: edit katalog `ITEMS` di data.js, lalu masukkan id-nya ke `BONUS_REWARDS`, `CHEST_REWARDS`, atau `SHOP_ITEMS`.
- Atur jumlah peti event, jarak toko, peluang bonus: edit `CONFIG` di data.js.
- Tambah narasi lantai tertentu: edit `HANDMADE_FLOORS` di data.js.
- Efek item baru: tambah `type` baru di `applyEffect()` (script.js).

🚧 Status Pengembangan/Ongoing
✅ Core gameplay
✅ Progress visual & animasi
✅ Sistem penyimpanan (save/load)
✅ Narasi per lantai (100 lantai)
✅ Peti event, toko, dan inventory
⬜ Realm bernama & kesulitan yang naik
⬜ Combat / boss
⬜ Reincarnation dengan bonus permanen
⬜ Equipment

🤝 Kontribusi
Terbuka untuk kontribusi!
Jika kamu tertarik mengembangkan lebih lanjut, menulis narasi tambahan, atau menambahkan sistem baru (seperti equipment atau alur quest).

Here if you wanna try : https://alkarizqyrpb.github.io/Cultivation_Game/

🌟 Tujuan Utama
Naik ke lantai 100 dan ungkap misteri yang tersembunyi di puncak menara... atau temukan sesuatu yang jauh lebih besar.
