// Owner-confirmed public policy draft, BM/EN. Local review date; publish only after review.
import { PACKAGES } from '../../shared/packages.ts';
import { REMOVAL_DAYS } from '../../shared/access.ts';
import BUSINESS from '../../shared/business.json';
export const LEGAL_UPDATED='2026-12-25';
export const LEGAL_UPDATED_LABEL={ms:'25 Disember 2026',en:'25 December 2026'};
export {POLICY_ROUTES} from './policy-routes.js';
const company=`${BUSINESS.name} (${BUSINESS.registration} / ${BUSINESS.registrationAlternate})`;
const contact=BUSINESS.email;   // the phone number is not shown for now (owner, 22 Dec 2026)
const section=(id,ms,en,msText,enText,kind='p')=>({id,ms:{h:ms,[kind]:msText},en:{h:en,[kind]:enText}});
const doc=(ms,en,msIntro,enIntro,sections)=>Object.fromEntries(['ms','en'].map(lang=>[lang,{title:lang==='ms'?ms:en,intro:lang==='ms'?msIntro:enIntro,sections:sections.map(s=>({id:s.id,...s[lang]}))}]));
const identityMS=`Warkah Kenang ialah perkhidmatan digital yang dikendalikan oleh ${company}. Alamat perniagaan: ${BUSINESS.address}. Hubungi kami melalui ${contact}. Polisi ini meliputi Warkah Kenang di ${BUSINESS.origin}.`;
const identityEN=`Warkah Kenang is a digital service operated by ${company}. Business address: ${BUSINESS.address}. Contact us at ${contact}. This policy covers Warkah Kenang at ${BUSINESS.origin}.`;
const rightsMS='Tiada apa-apa dalam polisi ini mengehadkan hak pengguna atau tanggungjawab kami yang tidak boleh diketepikan di bawah undang-undang Malaysia.';
const rightsEN='Nothing in this policy limits consumer rights or our obligations that cannot be excluded under Malaysian law.';
const hoursMS='Isnin–Jumaat, 9 pagi–6 petang, waktu Malaysia (UTC+8), kecuali cuti umum. Balasan pertama biasanya dalam 1–2 hari bekerja; ini bukan janji semua masalah selesai dalam tempoh itu.';
const hoursEN='Monday–Friday, 9 am–6 pm, Malaysia time (UTC+8), excluding public holidays. The first reply is usually within 1–2 working days; this is not a promise that every issue will be resolved within that time.';
const eventHelpMS='Untuk bantuan semasa majlis, maklumkan tarikh dan waktu majlis lebih awal supaya bantuan boleh diatur. Bantuan bukan 24 jam dan balasan serta-merta tidak dijamin, termasuk pada hujung minggu atau di luar waktu biasa.';
const eventHelpEN='For support during an event, tell us the event date and time in advance so support can be arranged. Support is not 24-hour and an immediate reply is not guaranteed, including at weekends or outside normal hours.';

export const LEGAL={
 privacy:doc('Notis Privasi','Privacy Notice',
 'Notis ini menerangkan maklumat yang Warkah Kenang kumpul, cara kami menggunakannya dan pilihan anda. Notis disediakan dalam Bahasa Melayu dan English untuk pemilik majlis, tetamu dan orang yang menghubungi kami.',
 'This notice explains the information Warkah Kenang collects, how we use it and your choices. It is available in Bahasa Melayu and English for event owners, guests and people who contact us.',[
 section('kami','1. Siapa mengendalikan Warkah','1. Who operates Warkah',[identityMS],[identityEN]),
 section('kumpul','2. Maklumat yang kami kumpul dan sumbernya','2. Information we collect and its sources',[
 'Daripada pemilik akaun: e-mel untuk log masuk, nama, butiran majlis seperti tarikh, tempat, alamat pilihan, gambar muka depan, ucapan sambutan, tetapan dan soalan kuiz.',
 'Daripada tetamu: nama yang ditaip, gambar, jalur gambar, boomerang, video, nota suara, ucapan, pesanan tambahan, komen dan reaksi yang dipilih untuk dihantar. Kami juga menyimpan versi persetujuan yang ditunjukkan dan masa kiriman diterima.',
 'Daripada urusan bantuan dan bayaran melalui e-mel: maklumat hubungan yang anda berikan, butiran masalah, fail yang anda kongsi untuk semakan dan bukti bayaran. Rekod bayaran merangkumi jumlah, tarikh, rujukan dan catatan pengaktifan. Kami tidak meminta kata laluan atau akses akaun bank anda.',
 'Daripada penggunaan laman: ID browser rawak untuk reaksi, maklumat sesi log masuk, pilihan bahasa/teks/bunyi, serta maklumat teknikal yang diperlukan untuk keselamatan dan operasi. IP digunakan untuk mengehadkan penyalahgunaan; penyedia hosting juga boleh memproses log teknikal.'
 ],[
 'From account owners: an email for sign-in, names, event details such as dates, venue, optional address, cover photo, welcome greeting, settings and quiz questions.',
 'From guests: the typed name, photos, strips, boomerangs, video, voice notes, wishes, captions, comments and reactions they choose to send. We also store the consent wording version shown and the time a submission was received.',
 'From support and payments by email: contact information you provide, issue details, files shared for investigation and payment evidence. Payment records include the amount, date, reference and activation notes. We do not ask for your bank password or access to your bank account.',
 'From using the site: a random browser ID for reactions, sign-in session information, language/text/sound preferences and technical information needed for security and operation. IP addresses are used to limit abuse; hosting providers may also process technical logs.'
 ],'ul'),
 section('guna','3. Kenapa maklumat diperlukan','3. Why the information is needed',[
 'Untuk menyediakan akaun dan majlis, menerima serta memaparkan kiriman mengikut tetapan majlis, menyediakan muat turun, mengesahkan bayaran dan mengaktifkan pakej.',
 'Untuk menghantar kod log masuk dan mesej penting perkhidmatan, memberi bantuan, mengurus refund, menjaga keselamatan dan memenuhi keperluan perakaunan atau undang-undang.',
 'E-mel diperlukan untuk akaun pemilik; bayaran perlu disahkan untuk pakej berbayar. Nama tetamu dan pesanan tambahan adalah pilihan. Kamera dan mikrofon hanya diminta apabila fungsi rakaman dipilih. Jika maklumat atau kebenaran yang diperlukan tidak diberi, fungsi berkaitan mungkin tidak dapat digunakan.'
 ],[
 'To provide accounts and events, accept and display submissions according to event settings, provide downloads, verify payments and activate packages.',
 'To send sign-in codes and essential service messages, provide support, handle refunds, maintain security and meet accounting or legal requirements.',
 'An email is required for an owner account; payment verification is required for a paid package. Guest names and captions are optional. Camera and microphone access is requested only when the relevant recording feature is chosen. Without necessary information or permission, the related function may not be available.'
 ]),
 section('siapa','4. Siapa boleh melihat kiriman','4. Who can see submissions',[
 'Kiriman awam yang diluluskan boleh dilihat oleh orang yang mempunyai pautan atau kod majlis, sepanjang akses masih dibuka. Pautan boleh dikongsi; ia bukan jaminan bahawa hanya tetamu jemputan boleh masuk.',
 'Kiriman boleh terus dipaparkan atau menunggu semakan mengikut tetapan pemilik. Kiriman yang menunggu, ditolak, disembunyikan atau mempunyai status peribadi tidak dimasukkan dalam senarai awam. Browser penghantar mungkin menyimpan bukti kiriman dan status yang diketahui ketika itu.',
 'Pemilik boleh menyemak, menolak, menyembunyikan atau memadam kiriman melalui fungsi yang tersedia. Menyembunyikan atau menolak tidak sama dengan memadam fail.',
 'Founder dan staf hanya mengakses maklumat yang diperlukan untuk operasi, bantuan, keselamatan, pengaktifan pakej atau urusan yang dibenarkan undang-undang. Kami tidak menjual data peribadi anda.'
 ],[
 'Approved public submissions can be viewed by people with the event link or code while access remains open. Links can be shared; they do not guarantee admission is limited to invited guests.',
 'Submissions may appear immediately or await review according to owner settings. Pending, rejected, hidden or private submissions are excluded from public lists. The sender’s browser may retain a receipt and the status known at that time.',
 'The owner can review, reject, hide or delete submissions using the available controls. Hiding or rejecting is different from deleting the file.',
 'The founder and staff access only information needed for operation, support, security, package activation or legally permitted purposes. We do not sell your personal data.'
 ],'ul'),
 section('pihak','5. Penyedia perkhidmatan dan pautan luar','5. Service providers and external links',[
 'Cloudflare menyediakan hosting, pangkalan data dan simpanan fail. Resend menghantar e-mel log masuk serta mesej penting perkhidmatan. CHIP memproses bayaran dalam talian. Sesetengah fon dimuatkan daripada Google Fonts, yang boleh menerima IP semasa fon dimuatkan.',
 'Jika pemilik atau staf menghidupkan notifikasi, kami menyimpan alamat notifikasi peranti itu dan menghantar mesej melalui perkhidmatan notifikasi pelayar (Google, Apple, Mozilla atau Microsoft). Kandungan mesej disulitkan dan tidak mengandungi nama, ucapan atau gambar tetamu. Alamat itu dipadam apabila notifikasi dimatikan atau anda log keluar pada peranti tersebut.',
 'Penyedia e-mel kami digunakan apabila anda menghubungi kami. Jika anda menghubungi atau membuka Instagram, TikTok atau Threads, polisi platform itu juga terpakai. Ikon media sosial di laman kami ialah pautan biasa, bukan widget suapan.',
 'Penyedia mungkin memproses maklumat di luar Malaysia. Pemindahan dan perkongsian perlu dibuat dengan perlindungan yang diperlukan di bawah undang-undang yang terpakai. Kami juga boleh memberikan maklumat kepada pihak berkuasa jika diwajibkan undang-undang.'
 ],[
 'Cloudflare provides hosting, the database and file storage. Resend delivers sign-in emails and essential service messages. CHIP handles online payments. Some fonts load from Google Fonts, which may receive an IP address when they load.',
 'If an owner or staff member turns on notifications, we store that device’s notification address and send messages through the browser’s notification service (Google, Apple, Mozilla or Microsoft). Message content is encrypted and never contains a guest’s name, wishes or photos. The address is deleted when notifications are turned off or you sign out on that device.',
 'Our email provider is used when you contact us. If you contact or open Instagram, TikTok or Threads, those platforms’ policies also apply. Our social icons are ordinary links, not embedded feeds.',
 'Providers may process information outside Malaysia. Transfers and sharing must use the safeguards required by applicable law. We may also disclose information to authorities where legally required.'
 ]),
 section('kuki','6. Kuki, simpanan browser dan demo','6. Cookies, browser storage and demo',[
 'Kuki sesi __Host-session digunakan untuk log masuk pemilik dan mempunyai tempoh sehingga 30 hari. Simpanan browser digunakan untuk pilihan penggunaan, ID rawak, draf yang disokong dan cubaan hantar semula. Draf belum dihantar tidak semestinya kekal selepas halaman dimuat semula.',
 'Demo disimpan pada browser berkenaan sahaja, bukan dihantar sebagai majlis sebenar ke pelayan. Memadam simpanan browser boleh membuang kiriman demo dan salinan untuk cubaan hantar semula. Browser lain tidak berkongsi salinan tersebut.',
 'Buat masa ini kami tidak menggunakan e-mel promosi, kuki pengiklanan, Meta Pixel atau alat analitik pihak ketiga. Kod log masuk, peringatan dan balasan bantuan masih boleh dihantar.'
 ],[
 'The __Host-session cookie is used for owner sign-in and has a lifetime of up to 30 days. Browser storage keeps preferences, random IDs, supported drafts and retries. Unsubmitted drafts do not necessarily survive a page reload.',
 'The demo stays in that browser rather than being sent to the server as a real event. Clearing browser storage can remove demo submissions and retry copies. Other browsers do not share those copies.',
 'We currently do not use promotional email, advertising cookies, Meta Pixel or third-party analytics. Sign-in codes, reminders and support replies may still be sent.'
 ]),
 section('audit','Rekod keselamatan','Security records',[
 'Kami merekodkan masa, jenis tindakan, keputusan dan ID akaun atau rekod yang berkenaan untuk melindungi akaun dan menyiasat insiden. Pembersihan harian memadam log keselamatan aplikasi yang berusia lebih 365 hari. Anda boleh menyemak log masuk terkini dan menamatkan sesi melalui menu Keselamatan.'
 ],[
 'We record times, actions, outcomes and applicable account or record IDs to protect accounts and investigate incidents. Daily cleanup removes application security logs older than 365 days. You can review recent sign-ins and end sessions in the Security menu.'
 ]),
 section('simpan','7. Berapa lama maklumat disimpan','7. How long information is kept',[
 `Akses majlis berakhir ${PACKAGES.preview.accessDays} hari selepas tarikh majlis untuk Percuma dan ${PACKAGES.foto.accessDays} hari selepas tarikh majlis untuk Premium. Selepas itu dinding ditutup untuk tetamu, tetapi kenangan masih disimpan supaya pemilik boleh log masuk dan memuat turun semuanya. ${REMOVAL_DAYS} hari selepas tarikh majlis, fail serta teks kenangan, ulasan, reaksi, gambar muka depan, bingkai sendiri dan kuiz dipadam secara automatik oleh kerja harian, dan majlis itu ditanda sebagai telah dipadam. Dalam operasi biasa, kerja harian mungkin mengambil sehingga sehari; kegagalan pemadaman dicuba semula. Peringatan e-mel dihantar kepada pemilik kira-kira 7 hari sebelum tarikh pemadaman. Muat turun sebelum tarikh itu.`,
 `Tempoh ${REMOVAL_DAYS} hari ini sama bagi Percuma dan Premium, termasuk gambar muka depan dan aset bingkai; naik taraf tidak mengubahnya. Data berkaitan majlis yang dipadam melalui fungsi pemadaman majlis boleh mempunyai tempoh simpanan operasi sehingga 30 hari; ini bukan janji pemulihan fail yang sudah dipadam.`,
 'Sesi tamat dipadam melalui kerja pembersihan. Kod log masuk tamat dibersihkan selepas tempoh tambahan kira-kira sehari, log e-mel kod log masuk selepas 30 hari dan rekod had kekerapan IP selepas kira-kira 2 hari. Log penyedia luar tertakluk juga pada tetapan dan polisi mereka.',
 'Rekod bantuan melalui e-mel disimpan 12 bulan selepas kes ditutup, kecuali perlu lebih lama untuk pertikaian atau undang-undang. Rekod akaun, majlis dan bayaran tidak mengikut jadual pemadaman fail kenangan; ia disimpan selama diperlukan untuk operasi, perakaunan atau undang-undang. Permintaan pemadaman disemak secara manual.',
 'Salinan sandaran disimpan dalam storan peribadi Cloudflare kami. Salinan fail dibuang dalam masa 7 hari selepas fail asal dipadam. Salinan pangkalan data mingguan (termasuk rekod akaun, majlis dan teks kenangan) disimpan sehingga 12 minggu, dan pangkalan data juga boleh dipulihkan ke mana-mana titik dalam 30 hari terakhir. Sandaran hanya digunakan untuk memulihkan perkhidmatan selepas kesilapan atau kerosakan.'
 ],[
 `Event access ends ${PACKAGES.preview.accessDays} days after the event date for Free and ${PACKAGES.foto.accessDays} days after the event date for Premium. After that the wall is closed to guests, but the memories are kept so the owner can sign in and download everything. ${REMOVAL_DAYS} days after the event date, memory files and text, comments, reactions, the cover, custom frames and the quiz are deleted automatically by the daily cleanup, and the event is marked as removed. In normal operation the daily job may take up to a day; failed deletions are retried. An email reminder is sent to the owner about 7 days before the deletion date. Download before that date.`,
 `This ${REMOVAL_DAYS}-day period is the same for Free and Premium, covers and frame assets included; upgrading does not change it. Data related to an event deleted through the event-deletion function may have an operational retention period of up to 30 days; this is not a promise to recover files already deleted.`,
 'Expired sessions are removed by cleanup. Expired sign-in codes are cleaned up after approximately one additional day, sign-in email logs after 30 days and IP rate-limit records after approximately 2 days. External providers’ logs are also subject to their own settings and policies.',
 'Email support records are kept for 12 months after case closure unless needed longer for a dispute or the law. Account, event and payment records do not follow the memory-file deletion schedule; they are kept as needed for operation, accounting or legal requirements. Deletion requests are reviewed manually.',
 'Backup copies are kept in our private Cloudflare storage. File copies are erased within 7 days after the original file is deleted. Weekly database copies (including account records, event details and memory text) are kept for up to 12 weeks, and the database can also be restored to any point in the last 30 days. Backups are used only to restore the service after a mistake or failure.'
 ],'ul'),
 section('hak','8. Permintaan dan pilihan anda','8. Your requests and choices',[
 `Anda boleh menghubungi ${BUSINESS.email} untuk meminta akses, pembetulan, salinan yang boleh digunakan semula apabila berkenaan, pemadaman atau menarik balik persetujuan. Nyatakan pautan majlis dan maklumat yang diperlukan untuk mencari rekod. Kami mungkin meminta maklumat minimum untuk mengesahkan identiti; jangan hantar IC atau maklumat bank penuh tanpa diminta.`,
 'Founder mengurus permintaan privasi dan kejadian keselamatan. Permintaan diproses mengikut hak, syarat dan tempoh undang-undang yang terpakai. Pemadaman bukan hak tanpa had: rekod tertentu mungkin perlu disimpan untuk kewajipan undang-undang atau pertikaian. Menarik balik persetujuan mungkin mengehadkan perkhidmatan yang boleh diberikan. Jika tidak puas hati, anda boleh menghubungi Jabatan Perlindungan Data Peribadi Malaysia.'
 ],[
 `Contact ${BUSINESS.email} to request access, correction, a reusable copy where applicable, deletion or withdrawal of consent. Give the event link and information needed to locate the record. We may request minimal information to verify identity; do not send an identity card or full banking details unless requested.`,
 'The founder handles privacy requests and security incidents. Requests are processed according to applicable legal rights, conditions and time limits. Deletion is not unlimited: some records may need to be kept for legal duties or disputes. Withdrawing consent may limit the service we can provide. If dissatisfied, you may contact Malaysia’s Personal Data Protection Department.'
 ]),
 section('pemasaran','9. Penggunaan kandungan untuk pemasaran','9. Using content for marketing',[
 'Menghantar kenangan ke majlis tidak memberi Warkah kebenaran automatik untuk menggunakannya dalam iklan, website atau media sosial. Kebenaran pemasaran diminta secara berasingan dan direkodkan bersama kandungan serta saluran yang dibenarkan.',
 'Anda boleh meminta penggunaan pemasaran dihentikan. Kami akan menghentikan penggunaan baharu dan menurunkan kandungan daripada saluran yang kami kawal apabila munasabah. Kami mungkin tidak boleh menarik balik bahan cetak atau salinan yang telah dikongsi oleh orang lain.'
 ],[
 'Sending a memory to an event does not automatically permit Warkah to use it in advertising, on the website or on social media. Marketing permission is requested separately and recorded with the approved content and channels.',
 'You can ask us to stop marketing use. We will stop new use and remove content from channels we control where reasonable. We may not be able to recall printed materials or copies others have shared.'
 ]),
 section('kanak','10. Gambar orang lain dan kanak-kanak','10. Images of other people and children',[
 'Hantar hanya kandungan yang anda berhak kongsi. Pemilik majlis dan penghantar perlu mendapatkan kebenaran yang sesuai, termasuk daripada ibu bapa atau penjaga bagi kanak-kanak. Penjaga atau individu dalam gambar boleh menghubungi kami untuk meminta semakan atau penurunan kandungan.'
 ],[
 'Send only content you have the right to share. Event owners and senders should obtain appropriate permission, including from parents or guardians for children. A guardian or person shown can contact us to request review or removal.'
 ]),
 section('selamat','11. Keselamatan','11. Security',[
 'Kami menggunakan HTTPS, kawalan akses dan langkah keselamatan yang munasabah. Tiada sistem yang bebas risiko sepenuhnya. Kejadian keselamatan disiasat dan pemberitahuan dibuat apabila diperlukan oleh undang-undang. Notis ini bukan sijil atau jaminan keselamatan.'
 ],[
 'We use HTTPS, access controls and reasonable security measures. No system is entirely risk-free. Security incidents are investigated and notifications made where legally required. This notice is not a certification or security guarantee.'
 ]),
 section('ubah','12. Kemas kini dan hubungan','12. Updates and contact',[
 `Tarikh versi notis ditunjukkan di atas. Perubahan penting akan dimaklumkan melalui saluran yang sesuai apabila perlu. Untuk pertanyaan, hubungi ${contact}. Jika versi bahasa berbeza, versi Bahasa Melayu diguna pakai, tertakluk pada undang-undang.`
 ],[
 `The notice version date is shown above. Important changes will be communicated through an appropriate channel where needed. For questions contact ${contact}. If language versions differ, Bahasa Melayu prevails, subject to applicable law.`
 ])]),
 terms:doc('Terma & Syarat','Terms & Conditions',
 `Terma ini menerangkan perkhidmatan Warkah Kenang, bayaran dan tanggungjawab pemilik serta tetamu. Baca bersama Notis Privasi dan Polisi Bayaran Balik. Pertanyaan boleh dihantar ke ${BUSINESS.email}.`,
 `These terms explain Warkah Kenang’s service, payments and owner/guest responsibilities. Read them with the Privacy Notice and Refund Policy. Send questions to ${BUSINESS.email}.`,[
 section('pengendali','1. Pengendali dan skop','1. Operator and scope',[identityMS+' Buat masa ini perkhidmatan adalah digital sahaja. Cetakan fizikal, pemasangan skrin dan petugas di lokasi tidak termasuk melainkan dipersetujui secara berasingan.'],[identityEN+' The service is currently digital only. Physical printing, screen installation and on-site staff are not included unless separately agreed.']),
 section('akaun','2. Akaun dan pembelian','2. Accounts and purchases',[
 'Pembeli atau pemilik akaun mestilah berumur sekurang-kurangnya 18 tahun. Berikan maklumat yang betul dan lindungi e-mel serta kod log masuk anda. Akaun tidak boleh dipindah milik tanpa persetujuan kami.',
 'Syarat umur pembeli tidak bermakna semua tetamu mesti mempunyai akaun. Penghantaran tetamu dan kandungan melibatkan kanak-kanak tertakluk pada kebenaran yang sesuai seperti diterangkan dalam Notis Privasi.'
 ],[
 'The buyer or account owner must be at least 18. Provide accurate information and protect your email and sign-in codes. Accounts cannot be transferred without our agreement.',
 'The buyer age requirement does not mean every guest needs an account. Guest submissions and content involving children require appropriate permission as explained in the Privacy Notice.'
 ]),
 section('harga','3. Pakej dan harga','3. Plans and pricing',[
 `Percuma: RM0, satu majlis, semua ciri yang disokong, ${PACKAGES.preview.memoryCap} kenangan keseluruhan dan akses sehingga ${PACKAGES.preview.accessDays} hari selepas tarikh majlis. Semua jenis kenangan serta kiriman ujian berkongsi had ini.`,
 `Warkah Premium: RM${PACKAGES.foto.priceSen/100} sekali bayar pada harga pembukaan, dengan harga biasa RM${PACKAGES.foto.compareAtPriceSen/100}. Termasuk satu majlis, semua ciri yang disokong, tiada had kiriman pakej dan akses sehingga ${PACKAGES.foto.accessDays} hari selepas tarikh majlis. Had saiz fail, tempoh rakaman dan penggunaan yang dibenarkan masih terpakai.`,
 'Harga yang perlu dibayar ditunjukkan sebelum bayaran. Tiada langganan berulang bagi pembelian Premium ini. Tiada tarikh tamat harga pembukaan diumumkan buat masa ini. Perubahan harga pembelian baharu tidak mengubah jumlah pembelian yang sudah dibayar.'
 ],[
 `Free: RM0, one event, all supported features, ${PACKAGES.preview.memoryCap} total memories and access until ${PACKAGES.preview.accessDays} days after the event date. All memory types and test submissions share this allowance.`,
 `Warkah Premium: RM${PACKAGES.foto.priceSen/100} paid once at the opening price, with a regular price of RM${PACKAGES.foto.compareAtPriceSen/100}. Includes one event, all supported features, no package submission cap and access until ${PACKAGES.foto.accessDays} days after the event date. File-size, recording-duration and permitted-use restrictions still apply.`,
 'The amount payable is shown before payment. This Premium purchase has no recurring subscription. No end date for the opening price is currently announced. New-purchase price changes do not change an amount already paid.'
 ],'ul'),
 section('bayaran','4. Bayaran dan pengaktifan','4. Payment and activation',[
 `Bayaran dibuat dalam talian melalui CHIP (FPX, kad, DuitNow QR atau e-dompet). Butiran kad atau perbankan anda dimasukkan di halaman CHIP, bukan di Warkah Kenang. Penerima bayaran ialah ${BUSINESS.name}.`,
 'Pakej aktif sebaik sahaja CHIP mengesahkan bayaran. Jika status belum berubah selepas beberapa minit, buka semula halaman pakej dalam akaun anda atau hubungi kami dengan rujukan transaksi CHIP.',
 'Status pakej atau pembayaran mesti disahkan dalam akaun anda, bukan berdasarkan tangkap layar halaman berjaya sahaja. Bayar lebih awal daripada hari majlis supaya ada masa untuk menyemak jika berlaku masalah.'
 ],[
 `Payment is made online through CHIP (FPX, card, DuitNow QR or e-wallet). Your card or banking details are entered on CHIP’s page, not on Warkah Kenang. The payment recipient is ${BUSINESS.name}.`,
 'The package activates as soon as CHIP confirms the payment. If the status has not changed after a few minutes, reopen the package page in your account or contact us with the CHIP transaction reference.',
 'Package or payment status must be verified in your account rather than relying only on a screenshot of a success page. Pay before the event day so there is time to check if something goes wrong.'
 ]),
 section('tarikh','5. Tarikh majlis dan pindahan pakej','5. Event dates and package transfers',[
 'Jika tersalah tarikh atau majlis ditangguhkan, hubungi kami untuk bantuan menukar tarikh. Permintaan disemak mengikut penggunaan, status majlis dan fail yang masih disimpan. Jangan anggap perubahan telah diluluskan sebelum kami mengesahkannya.',
 'Perubahan tarikh atau naik taraf tidak menjamin fail yang sudah dipadam boleh dikembalikan dan tidak membuka semula kiriman yang ditutup secara manual. Pakej tidak dipindahkan secara automatik kepada pasangan atau majlis lain. Lanjutan akses atau simpanan tambahan bukan tawaran standard buat masa ini.'
 ],[
 'If the date is wrong or the event is postponed, contact us for help changing it. Requests are reviewed against usage, event status and files still retained. Do not treat a change as approved until we confirm it.',
 'Changing a date or upgrading does not guarantee recovery of deleted files and does not reopen manually closed submissions. A package is not automatically transferable to another couple or event. Extended access or additional storage is not a standard offer at present.'
 ]),
 section('kandungan','6. Kandungan dan tanggungjawab','6. Content and responsibilities',[
 'Anda kekal memiliki kandungan anda. Anda memberi Warkah kebenaran yang diperlukan untuk menerima, menyimpan, memproses, memaparkan mengikut tetapan majlis dan menyediakan muat turun bagi menjalankan perkhidmatan. Penggunaan pemasaran memerlukan kebenaran berasingan.',
 'Pemilik majlis perlu memaklumkan tetamu tentang cara kiriman digunakan dan menyemak kandungan melalui fungsi yang tersedia. Hantar hanya kandungan yang anda berhak kongsi, dengan kebenaran yang sesuai bagi orang lain dan kanak-kanak.',
 'Jangan hantar kandungan yang menyalahi undang-undang, mengancam, lucah atau melanggar hak orang lain. Jangan cuba mengakses data tanpa kebenaran, menyalahgunakan pautan/kod atau mengganggu sistem. Kandungan atau akses boleh dihadkan mengikut pelanggaran dan keadaan sebenar.'
 ],[
 'You keep ownership of your content. You grant Warkah the permission needed to receive, store, process, display according to event settings and provide downloads to operate the service. Marketing use requires separate permission.',
 'Event owners should tell guests how submissions are used and review content using the available functions. Submit only content you may share, with appropriate permission for other people and children.',
 'Do not send unlawful, threatening, obscene or rights-infringing content. Do not access data without permission, misuse links/codes or disrupt the system. Content or access may be restricted according to the breach and actual circumstances.'
 ],'ul'),
 section('tempoh','7. Akses, muat turun dan pemadaman','7. Access, downloads and deletion',[
 `Akses dikira daripada tarikh majlis, bukan tarikh bayaran: ${PACKAGES.preview.accessDays} hari selepas majlis untuk Percuma dan ${PACKAGES.foto.accessDays} hari selepas majlis untuk Premium. Selepas akses tamat, dinding ditutup untuk tetamu dan kiriman baharu tidak diterima, tetapi pemilik masih boleh memuat turun kenangan sehingga ${REMOVAL_DAYS} hari selepas tarikh majlis.`,
 `Semua kenangan dan fail majlis dipadam secara automatik ${REMOVAL_DAYS} hari selepas tarikh majlis bagi setiap pakej, seperti diterangkan dalam Notis Privasi; naik taraf tidak melanjutkan tarikh ini. Fail yang sudah dipadam tidak boleh dijanjikan untuk dipulihkan. Peringatan dihantar sedaya upaya tetapi penerimaannya tidak dijamin dan tidak mengubah tarikh tamat akses atau tarikh pemadaman.`,
 'QR ialah pautan ke majlis, bukan salinan gambar atau jaminan akses kekal. Hiasan film pada paparan video atau boomerang tidak bermakna fail video yang dimuat turun turut mempunyai hiasan yang sama.'
 ],[
 `Access is counted from the event date, not the payment date: ${PACKAGES.preview.accessDays} days after the event for Free and ${PACKAGES.foto.accessDays} days after the event for Premium. After access ends the wall is closed to guests and no new submissions are accepted, but the owner can still download the memories until ${REMOVAL_DAYS} days after the event date.`,
 `All memories and event files are deleted automatically ${REMOVAL_DAYS} days after the event date for every package, as described in the Privacy Notice; upgrading does not extend this date. Recovery of deleted files cannot be promised. Reminders are sent on a best-effort basis; delivery is not guaranteed and does not change the access end date or the deletion date.`,
 'A QR code links to the event; it is not a copy of the photos or a guarantee of permanent access. Film decoration displayed around a video or boomerang does not mean downloaded video files have the same decoration.'
 ]),
 section('bantuan','8. Bantuan dan gangguan','8. Support and interruptions',[hoursMS,eventHelpMS,'Bantuan meliputi penggunaan perkhidmatan digital yang disediakan. Sambungan internet, telefon, browser dan peralatan lokasi boleh mempengaruhi penggunaan. Kami menyiasat masalah yang dilaporkan; tiada janji bahawa perkhidmatan bebas gangguan sepenuhnya.'],[hoursEN,eventHelpEN,'Support covers use of the supplied digital service. Internet connections, phones, browsers and venue equipment can affect use. We investigate reported issues; there is no promise that the service will be entirely interruption-free.']),
 section('refund','9. Bayaran balik','9. Refunds',[
 'Semua bayaran adalah muktamad dan tidak dikembalikan, kecuali bayaran berganda atau lebihan, dan kegagalan di pihak Warkah. Baca Polisi Bayaran Balik untuk pengecualian, proses dan tempoh.',rightsMS
 ],[
 'All payments are final and non-refundable, except duplicate or excess payments and Warkah-side failures. Read the Refund Policy for the exceptions, process and timeframes.',rightsEN
 ]),
 section('undang','10. Hak pengguna dan undang-undang','10. Consumer rights and law',[
 'Terma ini tertakluk pada undang-undang Malaysia. Tiada ayat yang mengecualikan hak atau tanggungjawab yang tidak boleh diketepikan oleh undang-undang. Saluran aduan, mahkamah atau tribunal yang berkenaan kekal tersedia mengikut undang-undang.'
 ],[
 'These terms are subject to Malaysian law. No provision excludes rights or duties that cannot legally be excluded. Applicable complaint channels, courts or tribunals remain available according to law.'
 ]),
 section('ubah','11. Perubahan dan hubungan','11. Changes and contact',[
 `Tarikh versi ditunjukkan di atas. Perubahan penting yang menjejaskan pelanggan sedia ada dimaklumkan melalui saluran yang sesuai apabila perlu. Perubahan tidak memadam hak yang sudah wujud. Hubungi ${contact}. Jika versi bahasa berbeza, versi Bahasa Melayu diguna pakai, tertakluk pada undang-undang.`
 ],[
 `The version date is shown above. Important changes affecting existing customers are communicated through an appropriate channel where needed. Changes do not remove rights already accrued. Contact ${contact}. If language versions differ, Bahasa Melayu prevails, subject to applicable law.`
 ])]),
 refund:doc('Polisi Bayaran Balik','Refund Policy',
 `Polisi ini terpakai kepada semua bayaran Warkah Kenang yang diterima oleh ${BUSINESS.name}. Sila baca dengan teliti sebelum membuat bayaran. Ia dibaca bersama Terma & Syarat.`,
 `This policy applies to all Warkah Kenang payments received by ${BUSINESS.name}. Please read it carefully before paying. Read it with the Terms & Conditions.`,[
 section('tiada','1. Tiada bayaran balik','1. No refunds',[
 'Semua bayaran adalah muktamad dan tidak dikembalikan. Cuba demo percuma dan semak pakej anda sebelum membayar.',
 'Tiada bayaran balik bagi perubahan fikiran, majlis yang dibatalkan atau ditangguhkan, pakej yang tidak digunakan walaupun majlis belum digunakan, kesilapan di pihak pelanggan, masalah internet, telefon atau peralatan di lokasi, atau terlupa memuat turun sebelum akses tamat.',
 'Jika tersalah tarikh atau majlis ditangguhkan, hubungi kami untuk bantuan menukar tarikh. Ini bergantung pada penggunaan dan status majlis, dan tidak menjamin pemulihan fail yang sudah dipadam.'
 ],[
 'All payments are final and non-refundable. Try the free demo and check your package before paying.',
 'There are no refunds for a change of mind, a cancelled or postponed event, a package that goes unused even if the event has not yet been used, customer-side mistakes, venue internet, phone or equipment problems, or forgetting to download before access ends.',
 'If the date is wrong or the event is postponed, contact us for help changing the date. This depends on usage and event status, and does not guarantee recovery of deleted files.'
 ]),
 section('pengecualian','2. Pengecualian','2. Exceptions',[
 'Bayaran berganda atau lebihan dipulangkan sepenuhnya selepas transaksi disahkan, tanpa caj pentadbiran.',
 'Jika pakej tidak diaktifkan dalam tempoh yang dijanjikan selepas bayaran disahkan, atau manfaat utama langsung tidak dapat diberikan kerana kegagalan Warkah, kami akan membetulkannya atau memulangkan bayaran, termasuk bayaran balik penuh apabila sesuai.',
 rightsMS.replace('Tiada apa-apa dalam polisi ini mengehadkan hak pengguna','Polisi tiada bayaran balik ini tidak mengehadkan hak pengguna')
 ],[
 'Duplicate or excess payments are returned in full once the transactions are verified, with no administrative fee.',
 'If a package is not activated within the promised time after payment is confirmed, or the main benefit could not be supplied at all because of Warkah’s failure, we will fix it or refund the payment, including a full refund where appropriate.',
 rightsEN.replace('Nothing in this policy limits consumer rights','This no-refund policy does not limit consumer rights')
 ],'ul'),
 section('mohon','3. Cara memohon','3. How to request',[
 `Hubungi ${contact} dalam 14 hari selepas bayaran, atau secepat mungkin jika masalah hanya diketahui semasa majlis. Berikan e-mel akaun, pautan atau ID majlis, tarikh dan jumlah bayaran, rujukan transaksi serta penerangan masalah. Jangan hantar kata laluan bank atau penyata penuh.`
 ],[
 `Contact ${contact} within 14 days of payment, or as soon as possible if the issue only becomes known during the event. Give the account email, event link or ID, payment date and amount, transaction reference and a description of the issue. Never send bank passwords or full statements.`
 ]),
 section('proses','4. Pemprosesan','4. Processing',[
 'Kami menyasarkan keputusan dalam 3–5 hari bekerja selepas maklumat lengkap diterima. Bayaran balik yang diluluskan diproses dalam 7–14 hari bekerja kepada kaedah bayaran asal apabila boleh. Masa wang diterima bergantung pada bank atau penyedia bayaran.'
 ],[
 'We aim to decide within 3–5 working days after receiving complete information. Approved refunds are processed within 7–14 working days to the original payment method where possible. When the money arrives depends on the bank or payment provider.'
 ]),
 section('ubah','5. Perubahan polisi','5. Changes to this policy',[
 'Kami boleh mengemas kini polisi ini dari semasa ke semasa; tarikh terkini ditunjukkan di atas. Perubahan tidak menjejaskan bayaran yang dibuat sebelum tarikh itu.'
 ],[
 'We may update this policy from time to time; the latest date is shown above. Changes do not affect payments made before that date.'
 ]),
 section('hubungi','6. Hubungi kami','6. Contact us',[
 `Untuk sebarang pertanyaan atau jika anda tidak bersetuju dengan keputusan kami, hubungi ${contact}. Saluran aduan atau tribunal yang berkenaan di bawah undang-undang Malaysia tidak diketepikan.`
 ],[
 `For any question, or if you disagree with our decision, contact ${contact}. Applicable complaint channels or tribunals under Malaysian law are not excluded.`
 ])]),
 contact:doc('Hubungi Kami','Contact Us',
 `Ada soalan tentang majlis, bayaran atau maklumat peribadi? Hubungi kami melalui e-mel ${BUSINESS.email}. Kami tidak menerima panggilan telefon sebagai saluran bantuan biasa.`,
 `Have a question about your event, payment or personal information? Contact us by email at ${BUSINESS.email}. Phone calls are not a regular support channel.`,[
 section('perniagaan','1. Maklumat perniagaan','1. Business details',[
 `Warkah ialah jenama yang dikendalikan oleh ${company}.`,BUSINESS.address,`${BUSINESS.origin} · ${BUSINESS.email}`
 ],[
 `Warkah is a brand operated by ${company}.`,BUSINESS.address,`${BUSINESS.origin} · ${BUSINESS.email}`
 ]),
 section('waktu','2. Waktu bantuan','2. Support hours',[hoursMS,eventHelpMS],[hoursEN,eventHelpEN]),
 section('permintaan','3. Maklumat untuk membantu kami','3. Information that helps us',[
 'Untuk masalah majlis, sertakan pautan majlis dan penerangan ringkas. Untuk bayaran, sertakan rujukan transaksi. Untuk privasi, nyatakan maklumat atau kandungan yang ingin disemak. Founder mengurus aduan, permintaan privasi dan bayaran balik.',
 'Jangan hantar kata laluan, kod log masuk, nombor IC atau maklumat bank penuh melalui mesej awam. Gunakan e-mel untuk urusan yang mengandungi maklumat peribadi.'
 ],[
 'For an event issue, include the event link and a short description. For payments, include the transaction reference. For privacy, identify the information or content to review. The founder manages complaints, privacy requests and refunds.',
 'Do not send passwords, sign-in codes, identity card numbers or full banking details in public messages. Use email for matters containing personal information.'
 ]),
 section('sosial','4. Media sosial rasmi','4. Official social media',[
 'Instagram: @warkah.my · Threads: @warkah.my · TikTok: @warkah.my. Pautan rasmi disediakan di halaman ini dan footer. Media sosial bukan saluran utama untuk masalah akaun, bayaran atau permintaan data peribadi.'
 ],[
 'Instagram: @warkah.my · Threads: @warkah.my · TikTok: @warkah.my. Official links are provided on this page and in the footer. Social media is not the primary channel for account issues, payments or personal-data requests.'
 ])])
};
