# Sign-in and first run

Email-code sign-in (no password), the first screen a new couple sees, validation, and the 'your event is ready' success page.

8 screens, 10 screenshots. Phone = 390 px wide, laptop = 1360 px wide. Test data: invented names, placeholder pictures (soft scenes) instead of real photos. [Back to the guide](README.md).

| # | Screen | Route | Shown to |
|---|---|---|---|
| 1 | [Couple sign-in: email step](#signin-email) | `/app` | couple |
| 2 | [Dashboard sign-in](#dashboard-signin) | `/<event>/admin` | couple |
| 3 | [Couple sign-in: code step](#signin-code) | `/app` | couple |
| 4 | [Wrong code](#signin-wrong-code) | `/app` | couple |
| 5 | [Asking for a code again too soon](#signin-resend-wait) | `/app` | couple |
| 6 | [First screen for a new couple: create your first event](#first-run-create) | `/app` | couple |
| 7 | [Create form with validation errors](#first-run-errors) | `/app` | couple |
| 8 | [Your event is ready](#event-ready) | `/app` | couple |

## 1. Couple sign-in: email step
<a id="signin-email"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** signed out
- **What it shows:** Dark maroon screen: wordmark, title, one email field, send-code button, terms and privacy line.

| Phone | Laptop |
|---|---|
| ![Couple sign-in: email step, mobile](screens/auth/signin-email--mobile.jpg) | ![Couple sign-in: email step, desktop](screens/auth/signin-email--desktop.jpg) |

## 2. Dashboard sign-in
<a id="dashboard-signin"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** signed out
- **What it shows:** The same sign-in, shown when a signed-out person opens an event dashboard.

| Phone | Laptop |
|---|---|
| ![Dashboard sign-in, mobile](screens/auth/dashboard-signin--mobile.jpg) | ![Dashboard sign-in, desktop](screens/auth/dashboard-signin--desktop.jpg) |

## 3. Couple sign-in: code step
<a id="signin-code"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** code sent
- **What it shows:** After the email is sent: a 6-digit code field, sign-in button, and a link to change email or ask for a new code.

![Couple sign-in: code step, mobile](screens/auth/signin-code--mobile.jpg)

## 4. Wrong code
<a id="signin-wrong-code"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** error
- **What it shows:** Error line under the buttons: code invalid or expired.

![Wrong code, mobile](screens/auth/signin-wrong-code--mobile.jpg)

## 5. Asking for a code again too soon
<a id="signin-resend-wait"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** error
- **What it shows:** A second request within a minute is refused with a gentle message.

![Asking for a code again too soon, mobile](screens/auth/signin-resend-wait--mobile.jpg)

## 6. First screen for a new couple: create your first event
<a id="first-run-create"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** new account, empty
- **What it shows:** No weddings yet, so /app opens straight on the create form: two names, full names, date, venue, first event name, custom link.

![First screen for a new couple: create your first event, mobile](screens/auth/first-run-create--mobile.jpg)

## 7. Create form with validation errors
<a id="first-run-errors"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** validation errors
- **What it shows:** Empty submit: each field shows its own message and a summary line sits above the button.

![Create form with validation errors, mobile](screens/auth/first-run-errors--mobile.jpg)

## 8. Your event is ready
<a id="event-ready"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** just created
- **What it shows:** Success: a QR code, the guest link with a copy button, the event code, the hashtag, plan summary, and buttons to open the dashboard, print the standee, view the guest page and upgrade.

![Your event is ready, mobile](screens/auth/event-ready--mobile.jpg)
