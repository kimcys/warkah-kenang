# Warkah staff (/app/admin)

Where Warkah staff find a wedding and activate a paid package after a manual payment.

3 screens, 5 screenshots. Phone = 390 px wide, laptop = 1360 px wide. Test data: invented names, placeholder pictures (soft scenes) instead of real photos. [Back to the guide](README.md).

| # | Screen | Route | Shown to |
|---|---|---|---|
| 1 | [Staff: weddings list](#admin-list) | `/app/admin` | staff |
| 2 | [Staff: search result](#admin-search) | `/app/admin` | staff |
| 3 | [Staff page when signed out](#admin-signed-out) | `/app/admin` | staff |

## 1. Staff: weddings list
<a id="admin-list"></a>

- **Route:** `/app/admin`
- **Shown to:** staff
- **State:** default list
- **What it shows:** Search box and the latest weddings; each card shows who, package, link and the packages it can be activated to.

| Phone | Laptop |
|---|---|
| ![Staff: weddings list, mobile](screens/staff/admin-list--mobile.jpg) | ![Staff: weddings list, desktop](screens/staff/admin-list--desktop.jpg) |

## 2. Staff: search result
<a id="admin-search"></a>

- **Route:** `/app/admin`
- **Shown to:** staff
- **State:** search result
- **What it shows:** Result for 'hakim': a free-package wedding with the activation form (amount received, note, activate button).

| Phone | Laptop |
|---|---|
| ![Staff: search result, mobile](screens/staff/admin-search--mobile.jpg) | ![Staff: search result, desktop](screens/staff/admin-search--desktop.jpg) |

## 3. Staff page when signed out
<a id="admin-signed-out"></a>

- **Route:** `/app/admin`
- **Shown to:** staff
- **State:** signed out
- **What it shows:** Falls back to the sign-in screen.

![Staff page when signed out, mobile](screens/staff/admin-signed-out--mobile.jpg)
