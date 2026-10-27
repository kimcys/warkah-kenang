# Public and marketing pages

What a visitor sees before signing up: the home page, pricing, privacy and terms. These are the only non-guest pages meant for search engines.

7 screens, 12 screenshots. Phone = 390 px wide, laptop = 1360 px wide. Test data: invented names, placeholder pictures (soft scenes) instead of real photos. [Back to the guide](README.md).

| # | Screen | Route | Shown to |
|---|---|---|---|
| 1 | [Home page](#home) | `/` | public |
| 2 | [Home page: FAQ item open](#home-faq-open) | `/#soalan` | public |
| 3 | [Pricing page](#pricing) | `/harga` | public |
| 4 | [Privacy notice](#privacy) | `/privasi` | public |
| 5 | [Terms of service](#terms) | `/terma` | public |
| 6 | [Home page: top bar and hero on a phone](#home-top) | `/` | public |
| 7 | [Home page in English](#home-en) | `/` | public |

## 1. Home page
<a id="home"></a>

- **Route:** `/`
- **Shown to:** public
- **What it shows:** Marketing home: hero, three steps, guest features, couple controls, pricing teaser, FAQ, final call to action, footer.

| Phone | Laptop |
|---|---|
| ![Home page, mobile](screens/public/home--mobile.jpg) | ![Home page, desktop](screens/public/home--desktop.jpg) |

## 2. Home page: FAQ item open
<a id="home-faq-open"></a>

- **Route:** `/#soalan`
- **Shown to:** public
- **What it shows:** An FAQ answer expanded (native details element).

| Phone | Laptop |
|---|---|
| ![Home page: FAQ item open, mobile](screens/public/home-faq-open--mobile.jpg) | ![Home page: FAQ item open, desktop](screens/public/home-faq-open--desktop.jpg) |

## 3. Pricing page
<a id="pricing"></a>

- **Route:** `/harga`
- **Shown to:** public
- **What it shows:** Three plan cards (Percuma, RM79 featured, RM149), comparison table, what every package includes, how to pay, FAQ.

| Phone | Laptop |
|---|---|
| ![Pricing page, mobile](screens/public/pricing--mobile.jpg) | ![Pricing page, desktop](screens/public/pricing--desktop.jpg) |

## 4. Privacy notice
<a id="privacy"></a>

- **Route:** `/privasi`
- **Shown to:** public
- **What it shows:** Long-form legal text in Bahasa Malaysia (English via the BM/EN switch). Numbered sections.

| Phone | Laptop |
|---|---|
| ![Privacy notice, mobile](screens/public/privacy--mobile.jpg) | ![Privacy notice, desktop](screens/public/privacy--desktop.jpg) |

## 5. Terms of service
<a id="terms"></a>

- **Route:** `/terma`
- **Shown to:** public
- **What it shows:** Terms of service, same layout as the privacy notice.

| Phone | Laptop |
|---|---|
| ![Terms of service, mobile](screens/public/terms--mobile.jpg) | ![Terms of service, desktop](screens/public/terms--desktop.jpg) |

## 6. Home page: top bar and hero on a phone
<a id="home-top"></a>

- **Route:** `/`
- **Shown to:** public
- **What it shows:** What a phone shows first: logo, only the Harga link and Log masuk, language switch.

![Home page: top bar and hero on a phone, mobile](screens/public/home-top--mobile.jpg)

## 7. Home page in English
<a id="home-en"></a>

- **Route:** `/`
- **Shown to:** public
- **State:** English
- **What it shows:** The BM | EN switch translates the whole page.

![Home page in English, mobile](screens/public/home-en--mobile.jpg)
