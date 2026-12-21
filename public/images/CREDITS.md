# Image Credits & Provenance

All images are served locally from `/public/...` so the website has zero external image dependencies. Admins can also upload their own dish photos from `/admin/menu` into the public Supabase Storage `menu-images` bucket.

## Brand & Reference-Supplied Assets (provided by the restaurant / reference HTML)
- `/brand/al-aziz-urdu-logo.webp` — Byte-identical original Urdu calligraphy logo extracted from the supplied reference HTML (`العزیز ریسٹورنٹ ساہیوال`). This is the ONLY logo used in the header, footer, login card and admin sidebar lockups.
- `/images/restaurant/multan-road-building.jpg` — Real Al Aziz Hotel building photograph on Multan Road, Sahiwal (from supplied reference assets). Used on home story/visit sections and SEO structured data.
- `/images/restaurant/family-spread.webp` — Family dining spread photograph (from supplied reference assets). Used on home story/gallery sections and OpenGraph image.
- `/images/hero/bbq.webp` — Transparent reference `bbq` food cutout from supplied reference HTML (rendered on warm cream with no circles, rings or badges behind it); listed in `src/data/hero-slides.json`.
- `/images/hero/biryani.webp` — Transparent reference `biryani` food cutout from supplied reference HTML (rendered on warm cream with no circles, rings or badges behind it); listed in `src/data/hero-slides.json`.
- `/images/hero/karahi.webp` — Transparent reference `karahi` food cutout from supplied reference HTML (rendered on warm cream with no circles, rings or badges behind it); listed in `src/data/hero-slides.json`.
- `/images/hero/naan.webp` — Transparent reference `naan` food cutout from supplied reference HTML (rendered on warm cream with no circles, rings or badges behind it); listed in `src/data/hero-slides.json`.
- `/images/hero/seekh.webp` — Transparent reference `seekh` food cutout from supplied reference HTML (rendered on warm cream with no circles, rings or badges behind it); listed in `src/data/hero-slides.json`.
- `/images/dishes/cutout-{name}.webp` — Six transparent reference cutouts from the supplied reference HTML stored in `public/images/dishes/` (see individual paths below); available in the dish image library and supported by `dish-card.tsx` (`cutout-` paths render without photo backgrounds).
  - `/images/dishes/cutout-bbq.webp`
  - `/images/dishes/cutout-biryani.webp`
  - `/images/dishes/cutout-family.webp`
  - `/images/dishes/cutout-karahi.webp`
  - `/images/dishes/cutout-naan.webp`
  - `/images/dishes/cutout-seekh.webp`

## Studio Dish Photos Generated for This Project (10 custom food photographs)
Created specifically for Al Aziz Restaurant Sahiwal on a warm cream background (`#fff8ee` palette), saved as 4:3 WebP. These are stylized illustrative dish photographs for menu presentation, not price-bearing menu scans:

- `/images/dishes/beef-karahi.webp` — used in the menu for: Special Al Aziz Beef Karahi, Beef Shinwari, Beef Sulemani, Beef Kunna
- `/images/dishes/chicken-jalfrezi.webp` — used in the menu for: Chicken Hari Mirch, Chicken Jalfrezi, Chicken Green Chilli Handi, Chicken Rajasthani Handi
- `/images/dishes/chicken-makhni.webp` — used in the menu for: Chicken Cheese Ghotala, Chicken Makhni Handi
- `/images/dishes/chicken-white.webp` — used in the menu for: Chicken White Karahi, Chicken Mughlai Handi, Chicken Nawabi Handi
- `/images/dishes/daal.webp` — used in the menu for: Daal Makhni, Shahi Daal
- `/images/dishes/desi-karahi.webp` — used in the menu for: Al Aziz Special Desi Murgh Karahi, Special Desi Murgh Shinwari, Desi Murgh Sulemani, Al Aziz Special Chicken Karahi, Bhuna Chicken, Chicken Chhajar
- `/images/dishes/desi-shorba.webp` — used in the menu for: Special Desi Murgh Shorba
- `/images/dishes/mutton-karahi.webp` — used in the menu for: Al Aziz Special Mutton Karahi, Special Mutton Shinwari, Mutton Sulemani, Mutton Kunna
- `/images/dishes/mutton-rosh.webp` — used in the menu for: Mutton Rosh, Mutton Raan
- `/images/dishes/mutton-white.webp` — used in the menu for: Mutton Shahjahani, Mutton White Karahi, Mutton Khabba

## Supplemental Food Photography (28 WebP images used for remaining menu items)
Each photo below is a clean, watermark-free, 4:3 (800x600) WebP crop visually inspected to match the dish/drink category it illustrates. Menu names and prices always come strictly from the verified reference menu (`src/data/seed-menu.json`), never from the photo.

### Retained source page URLs (3 files)

- `/images/dishes/crispy-tenders.webp` — source: https://www.wyseguide.com/baked-crispy-chicken-strips/ (crispy chicken strips reference); used for: Butterfly Chicken
- `/images/dishes/paratha.webp` — source: https://www.yumcurry.com/lachha-paratha/ (lachha paratha reference); used for: Tandoori Paratha
- `/images/dishes/roti-meal.webp` — source: https://spicesnflavors.com/tandoori-roti/ (tandoori roti platter reference); used for: Roti per head + Raita + Salad

### Supplemental web-searched food photos without persisted origin URLs (25 files)

Honest provenance note: the 25 images below were collected via web image search during development from publicly accessible recipe/food-blog pages. The exact origin page URLs were not recorded in a persistent manifest when downloaded, and we do not fabricate attribution URLs or licenses. They are illustrative photographs only. Restaurant operators can replace any of them at any time from `/admin/menu` with their own restaurant photography (or a licensed photo URL).

- `/images/dishes/biryani-photo.webp` — illustrates: Chicken Biryani
- `/images/dishes/boti-platter.webp` — illustrates: Special Kasturi Boti
- `/images/dishes/chai.webp` — illustrates: Special Chai
- `/images/dishes/chilli-dry.webp` — illustrates: Chicken Chilli Dry
- `/images/dishes/cola-bottle.webp` — illustrates: 1.5 Litre Drink
- `/images/dishes/cola-can.webp` — illustrates: Tin Pack
- `/images/dishes/cola-glass.webp` — illustrates: Regular Drink
- `/images/dishes/corn-soup.webp` — illustrates: Chicken Corn Soup
- `/images/dishes/crispy-chicken-pieces.webp` — illustrates: Chicken Dhaka, Jumbo Chicken
- `/images/dishes/drumsticks.webp` — illustrates: Drumsticks (4 pcs)
- `/images/dishes/fresh-lime.webp` — illustrates: Fresh Lime
- `/images/dishes/fried-rice.webp` — illustrates: Chicken Fried Rice, Chicken Masala Rice, Egg Fried Rice, Vegetable Rice
- `/images/dishes/gola-kabab.webp` — illustrates: Gola Kabab
- `/images/dishes/hot-sour-soup.webp` — illustrates: Hot & Sour Soup
- `/images/dishes/kheer.webp` — illustrates: Special Kheer
- `/images/dishes/malai-boti.webp` — illustrates: Special Malai Boti, Chicken Reshmi Kabab
- `/images/dishes/manchurian.webp` — illustrates: Chicken Manchurian
- `/images/dishes/mint-margarita.webp` — illustrates: Al Aziz Special Mint Margarita
- `/images/dishes/naan-photo.webp` — illustrates: Special Roghni Naan, Garlic Naan
- `/images/dishes/pakora.webp` — illustrates: Chicken Pakora
- `/images/dishes/pulao.webp` — illustrates: Kabuli Pulao
- `/images/dishes/seekh-kabab.webp` — illustrates: Chicken Kabab, Chicken Cheese Kabab
- `/images/dishes/tikka-boti.webp` — illustrates: Qalmi Tikka (4 pcs), Chicken Leg Piece, Chicken Chest Piece
- `/images/dishes/tikka-skewers.webp` — illustrates: Chicken Tikka Boti
- `/images/dishes/water.webp` — illustrates: 1.5 Litre Mineral Water
