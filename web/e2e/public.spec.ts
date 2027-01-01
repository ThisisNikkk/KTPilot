import { expect, test } from "@playwright/test";
import { orders } from "../sample.json";

test("public story connects the proposal to approved evidence and resets", async ({
  page,
}) => {
  await page.goto("/");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText(
    "Your code remembers what. KTPilot remembers why.",
  );
  await expect(title).toHaveCSS("font-family", /Host Grotesk/);
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Sign in" }),
  ).toHaveAttribute("href", "/sign-in");
  await page.getByRole("link", { name: "Try interactive demo" }).click();
  const demo = page.getByRole("region", { name: "Orders simulation" });
  await expect(demo).toContainText("Remove the coupon module");
  await expect(demo).not.toContainText(orders.decision.quote);
  await demo.getByRole("button", { name: "Accept suggestion" }).click();
  await expect(demo).toContainText(orders.decision.quote);
  await expect(demo).toContainText(orders.decision.id);
  await expect(demo).toContainText("keep it disabled");
  await expect(
    demo.getByRole("heading", { name: "Revised plan" }),
  ).toBeFocused();
  await demo.getByRole("button", { name: "Replay demo" }).click();
  await expect(demo).not.toContainText(orders.decision.quote);
  await demo.getByRole("button", { name: "Check handover" }).press("Enter");
  await expect(demo).toContainText(orders.decision.location);
  await demo.getByRole("link", { name: "Explore full demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(
    page.getByRole("heading", { name: "Checkout flow" }),
  ).toBeVisible();
  await expect(page.locator(".brand path").first()).toHaveAttribute(
    "fill",
    "#FF5C00",
  );
});

test("narrow public pages include security, reduced motion and sample access", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("img", { name: /knowledge network/i }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Try interactive demo" }).click();
  await page.getByRole("button", { name: "Check handover" }).click();
  await expect(
    page.getByText(orders.decision.quote, { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("link", { name: "Security", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/security$/);
  await expect(page.getByRole("main")).toContainText("membership");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Sample workspace" })
    .click();
  await expect(page).toHaveURL(/\/demo$/);
});

test("the code and decision reconnect in the visible ticket", async ({
  page,
}) => {
  await page.goto("/");
  const ticket = page.getByRole("region", { name: "Orders simulation" });
  await expect(page.locator(".network button")).toHaveCount(0);
  await page.getByRole("link", { name: "Try interactive demo" }).click();
  await ticket.getByRole("button", { name: "Check handover" }).click();
  const source = ticket.getByRole("link", { name: "pricing.py:11" });
  await expect(source).toHaveAttribute(
    "href",
    orders.nodes.find((n) => n.symbol === "calculate_total")!.url,
  );
  await expect(source).toBeInViewport();
  await expect(
    ticket.getByRole("img", { name: "Code linked to ORD-K17" }),
  ).toBeInViewport();
  await ticket.getByRole("button", { name: "Replay demo" }).click();
  await expect(
    ticket.getByRole("img", { name: "Handover disconnected" }),
  ).toBeVisible();
});

test("agent setup is discoverable, copyable and usable on a phone", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  for (const [label, path] of [
    ["Product", "product"],
    ["How it works", "how-it-works"],
    ["MCP server", "mcp"],
  ]) {
    await page.getByRole("button", { name: "Open menu" }).click();
    const link = page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: label, exact: true });
    await expect(link).toBeInViewport();
    await link.click();
    await expect(page).toHaveURL(new RegExp("/" + path + "$"));
    await expect(page.locator('a[aria-current="page"]')).toHaveText(label);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
  }
  const main = page.getByRole("main");
  for (const term of [
    "Connect MCP",
    "30-minute grant",
    "get_task_context",
    "Revoke access",
  ])
    await expect(main).toContainText(term);
  const endpoint = "https://ktpilot.vercel.app/projects/map/context";
  await page.getByRole("button", { name: "Copy server URL" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    endpoint,
  );
  await page.getByRole("button", { name: "Codex", exact: true }).click();
  await page.getByRole("button", { name: "Copy configuration" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    'bearer_token_env_var = "KTPILOT_TOKEN"',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

test("hamburger menu opens with the keyboard and resets across breakpoints", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  const toggle = nav.getByRole("button", { name: "Open menu" });
  const product = nav.getByRole("link", { name: "Product", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(product).toBeHidden();
  await expect(toggle).toBeEnabled();
  await toggle.press("Enter");
  await expect(nav.getByRole("button", { name: "Close menu" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await page.keyboard.press("Tab");
  await expect(product).toBeFocused();
  await expect(nav.locator('a[href="/demo"]')).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await nav.click({ position: { x: 4, y: 180 } });
  await expect(product).toBeHidden();
  await toggle.click();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(nav.getByRole("button")).toHaveCount(0);
  await expect(product).toBeVisible();
  await expect(nav.locator('a[href="/demo"]')).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(toggle).toBeVisible();
  await expect(product).toBeHidden();
});

test("mobile menu covers the viewport without moving the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/mcp");
  const nav = page.getByRole("navigation", { name: "Main" });
  const main = page.locator("main");
  // Measure the resting page after its entrance translation finishes.
  await main.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((motion) => motion.finished));
  });
  const before = await main.boundingBox();
  await nav.getByRole("button", { name: "Open menu" }).click();
  await expect(nav).toHaveCSS("position", "fixed");
  expect(await nav.boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 375,
    height: 812,
  });
  expect((await main.boundingBox())?.y).toBe(before?.y);
  await expect(main).toHaveAttribute("inert", "");
  await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  await nav.getByRole("button", { name: "Close menu" }).click();
  await expect(main).not.toHaveAttribute("inert", "");
  expect((await main.boundingBox())?.y).toBe(before?.y);
});

test("public transitions keep the document and cover the old page until ready", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/how-it-works");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("button", { name: "Open menu" }).click();
  const start = await page.evaluate(() => performance.timeOrigin);
  let release!: () => void;
  const hold = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/mcp*", async (route) => {
    await hold;
    await route.continue();
  });
  const request = page.waitForRequest(
    (r) => new URL(r.url()).pathname === "/mcp",
  );
  const click = nav
    .getByRole("link", { name: "MCP server", exact: true })
    .click({ noWaitAfter: true });
  const pending = await request;
  try {
    expect.soft(pending.isNavigationRequest()).toBe(false);
    await expect
      .soft(nav.getByRole("button", { name: "Close menu" }))
      .toBeVisible({ timeout: 800 });
  } finally {
    release();
  }
  await click;
  await expect(page).toHaveURL(/\/mcp$/);
  await expect(nav.getByRole("button", { name: "Open menu" })).toBeEnabled();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(start);
  await expect(page.getByRole("main")).toHaveCSS(
    "animation-name",
    "pageArrival",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1200, height: 800 });
  await nav.getByRole("link", { name: "Product", exact: true }).click();
  await expect(page).toHaveURL(/\/product$/);
  await expect(page.getByRole("main")).toHaveCSS("animation-name", "none");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "MCP setup guide" })
    .click();
  await expect(page).toHaveURL(/\/mcp$/);
  await nav.getByRole("link", { name: "KTPilot home" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(start);
});

test("Lenis smooths public wheel input and yields to the overlay, reduced motion and demo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/mcp");
  const root = page.locator("html");
  await expect(root).toHaveClass(/\blenis\b/);
  await page.mouse.move(180, 360);
  const frames = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const offsets: number[] = [];
        const record = () => {
          offsets.push(window.scrollY);
          if (scrollY >= 299) resolve(offsets);
          else requestAnimationFrame(record);
        };
        requestAnimationFrame(record);
      }),
  );
  await page.mouse.wheel(0, 300);
  expect((await frames).some((y) => y > 0 && y < 299)).toBe(true);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(root).not.toHaveClass(/\blenis\b/);
  await page.keyboard.press("Escape");
  await expect(root).toHaveClass(/\blenis\b/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root).not.toHaveClass(/\blenis\b/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(root).toHaveClass(/\blenis\b/);
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Sample workspace" })
    .click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(root).not.toHaveClass(/\blenis\b/);
});

test("smooth scrolling defaults on without a footer switch and follows reduced motion", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() =>
    sessionStorage.setItem("ktpilot.smoothScroll", "off"),
  );
  const root = page.locator("html");
  for (const path of ["/", "/mcp"]) {
    await page.goto(path);
    await expect(root).toHaveClass(/\blenis\b/);
    await expect(
      page.getByRole("switch", { name: "Smooth scrolling" }),
    ).toHaveCount(0);
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 400);
    await expect(root).toHaveClass(/lenis-smooth/);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(root).not.toHaveClass(/\blenis\b/);
    await expect(page.getByRole("main")).toHaveCSS("animation-name", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(root).toHaveClass(/\blenis\b/);
  }
  const other = await context.newPage();
  await other.emulateMedia({ reducedMotion: "reduce" });
  await other.goto("/");
  await expect(other.getByRole("link", { name: "Back to top" })).toBeVisible();
  await expect(other.locator("html")).not.toHaveClass(/\blenis\b/);
  await other.close();
});

test("Lenis handles a vertical swipe on the public page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\blenis\b/);
  const result = await page.evaluate(() => {
    const el = document.querySelector("main")!;
    const touch = (type: string, y: number) =>
      el.dispatchEvent(
        new TouchEvent(type, {
          bubbles: true,
          cancelable: true,
          targetTouches: [
            new Touch({ identifier: 1, target: el, clientX: 120, clientY: y }),
          ],
        }),
      );
    touch("touchstart", 500);
    return touch("touchmove", 380);
  });
  expect(result).toBe(false);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test("homepage lets visitors trace pinned code and distinguish an unanswered agent question offline", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") calls.push(r.url());
  });
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/");
  await page.getByRole("link", { name: "Open walkthrough" }).click();
  const map = page.getByRole("region", { name: "Orders feature map" });
  const agent = page.getByRole("region", { name: "Sample agent conversation" });
  await expect(map).toBeVisible();
  await expect(agent).toBeVisible();

  for (const symbol of ["checkout", "calculate_total", "coupon_discount"]) {
    const node = orders.nodes.find((n) => n.symbol === symbol)!;
    const pick = map.getByRole("button", { name: new RegExp(symbol) });
    await pick.press("Enter");
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await expect(
      map.getByRole("link", { name: /Open source/ }),
    ).toHaveAttribute("href", node.url);
    await expect(map).toContainText(node.code[0]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
  }
  await agent
    .getByRole("button", { name: "How should we round half cents?" })
    .click();
  await expect(agent).toContainText(orders.gaps[0]);
  await expect(agent).not.toContainText(orders.decision.summary);
  await agent.getByRole("button", { name: "Can I remove coupons?" }).click();
  await expect(agent).toContainText(orders.decision.summary);
  await expect(agent).toContainText(orders.decision.location);
  expect(calls).toEqual([]);
});

test("hero loops both handover states without controls or answering the ticket", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const network = page.locator(".network");
  await expect(network.locator("button")).toHaveCount(0);
  for (const part of [".packet", ".people", ".loose", ".wires"]) {
    await expect(network.locator(part).first()).toHaveCSS(
      "animation-iteration-count",
      "infinite",
    );
  }
  await expect(network).not.toContainText(/coupon|orders|pricing\.py/i);
  await expect(network.getByRole("img")).toHaveAccessibleName(
    /without KTPilot.*with KTPilot/i,
  );
  for (const [progress, label] of [
    [0.34, "Without KTPilot"],
    [0.7, "With KTPilot"],
    [1.34, "Without KTPilot"],
  ] as const) {
    await network.evaluate((node, phase) => {
      for (const animation of node.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime =
          phase * Number(animation.effect!.getTiming().duration);
      }
    }, progress);
    for (const layer of ["People", "Decisions", "Code"]) {
      await expect(network.getByText(layer, { exact: true })).toHaveCSS(
        "opacity",
        "1",
      );
    }
    await expect(network.locator(".wires").first()).toHaveCSS(
      "opacity",
      label === "With KTPilot" ? "1" : "0",
    );
    await expect(network.getByText(label, { exact: true })).toHaveCSS(
      "opacity",
      "1",
    );
    await expect(
      network.getByText(
        label === "Without KTPilot" ? "With KTPilot" : "Without KTPilot",
        {
          exact: true,
        },
      ),
    ).toHaveCSS("opacity", "0");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(network.locator(".packet").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(network.getByText("People", { exact: true })).toHaveCSS(
    "opacity",
    "1",
  );
  await page.getByRole("link", { name: "Try interactive demo" }).click();
  await expect(
    page.getByRole("region", { name: "Orders simulation" }),
  ).not.toContainText(orders.decision.quote);
});

test("home leads with a demo, the handover problem and the solution before asking for action", async ({
  page,
}) => {
  await page.goto("/");
  const sections = page.locator("main > section");
  await expect(sections.nth(0).locator("h1")).toContainText("Your code");
  await expect(sections.nth(1)).toHaveAccessibleName("Product demo");
  await expect(sections.nth(2)).toHaveAccessibleName("The problem");
  await expect(sections.nth(3)).toHaveAccessibleName("The solution");
  await expect(
    page.getByText("The flag is off.", { exact: false }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Orders simulation" }),
  ).toHaveCount(0);
  await sections.nth(1).getByRole("link", { name: "Open walkthrough" }).click();
  await expect(page).toHaveURL(/\/walkthrough$/);
  await expect(
    page.getByRole("region", { name: "Orders simulation" }),
  ).toBeVisible();
});

test("handover diagram loses and restores evidence with reversible scrolling", async ({
  page,
}) => {
  await page.goto("/");
  const scene = page.getByRole("img", {
    name: "How knowledge leaves and returns to the code",
  });
  await expect(scene).toBeVisible();
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    const beats = page.locator("[data-handover-step]");
    await expect(beats).toHaveCount(4);
    for (const index of [0, 1, 2, 3, 1]) {
      await beats
        .nth(index)
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      await expect(scene).toHaveAttribute(
        "data-stage",
        ["known", "lost", "captured", "published"][index],
      );
      await expect(scene).toBeInViewport({ ratio: 0.9 });
      const link = scene.locator(".signalPaths path").last();
      const offset = await link.evaluate((el) =>
        parseFloat(getComputedStyle(el).strokeDashoffset),
      );
      if (index === 1 || index === 2) expect(offset).toBeGreaterThan(0.75);
      else expect(offset).toBeLessThan(0.25);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(scene).toBeHidden();
  await expect(
    page.getByRole("img", { name: "The code has lost its explanation" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Published answer linked to pricing.py" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "The solution" }),
  ).toContainText(orders.decision.summary);
});

test("homepage separates Git evidence from the decision Codex gets through MCP", async ({
  page,
}) => {
  await page.goto("/");
  const problem = page.getByRole("region", { name: "The problem" });
  const solution = page.getByRole("region", { name: "The solution" });
  await expect(problem).toContainText("Codex");
  await expect(problem).toContainText(/commit/i);
  await expect(problem).toContainText(/comment/i);
  await expect(problem).not.toContainText(
    /payment pending|recording|weeks of chat/i,
  );
  await expect(solution).toContainText(/Git repository/);
  await expect(solution).toContainText(/document/);
  await expect(solution).toContainText(/question/i);
  await expect(solution).toContainText("MCP");
  await expect(solution).toContainText(orders.decision.id);
  const drawing = page.locator(".knowledgeScene > svg");
  await expect(drawing).not.toContainText(/Recording|Team chat/);
  await expect(drawing).toContainText("Feature map");
  await expect(drawing).toContainText("Documents");
});

test("day one follows the new developer and handover captures the reason", async ({
  page,
}) => {
  await page.goto("/");
  const arrival = page.locator('[data-handover-step="lost"]');
  await expect(arrival.locator("h2")).toContainText(/new developer/i);
  await expect(arrival).toContainText(/codebase/i);
  const handover = page.locator('[data-handover-step="captured"]');
  await expect(handover).toContainText(/during handover/i);
  await expect(handover).toContainText(/GitHub/);
  await expect(handover).toContainText(/feature map/i);
  await expect(handover.locator("blockquote")).toContainText(/stay disabled/i);
  await expect(handover).toContainText(/payment/i);
});

test("scroll brings in the developer, connects GitHub, draws the graph and asks", async ({
  page,
}) => {
  await page.goto("/");
  const scene = page.locator(".knowledgeScene");
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    const move = (progress: number) =>
      page.locator("[data-handover-step]").evaluateAll((steps, t) => {
        const center = (i: number) => {
          const box = steps[i].getBoundingClientRect();
          return box.top + box.height / 2;
        };
        window.scrollBy({
          top:
            (t <= 1
              ? center(1) + (center(2) - center(1)) * t
              : center(2) + (center(3) - center(2)) * (t - 1)) -
            innerHeight * (innerWidth <= 760 ? 0.69 : 0.5),
          behavior: "instant",
        });
      }, progress);
    await move(0);
    const arrival = scene.locator(".newDeveloper");
    const repo = scene.locator(".githubConnection");
    const graph = scene.locator(".checkoutGraph");
    const prompt = scene.locator(".pilotQuestion");
    await expect(arrival).toHaveCSS("opacity", "1");
    await expect(repo).toHaveCSS("opacity", "0");
    await move(0.45);
    await expect(repo).toHaveCSS("opacity", "1");
    await expect(graph).toHaveCSS("opacity", "0");
    await move(0.78);
    await expect(graph).toHaveCSS("opacity", "1");
    await expect(graph).toContainText("pricing.py");
    await expect(prompt).toHaveCSS("opacity", "0");
    await move(1);
    await expect(prompt).toHaveCSS("opacity", "1");
    await expect(prompt).toContainText("Do coupons need to stay disabled?");
    await move(1.42);
    await expect(prompt).toHaveCSS("opacity", "0");
    await expect(graph).toHaveCSS("opacity", "0");
    await move(0);
    await expect(arrival).toHaveCSS("opacity", "1");
    await expect(prompt).toHaveCSS("opacity", "0");
  }
});

test("homepage FAQ, final action and footer work on phone and desktop", async ({
  page,
}) => {
  await page.goto("/");
  const faq = page.getByRole("region", { name: "Frequently asked questions" });
  const cta = page.getByRole("region", {
    name: /next developer a head start/i,
  });
  const footer = page.getByRole("contentinfo");
  for (const width of [1280, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(faq).toBeVisible();
    const rows = faq.locator("details");
    expect(await rows.count()).toBeGreaterThanOrEqual(6);
    await rows.first().locator("summary").press("Enter");
    await expect(rows.first().locator("p")).toBeVisible();
    await rows.nth(1).locator("summary").press("Space");
    await expect(rows.first()).not.toHaveAttribute("open", "");
    await expect(rows.nth(1).locator("p")).toBeVisible();
    await rows.nth(1).locator("summary").press("Enter");
    await expect(
      cta.getByRole("link", { name: "Get started" }),
    ).toHaveAttribute("href", "/sign-up");
    await expect(
      cta.getByRole("link", { name: "Try the Orders questions" }),
    ).toHaveAttribute("href", "/projects/interview?sample=orders");
    await expect(footer.getByRole("link", { name: "FAQs" })).toHaveAttribute(
      "href",
      "/#faq",
    );
    await expect(footer.getByRole("switch")).toHaveCount(0);
    const start = cta.getByRole("link", { name: "Get started" });
    const sample = cta.getByRole("link", { name: "Try the Orders questions" });
    for (const [button, bg, fg] of [
      [start, "rgb(16, 16, 16)", "rgb(255, 255, 255)"],
      [sample, "rgb(255, 255, 255)", "rgb(16, 16, 16)"],
    ] as const) {
      await expect(button).toHaveCSS("background-color", bg);
      await button.hover();
      await expect(button).toHaveCSS("background-color", bg);
      await expect(button).toHaveCSS("color", fg);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect(page.locator("h1")).toBeInViewport();
  await page.goto("/mcp");
  await footer.getByRole("link", { name: "FAQs" }).click();
  await expect(faq.locator("h2")).toBeInViewport();
  await faq.locator("summary").filter({ hasText: "Codex" }).click();
  await expect(faq.getByRole("link", { name: "setup guide" })).toHaveAttribute(
    "href",
    "/mcp",
  );
});

test("how it works traces one engineering decision from GitHub to both readers", async ({
  page,
}) => {
  await page.goto("/how-it-works");
  const main = page.getByRole("main");
  await expect(main.locator("h1")).toContainText(/decision/i);
  await expect(main).toContainText("developers and AI coding agents");
  const steps = main.locator("[data-flow-step]");
  await expect(steps).toHaveCount(5);
  for (const [i, term] of [
    "GitHub",
    "feature map",
    orders.decision.quote,
    orders.decision.summary,
    "get_task_context",
  ].entries()) {
    await expect(steps.nth(i)).toContainText(term);
  }
  await expect(main).toContainText(orders.decision.location);
  await expect(main.locator('a[href*="pricing.py#L11"]')).toHaveAttribute(
    "href",
    orders.nodes.find((n) => n.symbol === "calculate_total")!.url,
  );
  await expect(main.locator('a[href="/mcp"]')).toBeVisible();
  await expect(main.locator('a[href="/walkthrough#ticket"]')).toBeVisible();
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    for (const i of [0, 1, 2, 3, 4, 1]) {
      const step = steps.nth(i);
      await step.evaluate((el) =>
        window.scrollBy({
          top:
            el.getBoundingClientRect().top +
            el.clientHeight / 2 -
            innerHeight * (innerWidth <= 760 ? 0.71 : 0.5),
          behavior: "instant",
        }),
      );
      const drawing = step.getByRole("img");
      await expect(drawing).toBeInViewport({ ratio: 0.85 });
      await expect(drawing).toHaveCSS("opacity", "1");
      await expect(drawing.locator(".traceLine").first()).not.toHaveCSS(
        "animation-name",
        "none",
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const drawing of await steps.getByRole("img").all()) {
    await expect(drawing).toHaveCSS("opacity", "1");
    await expect(drawing.locator(".traceLine").first()).toHaveCSS(
      "animation-name",
      "none",
    );
  }
});

test("switching the sample reader preserves the approved source and revision", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/how-it-works#retrieve");
  const sample = page.getByRole("group", { name: "Fictional Orders preview" });
  const developer = sample.getByRole("button", { name: "Developer" });
  const agent = sample.getByRole("button", { name: "AI agent" });
  await expect(developer).toHaveAttribute("aria-pressed", "true");
  for (const reader of [agent, developer]) {
    await reader.press("Enter");
    await expect(reader).toHaveAttribute("aria-pressed", "true");
    await expect(sample).toContainText(orders.decision.summary);
    await expect(sample).toContainText(orders.decision.id);
    await expect(sample).toContainText(orders.revision.slice(0, 7));
    await expect(sample).toContainText(orders.decision.location);
    await expect(sample).toContainText(
      reader === agent ? "get_task_context" : "Handover",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
  }
});

test("flow diagrams stay drawn when reversing at the viewport edge", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/how-it-works");
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await page.reload();
    const drawing = page.locator("#map .flowDrawing");
    const position = (top: number) =>
      drawing.evaluate(
        (el, y) =>
          window.scrollBy({
            top: el.getBoundingClientRect().top - y,
            behavior: "instant",
          }),
        top,
      );
    await position(150);
    await expect(drawing.locator(".flowNode").last()).toHaveCSS(
      "animation-name",
      "placeNode",
    );
    const result = await drawing.evaluate(async (el) => {
      const node = el.querySelector(".flowNode")!;
      const animation = node.getAnimations()[0];
      await Promise.all(
        el.getAnimations({ subtree: true }).map((a) => a.finished),
      );
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));
      let lowest = 1;
      for (const y of [780, 805, 815, 805, 798, 790, 780, 760, 650, 400, 150]) {
        window.scrollBy({
          top: el.getBoundingClientRect().top - y,
          behavior: "instant",
        });
        await frame();
        await frame();
        if (y < 800)
          lowest = Math.min(lowest, Number(getComputedStyle(node).opacity));
      }
      return { lowest, same: node.getAnimations()[0] === animation };
    });
    expect(result).toEqual({ lowest: 1, same: true });
  }
});

test("MCP page illustrates a read-only request, an approved answer and an evidence gap", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/projects/map/context")
      calls.push(request.method());
  });
  await page.goto("/mcp");
  const main = page.getByRole("main");
  const art = main.getByRole("img", { name: /coding agent.*KTPilot/i });
  await expect(art).toBeVisible();
  await expect(art.locator(".mcpTraffic").first()).toHaveCSS(
    "animation-iteration-count",
    "infinite",
  );
  await main.getByRole("link", { name: "Try a request" }).click();
  const example = main.getByRole("region", {
    name: "Fictional Orders example",
  });
  await expect(example).toBeInViewport();
  await expect(example).toContainText(orders.decision.summary);
  await expect(example).toContainText(orders.decision.location);
  await expect(example).toContainText(orders.revision.slice(0, 7));
  await example.getByRole("button", { name: /round/i }).press("Enter");
  await expect(example).toContainText(orders.gaps[0]);
  await expect(example).not.toContainText(orders.decision.id);
  await example.getByRole("button", { name: /coupons/i }).click();
  await expect(example).toContainText(orders.decision.id);
  expect(calls).toEqual([]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(art.locator(".mcpTraffic").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await main.getByRole("link", { name: "Set up MCP" }).click();
  await expect(main.locator("#guide")).toBeInViewport();
  for (const width of [1280, 820, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const numbering = await main
      .locator("#guide h3")
      .evaluateAll((headings) =>
        headings.map((h) => getComputedStyle(h, "::before").whiteSpace),
      );
    expect(numbering).toEqual(Array(5).fill("nowrap"));
    for (const name of ["Codex", "HTTP client"]) {
      await main.getByRole("button", { name, exact: true }).click();
      await expect(
        main.getByRole("button", { name, exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(main.locator("#guide")).toContainText(
        name === "Codex" ? "KTPILOT_TOKEN" : "Authorization",
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
});

test("product tour links file impact, original evidence and agent context", async ({
  page,
}) => {
  await page.goto("/product");
  const main = page.getByRole("main");
  const art = main.getByRole("img", { name: /KTPilot connects/i });
  await expect(art).toBeVisible();
  await expect(art.locator(".productPulse").first()).toHaveCSS(
    "animation-iteration-count",
    "infinite",
  );
  await main.getByRole("link", { name: "Explore the product" }).click();
  const map = main.getByRole("region", { name: "Feature map" });
  await expect(map).toBeInViewport();
  for (const symbol of ["checkout", "cart_subtotal", "calculate_total"]) {
    const node = orders.nodes.find((n) => n.symbol === symbol)!;
    await map
      .getByRole("button", { name: node.path.split("/").pop()! })
      .press("Enter");
    await expect(map).toContainText(symbol);
    await expect(
      map.getByRole("link", { name: /Open source/ }),
    ).toHaveAttribute("href", node.url);
    for (const target of node.impact.direct)
      await expect(map).toContainText(target.split("#")[0]);
  }
  const selectedFile = map.getByRole("button", { name: "pricing.py" });
  await selectedFile.hover();
  await expect
    .soft(selectedFile)
    .toHaveCSS("background-color", "rgb(255, 92, 0)");
  await expect
    .soft(map.locator(".impactTrace").first())
    .toHaveCSS("stroke-dasharray", "none");
  const record = main.getByRole("region", { name: "Decision record" });
  await expect(record).toContainText(orders.decision.quote);
  await record.getByRole("button", { name: "Approved decision" }).click();
  await expect(record).toContainText(orders.decision.summary);
  await expect(record).toContainText(orders.decision.location);
  const agent = main.getByRole("region", { name: "Coding agent comparison" });
  await expect(agent).not.toContainText(orders.decision.id);
  await agent.getByRole("button", { name: "With KTPilot" }).press("Enter");
  await expect(agent).toContainText(orders.decision.id);
  await expect(agent).toContainText(orders.decision.summary);
  await agent.getByRole("button", { name: "Without KTPilot" }).click();
  await expect(agent).not.toContainText(orders.decision.id);
  for (const href of [
    "/demo",
    "/projects/interview?sample=orders",
    "/projects/knowledge?sample=orders",
    "/mcp",
  ])
    await expect(main.locator('a[href="' + href + '"]')).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(art.locator(".productPulse").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  for (const width of [1280, 820, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await agent.getByRole("button", { name: "With KTPilot" }).click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test("product illustrations wait for scroll and stay drawn on return", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/product");
  for (const part of [
    ".impactTrace",
    ".decisionPaper .toolReveal",
    ".sampleConsole .toolReveal",
  ]) {
    const element = page.locator(part).first();
    await expect(element).toHaveCSS("animation-play-state", "paused");
    await element.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await expect(element).toHaveCSS("animation-play-state", "running");
    expect(
      await element.evaluate(async (el) => {
        const [animation] = el.getAnimations();
        await animation.finished;
        window.scrollTo({ top: 0, behavior: "instant" });
        const frame = () => new Promise((r) => requestAnimationFrame(r));
        await frame();
        await frame();
        el.scrollIntoView({ block: "center", behavior: "instant" });
        await frame();
        await frame();
        return (
          animation === el.getAnimations()[0] &&
          animation.playState === "finished"
        );
      }),
    ).toBe(true);
  }
});

test("security illustrates access boundaries and simulates expiration and revocation locally", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" || r.url().includes("/projects/map/"))
      requests.push(r.method());
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/security");
  const main = page.getByRole("main");
  const vault = main.getByRole("img", { name: /project access/i });
  await expect(vault).toBeVisible();
  await expect(vault.locator(".vaultDial")).toHaveCSS(
    "animation-iteration-count",
    "infinite",
  );
  await main.getByRole("link", { name: "Compare access" }).click();
  const access = main.getByRole("region", { name: "Access comparison" });
  await expect(access).toBeInViewport();
  await expect(access.getByRole("status")).toContainText("Fictional samples");
  await access.getByRole("button", { name: "Project member" }).press("Enter");
  await expect(access.getByRole("status")).toContainText("membership");
  await access.getByRole("button", { name: "Coding agent" }).click();
  await expect(access.getByRole("status")).toContainText("Published decisions");
  const visitor = access.getByRole("button", { name: "Visitor" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visitor.hover();
  await expect(visitor.locator("svg").last()).toHaveCSS("opacity", "0");
  await expect(
    access.getByRole("button", { name: "Coding agent" }).locator("svg").last(),
  ).toHaveCSS("opacity", "1");
  const demo = main.getByRole("region", { name: "Grant simulator" });
  const slider = demo.getByRole("slider", { name: "Minutes elapsed" });
  const state = demo.getByRole("status");
  await expect(state).toContainText("30 minutes left");
  await slider.press("End");
  await expect(state).toContainText("Expired");
  await demo.getByRole("button", { name: "Reset simulation" }).click();
  await slider.press("ArrowRight");
  await expect(state).toContainText("29 minutes left");
  await demo.getByRole("button", { name: "Revoke simulated access" }).click();
  await expect(state).toContainText("Revoked");
  await expect(slider).toBeDisabled();
  await expect(main.locator('a[href="/mcp"]')).toBeVisible();
  await expect(main.locator('a[href="/demo"]')).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(vault.locator(".vaultDial")).toHaveCSS("animation-name", "none");
  for (const width of [1280, 820, 375, 320]) {
    await page.setViewportSize({ width, height: 780 });
    for (const button of await access.getByRole("button").all()) {
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
  expect(requests).toEqual([]);
});
