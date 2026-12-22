import { test, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { formatPkr } from "@/lib/pricing/pricing";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3100";
import type { PublicMenuData } from "@/types/menu";

const VALID_PNG_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAIAAADYYG7QAAAATElEQVR4nO3OIQHAIAAAQSDDLP0z0WZ+5iUTdwlunmePP1m3A19CRagIFaEiVISKUBEqQkWoCBWhIlSEilARKkJFqAgVoSJUhIpQeQF0pwFqsNmERAAAAABJRU5ErkJggg==";

function makeServiceClient(): SupabaseClient<any, string, string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const schema = process.env.NEXT_PUBLIC_SUPABASE_DB_SCHEMA || "public";
  return createClient(url, key, {
    db: { schema },
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

function uniquePhone(): string {
  return "03" + String(Math.floor(100000000 + Math.random() * 899999999));
}

async function fetchApiMenu(page: Page): Promise<PublicMenuData> {
  const res = await page.request.get("/api/menu");
  expect(res.ok()).toBe(true);
  return (await res.json()) as PublicMenuData;
}

async function addDishByName(page: Page, nameEn: string, portion?: "half" | "full" | "single") {
  await page.getByTestId("menu-search-input").fill(nameEn);
  await expect(page.getByTestId("menu-results-count")).not.toHaveText(/Showing 68 of 68/);
  const card = page.locator(`article[data-dish-name="${nameEn.replace(/"/g, '\\"')}"]`).first();
  await expect(card).toBeVisible();
  await card.locator('button[data-testid^="open-dish-"]').click();
  await expect(page.getByTestId("dish-dialog")).toBeVisible();
  if (portion) {
    await page.getByTestId(`portion-${portion}`).click();
  }
  return page.getByTestId("dish-dialog");
}

async function cleanupOrderNumbers(ordNumbers: string[]) {
  if (ordNumbers.length === 0) return;
  const srv = makeServiceClient();
  const { data: rows } = await srv.from("orders").select("id, customer_phone").in("order_number", ordNumbers);
  const ids = (rows || []).map((r: any) => r.id as string);
  if (ids.length > 0) {
    await srv.from("order_items").delete().in("order_id", ids);
    await srv.from("orders").delete().in("id", ids);
    await srv.from("admin_audit_logs").delete().in("entity_id", ids);
  }
  const phones = Array.from(new Set((rows || []).map((r: any) => `phone:${r.customer_phone}`)));
  if (phones.length > 0) {
    await srv.from("order_rate_limits").delete().in("key", phones);
  }
}

async function selectOrderType(page: Page, value: "delivery" | "takeaway" | "dine_in") {
  await page.locator(`label:has(input[name="orderType"][value="${value}"])`).click();
  await expect(page.locator(`input[name="orderType"][value="${value}"]`)).toBeChecked();
}

async function loginAdmin(page: Page) {
  await page.goto("/admin");
  await page.waitForURL((u) => u.pathname === "/login" || u.pathname.startsWith("/admin"), { timeout: 30_000 });
  if (new URL(page.url()).pathname === "/login") {
    await page.getByTestId("login-email-input").fill(process.env.ADMIN_EMAIL!);
    await page.getByTestId("login-password-input").fill(process.env.ADMIN_PASSWORD!);
    await page.getByTestId("login-submit-button").click();
    await page.waitForURL((u) => u.pathname === "/admin" || u.pathname.startsWith("/admin/"), { timeout: 45_000 });
  }
  // Full document load guarantees server-rendered admin overview & settled auth cookies on baseURL origin.
  await page.goto("/admin");
  await expect(page.getByTestId("stat-total-orders")).toBeVisible({ timeout: 30_000 });
}

test.describe("Al Aziz Restaurant — S09–S24 Browser E2E Scenarios", () => {
  test("S09 Homepage & hero — auto-changing 5+ dish slideshow (no name chips below), curated home, Menu nav shows full menu, About/Visit pages & clean JSON-LD", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("hero-section")).toBeVisible();
    await expect(page.getByTestId("hero-order-online")).toHaveAttribute("href", "/menu");
    await expect(page.getByTestId("hero-call-now")).toHaveAttribute("href", /^tel:\+923196526413/);

    const headerText = await page.getByTestId("site-header").innerText();
    const footerText = await page.locator("footer").innerText();
    expect(headerText.includes("Al Aziz")).toBe(false);
    expect(footerText.includes("Al Aziz Restaurant")).toBe(false);
    expect(footerText.includes("Al Aziz Hotel")).toBe(true);
    await expect(page.locator('img[alt="العزیز ریسٹورنٹ ساہیوال"]').first()).toBeVisible();

    // At least 5 distinct dishes in hero rotation.
    const dots = page.locator('[data-testid^="hero-dot-"]');
    const dotCount = await dots.count();
    expect(dotCount).toBeGreaterThanOrEqual(5);
    const distinctDishIds = await dots.evaluateAll((els) =>
      Array.from(new Set(els.map((e) => e.getAttribute("data-dish-id")).filter(Boolean))).length
    );
    expect(distinctDishIds).toBeGreaterThanOrEqual(5);

    // Dish-name text buttons below hero removed — controls are textless dots + arrows.
    await expect(page.getByRole("group", { name: "Featured hero dishes" })).toHaveCount(0);
    const dotTexts = await dots.allInnerTexts();
    expect(dotTexts.every((t) => t.trim() === "")).toBe(true);

    // Images change automatically without user interaction (not continuously — calm timer interval).
    const slideshow = page.getByTestId("hero-slideshow");
    const startIndex = await slideshow.getAttribute("data-active-index");
    await expect
      .poll(async () => await slideshow.getAttribute("data-active-index"), {
        timeout: 12_000,
        intervals: [300, 500, 800, 1000]
      })
      .not.toBe(startIndex);

    // Hovering pauses rotation; manual dot and arrow controls work cleanly.
    await page.getByTestId("hero-dot-2").click();
    await expect(slideshow).toHaveAttribute("data-active-index", "2");
    await page.getByTestId("hero-next").click();
    await expect(slideshow).toHaveAttribute("data-active-index", "3");
    await page.getByTestId("hero-prev").click();
    await expect(slideshow).toHaveAttribute("data-active-index", "2");
    await page.mouse.move(5, 5); // move pointer away from hero image so hover-pause stays off

    // Homepage is curated — category navigation cards + signature preview, NOT the 68-item full menu.
    await expect(page.locator("#menu-categories")).toBeVisible();
    const apiMenu = await fetchApiMenu(page);
    const expectedFeaturedCount = Math.min(6, apiMenu.items.filter((i) => i.isFeatured).length);
    await expect(page.locator("#signature-dishes")).toBeVisible();
    await expect(page.locator("#signature-dishes article[data-dish-name]")).toHaveCount(expectedFeaturedCount);
    await expect(page.locator("#complete-menu")).toHaveCount(0);
    await expect(page.getByTestId("menu-results-count")).toHaveCount(0);
    await expect(page.getByTestId("menu-search-input")).toHaveCount(0);
    await expect(page.locator("#our-story")).toHaveCount(0);
    await expect(page.locator("#gallery")).toHaveCount(0);

    // Pictorial section on Home: buttonless auto-sliding marquee of people, restaurant & kitchen photos (no menu dishes, distinct from About's #gallery).
    const pictorial = page.locator("#pictorial-gallery");
    await expect(pictorial).toBeVisible();
    await expect(pictorial).toHaveAttribute("data-testid", "pictorial-section");
    await expect(pictorial.locator("button")).toHaveCount(0);
    await expect(pictorial.locator('a[href]')).toHaveCount(0);
    await expect(pictorial.getByTestId("pictorial-card")).toHaveCount(12);
    const pictorialImgs = pictorial.getByTestId("pictorial-photo");
    await expect(pictorialImgs).toHaveCount(12);
    await expect
      .poll(async () =>
        pictorialImgs.evaluateAll((imgs) =>
          imgs.every((el) => {
            const img = el as HTMLImageElement;
            const src = decodeURIComponent(img.getAttribute("src") || "") + decodeURIComponent(img.currentSrc || "");
            return (
              img.complete &&
              img.naturalWidth > 0 &&
              src.includes("/images/pictorial/") &&
              !src.includes("/images/dishes/")
            );
          })
        )
      )
      .toBe(true);

    await page.mouse.move(4, 2); // keep pointer off the marquee track so hover-pause stays off
    const pictorialTrack = page.getByTestId("pictorial-track");
    const pictorialStartX = await pictorialTrack.evaluate((el) => el.getBoundingClientRect().x);
    await expect
      .poll(async () => pictorialTrack.evaluate((el) => el.getBoundingClientRect().x), { timeout: 6000, intervals: [200, 300, 400] })
      .not.toBe(pictorialStartX);

    // Hero is cardless — no info/Order card below the floating image.
    await expect(page.locator('[data-testid="hero-section"] [data-testid="hero-add-dish"]')).toHaveCount(0);

    // 3D touch — tactile raised 3D button shadow present on hero CTA.
    const orderBtnShadow = await page.getByTestId("hero-order-online").evaluate((el) => getComputedStyle(el).boxShadow);
    expect(orderBtnShadow).not.toBe("none");

    // Location section is on Home, immediately followed by the Testimonial carousel (in that order).
    await expect(page.locator("#location")).toContainText("Multan Road");
    await expect(page.locator("#location")).toContainText("A red-carpet welcome on Multan Road.");
    const testimonials = page.getByTestId("testimonial-section");
    await expect(testimonials).toBeVisible();
    await expect(testimonials).toHaveAttribute("id", "testimonials");
    const locationBeforeTestimonials = await page.evaluate(() => {
      const loc = document.querySelector("#location");
      const rev = document.querySelector("#testimonials");
      if (!loc || !rev) return false;
      return (loc.compareDocumentPosition(rev) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    });
    expect(locationBeforeTestimonials).toBe(true);

    // Testimonial carousel format WITHOUT any buttons (no arrows, no dots) or links inside it.
    await expect(testimonials.locator("button")).toHaveCount(0);
    await expect(testimonials.locator('a[href]')).toHaveCount(0);
    await expect(testimonials.locator('[data-testid="testimonial-card"]')).toHaveCount(6);

    // Auto-slides on its own (CSS marquee animation runs under no-preference motion; mouse away from track).
    await page.mouse.move(4, 2);
    const track = page.getByTestId("testimonial-track");
    const startX = await track.evaluate((el) => el.getBoundingClientRect().x);
    await expect
      .poll(async () => track.evaluate((el) => el.getBoundingClientRect().x), { timeout: 6000, intervals: [200, 300, 400] })
      .not.toBe(startX);

    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    const parsed = JSON.parse(ld || "{}");
    expect(parsed["@type"]).toBe("Restaurant");
    expect(parsed.priceRange).toBe("Rs 70 – Rs 4300");
    expect(parsed.aggregateRating).toBeUndefined();
    expect(parsed.review).toBeUndefined();
    expect(parsed.reviews).toBeUndefined();

    // Category navigation card jumps to filtered Menu page (/menu?category=bbq).
    await page.getByTestId("home-category-bbq").click();
    await expect(page).toHaveURL(/\/menu\?category=bbq/);
    await expect(page.getByTestId("menu-results-count")).toHaveText("Showing 10 of 68 dishes in BBQ");

    // The Menu button in navigation opens the FULL menu on /menu (all 68 dishes).
    await page.getByTestId("site-header").getByRole("link", { name: "Menu", exact: true }).click();
    await expect(page).toHaveURL(/\/menu$/);
    await expect(page.getByTestId("menu-results-count")).toHaveText(/^Showing 68 of 68 dishes/);
    await expect(page.locator("[data-dish-name]")).toHaveCount(68);

    // Story, perks and 8-photo gallery live on the About page.
    await page.getByTestId("site-header").getByRole("link", { name: "About", exact: true }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.locator("#our-story")).toContainText("From Burewala to Sahiwal.");
    await expect(page.locator("#our-story")).toContainText("Chichawatni");
    await expect(page.locator("#why-us")).toContainText("Real desi murgh");
    await expect(page.locator("#why-us")).toContainText("Family dining hall");
    await expect(page.locator("#gallery figure")).toHaveCount(8);

    // Visit Us (/visit) also shows location, hours & address.
    await page.getByTestId("site-header").getByRole("link", { name: "Visit Us", exact: true }).click();
    await expect(page).toHaveURL(/\/visit$/);
    await expect(page.locator("#location")).toContainText("Multan Road");

    // WhatsApp review composer is available on Visit Us (/visit) without fabricated testimonials.
    await expect(page.getByTestId("reviews-section")).toBeVisible();
    await page.getByTestId("review-star-5").click();
    await expect(page.getByTestId("review-star-5")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("review-message").fill("Fresh and tasty food");
    const reviewHref = await page.getByTestId("review-send-whatsapp").getAttribute("href");
    expect(reviewHref?.startsWith("https://wa.me/923196526413?text=")).toBe(true);
    expect(decodeURIComponent(reviewHref || "")).toContain("Fresh and tasty food");
  });

  test("S10 Mobile navigation — hamburger, 4 page links, touch targets and keyboard Escape", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const toggle = page.getByTestId("mobile-menu-toggle");
    await expect(toggle).toBeVisible();
    const box = await toggle.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const panel = page.getByTestId("mobile-nav-panel");
    await expect(panel).toBeVisible();
    await expect(panel.locator("ul li")).toHaveCount(4);
    await expect(panel.getByRole("link", { name: "Home", exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Menu", exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "About", exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Visit Us", exact: true })).toBeVisible();
    await expect(panel.locator('a[href^="tel:"]')).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("mobile-nav-panel")).toBeHidden();

    await toggle.click();
    await page.getByTestId("mobile-nav-panel").getByRole("link", { name: "Menu", exact: true }).click();
    await expect(page).toHaveURL(/\/menu$/);
    await expect(page.getByTestId("mobile-nav-panel")).toHaveCount(0);
  });

  test("S11 Menu loads from Supabase — 9 categories and 68 real dishes", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    const apiMenu = await fetchApiMenu(page);
    expect(apiMenu.categories.length).toBe(9);
    expect(apiMenu.items.length).toBe(68);
    expect(apiMenu.settings.deliveryFeePkr).toBeNull();

    await expect(page.getByTestId("menu-results-count")).toHaveText(/^Showing 68 of 68 dishes/);
    await expect(page.locator("[data-dish-name]")).toHaveCount(68);
    await expect(page.getByTestId("category-filter-all")).toContainText("68");
    // 9 category buttons + 1 "All" button
    const group = page.getByRole("group", { name: "Filter menu by category" });
    await expect(group.locator("button")).toHaveCount(10);
  });

  test("S12 Category filter — filters dishes accurately and resets to All", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    const apiMenu = await fetchApiMenu(page);

    await page.getByTestId("category-filter-bbq").click();
    const bbqCount = apiMenu.items.filter((i) => i.categorySlug === "bbq").length;
    expect(bbqCount).toBe(10);
    await expect(page.locator("[data-dish-name]")).toHaveCount(bbqCount);
    await expect(page.getByTestId("category-filter-bbq")).toHaveAttribute("aria-pressed", "true");

    await page.getByTestId("category-filter-tandoor").click();
    const tandoorCount = apiMenu.items.filter((i) => i.categorySlug === "tandoor").length;
    expect(tandoorCount).toBe(4);
    await expect(page.locator("[data-dish-name]")).toHaveCount(4);

    await page.getByTestId("category-filter-drinks").click();
    await expect(page.locator("[data-dish-name]")).toHaveCount(8);

    await page.getByTestId("category-filter-all").click();
    await expect(page.locator("[data-dish-name]")).toHaveCount(68);
  });

  test("S13 Search — English and Urdu keyword matching and clear/reset", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    const input = page.getByTestId("menu-search-input");

    await input.fill("Chicken Biryani");
    await expect(page.getByTestId("menu-results-count")).toContainText("Showing 1 of 68");
    await expect(page.locator('[data-dish-name="Chicken Biryani"]')).toBeVisible();

    await input.fill("xyzqwerty");
    await expect(page.getByText("No dishes match your search")).toBeVisible();
    await page.getByRole("button", { name: "Reset Filters" }).click();
    await expect(page.locator("[data-dish-name]")).toHaveCount(68);

    await input.fill("چکن"); // Urdu "Chicken"
    const urduCount = await page.locator("[data-dish-name]").count();
    expect(urduCount).toBeGreaterThan(10);
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(input).toHaveValue("");
    await expect(page.locator("[data-dish-name]")).toHaveCount(68);
  });

  test("S14 Half/Full — only real Half and Full options on karahi and real PKR prices", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    const apiMenu = await fetchApiMenu(page);
    const hf = apiMenu.items.find((i) => i.nameEn === "Al Aziz Special Desi Murgh Karahi") ||
      apiMenu.items.find((i) => i.prices.length === 2)!;
    const halfPrice = hf.prices.find((p) => p.portion === "half")!.pricePkr;
    const fullPrice = hf.prices.find((p) => p.portion === "full")!.pricePkr;

    await addDishByName(page, hf.nameEn);
    await expect(page.getByTestId("portion-half")).toBeVisible();
    await expect(page.getByTestId("portion-full")).toBeVisible();
    await expect(page.getByTestId("portion-single")).toHaveCount(0);

    await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(halfPrice));
    await page.getByTestId("portion-full").click();
    await expect(page.getByTestId("portion-full")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(fullPrice));
  });

  test("S15 Single price — single-priced items expose ONLY Single, never invented Half/Full", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    const apiMenu = await fetchApiMenu(page);
    const singleItems = apiMenu.items.filter((i) => i.prices.length === 1 && i.prices[0].portion === "single");
    expect(singleItems.length).toBe(35);

    for (const name of ["Chicken Biryani", "Special Kheer"]) {
      const item = singleItems.find((i) => i.nameEn === name)!;
      await addDishByName(page, name);
      await expect(page.getByTestId("portion-single")).toBeVisible();
      await expect(page.getByTestId("portion-single")).toHaveAttribute("aria-checked", "true");
      await expect(page.getByTestId("portion-half")).toHaveCount(0);
      await expect(page.getByTestId("portion-full")).toHaveCount(0);
      await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(item.prices[0].pricePkr));
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("dish-dialog")).toHaveCount(0);
    }
  });

  test("S16 Quantity & instructions — modal stepper, live price and instructions saved on cart item", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    const apiMenu = await fetchApiMenu(page);
    const hf = apiMenu.items.find((i) => i.nameEn === "Al Aziz Special Desi Murgh Karahi") ||
      apiMenu.items.find((i) => i.prices.length === 2)!;
    const halfPrice = hf.prices.find((p) => p.portion === "half")!.pricePkr;

    await addDishByName(page, hf.nameEn, "half");
    await expect(page.getByTestId("dish-quantity")).toHaveText("1");
    await expect(page.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByTestId("dish-quantity")).toHaveText("3");
    await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(halfPrice * 3));

    await page.getByRole("button", { name: "Decrease quantity" }).click();
    await expect(page.getByTestId("dish-quantity")).toHaveText("2");
    await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(halfPrice * 2));

    const instr = "Kam mirch, extra raita please";
    await page.getByTestId("dish-instructions").fill(instr);
    await page.getByTestId("dish-add-to-cart").click();
    await expect(page.getByTestId("add-confirmation")).toBeVisible();
    await expect(page.getByTestId("add-confirmation")).toContainText("2 ×");
    await page.getByTestId("dish-view-cart").click();
    await expect(page.getByTestId("cart-drawer")).toBeVisible();

    await expect(page.getByTestId(`cart-qty-${hf.id}`)).toHaveText("2");
    await expect(page.getByTestId(`cart-portion-${hf.id}`)).toHaveText("Half");
    await expect(page.getByTestId(`cart-line-total-${hf.id}`)).toHaveText(formatPkr(halfPrice * 2));
    const instrInput = page.getByTestId(`cart-instructions-${hf.id}`);
    await expect(instrInput).toHaveValue(instr);

    // Edit instructions inside cart and verify localStorage persistence
    await instrInput.fill("Extra gravy in separate box");
    await expect(page.getByTestId("cart-subtotal")).toHaveText(formatPkr(halfPrice * 2));
    const stored = await page.evaluate(() => localStorage.getItem("al-aziz-cart-v1"));
    expect(stored).toContain("Extra gravy in separate box");
  });

  test("S17 Cart add/remove/add-more, subtotal, localStorage persistence and clear cart", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    const apiMenu = await fetchApiMenu(page);
    const hf = apiMenu.items.find((i) => i.nameEn === "Al Aziz Special Desi Murgh Karahi") ||
      apiMenu.items.find((i) => i.prices.length === 2)!;
    const halfPrice = hf.prices.find((p) => p.portion === "half")!.pricePkr;
    const naan = apiMenu.items.find((i) => i.nameEn === "Garlic Naan") ||
      apiMenu.items.find((i) => i.prices[0]?.portion === "single" && i.prices[0].pricePkr < 200)!;
    const naanPrice = naan.prices[0].pricePkr;

    // Add Half of HF
    let dlg = await addDishByName(page, hf.nameEn, "half");
    await dlg.getByTestId("dish-add-to-cart").click();
    await dlg.getByTestId("add-confirmation").waitFor();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("dish-dialog")).toHaveCount(0);

    // Open cart and verify subtotal
    await page.getByTestId("header-cart-button").click();
    await expect(page.getByTestId("cart-subtotal")).toHaveText(formatPkr(halfPrice));
    await page.getByRole("button", { name: "Close cart" }).click();

    // "Add More" via drawer link navigates to /menu
    await page.getByTestId("header-cart-button").click();
    await page.getByRole("link", { name: "Add More Dishes" }).click();
    await expect(page).toHaveURL(/\/menu/);

    // Add single-price naan and change quantity inside cart
    dlg = await addDishByName(page, naan.nameEn);
    await dlg.getByTestId("dish-add-to-cart").click();
    await dlg.getByTestId("add-confirmation").waitFor();
    await page.getByTestId("dish-view-cart").click();
    await expect(page.getByTestId(`cart-qty-${naan.id}`)).toHaveText("1");
    await page.getByRole("button", { name: `Increase ${naan.nameEn} quantity` }).click();
    await expect(page.getByTestId(`cart-qty-${naan.id}`)).toHaveText("2");
    await expect(page.getByTestId("cart-subtotal")).toHaveText(formatPkr(halfPrice + 2 * naanPrice));

    // Persistence across page reload via localStorage
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByTestId("header-cart-button").click();
    await expect(page.getByTestId("cart-subtotal")).toHaveText(formatPkr(halfPrice + 2 * naanPrice));

    // Remove HF item -> subtotal updates
    await page.getByTestId(`cart-remove-${hf.id}`).click();
    await expect(page.getByTestId(`cart-item-${hf.id}`)).toHaveCount(0);
    await expect(page.getByTestId("cart-subtotal")).toHaveText(formatPkr(2 * naanPrice));

    // Clear cart
    await page.getByTestId("cart-clear-button").click();
    await expect(page.getByText("Your cart is empty")).toBeVisible();
    await expect(page.getByTestId("cart-badge")).toHaveText("0");
  });

  test("S18 Checkout & delivery validation — name, 03 phone, delivery-only address and order type switching", async ({ page, context }) => {
    const waCalls: string[] = [];
    await context.route("https://wa.me/**", async (route) => {
      waCalls.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "text/html", body: "intercepted" });
    });

    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    await page.locator('[data-dish-name="Chicken Biryani"]').first().locator('button[data-testid^="open-dish-"]').click();
    await page.getByTestId("dish-add-to-cart").click();
    await page.getByTestId("dish-view-cart").click();
    await page.getByTestId("cart-checkout-button").click();
    await expect(page).toHaveURL(/\/checkout/);

    // 1. Empty submit -> all required delivery fields flagged, no WhatsApp, no fake confirmation
    await page.getByTestId("place-order-button").click();
    await expect(page.getByTestId("error-customerName")).toBeVisible();
    await expect(page.getByTestId("error-customerPhone")).toBeVisible();
    await expect(page.getByTestId("error-deliveryAddress")).toBeVisible();
    await expect(page.getByTestId("order-confirmation")).toHaveCount(0);

    // 2. Invalid phone format rejected
    await page.getByTestId("checkout-name").fill("Valid Buyer");
    await page.getByTestId("checkout-phone").fill("12345");
    await page.getByTestId("checkout-address").fill("House 10, Sahiwal");
    await page.getByTestId("place-order-button").click();
    await expect(page.getByTestId("error-customerPhone")).toBeVisible();

    // 3. Switching to Takeaway hides delivery-only fields and removes address requirement
    await selectOrderType(page, "takeaway");
    await expect(page.getByTestId("delivery-fields")).toHaveCount(0);
    await expect(page.getByTestId("checkout-address")).toHaveCount(0);

    // 4. Switching to Dine In also has no delivery address fields
    await selectOrderType(page, "dine_in");
    await expect(page.getByTestId("delivery-fields")).toHaveCount(0);

    // 5. Back to Delivery restores address area + delivery instructions fields
    await selectOrderType(page, "delivery");
    await expect(page.getByTestId("delivery-fields")).toBeVisible();
    await expect(page.getByTestId("checkout-area")).toBeVisible();
    await expect(page.getByTestId("checkout-delivery-instructions")).toBeVisible();
    expect(waCalls.length).toBe(0);
  });

  test("S19 Supabase order save — order is persisted atomically in Supabase before confirmation", async ({ page }) => {
    const srv = makeServiceClient();
    let orderRef = "";
    try {
      await page.goto("/menu", { waitUntil: "domcontentloaded" });
      await page.locator('[data-dish-name="Chicken Biryani"]').first().locator('button[data-testid^="open-dish-"]').click();
      await page.getByTestId("portion-single").click();
      await page.getByRole("button", { name: "Increase quantity" }).click(); // qty 2 -> 1600
      await page.getByTestId("dish-instructions").fill("Serve hot");
      await page.getByTestId("dish-add-to-cart").click();
      await page.getByTestId("dish-view-cart").click();
      await page.getByTestId("cart-checkout-button").click();

      const phone = uniquePhone();
      await page.getByTestId("checkout-name").fill("E2E Save Buyer");
      await page.getByTestId("checkout-phone").fill(phone);
      await page.getByTestId("checkout-address").fill("House 808, Street 3, Model Town, Sahiwal");
      await page.getByTestId("checkout-area").fill("Model Town");
      await page.getByTestId("checkout-delivery-instructions").fill("Call when outside");
      await page.getByTestId("place-order-button").click();

      await expect(page.getByTestId("order-confirmation")).toBeVisible({ timeout: 30_000 });
      const refText = (await page.getByTestId("order-reference").textContent())?.trim() || "";
      orderRef = refText;
      expect(refText).toMatch(/^AZ-\d{6}$/);
      await expect(page.getByTestId("cart-badge")).toHaveText("0"); // cart cleared after save

      // Verify directly in Supabase schema
      const { data: orders, error } = await srv.from("orders").select("*, order_items(*)").eq("order_number", refText);
      expect(error).toBeNull();
      expect(orders!.length).toBe(1);
      const row = orders![0] as any;
      expect(row.customer_name).toBe("E2E Save Buyer");
      expect(row.customer_phone).toBe(phone);
      expect(row.order_type).toBe("delivery");
      expect(row.delivery_address).toBe("House 808, Street 3, Model Town, Sahiwal");
      expect(row.delivery_area).toBe("Model Town");
      expect(row.delivery_instructions).toBe("Call when outside");
      expect(row.subtotal_pkr).toBe(1600);
      expect(row.delivery_fee_pkr).toBeNull();
      expect(row.total_pkr).toBe(1600);
      expect(row.status).toBe("pending");
      expect(row.order_items.length).toBe(1);
      expect(row.order_items[0].item_name_en_snapshot).toBe("Chicken Biryani");
      expect(row.order_items[0].portion).toBe("single");
      expect(row.order_items[0].quantity).toBe(2);
      expect(row.order_items[0].unit_price_pkr).toBe(800);
      expect(row.order_items[0].line_total_pkr).toBe(1600);
      expect(row.order_items[0].special_instructions).toBe("Serve hot");
    } finally {
      await cleanupOrderNumbers(orderRef ? [orderRef] : []);
    }
  });

  test("S20 WhatsApp format — exact message link and wa.me opened ONLY after successful DB save & user action", async ({ page, context }) => {
    const waCalls: string[] = [];
    await context.route("https://wa.me/**", async (route) => {
      waCalls.push(route.request().url());
      await route.fulfill({ status: 200, contentType: "text/html", body: "<h1>WhatsApp intercepted</h1>" });
    });

    let orderRef = "";
    try {
      await page.goto("/menu", { waitUntil: "domcontentloaded" });
      await page.locator('[data-dish-name="Special Kheer"]').first().locator('button[data-testid^="open-dish-"]').click();
      await page.getByTestId("dish-instructions").fill("Serve chilled");
      await page.getByTestId("dish-add-to-cart").click();
      await page.getByTestId("dish-view-cart").click();
      await page.getByTestId("cart-checkout-button").click();

      await selectOrderType(page, "takeaway");
      const phone = uniquePhone();
      await page.getByTestId("checkout-name").fill("WhatsApp Format Buyer");
      await page.getByTestId("checkout-phone").fill(phone);
      await page.getByTestId("checkout-notes").fill("Pack nicely");

      await page.getByTestId("place-order-button").click();
      await expect(page.getByTestId("order-confirmation")).toBeVisible({ timeout: 30_000 });
      orderRef = (await page.getByTestId("order-reference").textContent())!.trim();

      // Restaurant confirms on WhatsApp note visible on confirmation screen
      await expect(page.getByTestId("order-confirmation")).toContainText("confirms your order on WhatsApp");

      const href = await page.getByTestId("send-whatsapp-button").getAttribute("href");
      expect(href).toBeTruthy();
      expect(href!.startsWith("https://wa.me/923196526413?text=")).toBe(true);
      const decoded = decodeURIComponent(href!.split("text=")[1]);
      expect(decoded.startsWith(`AL AZIZ RESTAURANT SAHIWAL\n\nNew Customer Order\n\nOrder Reference: ${orderRef}`)).toBe(true);
      expect(decoded).toContain("Customer Name: WhatsApp Format Buyer");
      expect(decoded).toContain(`Customer Phone: ${phone}`);
      expect(decoded).toContain("Order Type: Takeaway");
      expect(decoded).not.toContain("Delivery Address:");
      expect(decoded).toContain("ORDER DETAILS:");
      expect(decoded).toContain("1. Special Kheer");
      expect(decoded).toContain("Portion: Single");
      expect(decoded).toContain("Quantity: 1");
      expect(decoded).toContain("Instructions: Serve chilled");
      expect(decoded).toContain("Subtotal: Rs. 200");
      expect(decoded).toContain("Total Amount: Rs. 200");
      expect(decoded).toContain("Additional Instructions: Pack nicely");
      expect(decoded.endsWith("Please confirm this order.")).toBe(true);

      // WhatsApp has NOT been opened automatically — only when customer clicks the link
      expect(waCalls.length).toBe(0);
      const [popup] = await Promise.all([
        context.waitForEvent("page", { timeout: 15_000 }).catch(() => null),
        page.getByTestId("send-whatsapp-button").click()
      ]);
      await expect.poll(() => waCalls.length, { timeout: 10_000 }).toBeGreaterThanOrEqual(1);
      expect(waCalls[0]).toContain("wa.me/923196526413");
      if (popup) await popup.close();
    } finally {
      await cleanupOrderNumbers(orderRef ? [orderRef] : []);
    }
  });

  test("S21 Admin auth guard — /admin protected, staff restricted to orders and cannot cancel or edit prices in UI", async ({ page }) => {
    const srv = makeServiceClient();
    let orderRef = "";
    try {
      const { data: priceRow } = await srv
        .from("menu_item_prices")
        .select("menu_item_id, portion")
        .eq("portion", "single")
        .eq("is_available", true)
        .limit(1)
        .single();
      const { data: created, error: createErr } = await srv.rpc("create_order", {
        p_customer: {
          customer_name: "E2E Staff Guard Buyer",
          customer_phone: uniquePhone(),
          order_type: "takeaway"
        },
        p_items: [{ menu_item_id: priceRow!.menu_item_id, portion: "single", quantity: 1, instructions: "" }],
        p_client_ip: `e2e-staff-guard-${Date.now()}`
      });
      expect(createErr).toBeNull();
      orderRef = created.orderNumber as string;

      await page.goto("/admin");
      await expect(page).toHaveURL(/\/login/);
      await page.getByTestId("login-email-input").fill(process.env.STAFF_EMAIL!);
      await page.getByTestId("login-password-input").fill(process.env.STAFF_PASSWORD!);
      await page.getByTestId("login-submit-button").click();
      await page.waitForURL((u) => u.pathname === "/admin/orders", { timeout: 45_000 });
      await expect(page.getByRole("heading", { name: "Dashboard Overview" })).toHaveCount(0);
      await expect(page.locator('a[href="/admin/menu"]')).toHaveCount(0);
      await expect(page.locator('a[href="/admin/categories"]')).toHaveCount(0);
      await expect(page.locator('a[href="/admin/settings"]')).toHaveCount(0);

      // Staff cannot open admin-only pages (guarded back to /admin/orders)
      await page.goto("/admin/menu");
      await expect(page).toHaveURL(/\/admin\/orders/, { timeout: 20_000 });
      await page.goto("/admin/settings");
      await expect(page).toHaveURL(/\/admin\/orders/, { timeout: 20_000 });
      await page.goto("/admin/staff");
      await expect(page).toHaveURL(/\/admin\/orders/, { timeout: 20_000 });
      await page.goto("/admin/audit-logs");
      await expect(page).toHaveURL(/\/admin\/orders/, { timeout: 20_000 });
      await expect(page.locator('a[href="/admin/staff"]')).toHaveCount(0);
      await expect(page.locator('a[href="/admin/audit-logs"]')).toHaveCount(0);

      // In the orders UI, staff status dropdown omits Cancelled and order totals are not editable inputs
      await page.getByTestId(`view-order-${orderRef}`).click();
      await expect(page.getByTestId("order-detail-modal")).toBeVisible();
      await expect(page.locator('#admin-order-status option[value="cancelled"]')).toHaveCount(0);
      await expect(page.getByTestId("order-detail-modal").locator('input[type="number"]')).toHaveCount(0);
      await page.getByLabel("Close order details").click();
      await expect(page.getByTestId("order-detail-modal")).toHaveCount(0);
    } finally {
      await cleanupOrderNumbers(orderRef ? [orderRef] : []);
    }
  });

  test("S22 Admin menu CRUD, price management & validated image upload (real server endpoints)", async ({ page, request }) => {
    const srv = makeServiceClient();
    const stamp = String(Date.now());
    const categoryName = `E2E Category ${stamp}`;
    const categorySlug = `e2e-category-${stamp}`;
    const dishName = `E2E Test Karahi ${stamp}`;
    const optGroupName = "Add-ons";
    const optName = `Extra Butter ${stamp}`;
    const tempStaffName = `E2E Temp Staff ${stamp}`;
    const tempStaffEmail = `e2e-staff-${stamp}@alazizsahiwal.pk`;
    let createdItemId = "";
    let createdCategoryId = "";
    let createdOptionId = "";
    let tempStaffId = "";
    let uploadedStoragePath = "";
    const extraOrderRefs: string[] = [];

    try {
      await loginAdmin(page);
      await expect(page.getByTestId("stat-total-orders")).toBeVisible();

      // Upload endpoint security & validation via real HTTP requests
      const fakeFile = Buffer.from("This is definitely not a PNG image", "utf-8");
      // Unauthenticated upload rejected (403)
      const anonUpload = await request.post("/api/upload", {
        multipart: { file: { name: "fake.png", mimeType: "image/png", buffer: fakeFile } }
      });
      expect(anonUpload.status()).toBe(403);

      // Authenticated (page.request shares admin session cookies) bad MIME/bytes rejected (400)
      const badUpload = await page.request.post("/api/upload", {
        multipart: { file: { name: "fake.png", mimeType: "image/png", buffer: fakeFile } }
      });
      expect(badUpload.status()).toBe(400);

      // Oversized (>5MB) file rejected (400)
      const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 16, 0);
      const bigUpload = await page.request.post("/api/upload", {
        multipart: { file: { name: "huge.png", mimeType: "image/png", buffer: bigBuf } }
      });
      expect(bigUpload.status()).toBe(400);

      // Real tiny valid PNG (48x48) accepted and saved to public bucket menu-images -> 201
      const pngBytes = Buffer.from(VALID_PNG_BASE64, "base64");
      const goodUpload = await page.request.post("/api/upload", {
        multipart: { file: { name: "dish.png", mimeType: "image/png", buffer: pngBytes } }
      });
      expect(goodUpload.status()).toBe(201);
      const uploadJson = await goodUpload.json();
      uploadedStoragePath = uploadJson.imagePath || uploadJson.path;
      expect(uploadedStoragePath).toBeTruthy();
      const publicFetch = await request.get(uploadJson.publicUrl);
      expect(publicFetch.status()).toBe(200);

      // Category CRUD via admin UI
      await page.goto("/admin/categories");
      await page.getByTestId("add-category-button").click();
      await page.getByTestId("category-name-en-input").fill(categoryName);
      await page.getByTestId("category-name-ur-input").fill("ٹیسٹ کیٹیگری");
      await page.getByTestId("category-slug-input").fill(categorySlug);
      await page.getByTestId("save-category-button").click();
      await expect(page.getByTestId("category-feedback")).toContainText("Category added");
      await expect(page.getByTestId(`category-row-${categorySlug}`)).toBeVisible();

      const { data: catRows } = await srv.from("menu_categories").select("id").eq("slug", categorySlug);
      createdCategoryId = catRows![0].id;

      // Menu item CRUD via admin UI using local dish image
      await page.goto("/admin/menu");
      await page.getByTestId("add-menu-item-button").click();
      await page.getByTestId("dish-name-en-input").fill(dishName);
      await page.getByTestId("dish-name-ur-input").fill("ٹی ایسٹ کڑاہی");
      await page.getByTestId("dish-description-input").fill("Temporary automated test dish for CRUD verification.");
      await page.getByTestId("dish-category-input").selectOption(createdCategoryId);
      await page.getByTestId("dish-image-path-input").fill("/images/dishes/desi-karahi.webp");
      await page.getByTestId("price-half-input").fill("1100");
      await page.getByTestId("price-full-input").fill("2200");
      await page.getByTestId("save-menu-item-button").click();
      await expect(page.getByTestId("menu-item-form-modal")).toHaveCount(0, { timeout: 30_000 });

      // Verify in DB
      const { data: itemRows } = await srv.from("menu_items").select("id, name_en").eq("name_en", dishName);
      expect(itemRows!.length).toBe(1);
      createdItemId = itemRows![0].id;

      // Verify appears on public /menu with Half Rs 1,100 and Full Rs 2,200
      await page.goto("/menu");
      await addDishByName(page, dishName, "half");
      await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(1100));
      await page.getByTestId("portion-full").click();
      await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(2200));
      await page.keyboard.press("Escape");

      // Edit via admin -> price management: Half becomes 1450, Full disabled (is_available = false)
      await page.goto("/admin/menu");
      await page.getByTestId("admin-menu-search").fill(dishName);
      await page.getByTestId(`edit-dish-${createdItemId}`).click();
      await expect(page.getByTestId("menu-item-form-modal")).toBeVisible();
      await page.getByTestId("price-half-input").fill("1450");
      await page.getByTestId("price-full-enabled").uncheck();
      await page.getByTestId("save-menu-item-button").click();
      await expect(page.getByTestId("menu-item-form-modal")).toHaveCount(0, { timeout: 30_000 });

      // Public now shows Half 1,450 only (Full disabled, never fabricated)
      await page.goto("/menu");
      await addDishByName(page, dishName);
      await expect(page.getByTestId("portion-half")).toBeVisible();
      await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(1450));
      await expect(page.getByTestId("portion-full")).toHaveCount(0);
      await page.keyboard.press("Escape");

      // Options CRUD via admin UI (optional add-on group marked required for testing required gating)
      await page.goto("/admin/menu");
      await page.getByTestId("admin-menu-search").fill(dishName);
      await page.getByTestId(`edit-dish-${createdItemId}`).click();
      await expect(page.getByTestId("menu-item-form-modal")).toBeVisible();
      await page.getByTestId("option-group-input").fill(optGroupName);
      await page.getByTestId("option-name-input").fill(optName);
      await page.getByTestId("option-price-delta-input").fill("150");
      await page.getByTestId("option-required-input").check();
      await page.getByTestId("save-option-button").click();
      await expect(page.getByTestId("option-feedback")).toContainText("Option added", { timeout: 20_000 });

      const { data: optRows } = await srv
        .from("menu_item_options")
        .select("id")
        .eq("menu_item_id", createdItemId)
        .eq("option_name", optName);
      expect(optRows?.length).toBe(1);
      createdOptionId = optRows![0].id as string;

      // Edit option to price 180 (also tests saveMenuItemOptionAction update branch)
      await page.getByTestId(`edit-option-${createdOptionId}`).click();
      await page.getByTestId("option-price-delta-input").fill("180");
      await page.getByTestId("save-option-button").click();
      await expect(page.getByTestId("option-feedback")).toContainText("Option updated", { timeout: 20_000 });
      await page.getByLabel("Close dish form").click();

      // Public dialog enforces required option choice and adds real option price (1450 + 180 = 1630)
      await page.goto("/menu");
      await addDishByName(page, dishName);
      await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(1450));
      await expect(page.getByTestId("dish-add-to-cart")).toBeDisabled();
      await page.getByTestId(`option-${createdOptionId}`).click();
      await expect(page.getByTestId("dish-live-price")).toHaveText(formatPkr(1630));
      await expect(page.getByTestId("dish-add-to-cart")).toBeEnabled();
      await page.keyboard.press("Escape");

      // Server-side create_order RPC computes portion + option price (ignores spoofed client price fields)
      const apiRes = await page.request.post("/api/orders", {
        data: {
          customerName: "E2E Option Buyer",
          customerPhone: uniquePhone(),
          orderType: "takeaway",
          deliveryAddress: "",
          deliveryArea: "",
          deliveryInstructions: "",
          customerNotes: "",
          items: [
            {
              menuItemId: createdItemId,
              portion: "half",
              quantity: 1,
              instructions: "Less oil",
              optionIds: [createdOptionId],
              pricePkr: 1,
              unitPricePkr: 1
            }
          ]
        }
      });
      expect(apiRes.status()).toBe(201);
      const optOrderBody = await apiRes.json();
      extraOrderRefs.push(optOrderBody.order.orderNumber as string);
      expect(optOrderBody.order.subtotalPkr).toBe(1630);
      expect(optOrderBody.order.totalPkr).toBe(1630);
      expect(optOrderBody.whatsappMessage).toContain(`Options: ${optName}`);
      await cleanupOrderNumbers(extraOrderRefs.splice(0));

      // Delete option via admin UI
      await page.goto("/admin/menu");
      await page.getByTestId("admin-menu-search").fill(dishName);
      await page.getByTestId(`edit-dish-${createdItemId}`).click();
      await expect(page.getByTestId("menu-item-form-modal")).toBeVisible();
      const optIdBeforeDelete = createdOptionId;
      await page.getByTestId(`delete-option-${optIdBeforeDelete}`).click();
      await page.getByTestId(`confirm-delete-option-${optIdBeforeDelete}`).click();
      await expect(page.getByTestId("option-feedback")).toContainText("Option deleted", { timeout: 20_000 });
      await expect(page.getByTestId(`option-row-${optIdBeforeDelete}`)).toHaveCount(0, { timeout: 20_000 });
      createdOptionId = "";
      await page.getByLabel("Close dish form").click();

      // Admin delete dish + delete empty category -> clean DB restored
      await page.goto("/admin/menu");
      await page.getByTestId(`delete-dish-${createdItemId}`).click();
      await page.getByTestId(`confirm-delete-dish-${createdItemId}`).click();
      await expect(page.getByTestId(`admin-dish-row-${createdItemId}`)).toHaveCount(0, { timeout: 30_000 });
      createdItemId = ""; // already deleted

      await page.goto("/admin/categories");
      await expect(page.getByTestId(`category-row-${categorySlug}`)).toBeVisible();
      await page.locator(`[data-testid="category-row-${categorySlug}"]`).getByLabel(new RegExp(`Delete ${categoryName}`)).click();
      await page.getByRole("button", { name: "Confirm Delete" }).click();
      await expect(page.getByTestId(`category-row-${categorySlug}`)).toHaveCount(0, { timeout: 30_000 });
      createdCategoryId = "";

      // Staff management (/admin/staff): lists ONLY al_aziz.profiles IDs (never POS Auth users)
      await page.goto("/admin/staff");
      const { data: profRows } = await srv.from("profiles").select("id");
      await expect(page.locator('[data-testid^="staff-row-"]')).toHaveCount((profRows || []).length);

      // Create new temporary staff account via UI (creates Auth user with email_confirm + schema profile)
      await page.getByTestId("staff-full-name-input").fill(tempStaffName);
      await page.getByTestId("staff-email-input").fill(tempStaffEmail);
      await page.getByTestId("staff-password-input").fill("TempStaff!2026#");
      await page.getByTestId("staff-role-input").selectOption("staff");
      await page.getByTestId("save-staff-button").click();
      await expect(page.getByTestId("staff-feedback")).toContainText("Staff account created", { timeout: 30_000 });

      const { data: newProf } = await srv.from("profiles").select("id, role").eq("full_name", tempStaffName).single();
      expect(newProf).toBeTruthy();
      tempStaffId = newProf!.id as string;
      expect(newProf!.role).toBe("staff");
      await expect(page.getByTestId(`staff-row-${tempStaffId}`)).toBeVisible();

      // Role change staff -> admin -> staff via UI (persisted in profiles)
      await page.getByTestId(`staff-role-select-${tempStaffId}`).selectOption("admin");
      await expect.poll(async () => {
        const { data } = await srv.from("profiles").select("role").eq("id", tempStaffId).single();
        return data?.role as string | undefined;
      }, { timeout: 20_000 }).toBe("admin");
      await expect(page.getByTestId(`staff-role-select-${tempStaffId}`)).toHaveValue("admin");
      await page.getByTestId(`staff-role-select-${tempStaffId}`).selectOption("staff");
      await expect.poll(async () => {
        const { data } = await srv.from("profiles").select("role").eq("id", tempStaffId).single();
        return data?.role as string | undefined;
      }, { timeout: 20_000 }).toBe("staff");

      // Remove access deletes ONLY schema profile row (revoking panel access), never other Auth users
      await page.getByTestId(`remove-staff-${tempStaffId}`).click();
      await page.getByTestId(`confirm-remove-staff-${tempStaffId}`).click();
      await expect(page.getByTestId(`staff-row-${tempStaffId}`)).toHaveCount(0, { timeout: 30_000 });
      const { data: goneProf } = await srv.from("profiles").select("id").eq("id", tempStaffId);
      expect(goneProf?.length || 0).toBe(0);

      // Pre-existing restaurant admin & staff accounts were never touched
      const { data: remainingStaff } = await srv.from("profiles").select("id, role").eq("role", "admin");
      expect((remainingStaff || []).length).toBeGreaterThanOrEqual(1);
    } finally {
      await cleanupOrderNumbers(extraOrderRefs);
      if (createdOptionId) {
        await srv.from("menu_item_options").delete().eq("id", createdOptionId);
      }
      if (createdItemId) {
        await srv.from("menu_items").delete().eq("id", createdItemId);
      }
      if (createdCategoryId) {
        await srv.from("menu_categories").delete().eq("id", createdCategoryId);
      }
      if (uploadedStoragePath) {
        await srv.storage.from("menu-images").remove([uploadedStoragePath]);
      }
      // tempStaffId was read ONLY from the brand-new profile row we created in this run.
      if (tempStaffId) {
        await srv.from("profiles").delete().eq("id", tempStaffId);
        try {
          await srv.auth.admin.deleteUser(tempStaffId);
        } catch {
          // best-effort cleanup of our own test-created login
        }
      }
    }
  });

  test("S23 Admin order status management — all seven statuses manageable by admin and audit logged", async ({ page }) => {
    const srv = makeServiceClient();
    const refs: string[] = [];
    try {
      const { data: priceRow } = await srv
        .from("menu_item_prices")
        .select("menu_item_id, portion, price_pkr")
        .eq("portion", "single")
        .limit(1)
        .single();

      for (let i = 0; i < 2; i++) {
        const { data, error } = await srv.rpc("create_order", {
          p_customer: {
            customer_name: `E2E Status Buyer ${i}`,
            customer_phone: uniquePhone(),
            order_type: "takeaway"
          },
          p_items: [{ menu_item_id: priceRow!.menu_item_id, portion: priceRow!.portion, quantity: 1, instructions: "" }],
          p_client_ip: `e2e-status-${Date.now()}-${i}`
        });
        expect(error).toBeNull();
        refs.push(data.orderNumber as string);
      }

      await loginAdmin(page);
      await page.goto("/admin/orders");
      await expect(page.getByTestId(`order-row-${refs[0]}`)).toBeVisible();

      const statuses = ["confirmed", "preparing", "ready", "out_for_delivery", "completed"];
      for (const st of statuses) {
        await page.getByTestId(`view-order-${refs[0]}`).click();
        await expect(page.getByTestId("order-detail-modal")).toBeVisible();
        await page.getByTestId("admin-order-status-select").selectOption(st);
        await page.getByTestId("save-order-status-button").click();
        await expect(page.getByTestId("order-detail-modal")).toHaveCount(0, { timeout: 30_000 });
        await expect(page.getByTestId(`order-row-${refs[0]}`)).toContainText(
          st === "out_for_delivery" ? "Out for Delivery" : st.charAt(0).toUpperCase() + st.slice(1)
        );
      }

      // Admin can cancel second order (7th status)
      await page.getByTestId(`view-order-${refs[1]}`).click();
      await page.getByTestId("admin-order-status-select").selectOption("cancelled");
      await page.getByTestId("save-order-status-button").click();
      await expect(page.getByTestId(`order-row-${refs[1]}`)).toContainText("Cancelled");

      // DB + audit log verification
      const { data: rows } = await srv.from("orders").select("order_number, status").in("order_number", refs);
      const map = Object.fromEntries((rows || []).map((r: any) => [r.order_number, r.status]));
      expect(map[refs[0]]).toBe("completed");
      expect(map[refs[1]]).toBe("cancelled");

      const { data: orders } = await srv.from("orders").select("id").in("order_number", refs);
      const { data: logs } = await srv.from("admin_audit_logs").select("action").in("entity_id", (orders || []).map((o: any) => o.id));
      expect((logs || []).some((l: any) => l.action === "order_status_changed")).toBe(true);

      // Admin audit log UI renders trigger-recorded events via RLS
      await page.goto("/admin/audit-logs");
      await expect(page.getByTestId("audit-logs-list")).toBeVisible();
      await expect(page.getByTestId("audit-logs-list")).toContainText(/order status changed/i);
    } finally {
      await cleanupOrderNumbers(refs);
    }
  });

  test("S24 Responsive widths — zero horizontal overflow from 320px to desktop and mobile cart bar never covers footer", async ({ browser }) => {
    const widths = [320, 375, 390, 430, 768, 1024, 1440];
    for (const w of widths) {
      const ctx = await browser.newContext({
        baseURL: BASE_URL,
        viewport: { width: w, height: 860 },
        reducedMotion: "reduce"
      });
      const p = await ctx.newPage();
      for (const routePath of ["/", "/menu", "/about", "/visit"]) {
        await p.goto(`${BASE_URL}${routePath}`, { waitUntil: "domcontentloaded" });
        await p.waitForTimeout(300);
        const overflow = await p.evaluate(() => {
          const docWidth = document.documentElement.scrollWidth;
          const winWidth = window.innerWidth;
          return { docWidth, winWidth };
        });
        expect(overflow.docWidth, `horizontal overflow on ${routePath} at ${w}px: doc=${overflow.docWidth}`).toBeLessThanOrEqual(overflow.winWidth);
        if (routePath === "/") {
          const clippedHero = await p.evaluate((vw) => {
            const bad: string[] = [];
            const sel = '[data-testid="hero-section"] h1, [data-testid="hero-section"] .font-urdu, [data-testid="hero-order-online"], [data-testid="hero-call-now"]';
            for (const el of Array.from(document.querySelectorAll(sel))) {
              const r = el.getBoundingClientRect();
              if (r.width > 0 && (r.left < -1 || r.right > vw + 1)) {
                bad.push(`${el.tagName}(${Math.round(r.left)}..${Math.round(r.right)} > ${vw})`);
              }
            }
            return bad;
          }, w);
          expect(clippedHero, `visually clipped hero content on ${routePath} at ${w}px`).toEqual([]);
        }
      }
      await ctx.close();
    }

    // Mobile cart bar clearance: fixed bottom cart bar must not overlap footer copyright text
    const mctx = await browser.newContext({ viewport: { width: 375, height: 780 } });
    const mp = await mctx.newPage();
    await mp.goto(`${BASE_URL}/menu`, { waitUntil: "domcontentloaded" });
    await mp.locator('[data-dish-name="Chicken Biryani"]').first().locator('button[data-testid^="open-dish-"]').click();
    await mp.getByTestId("dish-add-to-cart").click();
    await mp.keyboard.press("Escape");
    await expect(mp.getByTestId("mobile-cart-bar")).toBeVisible();
    await mp.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await mp.waitForTimeout(400);
    const barBox = await mp.getByTestId("mobile-cart-bar").boundingBox();
    const footerCopyBox = await mp.locator("footer").getByText(/© \d{4}/).boundingBox();
    expect(barBox).not.toBeNull();
    expect(footerCopyBox).not.toBeNull();
    const overlapsVertically =
      barBox!.y < footerCopyBox!.y + footerCopyBox!.height &&
      barBox!.y + barBox!.height > footerCopyBox!.y;
    expect(overlapsVertically, "mobile fixed cart bar overlaps footer copyright").toBe(false);
    await mctx.close();
  });
});
