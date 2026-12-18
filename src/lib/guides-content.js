// Warkah Kenang's Panduan & alat: one tool and three guides, in Bahasa Malaysia and English (layout and tools: src/lib/guides-kit.js,
// shared with Warkah Kad). General advice only: no figures we cannot stand behind; plan limits are read from the plans themselves.
// Adding a page: add it here, then to build:edge's prerender list (package.json), the Worker's PRERENDERED
// (api/src/routes/site-pages.ts) and public/sitemap.xml.
import { h } from "./dom.js";
import { lang } from "./guides-kit.js";
import { FREE_PLAN, PAID_PLANS } from "./pricing.js";
import { QR_PLACEMENTS } from "./qr-placement-data.js";

const free = FREE_PLAN?.days ?? 3, paid = PAID_PLANS[0]?.days ?? 14, price = PAID_PLANS[0]?.priceRM ?? 79;
const ctaEvent = {
  ms: { href: "/app", title: "Cipta majlis anda, percuma", text: "Satu kod QR untuk gambar, video, ucapan dan nota suara tetamu. Tiada aplikasi, tiada akaun tetamu.", label: "Cipta majlis percuma" },
  en: { href: "/app", title: "Create your event for free", text: "One QR code for your guests' photos, videos, wishes and voice notes. No app, no guest accounts.", label: "Create a free event" }
};

// 30 wedding wishes in four groups, written for this page (the tool shows the first group under "Perkahwinan").
const WEDDING = {
  ms: [
    ["Doa dan harapan", ["Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fi khair. Semoga Allah memberkati kalian berdua dan menghimpunkan kalian dalam kebaikan.", "Semoga perkahwinan ini menjadi sakinah, mawaddah wa rahmah hingga ke Jannah.", "Tahniah! Semoga rumah tangga yang dibina dipenuhi rahmat, kasih sayang dan rezeki yang berkat.", "Semoga kalian saling menguatkan ketika susah dan saling mensyukuri ketika senang.", "Moga Allah permudahkan urusan kalian dan kurniakan zuriat yang soleh dan solehah.", "Selamat pengantin baru. Semoga ikatan ini kekal hingga ke akhir hayat.", "Semoga setiap hari bersama menjadi ibadah dan setiap ujian menjadikan kalian lebih rapat.", "Tahniah atas pernikahan kalian. Semoga bahagia di dunia dan di akhirat.", "Semoga kasih kalian semakin mekar walaupun usia semakin berganti.", "Doa kami mengiringi langkah kalian sebagai suami isteri. Selamat menempuh hidup baru."]],
    ["Untuk kawan rapat", ["Akhirnya! Tahniah, kawan. Jangan lupa kami lepas ni ya.", "Dari zaman sekolah hingga ke pelamin. Bangga sangat tengok kau hari ini. Tahniah!", "Tahniah! Pasangan paling sepadan yang pernah aku kenal.", "Semoga bahagia selalu. Jemput kami makan lagi bila ada rezeki anak nanti!", "Terima kasih jemput kami. Majlis cantik, makanan sedap, pengantin paling berseri.", "Selamat pengantin baru! Jaga dia baik-baik, dia memang istimewa.", "Dah jadi suami isteri, makin kuatlah geng ni. Tahniah berdua!", "Tahniah! Doa aku sentiasa untuk kalian berdua."]],
    ["Untuk keluarga", ["Tahniah anak saudara kami. Semoga menjadi isteri dan suami yang saling menyayangi.", "Mak Long doakan kalian bahagia hingga ke anak cucu.", "Selamat datang ke keluarga kami. Semoga kita semua sentiasa rapat.", "Tahniah adik. Abang doakan rumah tangga adik aman dan diberkati.", "Semoga kalian menjadi penyejuk mata ibu bapa dan contoh baik buat adik-adik.", "Kami sekeluarga gembira meraikan hari bahagia kalian. Tahniah!"]],
    ["Ringkas", ["Tahniah dan selamat pengantin baru!", "Semoga bahagia hingga ke Jannah.", "Bahagia selalu, berdua.", "Tahniah! Majlis yang sangat indah.", "Selamat menempuh hidup baru.", "Semoga diberkati selamanya."]]
  ],
  en: [
    ["Prayers and hopes", ["Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fi khair. May Allah bless you both and bring you together in goodness.", "May your marriage be filled with tranquillity, love and mercy, all the way to Jannah.", "Congratulations! May the home you build together be full of mercy, love and blessed provision.", "May you hold each other up in hard times and be grateful together in good ones.", "May Allah ease your affairs and bless you with righteous children.", "Congratulations to the newlyweds. May this bond last a lifetime.", "May every day together be an act of worship, and every trial bring you closer.", "Congratulations on your marriage. Wishing you happiness in this life and the next.", "May your love keep growing as the years go by.", "Our prayers go with you as husband and wife. Here's to your new life together."]],
    ["For close friends", ["Finally! Congratulations, my friend. Don't forget about us now.", "From school days to the wedding dais. So proud of you today. Congratulations!", "Congratulations! The best-matched couple I know.", "Wishing you happiness always. Invite us over again when the little one arrives!", "Thank you for having us. Beautiful wedding, great food, the most radiant couple.", "Congratulations! Take good care of each other, you're both one of a kind.", "Now you're married, the gang just got stronger. Congratulations to you both!", "Congratulations! You'll always be in my prayers."]],
    ["For family", ["Congratulations to our dear nephew and his bride. May you always love and look after each other.", "Your aunt prays you'll be happy for generations to come.", "Welcome to our family. May we always stay close.", "Congratulations, little sister. Praying your home is peaceful and blessed.", "May you be the comfort of your parents' eyes and a good example to your siblings.", "Our whole family is happy to celebrate your big day. Congratulations!"]],
    ["Short", ["Congratulations to the newlyweds!", "Happy forever, all the way to Jannah.", "Always happy, together.", "Congratulations! Such a beautiful wedding.", "Here's to your new life together.", "Blessings to you both, always."]]
  ]
};

/** T5's occasions: the first group of wedding wishes, then the other kinds of event Kenang is used for. */
export const WISH_SETS = [
  { id: "wedding", label: ["Perkahwinan", "Wedding"], ms: WEDDING.ms[0][1].slice(1, 9), en: WEDDING.en[0][1].slice(1, 9) },
  { id: "birthday", label: ["Hari jadi", "Birthday"],
    ms: ["Selamat hari jadi! Semoga panjang umur, murah rezeki dan sentiasa sihat.", "Semoga tahun ini lebih baik daripada tahun lalu. Selamat hari lahir!", "Selamat hari jadi! Terima kasih kerana jemput kami meraikan bersama.", "Semoga semua impian tahun ini tercapai. Happy birthday!", "Panjang umur, murah rezeki, bahagia selalu. Selamat hari jadi!", "Selamat ulang tahun. Semoga dilimpahi kasih sayang orang sekeliling."],
    en: ["Happy birthday! Wishing you a long life, good fortune and good health.", "May this year be even better than the last. Happy birthday!", "Happy birthday! Thank you for letting us celebrate with you.", "May every wish you make this year come true. Happy birthday!", "Long life, plenty of blessings, happiness always. Happy birthday!", "Happy birthday. May you always be surrounded by love."] },
  { id: "openhouse", label: ["Rumah terbuka", "Open house"],
    ms: ["Terima kasih atas jemputan. Juadah sedap, suasana meriah!", "Selamat Hari Raya, maaf zahir dan batin. Terima kasih kerana membuka pintu untuk kami.", "Seronok sangat dapat berkumpul semula. Semoga silaturahim kita terus terjaga.", "Terima kasih tuan rumah! Semoga rezeki terus melimpah.", "Rumah terbuka paling meriah tahun ini. Jumpa lagi tahun depan!", "Semoga keberkatan majlis ini kembali kepada tuan rumah sekeluarga."],
    en: ["Thank you for having us. Delicious food, wonderful atmosphere!", "Selamat Hari Raya, forgive us for any wrongdoings. Thank you for opening your home to us.", "So good to be together again. May we always stay in touch.", "Thank you to our hosts! May your blessings keep overflowing.", "The liveliest open house this year. See you again next year!", "May the blessings of this gathering return to the host and family."] },
  { id: "thanksgiving", label: ["Kesyukuran", "Thanksgiving"],
    ms: ["Alhamdulillah, tahniah atas kejayaan ini. Semoga terus diberkati.", "Terima kasih kerana mengajak kami bersyukur bersama. Semoga Allah tambahkan nikmat-Nya.", "Semoga rumah baru ini membawa ketenangan dan rezeki yang berkat.", "Tahniah sekeluarga. Semoga kesyukuran ini menjadi pembuka pintu kebaikan.", "Alhamdulillah, gembira dapat meraikan bersama. Semoga dipermudahkan segala urusan.", "Doa kami bersama keluarga tuan rumah. Semoga sentiasa dalam lindungan-Nya."],
    en: ["Alhamdulillah, congratulations on this achievement. May it stay blessed.", "Thank you for inviting us to give thanks with you. May Allah increase His blessings.", "May this new home bring you peace and blessed provision.", "Congratulations to the family. May this gratitude open many doors of goodness.", "Alhamdulillah, so glad to celebrate together. May all your affairs be made easy.", "Our prayers are with the host family. May you always be under His protection."] },
  { id: "corporate", label: ["Korporat", "Corporate"],
    ms: ["Tahniah kepada seluruh pasukan atas majlis yang tersusun dan bermakna.", "Terima kasih atas jemputan. Semoga syarikat terus maju jaya.", "Malam yang hebat! Bangga menjadi sebahagian daripada pasukan ini.", "Tahniah atas pencapaian tahun ini. Ke arah yang lebih cemerlang!", "Terima kasih penganjur. Program yang padat dan sangat bermanfaat.", "Semoga kerjasama kita terus kukuh. Tahniah semua!"],
    en: ["Congratulations to the whole team on a well-run, meaningful event.", "Thank you for the invitation. Wishing the company continued success.", "What a great night! Proud to be part of this team.", "Congratulations on this year's achievements. Onwards and upwards!", "Thank you to the organisers. A packed and very useful programme.", "Here's to many more years of working together. Congratulations, everyone!"] }
];

/** The QR placements Kenang's QR designer offers, in the language on screen. */
const placements = () => h("ul", {}, ...QR_PLACEMENTS.map((p) => h("li", {}, h("strong", {}, lang() === "en" ? `${({ table: "Guest tables", welcome: "Welcome table", memory: "Memory corner", entrance: "Entrance" })[p.id] || p.label} (${p.size})` : `${p.label} (${p.size})`), ": ",
  lang() === "en" ? ({ table: "next to the flowers and table number, so guests can scan while seated.", welcome: "beside the guestbook at the welcome table, ready for every memory.", memory: "a small corner for photos, wishes and memories shared together.", entrance: "greet guests with one scan before they walk in." })[p.id] || p.description : p.description)));

export const GUIDES = [
  {
    slug: "idea-ucapan-tetamu", pic: "/brand/guides/speech.webp", tool: "wishes",
    ms: {
      title: "Idea ucapan untuk tetamu",
      short: "Ucapan siap untuk perkahwinan, hari jadi, rumah terbuka, kesyukuran dan majlis korporat. Salin dengan satu tekan.",
      description: "Alat percuma: idea ucapan untuk tetamu mengikut jenis majlis, perkahwinan, hari jadi, rumah terbuka, kesyukuran dan korporat, dalam BM dan Inggeris. Salin dengan satu tekan.",
      lead: "Pilih jenis majlis dan salin ucapan yang anda suka. Ubah sedikit dengan nama dan kenangan anda sendiri.",
      sections: [
        { h: "Untuk tuan rumah", b: [
          ["p", "Kongsi halaman ini bersama pautan majlis anda. Tetamu yang segan menulis akan ada titik mula, dan dinding kenangan anda lebih cepat terisi."],
          ["go", "30 ucapan perkahwinan, mengikut kumpulan", "/panduan/ucapan-perkahwinan"]
        ] }
      ],
      cta: ctaEvent.ms
    },
    en: {
      title: "Wish ideas for guests",
      short: "Ready wishes for weddings, birthdays, open houses, thanksgivings and corporate events. Copy with one tap.",
      description: "Free tool: wish ideas for guests by kind of event, weddings, birthdays, open houses, thanksgivings and corporate events, in BM and English. Copy with one tap.",
      lead: "Pick the kind of event and copy a wish you like. Make it yours with a name and a memory of your own.",
      sections: [
        { h: "For hosts", b: [
          ["p", "Share this page with your event link. Guests who are shy about writing get a starting point, and your memory wall fills up sooner."],
          ["go", "30 wedding wishes, by group", "/panduan/ucapan-perkahwinan"]
        ] }
      ],
      cta: ctaEvent.en
    }
  },
  {
    slug: "kumpul-gambar-tetamu", pic: "/brand/guides/polaroids.webp",
    ms: {
      title: "Cara kumpul gambar tetamu selepas majlis, tanpa group WhatsApp 200 orang",
      short: "Satu kod QR, satu tempat: gambar, video dan ucapan tetamu terkumpul tanpa aplikasi.",
      description: "Cara mengumpul gambar dan video tetamu majlis kahwin di satu tempat: satu kod QR, tiada aplikasi, tiada group WhatsApp besar. Apa perlu dibuat sebelum, semasa dan selepas majlis.",
      lead: "Selepas majlis, gambar terbaik selalunya ada dalam telefon tetamu. Ini cara mengumpulnya di satu tempat, sebelum ia hilang dalam galeri masing-masing.",
      sections: [
        { h: "Masalah dengan group WhatsApp", b: [
          ["ul", ["Gambar dan video dimampatkan, jadi kualitinya jatuh.", "Kenangan tenggelam di antara mesej, pelekat dan soalan 'siapa ada gambar pelamin?'.", "Ramai tetamu tidak mahu dimasukkan ke dalam kumpulan dengan orang yang mereka tidak kenali."]]
        ] },
        { h: "Satu kod QR, satu tempat", b: [
          ["p", "Dengan Warkah Kenang, tetamu mengimbas kod QR dan terus menghantar gambar, video, ucapan atau nota suara dari pelayar telefon. Tiada aplikasi, tiada akaun dan tiada kata laluan. Semuanya masuk ke satu dinding kenangan untuk majlis anda."]
        ] },
        { h: "Sebelum majlis", b: [
          ["ol", ["Cipta majlis dan pilih warnanya.", "Reka dan cetak kad QR dari akaun anda, kemudian imbas sendiri dengan dua atau tiga telefon.", "Minta juruacara mengumumkannya sekali atau dua kali sepanjang majlis."]]
        ] },
        { h: "Semasa majlis", b: [
          ["p", "Letakkan kod QR di tempat tetamu berhenti dan menunggu: meja sambutan, meja makan dan sudut bergambar. Jika ada skrin, paparkan Skrin majlis supaya tetamu melihat kiriman awam yang diluluskan muncul semasa majlis berlangsung."],
          ["go", "Baca: Di mana letak kod QR di majlis", "/panduan/letak-kod-qr-majlis"]
        ] },
        { h: "Selepas majlis", b: [
          ["p", "Hantar semula pautan majlis bersama ucapan terima kasih. Ramai tetamu baru sempat memilih gambar mereka di rumah. Dinding kekal dibuka " + free + " hari selepas tarikh majlis untuk pakej Percuma, dan " + paid + " hari untuk Premium (RM" + price + ", sekali bayar). Muat turun kenangan anda sebelum akses tamat."]
        ] },
        { h: "Anda yang menentukan apa yang dipaparkan", b: [
          ["p", "Tetapan kelulusan menentukan bila kiriman baharu muncul untuk tetamu lain. Kiriman peribadi kekal untuk tuan rumah sahaja."]
        ] }
      ],
      cta: ctaEvent.ms
    },
    en: {
      title: "How to collect guests' photos after the event, without a 200-person WhatsApp group",
      short: "One QR code, one place: guests' photos, videos and wishes collected without an app.",
      description: "How to collect your wedding guests' photos and videos in one place: one QR code, no app, no huge WhatsApp group. What to do before, during and after the event.",
      lead: "After the event, the best photos are usually on your guests' phones. Here is how to gather them in one place, before they get lost in everyone's camera roll.",
      sections: [
        { h: "The trouble with WhatsApp groups", b: [
          ["ul", ["Photos and videos get compressed, so the quality drops.", "Memories get buried between messages, stickers and 'who has the photo at the dais?'.", "Many guests don't want to be added to a group of people they don't know."]]
        ] },
        { h: "One QR code, one place", b: [
          ["p", "With Warkah Kenang, guests scan a QR code and send photos, videos, wishes or voice notes straight from their phone's browser. No app, no account and no password. Everything goes to one memory wall for your event."]
        ] },
        { h: "Before the event", b: [
          ["ol", ["Create your event and choose its colours.", "Design and print your QR card from your account, then scan it yourself with two or three phones.", "Ask your emcee to mention it once or twice during the event."]]
        ] },
        { h: "During the event", b: [
          ["p", "Put the QR code where guests stop and wait: the welcome table, dining tables and the photo corner. If there is a screen, show the event screen so guests see approved public posts appear as the event goes on."],
          ["go", "Read: Where to put the QR code at your event", "/panduan/letak-kod-qr-majlis"]
        ] },
        { h: "After the event", b: [
          ["p", "Send the event link again with your thank-you. Many guests only get round to choosing their photos at home. The wall stays open " + free + " days after the event date on the Free plan, and " + paid + " days on Premium (RM" + price + ", one payment). Download your memories before access ends."]
        ] },
        { h: "You decide what is shown", b: [
          ["p", "The approval setting decides when new posts appear to other guests. Private posts stay with the host only."]
        ] }
      ],
      cta: ctaEvent.en
    }
  },
  {
    slug: "letak-kod-qr-majlis", pic: "/brand/guides/qr-stand.webp",
    ms: {
      title: "Di mana letak kod QR di majlis supaya lebih ramai tetamu imbas",
      short: "Empat tempat yang sesuai, saiz yang mudah diimbas dan cara mengajak tetamu mencuba.",
      description: "Di mana patut letak kod QR di majlis kahwin: meja tetamu, meja sambutan, sudut kenangan dan pintu masuk. Tips saiz, pencahayaan dan cara mengajak tetamu mengimbas.",
      lead: "Kod QR yang baik bukan sahaja cantik. Ia berada di tempat tetamu berhenti, cukup besar untuk diimbas dan disertai ajakan yang jelas.",
      sections: [
        { h: "Empat tempat yang sesuai", b: [
          ["p", "Pereka kad QR Warkah Kenang menyediakan saiz untuk setiap tempat ini:"],
          ["node", placements],
          ["tip", "Lebih daripada satu tempat lebih baik daripada satu kod besar. Tetamu mengimbas ketika mereka duduk dan menunggu, bukan ketika berjalan."]
        ] },
        { h: "Supaya mudah diimbas", b: [
          ["ul", ["Pilih saiz mengikut jarak: kad kecil untuk di atas meja, papan besar untuk dilihat dari jauh.", "Letak pada paras mata atau di atas meja, bukan di lantai atau di belakang bunga.", "Elakkan lapisan berkilat yang memantulkan lampu dewan.", "Pastikan ada cahaya yang cukup, terutama untuk majlis malam.", "Imbas sendiri dengan beberapa telefon sebelum majlis bermula."]]
        ] },
        { h: "Ajak dengan ayat yang jelas", b: [
          ["p", "Tulis apa yang tetamu dapat, bukan sekadar 'Imbas di sini'. Contoh:"],
          ["tpl", "Imbas dan kongsi gambar anda bersama kami. Tiada aplikasi diperlukan.", "Pada kad QR"],
          ["tpl", "Tuan-tuan dan puan-puan, kod QR di atas meja ialah buku tetamu digital pengantin. Imbas dan kongsikan gambar serta ucapan anda.", "Untuk juruacara"]
        ] },
        { h: "Biar tetamu melihat hasilnya", b: [
          ["p", "Apabila tetamu melihat gambar mereka muncul di Skrin majlis, lebih ramai yang ingin mencuba. Paparkan skrin ini di dewan jika ada projektor atau TV."]
        ] }
      ],
      cta: ctaEvent.ms
    },
    en: {
      title: "Where to put the QR code at your event so more guests scan it",
      short: "Four good spots, a size that scans easily and how to get guests to try it.",
      description: "Where to put the QR code at a wedding: guest tables, the welcome table, a memory corner and the entrance. Tips on size, lighting and getting guests to scan.",
      lead: "A good QR code is not just pretty. It sits where guests stop, is big enough to scan and comes with a clear invitation to try.",
      sections: [
        { h: "Four good spots", b: [
          ["p", "Warkah Kenang's QR card designer has a size for each of these:"],
          ["node", placements],
          ["tip", "Several spots work better than one big code. Guests scan while they sit and wait, not while they walk."]
        ] },
        { h: "So it scans easily", b: [
          ["ul", ["Choose the size by distance: small cards on tables, a big board to be seen from afar.", "Place it at eye level or on a table, not on the floor or behind flowers.", "Avoid glossy laminate that reflects the hall's lights.", "Make sure there is enough light, especially at night events.", "Scan it yourself with a few phones before the event starts."]]
        ] },
        { h: "Invite with clear words", b: [
          ["p", "Say what guests get, not just 'Scan here'. For example:"],
          ["tpl", "Scan to share your photos with us. No app needed.", "On the QR card"],
          ["tpl", "Ladies and gentlemen, the QR code on your table is the couple's digital guestbook. Scan it to share your photos and wishes.", "For the emcee"]
        ] },
        { h: "Let guests see the result", b: [
          ["p", "When guests see their photos appear on the event screen, more of them want to join in. Show it in the hall if you have a projector or TV."]
        ] }
      ],
      cta: ctaEvent.en
    }
  },
  {
    slug: "ucapan-perkahwinan", pic: "/brand/guides/guestbook.webp",
    ms: {
      title: "30 ucapan perkahwinan yang tetamu boleh tulis",
      short: "Doa, ucapan untuk kawan rapat, untuk keluarga dan yang ringkas. Salin dan tambah sentuhan anda.",
      description: "30 contoh ucapan perkahwinan dalam Bahasa Melayu: doa untuk pengantin, ucapan untuk kawan rapat, untuk keluarga dan ucapan ringkas. Salin dengan satu tekan.",
      lead: "Tidak tahu apa yang hendak ditulis di buku tetamu? Pilih satu, salin, dan tambah nama atau kenangan kecil supaya ia benar-benar daripada anda.",
      sections: WEDDING.ms.map(([title, list]) => ({ h: title, b: [["wishes", list]] })).concat([
        { h: "Jadikan ia milik anda", b: [
          ["ul", ["Sebut nama pengantin.", "Tambah satu kenangan: 'Masih ingat masa kita...'", "Untuk nota suara, cukup 20 hingga 30 saat."]],
          ["go", "Idea ucapan untuk majlis lain", "/panduan/idea-ucapan-tetamu"]
        ] }
      ]),
      cta: ctaEvent.ms
    },
    en: {
      title: "30 wedding wishes guests can write",
      short: "Prayers, wishes for close friends, for family and short ones. Copy and add your own touch.",
      description: "30 wedding wishes to copy: prayers for the couple, wishes for close friends, for family and short ones. Copy with one tap.",
      lead: "Not sure what to write in the guestbook? Pick one, copy it, and add a name or a small memory so it is truly from you.",
      sections: WEDDING.en.map(([title, list]) => ({ h: title, b: [["wishes", list]] })).concat([
        { h: "Make it yours", b: [
          ["ul", ["Use the couple's names.", "Add one memory: 'Remember when we...'", "For a voice note, 20 to 30 seconds is plenty."]],
          ["go", "Wish ideas for other events", "/panduan/idea-ucapan-tetamu"]
        ] }
      ]),
      cta: ctaEvent.en
    }
  }
];

export const HOME_GUIDES = GUIDES.map((g) => g.slug);
export const MASCOT = { still: "/brand/mascot/dovi-membaca.webp", moving: "/brand/mascot/dovi-membaca-anim.webp" };
