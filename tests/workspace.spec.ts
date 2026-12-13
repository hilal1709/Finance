import { expect, test, type Page } from "@playwright/test";

async function navigate(page: Page, name: string) {
  const menu = page.getByRole("button", { name: "Buka navigasi" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("button", { name, exact: true }).click();
}

async function choose(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Antrean kerja Accounting" })).toBeVisible();
});

test("Ledger Editorial palette, simulation disclosure, and working search shortcut", async ({ page }) => {
  const colors = await page.locator("html").evaluate((node) => {
    const style = getComputedStyle(node);
    return ["--primary", "--success", "--paper", "--warning", "--danger"].map((token) => style.getPropertyValue(token).trim().toLowerCase());
  });
  expect(colors).toEqual(["#246eb9", "#4cb944", "#fdfffc", "#f5ee9e", "#f06543"]);
  const primaryAction = page.getByRole("button", { name: "Buat pekerjaan", exact: true });
  await expect(primaryAction).toHaveCSS("background-color", "rgb(36, 110, 185)");
  await expect(primaryAction).toHaveCSS("color", "rgb(253, 255, 252)");
  await expect(page.getByText("DATA SIMULASI", { exact: true })).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("textbox", { name: "Cari pekerjaan", exact: true })).toBeFocused();
  await expect(page.getByRole("textbox", { name: "Cari pekerjaan", exact: true })).toHaveAttribute("data-slot", "input");
  await page.getByRole("textbox", { name: "Cari pekerjaan", exact: true }).fill("tidak-ada-pekerjaan");
  await expect(page.getByText("Tidak ada pekerjaan sesuai pencarian.")).toBeVisible();
});

test("task filter and empty state", async ({ page }) => {
  await navigate(page, "Tugas & workload");
  await expect(page.getByRole("textbox")).toHaveCount(1);
  await page.getByRole("textbox", { name: "Cari pekerjaan" }).fill("Nadia");
  await expect(page.locator(".priority-table tbody tr")).toHaveCount(2);
  await page.getByRole("textbox", { name: "Cari pekerjaan" }).clear();
  await choose(page, "Filter status", "Waiting / Blocked");
  await expect(page.locator(".priority-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".priority-table")).toContainText("Validasi mapping equipment");
  await choose(page, "Filter status", "Completed");
  await expect(page.getByText("Tidak ada pekerjaan sesuai pencarian.")).toBeVisible();
});

test("asset exception filter, details, and empty search", async ({ page }) => {
  await navigate(page, "Asset 360");
  await expect(page.getByRole("textbox")).toHaveCount(1);
  await choose(page, "Filter pemetaan", "Perlu review");
  await expect(page.getByRole("combobox", { name: "Filter pemetaan" })).toContainText("Perlu review");
  await expect(page.locator(".data-table tbody tr")).toHaveCount(1);
  const detail = page.getByRole("button", { name: "Lihat detail AS-100748" });
  await detail.click();
  await expect(page.getByRole("dialog")).toHaveAttribute("data-slot", "sheet-content");
  await expect(page.getByRole("dialog")).toContainText("Packaging Line Sensor");
  await expect(page.getByRole("dialog")).toContainText("EQ-450812");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(detail).toBeFocused();
  await page.getByRole("textbox", { name: "Cari aset", exact: true }).fill("tidak-ada-aset");
  await expect(page.getByText("Tidak ada aset sesuai pencarian atau filter.")).toBeVisible();
  const banner = page.getByRole("note").filter({ hasText: "Master SAP tetap sumber utama" });
  await expect(banner.locator('[data-icon="warning"]')).toBeVisible();
  await banner.getByRole("button", { name: "Tutup banner" }).click();
  await expect(banner).toHaveCount(0);
});

test("Aceternity period selection preserves keyboard behavior", async ({ page }) => {
  await navigate(page, "Cost analytics");
  await page.getByRole("tab", { name: "YoY", exact: true }).click();
  await expect(page.getByRole("tab", { name: "YoY", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "YTD", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Akumulasi biaya" })).toBeVisible();
  await page.keyboard.press("Home");
  await expect(page.getByRole("tab", { name: "MoM", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "YTD", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Akumulasi biaya" })).toBeVisible();
  await choose(page, "Periode analisis", "September 2026");
  await expect(page.getByRole("heading", { name: "Rincian periode belum tersedia" })).toBeVisible();
});

test("task modal keeps input after a failed save and announces the error", async ({ page }) => {
  await page.route("**/api/tasks", (route) => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Masuk ke workspace agar pekerjaan tersimpan." }) }));
  await page.getByRole("button", { name: "Buat pekerjaan", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAttribute("data-slot", "dialog-content");
  await expect.poll(() => dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await expect(dialog.getByRole("textbox", { name: "Nama pekerjaan" })).toHaveAttribute("data-slot", "input");
  await expect(dialog.getByRole("button", { name: "Simpan pekerjaan", exact: true })).toBeDisabled();
  const title = dialog.getByRole("textbox", { name: "Nama pekerjaan" });
  await title.fill("  ");
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(dialog.getByRole("alert")).toContainText("selain spasi");
  await title.fill("Review akun simulasi");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await Promise.all([
    page.waitForResponse((response) => response.url().endsWith("/api/tasks") && response.status() === 401),
    dialog.getByRole("button", { name: "Simpan pekerjaan", exact: true }).click(),
  ]);
  await expect(dialog.getByRole("alert")).toContainText("Masuk ke workspace");
  await expect(dialog.getByRole("textbox", { name: "Nama pekerjaan" })).toHaveValue("Review akun simulasi");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Buat pekerjaan", exact: true })).toBeFocused();
});

test("a pending task stays in the dialog until the request succeeds", async ({ page }) => {
  let finishRequest!: () => void;
  const pending = new Promise<void>((resolve) => { finishRequest = resolve; });
  await page.route("**/api/tasks", async (route) => {
    await pending;
    await route.fulfill({ json: { task: { id: "test-12345678" } } });
  });
  const trigger = page.getByRole("button", { name: "Buat pekerjaan", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  const taskName = "Rekonsiliasi snapshot uji";
  await dialog.getByRole("textbox", { name: "Nama pekerjaan" }).fill(taskName);
  await dialog.getByRole("button", { name: "Simpan pekerjaan", exact: true }).click();
  try {
    const submit = dialog.getByRole("button", { name: "Menyimpan…" });
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveAttribute("aria-busy", "true");
  await expect(submit.locator('.pending-spinner.d-loading')).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Batal" })).toBeDisabled();
    await expect(page.locator(".toast-viewport")).toHaveCount(0);
  } finally {
    finishRequest();
  }
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator(".priority-table").getByText(taskName, { exact: true })).toBeVisible();
  const toast = page.locator(".toast-viewport");
  await expect(toast.getByRole("status")).toContainText("Pekerjaan tersimpan");
  await toast.getByRole("button", { name: "Tutup notifikasi" }).click();
  await expect(toast).toHaveCount(0);
});

test("manual notice carousel and dismiss", async ({ page }) => {
  const carousel = page.getByRole("region", { name: "Sumber SAP · Oktober 2026" });
  await expect(carousel.getByRole("group", { name: "1 dari 2" })).toContainText("General Ledger & Cost Center");
  await expect(carousel.getByRole("button", { name: "Tinjau aset" })).toHaveCount(0);
  await page.getByRole("button", { name: "Sumber berikutnya" }).click();
  await expect(carousel.getByRole("group", { name: "2 dari 2" })).toContainText("Master equipment");
  await expect(carousel.locator(".notice-position i").nth(1)).toHaveAttribute("data-current", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Sumber sebelumnya" }).click();
  await expect(carousel.getByRole("group", { name: "1 dari 2" })).toBeVisible();
  await page.getByRole("button", { name: "Tutup sumber data", exact: true }).click();
  await expect(carousel).toHaveCount(0);
});

test("informational toast timeout pauses for keyboard focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  const notification = page.getByRole("button", { name: "Notifikasi", exact: true });
  await notification.click();
  const toast = page.locator(".toast-viewport");
  await expect(toast.getByRole("status")).toContainText("Belum ada notifikasi baru.");
  await toast.getByRole("button", { name: "Tutup notifikasi" }).focus();
  await page.clock.fastForward(6500);
  await expect(toast).toBeVisible();
  await notification.focus();
  await page.clock.fastForward(6500);
  await expect(toast).toHaveCount(0);
});

test("import illustration loads locally and upload is gated", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await navigate(page, "Impor data");
  const illustration = page.getByRole("img", { name: "Kolom pada berkas sumber dipasangkan dengan kolom tujuan" });
  await illustration.scrollIntoViewIfNeeded();
  await expect(illustration).toBeVisible();
  await expect.poll(() => illustration.locator("svg path").count()).toBeGreaterThan(12);
  await expect(page.getByRole("button", { name: "Tampilkan pratinjau" })).toBeDisabled();
  await navigate(page, "Cost analytics");
  await expect(page.locator(".cost-chart canvas").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("Lordicon loads locally and leaves static controls for reduced motion", async ({ page }) => {
  const bell = page.getByRole("button", { name: "Notifikasi" }).locator('[data-icon="bell"]');
  await expect(bell).toHaveAttribute("aria-hidden", "true");
  await expect(bell).toHaveAttribute("data-ready", "true");
  await expect(bell.locator("lord-icon")).toHaveAttribute("src", "/lordicon/bell.json");
  await expect(bell.locator("lord-icon")).toBeVisible();
  await expect(page.locator(".icon-credit")).toHaveAttribute("href", "https://lordicon.com/");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(bell.locator("lord-icon")).toHaveCount(0);
  await expect(bell.locator("svg")).toBeVisible();
  await page.goto("/login");
  await expect(page.locator(".icon-credit")).toBeVisible();
  await page.getByLabel("Kata sandi", { exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Masuk", exact: true })).toBeFocused();
  await expect(page.locator('.login-submit [data-icon="arrow"]')).toHaveCSS("transform", "none");
});

test("the modal select supports keyboard and Escape only closes the current layer", async ({ page }) => {
  await page.getByRole("button", { name: "Buat pekerjaan", exact: true }).click();
  const section = page.getByRole("combobox", { name: "Section" });
  await section.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.locator(".select-indicator")).toBeEmpty();
  await page.keyboard.press("Escape");
  await expect(section).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(section).toContainText("External Reporting");
});

test("login uses shared shadcn inputs and submit button", async ({ page }) => {
  await page.goto("/login?error=credentials");
  const email = page.getByRole("textbox", { name: "Email kerja" });
  await expect(email).toHaveAttribute("data-slot", "input");
  await expect(email).toHaveAttribute("type", "email");
  await expect(page.getByLabel("Kata sandi", { exact: true })).toHaveAttribute("data-slot", "input");
  await expect(page.getByLabel("Kata sandi", { exact: true })).toHaveAttribute("type", "password");
  await expect(page.getByRole("button", { name: "Masuk", exact: true })).toHaveAttribute("data-slot", "button");
  await expect(page.getByText("Email atau kata sandi tidak cocok, atau akun sedang nonaktif.")).toBeVisible();
  await email.fill("accounting@example.com");
  await page.getByLabel("Kata sandi", { exact: true }).fill("test-password");
  await expect(email).toHaveValue("accounting@example.com");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByRole("link", { name: "Kembali ke pratinjau" }).click();
  await expect(page.getByRole("heading", { name: "Antrean kerja Accounting" })).toBeVisible();
});

test("all workspace modules share shadcn primitives and Aceternity surfaces", async ({ page }) => {
  test.setTimeout(60_000);
  const modules = [
    ["Command center", "Antrean kerja Accounting"],
    ["Tugas & workload", "Pekerjaan tim"],
    ["Asset 360", "Mapping aset & equipment"],
    ["Cost analytics", "Analisis biaya"],
    ["Impor data", "Impor data SAP"],
    ["Tim & akses", "Tim Accounting"],
  ];
  for (const [name, heading] of modules) {
    await navigate(page, name);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(page.locator(".page-content [data-slot=card]").first()).toHaveAttribute("data-aceternity", "card-hover-effect");
    await expect(page.locator('lord-icon:not([src^="/lordicon/"])')).toHaveCount(0);
    await expect(page.locator(".page-content button:not([data-slot]), .page-content input:not([data-slot]):not([type=hidden]):not([aria-hidden=true]), .page-content select:not([data-slot]), .page-content table:not([data-slot])")).toHaveCount(0);
    const original = page.viewportSize()!;
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), { message: `overflow in ${name} at ${width}px` }).toBe(false);
      if (name === "Cost analytics") {
        const controls = page.locator(".studio-analytics-controls");
        await expect.poll(() => controls.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
      }
      if (name === "Impor data" && width <= 900) {
        await expect.poll(() => page.locator(".import-layout > [data-slot=card]").first().evaluate((node) => node.getBoundingClientRect().width)).toBeGreaterThan(width * 0.7);
      }
    }
    await page.setViewportSize(original);
  }
  const capacity = page.getByRole("progressbar", { name: "Kapasitas Nadia Putri", exact: true }).first();
  await expect(capacity).toHaveAttribute("aria-valuenow", "88");
  await expect(capacity).toHaveAttribute("aria-valuemax", "100");
  await expect(page.getByRole("progressbar", { name: "Kapasitas Rizky Ananda", exact: true })).toHaveAttribute("aria-valuetext", "31 dari 40 jam · 78%");
});

test("Aceternity file upload validates, removes, and preserves input on failed preview", async ({ page }) => {
  await navigate(page, "Impor data");
  const upload = page.locator("[data-aceternity=file-upload]");
  const input = upload.locator("input[type=file]");
  await expect(upload.locator(".file-upload-tile")).toHaveCSS("display", "grid");
  const preview = page.getByRole("button", { name: "Tampilkan pratinjau" });
  await input.setInputFiles({ name: "catatan.txt", mimeType: "text/plain", buffer: Buffer.from("not a snapshot") });
  await expect(upload.getByRole("alert")).toContainText("Format tidak didukung");
  await expect(preview).toBeDisabled();
  await input.setInputFiles({ name: "snapshot.csv", mimeType: "text/csv", buffer: Buffer.from("account,amount\n6102,100\n") });
  await expect(upload).toContainText("snapshot.csv");
  await expect(upload.locator(".file-upload-tile")).toHaveCSS("display", "grid");
  await expect(upload.getByRole("alert")).toHaveCount(0);
  await expect(preview).toBeEnabled();
  await page.route("**/api/imports/preview", (route) => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Masuk untuk meninjau snapshot." }) }));
  await preview.click();
  const errorToast = page.locator(".toast-viewport").getByRole("alert");
  await expect(errorToast).toContainText("Masuk untuk meninjau snapshot.");
  await expect(page.getByText("Masuk untuk meninjau snapshot.", { exact: true })).toHaveCount(1);
  await expect(page.locator(".toast-card.error .toast-icon")).toHaveCSS("background-color", "rgb(240, 101, 67)");
  await page.clock.fastForward(6500);
  await expect(errorToast).toBeVisible();
  await expect(upload).toContainText("snapshot.csv");
  await upload.getByRole("button", { name: "Hapus berkas" }).click();
  await expect(preview).toBeDisabled();
  await expect(upload).not.toContainText("snapshot.csv");
  await expect(errorToast).toHaveCount(0);
  await upload.locator(".dropzone").evaluate((node) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["account,amount\n6102,200"], "dropped.csv", { type: "text/csv" }));
    node.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  });
  await expect(upload).toContainText("dropped.csv");
  await expect(preview).toBeEnabled();
});

test("chart data disclosures remain keyboard accessible", async ({ page }) => {
  await navigate(page, "Cost analytics");
  const trigger = page.getByRole("button", { name: "Lihat angka grafik" });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("table", { name: "Data simulasi · Rp miliar", exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("responsive widths and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const cards = page.locator(".studio-brief-grid .metric-card");
  await expect(cards).toHaveCount(4);
  const meters = cards.locator(".dot-meter");
  expect(await meters.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-percent"))))
    .toEqual(["91", "14", "69", "25"]);
  await expect(meters.first()).toHaveCSS("animation-name", "none");
  await expect(cards.nth(2)).toContainText("111 dari 160 jam");
  expect(await cards.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor)))
    .toEqual(["rgb(76, 185, 68)", "rgb(253, 255, 252)", "rgb(245, 238, 158)", "rgb(240, 101, 67)"]);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => cards.evaluateAll((nodes) => new Set(nodes.map((node) => node.getBoundingClientRect().top)).size))
      .toBe(width <= 760 ? 2 : 1);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), { message: `document overflow at ${width}px` }).toBe(false);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".task-queue-panel tbody tr").first()).toBeInViewport();
  await page.getByRole("button", { name: "Buka navigasi" }).click();
  await expect(page.getByRole("dialog", { name: "Menu workspace" })).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Buka tim dan akses" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Buka navigasi" })).toBeFocused();
});

test("Ledger Editorial runs the four motion libraries on every page", async ({ page }) => {
  test.setTimeout(100_000);
  const surfaces = [
    ["Command center", "Antrean kerja Accounting", "Sumber SAP · Oktober 2026", "Sumber berikutnya"],
    ["Tugas & workload", "Pekerjaan tim", "Panduan status", "Panel berikutnya"],
    ["Asset 360", "Mapping aset & equipment", "Status pemetaan", "Panel berikutnya"],
    ["Cost analytics", "Analisis biaya", "Panduan perbandingan", "Panel berikutnya"],
    ["Impor data", "Impor data SAP", "Panduan impor", "Panel berikutnya"],
    ["Tim & akses", "Tim Accounting", "Peran & akses", "Panel berikutnya"],
    ["Login", "Masuk ke workspace", "Pratinjau workspace", "Panel berikutnya"],
  ] as const;
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  for (const [route, heading, title, next] of surfaces) {
    if (route === "Login") await page.goto("/login");
    else await navigate(page, route);
    const surface = page.locator("[data-studio-page]").filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
    await expect(surface).toHaveAttribute("data-entry-animated", "true");
    const reveal = surface.locator('[data-aos="studio-reveal"]');
    await expect(reveal).toBeVisible();
    await reveal.scrollIntoViewIfNeeded();
    await expect(reveal).toHaveClass(/\baos-animate\b/);
    const carousel = surface.getByRole("region", { name: title });
    await carousel.getByRole("button", { name: next }).click();
    await expect(carousel.getByRole("group", { name: /^2 dari/ })).toBeVisible();
    await expect(surface).toHaveAttribute("data-feedback-animated", "true");
    if (route === "Cost analytics") await expect(surface.getByRole("tab", { name: "YoY" })).toHaveAttribute("aria-selected", "true");
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  const surface = page.locator("[data-studio-page]");
  await expect(surface).not.toHaveAttribute("data-entry-animated", "true");
  const carousel = surface.getByRole("region", { name: "Pratinjau workspace" });
  await expect.poll(() => carousel.locator(".swiper").evaluate((node) => (node as HTMLElement & { swiper?: { params: { speed: number } } }).swiper?.params.speed)).toBe(0);
  await carousel.getByRole("button", { name: "Panel berikutnya" }).click();
  await expect(carousel.getByRole("group", { name: "3 dari 3" })).toBeVisible();
  await expect(surface).not.toHaveAttribute("data-feedback-animated", "true");
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.getByRole("button", { name: "Masuk", exact: true })).toBeInViewport();
    await expect(page.getByRole("textbox", { name: "Email kerja" })).toBeInViewport();
    await expect.poll(() => page.locator(".studio-login .accounting-illustration").evaluate((node) => node.getBoundingClientRect().width)).toBeLessThan(width);
  }
  await page.goto("/");
  await navigate(page, "Tugas & workload");
  await navigate(page, "Command center");
  await expect(page.locator("[data-studio-page]")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("the overview carousel can be swiped without auto-advancing", async ({ page, isMobile }) => {
  const carousel = page.getByRole("region", { name: "Sumber SAP · Oktober 2026" });
  const slides = carousel.locator(".swiper");
  await expect(slides).toHaveClass(/swiper-initialized/);
  await slides.scrollIntoViewIfNeeded();
  const box = (await slides.boundingBox())!;
  const start = { x: box.x + box.width * 0.8, y: box.y + 22 };
  const end = { x: box.x + box.width * 0.17, y: start.y };
  if (isMobile) {
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
    for (let step = 1; step <= 5; step++) {
      const x = start.x + (end.x - start.x) * step / 5;
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: start.y }] });
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await touch.detach();
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 10 });
    await page.mouse.up();
  }
  await expect(carousel.getByRole("group", { name: "2 dari 2" })).toBeVisible();
  await page.clock.fastForward(6000);
  await expect(carousel.getByRole("group", { name: "2 dari 2" })).toBeVisible();
});

test("source column follows the mapped field without moving keyboard focus", async ({ page }) => {
  const headers = ["Dokumen", "Unit kerja", "Periode", "Pemasok", "Kategori", "Kode perusahaan", "Jumlah", "Pusat biaya", "Akun buku besar"];
  await page.route("**/api/imports/preview", (route) => route.fulfill({
    json: { headers, preview: [{ Dokumen: "SAP-1", "Akun buku besar": "6102" }], rowCount: 1, validCount: 1,
      requiredFields: ["doc", "account"], missing: [], suggestedMapping: { doc: "Dokumen", account: "Akun buku besar" }, type: "FINANCIAL_LINES" },
  }));
  await navigate(page, "Impor data");
  await page.locator('input[type="file"]').setInputFiles({ name: "snapshot.csv", mimeType: "text/csv", buffer: Buffer.from("doc,account\nSAP-1,6102") });
  await page.getByRole("button", { name: "Tampilkan pratinjau" }).click();
  const table = page.getByRole("region", { name: "Contoh data sumber" });
  const account = page.getByRole("combobox", { name: "account", exact: true });
  await page.getByRole("combobox", { name: "doc", exact: true }).focus();
  await expect(table.locator("td[data-traced]")).toHaveText("SAP-1");
  await page.keyboard.press("Tab");
  await expect(account).toBeFocused();
  await expect(table.locator("th[data-traced]")).toHaveText("Akun buku besar");
  await expect(table.locator("td[data-traced]")).toHaveText("6102");
  await expect.poll(() => table.evaluate((node) => {
    const column = node.querySelector("th[data-traced]")!.getBoundingClientRect();
    const region = node.getBoundingClientRect();
    return column.left >= region.left - 1 && column.right <= region.right + 1;
  })).toBe(true);
  await choose(page, "account", "Pilih kolom sumber");
  await expect(table.locator("td[data-traced]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Konfirmasi impor", exact: true })).toBeDisabled();
});

test("import shows each stage and confirms a validated preview", async ({ page }) => {
  await page.route("**/api/imports/preview", (route) => route.fulfill({
    json: { headers: ["account"], preview: [{ account: "6102" }], rowCount: 1, validCount: 1, requiredFields: ["account"], missing: ["account"], suggestedMapping: {}, type: "FINANCIAL_LINES" },
  }));
  await page.route("**/api/imports/commit", async (route) => {
    expect(route.request().postData()).toContain('{"account":"account"}');
    await route.fulfill({ json: { validCount: 1 } });
  });
  await navigate(page, "Impor data");
  await expect(page.locator(".studio-steps [aria-current]")).toContainText("Unggah berkas");
  await page.locator('input[type="file"]').setInputFiles({ name: "snapshot.csv", mimeType: "text/csv", buffer: Buffer.from("account\n6102\n") });
  await page.getByRole("button", { name: "Tampilkan pratinjau" }).click();
  const confirm = page.getByRole("button", { name: "Konfirmasi impor", exact: true });
  await expect(confirm).toBeDisabled();
  await expect(page.locator(".studio-steps [aria-current]")).toContainText("Petakan kolom");
  await expect(page.getByRole("heading", { name: "Kolom wajib" })).toBeVisible();
  await expect(page.getByText("Wajib", { exact: true })).toHaveCount(0);
  const stepColors = await page.locator(".studio-steps li").evaluateAll((steps) =>
    steps.map((step) => getComputedStyle(step, "::after").backgroundColor)
  );
  expect(stepColors.slice(0, 2)).toEqual(["rgb(76, 185, 68)", "rgb(36, 110, 185)"]);
  await choose(page, "account", "account");
  await expect(page.locator(".mapping-preview td[data-traced]")).toHaveText("6102");
  await expect(page.locator(".studio-steps [aria-current]")).toContainText("Tinjau data");
  await confirm.click();
  await expect(page.locator(".toast-viewport").getByRole("status")).toContainText("1 baris valid");
  await expect(page.locator(".studio-steps [aria-current]")).toContainText("Unggah berkas");
});

test("period and filter feedback respect the motion preference", async ({ page }) => {
  await navigate(page, "Cost analytics");
  const figure = page.locator(".studio-cost-figures dd").first();
  await page.getByRole("tab", { name: "YoY" }).click();
  await expect(figure).toHaveCSS("animation-name", "ledger-entry");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("tab", { name: "YTD" }).click();
  await expect(figure).toHaveCSS("animation-name", "none");
  await navigate(page, "Tugas & workload");
  await choose(page, "Filter status", "Completed");
  const tray = page.locator('[data-scene="tasks"]');
  await tray.scrollIntoViewIfNeeded();
  await expect(tray.locator("svg")).toBeVisible();
});
