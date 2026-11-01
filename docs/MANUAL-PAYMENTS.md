# Manual payments (while online payment is off)

Online payment is not set up yet (a business bank account and a payment provider are still pending). Until then a couple who wants a paid package **WhatsApps
you, pays you directly, and you activate the package**. Everything online (CHIP adapter, checkout, webhook) stays in the code and switches on by itself
once a provider's credentials are set: see "Switching to online payment" below.

## What a couple sees

On the upgrade screen (`/app/upgrade/<wedding id>`), the packages and prices are shown as usual. Where online payment would be, there is a note ("Pembayaran dalam
talian belum dibuka...") and a button **Naik taraf melalui WhatsApp** for each package. It opens WhatsApp to **017-265 5375** with a message already written:

```
Salam, saya mahu naik taraf pakej ke Warkah Satu Majlis (RM79) untuk majlis Hakim & Sarah.
Pautan majlis: https://<host>/hakim-sarah-majlis
ID: 15519ed8-c786-4608-926b-20bdaba17154
```

The message carries the package, the price (the difference, if they already have a paid package), the couple's names, their event link and the wedding id, so you can find them.

## What you do

1. Agree the amount with the couple and receive their payment (bank transfer, QR, whatever you use). **Check it has arrived before the next step.**
2. Sign in to the app with your admin email and open **Admin** (top right of your first screen, or `/app/admin`).
3. Search by the couple's email, their event link or the wedding id (or leave the box empty for the newest). Their current package is shown.
4. For the package they paid for, check **Jumlah diterima (RM)** (it is filled with the right price: RM79, RM149, or RM70 for an upgrade from the mid package), optionally add a
   note (the bank reference is a good one), and press **Aktifkan**. Confirm.
5. Tell the couple it is done. They see the new package straight away.

Each activation records a **paid order** with who did it, the amount you received, and your note, so there is a trail. It also moves the expiry of every memory already
on their wall to the new package's window (a free wall that would have closed after 3 days now lasts 14), and it cancels any online checkout they had started.

It can only move a wedding **up**. Pressing the button twice, or a second admin doing the same, records one payment and refuses the rest. There is no undo in the app; see "Mistakes".

## Making yourself the admin (once)

Admin is a role on your account, and the app can never grant it: only this command can.

```bash
cd api
npm run make-admin -- you@example.com --remote     # the real (staging) database; leave out --remote for a local one
```

It works even if you have never signed in. Then sign in with that email in the app (an emailed code, so this needs the email provider set up first: see `docs/EMAIL.md`) and open `/app/admin`.
`npm run make-admin -- you@example.com --remote --revoke` takes the role away.

## The WhatsApp number

It is `CONTACT_WHATSAPP` in `api/wrangler.toml` (digits with country code, `60172655375`), served to the app by the API. It is public: anyone who opens the upgrade screen sees it. To change it, edit that line and deploy.
If it is missing or malformed the screen says "Hubungi Warkah untuk naik taraf" without a link.

## Mistakes

- **Wrong package, or activated before the money arrived.** The app deliberately cannot move a wedding **down**, so there is no undo button. Tell me which couple and which package, and I will correct it
  in the database and mark the order as reversed, so the record stays honest. If this ever happens more than rarely, I can add an "undo" to the Admin screen.
- **A different amount than the price.** Type what you actually received in the amount box before pressing Aktifkan; the order records it.
- **Activated for the wrong couple.** Same as above: tell me, and I will move it. Search by email or event link and read the names on the card before you confirm.

## Switching to online payment later

When CHIP (or another provider) is ready, set its secrets on the Worker (`docs/CHIP.md`). The API then reports online payment as available and the upgrade screen shows the normal checkout instead
of the WhatsApp button, with no code change. The Admin screen keeps working, for cash or bank-transfer customers.

## Not covered

- **Receipts.** The app sends none for manual payments. Send your own if the couple asks.
- **Refunds.** Manual, as above.
- **Reminders to pay, or a list of who has asked.** Couples message you; there is no inbox in the app.
