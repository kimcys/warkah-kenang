# Semakan bahasa BM — 21 November 2026

Status terkini: **Hentikan → Henti**, **Hentikan nota suara → Henti nota suara**, dan **Audio dihentikan → Audio berhenti**. Sebanyak **163 entri BM** telah dipermudahkan mengikut cadangan dan konteks ayat. Label butang/pembaca skrin dikemas kini, fungsi main semula dan teks Inggeris dikekalkan.

Semakan statik meliputi 2570 entri terjemahan BM dan padanannya dalam kod produksi. Sesetengah entri terjemahan mungkin tidak lagi dipaparkan; rujuk lokasi kod dalam fail JSON. Ini bukan pengesahan setiap halaman/keadaan semasa berjalan. Penilaian bahasa ialah cadangan editorial, bukan dakwaan perkataan tersebut salah.

## Cadangan yang telah digunakan mengikut konteks

| Istilah | Cadangan lebih mudah | Keutamaan | Entri berkaitan |
| --- | --- | --- | ---: |
| Nyahsenyap | Buka bunyi | Utama | 1 |
| Nyahpilih | Batalkan pilihan | Utama | 1 |
| Keterlihatan | Siapa boleh lihat | Utama | 1 |
| Kedudukan main balik | Pilih bahagian rakaman | Utama | 1 |
| Kelantangan audio | Kuat bunyi | Utama | 1 |
| Pemulihan | Cuba hantar semula / Dapatkan semula kiriman, mengikut tindakan sebenar | Utama | 2 |
| Palet | Pilihan warna | Utama | 6 |
| Legasi | Versi lama | Utama | 4 |
| Respons | Maklumat yang diterima | Utama | 1 |
| Diterbitkan | Dipaparkan kepada tetamu, hanya jika status sebenar membenarkannya | Utama | 4 |
| Diserahkan | Diberikan / disimpan untuk, ikut maksud asal | Utama | 1 |
| Resit | Bukti kiriman diterima, hanya bagi resit kiriman; kekalkan resit bayaran dan reka bentuk resit | Konteks | 15 |
| Peranti | Telefon atau komputer; jangan anggap semua pengguna menggunakan telefon | Konteks | 30 |
| Storan | Ruang simpanan | Konteks | 3 |
| Disegerakkan | Dikemas kini bersama pada telefon atau komputer lain; jangan janjikan ciri yang tiada | Konteks | 1 |
| Giliran paparan | Susunan kenangan yang akan dipaparkan | Konteks | 1 |
| Pratonton | Lihat dulu / Lihat paparan | Pilihan gaya | 25 |
| Pelayar | Browser (contohnya Chrome atau Safari) pada sebutan pertama, jika kata pinjaman dibenarkan | Pilihan gaya | 35 |
| Swafoto | Selfie, jika kata pinjaman dibenarkan | Pilihan gaya | 4 |
| Pemasa | Kira detik sebelum gambar diambil, untuk kawalan kamera sahaja | Pilihan gaya | 2 |
| Kapsyen | Pesanan tambahan / Teks gambar, ikut konteks; jangan ubah teks pengguna | Pilihan gaya | 30 |
| Nisbah | Contoh saiz seperti 1000 × 1250; kekalkan nisbah teknikal dalam panduan cetak | Konteks | 2 |
| Susun atur | Susunan gambar / Susunan paparan | Pilihan gaya | 11 |
| Pengesahan | Sahkan / Semakan, bergantung pada tindakan | Konteks | 4 |

Istilah biasa seperti Simpan, Hantar, Padam, Pilih, Kembali, Tutup, Gambar, Video, Komen, Muat turun dan Imbas boleh dikekalkan. Pratonton, Kapsyen dan Susun atur juga betul; perubahan padanya bergantung pada gaya bahasa yang dipilih.

Jangan ganti perkataan secara menyeluruh tanpa konteks: resit bayaran berbeza daripada bukti kiriman; penolakan berbeza daripada menyembunyikan atau memadam; diterima tidak semestinya dipaparkan. Salinan tempatan tidak semestinya dihantar ke pelayan. Kandungan asli pengguna, nama, kapsyen, dokumen undang-undang dan ID kod tidak diubah dalam tugasan ini.

Fail JSON menyimpan contoh ayat serta lokasi sumber untuk setiap istilah.

## Pelaksanaan dan semakan

Teks BM yang disemak disimpan dalam `src/lib/i18n-ms-plain.js`. Padanan dibuat mengikut kunci ayat penuh dalam `t()`, sebelum nama dan pesanan pengguna dimasukkan. Kunci sumber dan terjemahan Inggeris kekal. Oleh itu, istilah asal mungkin masih ada dalam kod sebagai kunci, tetapi teks BM yang dipaparkan menggunakan ayat baharu.

Resit bayaran dan reka bentuk resit, kandungan undang-undang, nama/teks asli pengguna, ID, data simpanan serta status sebenar tidak diubah. Istilah dalam ayat teknikal ditukar mengikut maksud, bukan diganti pada kandungan pengguna.

Pengesahan: 71 fail / **1,240 ujian API dan paparan lulus**, API typecheck lulus, 4 ujian foundation lulus, kedua-dua build lulus (amaran saiz chunk sedia ada). Semakan Chromium tempatan: 9 paparan BM (home/demo capture/demo owner settings pada 320/390/1440) serta 6 kes playback BM/EN mengesahkan Henti/Pause, label pembaca skrin, status dan fungsi main semula. Gambar skrin di `/private/tmp/warkah-plain-copy/`; menggunakan storan browser terpencil dan audio dimatikan, bukan ujian perkakasan telefon.

Preview tempatan: http://127.0.0.1:5191/#formats . Tiada commit, push atau deploy.
