<p align="center"><a href="https://syedtamzidakib.github.io/pharmeasy-showcase/"><img src=".github/readme/cover.png" alt="PharmEasy: an online pharmacy, from the shelf to the front door" width="100%"></a></p>

<p align="center">
<a href="https://syedtamzidakib.github.io/pharmeasy-showcase/"><img src="https://img.shields.io/badge/Open%20the%20live%20demo-15803d?style=flat-square" alt="Open the live demo"></a>
<img src="https://img.shields.io/badge/PHP-30363d?style=flat-square&logo=php&logoColor=white" alt="PHP">
<img src="https://img.shields.io/badge/MySQL-30363d?style=flat-square&logo=mysql&logoColor=white" alt="MySQL">
<img src="https://img.shields.io/badge/Bootstrap%205-30363d?style=flat-square&logo=bootstrap&logoColor=white" alt="Bootstrap 5">
<img src="https://img.shields.io/badge/JavaScript-30363d?style=flat-square&logo=javascript&logoColor=white" alt="JavaScript">
</p>

# PharmEasy

An online pharmacy website built with PHP and MySQL, made as a learning project by Akib and Armaan (Mayer_Dowa_Coders.ltd).

**Live demo:** <https://syedtamzidakib.github.io/pharmeasy-showcase/><br>
**Admin demo:** <https://syedtamzidakib.github.io/pharmeasy-showcase/admin.html>

The demo runs only in your browser. Press "Use the demo account" on the log in page to look around as a customer, or sign up with made-up details. Its orders are pretend, and nothing is sent anywhere.

| Shop | Dark mode |
|---|---|
| ![PharmEasy homepage with a green capsule track, category buttons and drawn medicine packs](screenshots/home.png) | ![Homepage in dark mode](screenshots/home-dark.png) |
| **On a phone** | **Admin page** |
| ![A category, My orders and the cart on a phone](screenshots/phone.png) | ![Admin page with revenue, best sellers and sales by category](screenshots/admin.png) |

<details>
<summary>See a medicine page</summary>

![Page for Seclo 20 mg with its price, pack, expiry date and similar medicines](screenshots/medicine.png)

</details>

## Features

- 144 medicines sold in Bangladesh, in 13 categories
- Search by brand, generic name or company, and sort by name or price
- A page for every medicine, with other brands of the same generic
- A "Cheaper option" when another brand of the same medicine costs less per tablet or ml
- Sign up, log in, shopping cart, and checkout with cash on delivery
- "My orders" page to follow an order or cancel it before it ships
- A separate admin page for stock, orders and monthly revenue
- Admin reports: best sellers, sales by category and medicines expiring soon
- Labels for prescription medicines, low stock and expired medicines
- Light and dark mode, and a phone layout

## Built with

- PHP and MySQL
- HTML, CSS and JavaScript
- Bootstrap 5 and Chart.js on the admin page of the PHP site

## About the medicines

Names, generics and companies were looked up on [MedEx](https://medex.com.bd). Prices are rounded, and stock and expiry dates are made up. The prescription labels are a rough guide, not medical advice. Pack pictures are drawings, not real packaging.

## Status

The full PHP and MySQL source code is kept in a private repository. This repository holds only the browser demo, written separately in plain HTML, CSS and JavaScript.

This is a student project. It does not sell real medicines and is not connected to any company with a similar name.
