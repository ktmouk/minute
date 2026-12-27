import {
  folderFactory,
  sessionFactory,
  taskFactory,
  timeEntryFactory,
  userFactory,
} from "@minute/prisma/vitest/factories";
import { test, expect, type Page } from "@playwright/test";
import { addDays } from "date-fns";

test.describe("when a user is not signed in", () => {
  test("redirects to the sign in page", async ({ page }) => {
    const res = await page.goto("/app");
    await expect(page).toHaveURL("/en/auth/sign-in?callbackUrl=%2Fapp");
    expect(res?.headers()["cache-control"]).toBe(
      "private, no-cache, no-store, max-age=0, must-revalidate",
    );
    expect(res?.headers()["referrer-policy"]).toBe("no-referrer");
    expect(res?.headers()["x-frame-options"]).toBe("DENY");
  });
});

test.describe("when a user is signed in", () => {
  const signIn = async (page: Page) => {
    const user = await userFactory.create();
    const session = await sessionFactory
      .vars({ user: () => user })
      .props({ expires: () => addDays(new Date(), 1) })
      .create();
    await page.context().addCookies([
      {
        name: "next-auth.session-token",
        domain: "localhost",
        path: "/",
        value: session.sessionToken,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    return user;
  };

  test("creates a folder and starts a timer", async ({ page }) => {
    await signIn(page);

    const res = await page.goto("/app");
    expect(res?.headers()["cache-control"]).toBe(
      "private, no-cache, no-store, max-age=0, must-revalidate",
    );
    expect(res?.headers()["referrer-policy"]).toBe("no-referrer");
    expect(res?.headers()["x-frame-options"]).toBe("DENY");

    await expect(page).toHaveURL("/en/app");
    await page.getByRole("button", { name: "Add New Folder" }).click();
    await page.getByPlaceholder("Enter folder name...").fill("test");
    await page.getByRole("main").click();
    await page
      .getByPlaceholder("Enter the description of what")
      .fill("example task");
    await page.getByRole("main").click();
    await page.getByLabel("Start Working").click();
    await expect(page.getByLabel("Stop Working")).toBeVisible();
    await page.getByLabel("Stop Working").click();
    await expect(
      page.getByRole("button", { name: /example task/ }),
    ).toBeVisible();
  });

  test("edits one time entry from the folder tree", async ({ page }) => {
    const user = await signIn(page);
    const folder = await folderFactory
      .vars({ user: () => user })
      .use((t) => t.root)
      .props({ name: () => "Planning" })
      .create();
    const task = await taskFactory
      .vars({ user: () => user, folder: () => folder })
      .props({ description: () => "Weekly review" })
      .create();
    const entries = timeEntryFactory.vars({ task: () => task });
    await entries.props({ startedAt: () => new Date(2026, 0, 15, 9) }).create();
    await entries
      .props({
        startedAt: () => new Date(2026, 0, 15, 12),
        stoppedAt: () => new Date(2026, 0, 15, 14),
      })
      .create();

    await page.goto("/app");
    const tree = page.getByRole("tabpanel", { name: "Folders" });
    await tree.getByTitle("Planning").click();
    await tree.getByTitle("Weekly review").click();
    await tree.getByRole("button", { name: /^02:00:00/ }).click();

    const editor = page.getByRole("dialog", { name: "Edit Time Entry" });
    await expect(editor.getByPlaceholder("What tasks did you do?")).toHaveValue(
      "Weekly review",
    );
    await editor.locator('input[name="endTime"]').fill("14:30:00");
    await page.keyboard.press("Tab");
    await editor.getByRole("button", { name: "Save" }).click();

    await expect(editor).toHaveCount(0);
    await expect(tree.getByText(/02:30:00/)).toBeVisible();
    await expect(tree.getByText(/01:00:00/)).toBeVisible();
  });
});
