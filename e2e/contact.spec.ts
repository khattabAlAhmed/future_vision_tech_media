import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Spec 0016 on the test seed (`npm run seed`, or `npm run offline:content`):
// WhatsApp 967700000001 (Saudi 966500000001), email test@example.com. The
// dev server runs without Neon and Zoho credentials, so a valid request
// ends in the "failed" state (AC-5); storing and mailing are covered by
// src/lib/leads/handle.test.ts and the @live checks.

const hasLeadServices = Boolean(
  process.env.DATABASE_URL || process.env.SMTP_HOST,
);

const form = (page: Page) =>
  page.locator("form").filter({
    has: page.locator('input[name="edition"]'),
  });

/** Moves the fill time stamp back, as if the visitor took their time. */
async function pastFillTime(page: Page) {
  await form(page).getByLabel("Your name").focus();
  await page
    .locator('input[name="startedAt"]')
    .evaluate((input: HTMLInputElement) => {
      input.value = String(Date.now() - 10_000);
    });
}

/** Waits until React owns the form, so a press is not a plain HTML post. */
async function hydrated(page: Page) {
  await expect
    .poll(() =>
      form(page)
        .locator("button[type=submit]")
        .evaluate((node) =>
          Object.keys(node).some((key) => key.startsWith("__react")),
        ),
    )
    .toBe(true);
}

async function fillValid(page: Page) {
  const contact = form(page);
  await contact.getByLabel("Your name").fill("Sara Ahmed");
  await contact.getByLabel("Email").fill("sara@example.com");
  await contact.getByText("Tech and media", { exact: true }).click();
  await contact
    .getByLabel("Tell us about the project")
    .fill("A new portal and a launch film for our clinic network.");
  await contact.getByText("I agree that Future Vision contacts me").click();
}

test.describe("contact page", () => {
  for (const [url, number, name] of [
    ["/en/contact", "967700000001", "Contact"],
    ["/sa/contact", "966500000001", "تواصل معنا"],
  ] as const) {
    // covers: AC-1
    test(`${url} has the real direct channels`, async ({ page }) => {
      await page.goto(url);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
      const main = page.getByRole("main");
      const whatsapp = main.locator("a[href^='https://wa.me/']");
      await expect(whatsapp).toHaveCount(1);
      expect(
        new URL((await whatsapp.getAttribute("href")) ?? "").pathname,
      ).toBe(`/${number}`);
      await expect(
        main.locator("a[href='mailto:test@example.com']"),
      ).toHaveCount(1);
      await expect(main.locator("a[href='#']")).toHaveCount(0);
    });
  }

  // covers: AC-2
  test("empty fields get a message each, and focus moves to the first", async ({
    page,
  }) => {
    await page.goto("/en/contact");
    await form(page).getByRole("button", { name: "Send request" }).click();
    await expect(
      page.getByText("Some fields need your attention."),
    ).toBeVisible();
    const contact = form(page);
    await expect(contact.getByText("Enter your name.")).toBeVisible();
    await expect(
      contact.getByText("Enter an email or a phone number so we can reply."),
    ).toBeVisible();
    await expect(contact.getByText("Choose what you need.")).toBeVisible();
    await expect(
      contact.getByText("Tell us a little about the project."),
    ).toBeVisible();
    await expect(
      contact.getByText("Agree to be contacted so we can reply."),
    ).toBeVisible();
    await expect(contact.getByLabel("Your name")).toBeFocused();
  });

  // covers: AC-2
  test("invalid values keep what was typed, in Arabic too", async ({
    page,
  }) => {
    await page.goto("/ar/contact");
    const contact = form(page);
    await contact.getByLabel("اسمك").fill("سارة");
    await contact.getByLabel("البريد الإلكتروني").fill("not-an-email");
    await contact.getByLabel("حدّثنا عن المشروع").fill("قصير");
    await contact.getByRole("button", { name: "أرسل الطلب" }).click();
    await expect(
      contact.getByText("اكتب بريدًا مثل name@example.com."),
    ).toBeVisible();
    await expect(
      contact.getByText("اكتب 20 حرفًا على الأقل لنفهم المشروع."),
    ).toBeVisible();
    await expect(contact.getByLabel("اسمك")).toHaveValue("سارة");
    await expect(contact.getByLabel("حدّثنا عن المشروع")).toHaveValue("قصير");
    await expect(contact.getByLabel("البريد الإلكتروني")).toBeFocused();
  });

  // covers: AC-4
  test("a filled honeypot answers as sent, with no reference", async ({
    page,
  }) => {
    await page.goto("/en/contact");
    await pastFillTime(page);
    await fillValid(page);
    await page
      .locator('input[name="website"]')
      .evaluate((input: HTMLInputElement) => {
        input.value = "https://spam.example";
      });
    await form(page).getByRole("button", { name: "Send request" }).click();
    const done = page.getByRole("heading", {
      name: "Thank you, your request is with us.",
    });
    await expect(done).toBeFocused();
    await expect(page.getByText("Your reference")).toHaveCount(0);
  });

  // covers: AC-5
  test("with no database or mail, the visitor gets the direct channels", async ({
    page,
  }) => {
    test.skip(hasLeadServices, "Needs a server without lead credentials.");
    await page.goto("/sa-en/contact");
    await pastFillTime(page);
    await fillValid(page);
    await form(page).getByRole("button", { name: "Send request" }).click();
    const alert = form(page).getByRole("alert");
    await expect(alert).toContainText("could not be sent right now");
    await expect(
      alert.locator("a[href^='https://wa.me/966500000001']"),
    ).toHaveCount(1);
    await expect(alert.locator("a[href^='mailto:']")).toHaveCount(1);
    await expect(form(page).getByLabel("Your name")).toHaveValue("Sara Ahmed");
    await expect(page.locator("body")).not.toContainText(/Error:|stack|ECONN/);
  });

  // covers: AC-2, AC-5, AC-8, AC-12 (the network drops mid send). Every send
  // is aborted in the browser, and the honeypot is filled too, so no lead can
  // be stored.
  test("a dropped send keeps the page, everything typed, and offers the direct channels", async ({
    page,
  }) => {
    let aborted = 0;
    const sendIds: (string | undefined)[] = [];
    await page.route("**/contact", (route) => {
      if (route.request().method() !== "POST") return route.continue();
      const body = route.request().postDataBuffer()?.toString("utf8") ?? "";
      sendIds.push(/name="[^"]*sendId"\s+([0-9a-f-]{36})\s/.exec(body)?.[1]);
      aborted += 1;
      return route.abort("internetdisconnected");
    });
    const logged: string[] = [];
    page.on("console", (message) => logged.push(message.text()));
    await page.goto("/en/contact");
    await hydrated(page);
    await pastFillTime(page);
    await fillValid(page);
    const contact = form(page);
    await contact.getByLabel(/^Phone/).fill("+967 700 000 009");
    await page
      .locator('input[name="website"]')
      .evaluate((input: HTMLInputElement) => {
        input.value = "https://spam.example";
      });

    const send = contact.getByRole("button", { name: "Send request" });
    // Twice: a retry that also drops must not lose anything either.
    for (const attempt of [1, 2]) {
      await send.click();
      await expect.poll(() => aborted).toBe(attempt);
      const alert = contact.getByRole("alert");
      await expect(alert).toContainText("could not be sent right now");
      await expect(alert).toBeInViewport();
      await expect(alert.locator('[data-art="icon-failed"]')).toBeVisible();
      await expect(
        alert.locator("a[href^='https://wa.me/967700000001']"),
      ).toHaveCount(1);
      await expect(alert.locator("a[href^='mailto:']")).toHaveCount(1);
      await expect(send).toBeEnabled();

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Contact",
      );
      await expect(contact.getByLabel("Your name")).toHaveValue("Sara Ahmed");
      await expect(contact.getByLabel("Email")).toHaveValue("sara@example.com");
      await expect(contact.getByLabel(/^Phone/)).toHaveValue(
        "+967 700 000 009",
      );
      await expect(contact.getByLabel("Tell us about the project")).toHaveValue(
        "A new portal and a launch film for our clinic network.",
      );
      await expect(
        contact.getByRole("radio", { name: "Tech and media" }),
      ).toBeChecked();
      await expect(contact.getByRole("checkbox")).toBeChecked();
    }
    // The retry carries the first send's id, so the server knows it.
    expect(sendIds[0]).toBeTruthy();
    expect(sendIds[1]).toBe(sendIds[0]);
    // An edit makes it a new request.
    await contact.getByLabel(/^Company/).fill("Clinic network");
    await send.click();
    await expect.poll(() => aborted).toBe(3);
    expect(sendIds[2]).toBeTruthy();
    expect(sendIds[2]).not.toBe(sendIds[0]);
    await expect(contact.getByRole("alert")).toBeVisible();
    await expect(send).toBeEnabled();
    expect(logged.join("\n")).not.toMatch(/Sara|sara@|700 000 009|clinic/);

    // Back online, the same form sends (the honeypot answers "sent").
    await page.unrouteAll();
    await send.click();
    await expect(
      page.getByRole("heading", {
        name: "Thank you, your request is with us.",
      }),
    ).toBeFocused();
  });

  for (const [url, theme] of [
    ["/en/contact", "dark"],
    ["/sa/contact", "light"],
  ] as const) {
    // covers: AC-7
    test(`${url} (${theme}): axe finds no violations, idle and with errors`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        {
          name: "fv_theme",
          value: theme,
          url: baseURL ?? "http://localhost:3000",
        },
      ]);
      await page.goto(url);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await form(page).locator("button[type=submit]").click();
      await expect(
        form(page).locator('[aria-invalid="true"]').first(),
      ).toBeFocused();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
});

test.describe("contact page without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // covers: AC-2 (the form sends and shows its errors before hydration)
  test("an empty send shows the errors from the server", async ({ page }) => {
    await page.goto("/en/contact");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(
      page.getByText("Some fields need your attention."),
    ).toBeVisible();
    await expect(page.getByText("Enter your name.")).toBeVisible();
  });
});
