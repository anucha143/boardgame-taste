import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import {
  createClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";

function localEnvironment(name: string) {
  if (process.env[name]) return process.env[name];
  try {
    const line = readFileSync(resolve(process.cwd(), ".env.local"), "utf8")
      .split(/\r?\n/)
      .find((entry) => entry.startsWith(`${name}=`));
    return line
      ?.slice(name.length + 1)
      .trim()
      .replace(/^(["'])(.*)\1$/, "$2");
  } catch {
    return undefined;
  }
}

const APP_ORIGIN = "http://localhost:3000";
const SUPABASE_URL =
  localEnvironment("NEXT_PUBLIC_SUPABASE_URL") ?? "http://127.0.0.1:54321";
const SERVICE_ROLE_KEY = localEnvironment("SUPABASE_SERVICE_ROLE_KEY");
const CRON_SECRET = localEnvironment("CRON_SECRET");
const RUN_SUPABASE_E2E = process.env.RUN_SUPABASE_E2E === "1";
const GAME_ID = 230802;
const AVATAR_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

interface AccountPayload {
  data: {
    library: Array<{
      gameId: number;
      statuses: string[];
      personalRating?: number;
      note?: string;
      pinned?: boolean;
      pinPosition?: number;
      addedAt: string;
      updatedAt: string;
    }>;
    plays: Array<{
      gameId: number;
      location?: string;
      result?: string;
      note?: string;
      participants?: Array<{
        name: string;
        result?: string;
        isWinner?: boolean;
      }>;
    }>;
    profile: {
      username: string;
      displayName: string;
      visibility: string;
      preferredComplexity: [number, number];
      favoriteMechanics: string[];
      favoriteCategories: string[];
      playStyle: string;
      showInterests: boolean;
      showLibrary: boolean;
      showContactLinks: boolean;
      contactLinks: Array<{ label: string; url: string }>;
    };
  };
  revision: number;
}

async function readAccount(page: Page): Promise<{
  status: number;
  payload: AccountPayload | { error?: unknown };
}> {
  return page.evaluate(async () => {
    const response = await fetch("/api/me/state", {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    return {
      status: response.status,
      payload: (await response.json()) as AccountPayload | { error?: unknown },
    };
  });
}

async function createCompletedUser(
  admin: SupabaseClient,
  email: string,
  username: string,
  displayName: string,
): Promise<User> {
  const created = await admin.auth.admin.createUser({
    email,
    password: "StrongPass1",
    email_confirm: true,
    user_metadata: {
      display_name: displayName,
      terms_version: "2026-07-30",
      privacy_version: "2026-07-30",
    },
  });
  if (created.error || !created.data.user) {
    throw created.error ?? new Error(`Could not create ${email}.`);
  }
  const profile = await admin
    .from("profiles")
    .update({
      username,
      display_name: displayName,
      profile_visibility: "public",
      onboarding_step: 4,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("user_id", created.data.user.id);
  if (profile.error) throw profile.error;
  return created.data.user;
}

const E2E_REPORT_DETAILS = "Automated end-to-end moderation proof";

async function cleanupE2EModerationArtifacts(admin: SupabaseClient) {
  const reports = await admin
    .from("profile_reports")
    .select("id")
    .eq("details", E2E_REPORT_DETAILS);
  if (reports.error) throw reports.error;

  const reportIds = (reports.data ?? []).map((report) => report.id);
  if (reportIds.length === 0) return;

  const auditIds: number[] = [];
  for (const reportId of reportIds) {
    const audit = await admin
      .from("audit_events")
      .select("id")
      .eq("event_type", "moderation.report.dismiss")
      .filter("metadata->>reportId", "eq", reportId);
    if (audit.error) throw audit.error;
    auditIds.push(...(audit.data ?? []).map((event) => event.id));
  }

  if (auditIds.length > 0) {
    const removeAuditEvents = await admin
      .from("audit_events")
      .delete()
      .in("id", auditIds);
    if (removeAuditEvents.error) throw removeAuditEvents.error;
  }

  const removeReports = await admin
    .from("profile_reports")
    .delete()
    .in("id", reportIds);
  if (removeReports.error) throw removeReports.error;
}

async function signInExistingUser(context: BrowserContext, email: string) {
  const page = await context.newPage();
  await page.goto(`${APP_ORIGIN}/en/auth/sign-in`);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("StrongPass1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(`${APP_ORIGIN}/en/home`, { timeout: 20_000 });
  return page;
}

test.describe("real Supabase member journey", () => {
  test.use({ actionTimeout: 15_000, navigationTimeout: 30_000 });
  test.skip(
    !RUN_SUPABASE_E2E,
    "Set RUN_SUPABASE_E2E=1 against the local Supabase stack to run this suite.",
  );
  test.describe.configure({ mode: "serial" });

  test("persists private account data, isolates users, and closes a moderation report", async ({
    browser,
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "chromium",
      "The live integration runs once on desktop Chrome.",
    );
    test.setTimeout(180_000);
    if (!SERVICE_ROLE_KEY) {
      throw new Error(
        "SUPABASE_SERVICE_ROLE_KEY is required for live integration setup.",
      );
    }
    if (!CRON_SECRET) {
      throw new Error(
        "CRON_SECRET is required to prove scheduled account purging.",
      );
    }
    if (!["127.0.0.1", "localhost"].includes(new URL(SUPABASE_URL).hostname)) {
      throw new Error(
        "The destructive Supabase integration suite only runs against localhost.",
      );
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const resetAuthLimits = await admin
      .from("api_rate_limits")
      .delete()
      .in("bucket", ["magic-link", "password-auth"]);
    if (resetAuthLimits.error) throw resetAuthLimits.error;
    await cleanupE2EModerationArtifacts(admin);
    const suffix = `${Date.now().toString(36)}${testInfo.workerIndex}`;
    const ownerEmail = `owner-${suffix}@example.com`;
    const otherEmail = `other-${suffix}@example.com`;
    const moderatorEmail = `moderator-${suffix}@example.com`;
    const ownerUsername = `owner_${suffix}`.slice(0, 29);
    const otherUsername = `other_${suffix}`.slice(0, 29);
    const moderatorUsername = `mod_${suffix}`.slice(0, 29);
    const createdUserIds: string[] = [];
    const extraContexts: BrowserContext[] = [];
    const browserErrors: string[] = [];
    page.on("pageerror", (error) => browserErrors.push(error.message));

    try {
      await page.goto(`${APP_ORIGIN}/en/home`);
      await expect(page).toHaveURL(/\/en\/auth\/sign-in\?next=/);
      const anonymousState = await readAccount(page);
      expect(anonymousState.status).toBe(401);

      await page.getByRole("link", { name: "Create profile" }).click();
      await page.waitForURL(`${APP_ORIGIN}/en/auth/sign-up?next=%2Fen%2Fhome`);
      const signUpEmail = page.getByLabel("Email address");
      await signUpEmail.fill(ownerEmail);
      await page.locator("#sign-up-password").fill("StrongPass1");
      await page.getByLabel("Confirm password").fill("StrongPass1");
      await page.getByLabel(/I agree to and acknowledge/).check();
      await page.getByRole("button", { name: "Create account" }).click();
      const emailConfirmation = page.getByRole("heading", {
        name: "Confirm your email",
        exact: true,
      });
      await expect
        .poll(
          async () =>
            page.url().includes("/en/onboarding") ||
            (await emailConfirmation.isVisible()),
          { timeout: 20_000 },
        )
        .toBe(true);

      if (await emailConfirmation.isVisible()) {
        const pendingUsers = await admin.auth.admin.listUsers({
          page: 1,
          perPage: 1_000,
        });
        if (pendingUsers.error) throw pendingUsers.error;
        const pendingOwner = pendingUsers.data.users.find(
          (user) => user.email === ownerEmail,
        );
        if (!pendingOwner) {
          throw new Error("The pending signup owner account was not created.");
        }
        const confirmedOwner = await admin.auth.admin.updateUserById(
          pendingOwner.id,
          { email_confirm: true },
        );
        if (confirmedOwner.error) throw confirmedOwner.error;

        await page.goto(`${APP_ORIGIN}/en/auth/sign-in?next=%2Fen%2Fhome`);
        await page.getByLabel("Email address").fill(ownerEmail);
        await page.locator("#sign-in-password").fill("StrongPass1");
        await page
          .getByRole("button", { name: "Sign in", exact: true })
          .click();
      }

      await expect(page).toHaveURL(`${APP_ORIGIN}/en/onboarding`, {
        timeout: 20_000,
      });

      const users = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1_000,
      });
      if (users.error) throw users.error;
      const owner = users.data.users.find((user) => user.email === ownerEmail);
      if (!owner)
        throw new Error("The magic-link owner account was not created.");
      createdUserIds.push(owner.id);
      const ownerConsent = await admin
        .from("account_consents")
        .select("terms_version,privacy_version")
        .eq("user_id", owner.id)
        .single();
      if (ownerConsent.error) throw ownerConsent.error;
      expect(ownerConsent.data).toMatchObject({
        terms_version: "2026-07-30",
        privacy_version: "2026-07-30",
      });

      await page.getByLabel("Display name").fill("Integration Owner");
      await page.getByLabel("Profile username").fill(ownerUsername);
      await page
        .getByLabel("Short introduction")
        .fill("Friendly strategy gamer");
      await page.getByLabel("Province or broad area").fill("Bangkok");
      await page.getByLabel("Time zone").fill("Asia/Bangkok");
      await page.getByLabel("Profile image").setInputFiles({
        name: "avatar.png",
        mimeType: "image/png",
        buffer: AVATAR_PNG,
      });
      await expect(
        page.getByRole("heading", { name: "Position your profile image" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Save profile image" }).click();
      await expect(
        page.getByRole("img", { name: "Integration Owner" }).locator("img"),
      ).toBeVisible();
      await expect
        .poll(async () => {
          const profile = await admin
            .from("profiles")
            .select("avatar_path")
            .eq("user_id", owner.id)
            .single();
          if (profile.error) throw profile.error;
          return profile.data.avatar_path;
        })
        .toMatch(new RegExp(`^${owner.id}/avatar-[0-9a-f-]{36}\\.webp$`));
      const firstAvatar = await admin
        .from("profiles")
        .select("avatar_path")
        .eq("user_id", owner.id)
        .single();
      if (firstAvatar.error || !firstAvatar.data.avatar_path) {
        throw firstAvatar.error ?? new Error("The first avatar was not saved.");
      }
      const firstAvatarPath = firstAvatar.data.avatar_path;
      const firstStoredAvatar = await admin.storage
        .from("avatars")
        .download(firstAvatarPath);
      if (firstStoredAvatar.error) throw firstStoredAvatar.error;
      const firstStoredMetadata = await sharp(
        Buffer.from(await firstStoredAvatar.data.arrayBuffer()),
      ).metadata();
      expect(firstStoredMetadata).toMatchObject({
        format: "webp",
        width: 512,
        height: 512,
      });
      const landscapeAvatar = await sharp({
        create: {
          width: 800,
          height: 400,
          channels: 4,
          background: { r: 35, g: 120, b: 92, alpha: 1 },
        },
      })
        .png()
        .toBuffer();
      await page.getByLabel("Profile image").setInputFiles({
        name: "replacement-avatar.png",
        mimeType: "image/png",
        buffer: landscapeAvatar,
      });
      const cropViewport = page.getByLabel("Drag the image to reposition it", {
        exact: true,
      });
      const cropViewportBox = await cropViewport.boundingBox();
      if (!cropViewportBox) {
        throw new Error("The avatar crop viewport was unavailable.");
      }
      const horizontalPosition = page.getByLabel("Horizontal position");
      await page.mouse.move(
        cropViewportBox.x + cropViewportBox.width / 2,
        cropViewportBox.y + cropViewportBox.height / 2,
      );
      await page.mouse.down();
      await page.mouse.move(
        cropViewportBox.x + cropViewportBox.width * 0.65,
        cropViewportBox.y + cropViewportBox.height / 2,
      );
      await page.mouse.up();
      await expect(horizontalPosition).not.toHaveValue("0");
      await page.getByLabel("Zoom").fill("1.25");
      await horizontalPosition.fill("75");
      await page.getByRole("button", { name: "Save profile image" }).click();
      await expect
        .poll(async () => {
          const profile = await admin
            .from("profiles")
            .select("avatar_path")
            .eq("user_id", owner.id)
            .single();
          if (profile.error) throw profile.error;
          return profile.data.avatar_path;
        })
        .not.toBe(firstAvatarPath);
      const replacementAvatar = await admin
        .from("profiles")
        .select("avatar_path")
        .eq("user_id", owner.id)
        .single();
      if (replacementAvatar.error || !replacementAvatar.data.avatar_path) {
        throw (
          replacementAvatar.error ??
          new Error("The replacement avatar was not saved.")
        );
      }
      const replacementAvatarPath = replacementAvatar.data.avatar_path;
      expect(replacementAvatarPath).toMatch(
        new RegExp(`^${owner.id}/avatar-[0-9a-f-]{36}\\.webp$`),
      );
      const replacementStoredAvatar = await admin.storage
        .from("avatars")
        .download(replacementAvatarPath);
      if (replacementStoredAvatar.error) throw replacementStoredAvatar.error;
      const replacementStoredMetadata = await sharp(
        Buffer.from(await replacementStoredAvatar.data.arrayBuffer()),
      ).metadata();
      expect(replacementStoredMetadata).toMatchObject({
        format: "webp",
        width: 512,
        height: 512,
      });
      await expect
        .poll(async () => {
          const objects = await admin.storage.from("avatars").list(owner.id);
          if (objects.error) throw objects.error;
          return objects.data.map((object) => `${owner.id}/${object.name}`);
        })
        .toEqual([replacementAvatarPath]);
      await page.getByRole("button", { name: "Continue" }).click();
      await expect
        .poll(
          async () => {
            const profile = await admin
              .from("profiles")
              .select("username,onboarding_completed_at")
              .eq("user_id", owner.id)
              .single();
            if (profile.error) throw profile.error;
            return profile.data.username === ownerUsername
              ? profile.data.onboarding_completed_at
              : "not-saved";
          },
          { timeout: 20_000 },
        )
        .toBeNull();
      await page.getByLabel("Medium").check();
      await page
        .getByRole("radio", { name: "Cooperative", exact: true })
        .check();
      await page
        .getByRole("searchbox", { name: "Search Favorite mechanics" })
        .fill("Tile Placement");
      await page.getByText("Tile Placement", { exact: true }).click();
      await page
        .getByRole("searchbox", { name: "Search Favorite themes" })
        .fill("Puzzle");
      await page.getByText("Puzzle", { exact: true }).click();
      await expect(
        page.getByRole("checkbox", { name: "Tile Placement" }),
      ).toBeChecked();
      await expect(
        page.getByRole("checkbox", { name: "Puzzle" }),
      ).toBeChecked();
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: "Skip" }).click();
      await page.getByLabel("Whole profile").selectOption("public");
      await page.getByRole("button", { name: "Go to my dashboard" }).click();
      await page.waitForURL(`${APP_ORIGIN}/en/home`);

      const completedProfile = await admin
        .from("profiles")
        .select("onboarding_step,onboarding_completed_at")
        .eq("user_id", owner.id)
        .single();
      if (completedProfile.error) throw completedProfile.error;
      expect(completedProfile.data.onboarding_step).toBe(4);
      expect(completedProfile.data.onboarding_completed_at).not.toBeNull();

      const completedState = await readAccount(page);
      if (completedState.status !== 200) {
        throw new Error("Completed account state was unavailable.");
      }
      expect(
        (completedState.payload as AccountPayload).data.profile,
      ).toMatchObject({
        preferredComplexity: [1.5, 3],
        playStyle: "cooperative",
        favoriteMechanics: ["Tile Placement"],
        favoriteCategories: ["Puzzle"],
      });

      await page.goto(`${APP_ORIGIN}/en`);
      await expect(
        page.getByRole("link", { name: "Create profile" }),
      ).toHaveCount(0);
      const profileLink = page.getByLabel("Profile", { exact: true });
      await expect(profileLink).toBeVisible();
      const storedHeaderAvatar = profileLink
        .getByRole("img", { name: "Integration Owner" })
        .locator("img");
      await expect(storedHeaderAvatar).toBeVisible();
      await expect
        .poll(() =>
          storedHeaderAvatar.evaluate(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0,
          ),
        )
        .toBe(true);
      await page.getByRole("link", { name: "Discover games" }).click();
      await expect(page).toHaveURL(`${APP_ORIGIN}/en/discover`);
      await expect(page.getByLabel("Profile", { exact: true })).toBeVisible();

      const taxonomyPreferences = await admin
        .from("user_taxonomy_preferences")
        .select("taxonomies!inner(name,taxonomy_type)")
        .eq("user_id", owner.id);
      if (taxonomyPreferences.error) throw taxonomyPreferences.error;
      expect(
        taxonomyPreferences.data
          .flatMap((item) => item.taxonomies)
          .sort((left, right) =>
            left.taxonomy_type.localeCompare(right.taxonomy_type),
          ),
      ).toEqual([
        { name: "Puzzle", taxonomy_type: "category" },
        { name: "Tile Placement", taxonomy_type: "mechanic" },
      ]);

      await page.goto(`${APP_ORIGIN}/en/settings`);
      await page.getByRole("button", { name: "Add a public link" }).click();
      await page.getByLabel("Link name").fill("Table group");
      await page
        .getByLabel("Public profile or group URL")
        .fill("https://example.test/table-group");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await page
        .getByRole("button", { name: "Privacy and visibility" })
        .click();
      await page.getByLabel("Ways to connect").check();
      await page.getByLabel("Play preferences and interests").check();
      await page.getByLabel("Featured games and owned collection").check();
      await page.getByLabel("Recent plays").check();
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect
        .poll(
          async () => {
            const state = await readAccount(page);
            if (state.status !== 200) return null;
            const profile = (state.payload as AccountPayload).data.profile;
            return {
              showContactLinks: profile.showContactLinks,
              showInterests: profile.showInterests,
              showLibrary: profile.showLibrary,
              contactLinks: profile.contactLinks,
            };
          },
          { timeout: 20_000 },
        )
        .toEqual({
          showContactLinks: true,
          showInterests: true,
          showLibrary: true,
          contactLinks: [
            {
              label: "Table group",
              url: "https://example.test/table-group",
            },
          ],
        });

      await expect
        .poll(
          async () => {
            const state = await readAccount(page);
            return state.status === 200
              ? (state.payload as AccountPayload).data.profile.username
              : "unavailable";
          },
          { timeout: 20_000 },
        )
        .toBe(ownerUsername);

      await page.goto(`${APP_ORIGIN}/en/games/${GAME_ID}`);
      await page.getByRole("button", { name: "Favorite" }).click();
      await page.getByRole("button", { name: "I own this" }).click();
      await page.getByRole("button", { name: "4 stars" }).click();
      await page.getByLabel("Private note").fill("owner-only strategy note");
      await page.getByLabel("Feature on my profile").check();

      await expect
        .poll(
          async () => {
            const state = await readAccount(page);
            if (state.status !== 200) return null;
            const entry = (state.payload as AccountPayload).data.library.find(
              (item) => item.gameId === GAME_ID,
            );
            return entry
              ? {
                  statuses: entry.statuses,
                  rating: entry.personalRating,
                  note: entry.note,
                  pinned: entry.pinned,
                  pinPosition: entry.pinPosition,
                }
              : null;
          },
          { timeout: 20_000 },
        )
        .toEqual({
          statuses: ["favorite", "owned"],
          rating: 8,
          note: "owner-only strategy note",
          pinned: true,
          pinPosition: 1,
        });

      await page.goto(`${APP_ORIGIN}/en/plays/new?game=${GAME_ID}`);
      await page.getByLabel("Duration (Optional)").fill("75");
      await page.getByLabel("Number of players (Optional)").fill("3");
      await page.getByRole("button", { name: "Add player" }).click();
      await page
        .getByLabel("Player name", { exact: true })
        .fill("Guest Player");
      await page.getByLabel("Player result", { exact: true }).fill("42 points");
      await page.getByLabel("Winner").check();
      await page.getByLabel("Result or score (Optional)").fill("Close game");
      await page
        .getByLabel("Broad location (Optional)")
        .fill("Private game cafe");
      await page
        .getByLabel("Private note (Optional)")
        .fill("private play note");
      await page.getByRole("button", { name: "Save play" }).click();
      await expect(
        page.getByRole("heading", { name: "Play saved" }),
      ).toBeVisible();

      await expect
        .poll(
          async () => {
            const state = await readAccount(page);
            if (state.status !== 200) return null;
            const play = (state.payload as AccountPayload).data.plays[0];
            const participant = play?.participants?.[0];
            return play
              ? {
                  gameId: play.gameId,
                  location: play.location,
                  note: play.note,
                  participant: participant
                    ? {
                        name: participant.name,
                        result: participant.result,
                        isWinner: participant.isWinner,
                      }
                    : undefined,
                }
              : null;
          },
          { timeout: 20_000 },
        )
        .toEqual({
          gameId: GAME_ID,
          location: "Private game cafe",
          note: "private play note",
          participant: {
            name: "Guest Player",
            result: "42 points",
            isWinner: true,
          },
        });

      await page.reload();
      expect((await readAccount(page)).status).toBe(200);
      const privateLibrary = await admin
        .from("user_games")
        .select(
          "private_note,personal_rating,pinned,pin_position,games!inner(bgg_id)",
        )
        .eq("user_id", owner.id)
        .single();
      if (privateLibrary.error) throw privateLibrary.error;
      expect(privateLibrary.data).toMatchObject({
        private_note: "owner-only strategy note",
        personal_rating: 8,
        pinned: true,
        pin_position: 1,
      });

      await page.goto(`${APP_ORIGIN}/en/recommendations`);
      const recommendationCard = page.getByRole("article").first();
      await expect(
        recommendationCard.getByText("Why this game?"),
      ).toBeVisible();
      await expect
        .poll(
          async () => {
            const runs = await admin
              .from("recommendation_runs")
              .select("id,recommendation_items(id)")
              .eq("user_id", owner.id)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();
            if (runs.error) throw runs.error;
            return runs.data?.recommendation_items.length ?? 0;
          },
          { timeout: 20_000 },
        )
        .toBeGreaterThan(0);
      await recommendationCard
        .getByRole("button", { name: /Not interested/ })
        .click();
      await expect(page.getByText("Recommendation hidden.")).toBeVisible();
      await expect
        .poll(
          async () => {
            const feedback = await admin
              .from("recommendation_feedback")
              .select("id")
              .eq("user_id", owner.id)
              .eq("feedback", "not_interested");
            if (feedback.error) throw feedback.error;
            return feedback.data.length;
          },
          { timeout: 20_000 },
        )
        .toBeGreaterThan(0);

      const exportResponse = await page.request.get(
        `${APP_ORIGIN}/api/me/export`,
      );
      expect(exportResponse.status()).toBe(200);
      expect(exportResponse.headers()["content-disposition"]).toContain(
        "boardgame-taste-data-export.json",
      );
      const exportDocument = (await exportResponse.json()) as {
        account: { id: string; email: string };
        consent: { termsVersion: string; privacyVersion: string };
        avatar: { contentType: string; base64: string };
        library: Array<{ note?: string }>;
        plays: Array<{ location?: string; note?: string }>;
      };
      expect(exportDocument.account).toMatchObject({
        id: owner.id,
        email: ownerEmail,
      });
      expect(exportDocument.consent).toMatchObject({
        termsVersion: "2026-07-30",
        privacyVersion: "2026-07-30",
      });
      expect(exportDocument.avatar.contentType).toBe("image/webp");
      expect(exportDocument.avatar.base64.length).toBeGreaterThan(0);
      expect(exportDocument.library[0]?.note).toBe("owner-only strategy note");
      expect(exportDocument.plays[0]).toMatchObject({
        location: "Private game cafe",
        note: "private play note",
      });

      const publicContext = await browser.newContext();
      extraContexts.push(publicContext);
      const publicPage = await publicContext.newPage();
      publicPage.on("pageerror", (error) => browserErrors.push(error.message));
      await publicPage.goto(`${APP_ORIGIN}/en/u/${ownerUsername}`);
      await expect(
        publicPage.getByRole("heading", { name: "Integration Owner" }),
      ).toBeVisible();
      const publicAvatar = publicPage
        .getByRole("img", { name: "Integration Owner" })
        .locator("img");
      await expect(publicAvatar).toBeVisible();
      await expect
        .poll(() =>
          publicAvatar.evaluate(
            (image: HTMLImageElement) =>
              image.complete && image.naturalWidth > 0,
          ),
        )
        .toBe(true);
      await expect(
        publicPage.getByRole("heading", { name: "Azul" }),
      ).toBeVisible();
      await publicPage
        .getByRole("link", { name: "View all owned games" })
        .click();
      await expect(publicPage).toHaveURL(
        new RegExp(`/en/u/${ownerUsername}/collection$`),
      );
      await expect(
        publicPage.getByRole("heading", {
          name: "Integration Owner’s board game collection",
        }),
      ).toBeVisible();
      await expect(
        publicPage.getByRole("heading", { name: "Azul" }),
      ).toBeVisible();
      await publicPage.goBack();
      await expect(
        publicPage.getByRole("link", { name: "Table group" }),
      ).toHaveAttribute("href", "https://example.test/table-group");
      await expect(
        publicPage.getByText("owner-only strategy note"),
      ).toHaveCount(0);
      await expect(publicPage.getByText("private play note")).toHaveCount(0);
      await expect(publicPage.getByText("Private game cafe")).toHaveCount(0);
      await expect(publicPage.getByText("Guest Player")).toHaveCount(0);
      await expect(
        publicPage.getByRole("complementary").getByText("Total plays"),
      ).toBeVisible();

      await page.goto(`${APP_ORIGIN}/en/settings`);
      await page
        .getByRole("button", { name: "Privacy and visibility" })
        .click();
      await page.getByLabel("Featured games and owned collection").uncheck();
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect
        .poll(async () => {
          const state = await readAccount(page);
          return state.status === 200
            ? (state.payload as AccountPayload).data.profile.showLibrary
            : true;
        })
        .toBe(false);
      await publicPage.goto(`${APP_ORIGIN}/en/u/${ownerUsername}/collection`);
      await expect(
        publicPage.getByRole("heading", {
          name: "No owned games shared yet",
        }),
      ).toBeVisible();
      await expect(
        publicPage.getByRole("heading", { name: "Azul" }),
      ).toHaveCount(0);

      const other = await createCompletedUser(
        admin,
        otherEmail,
        otherUsername,
        "Integration Reporter",
      );
      createdUserIds.push(other.id);
      const otherContext = await browser.newContext();
      extraContexts.push(otherContext);
      const otherPage = await signInExistingUser(otherContext, otherEmail);
      otherPage.on("pageerror", (error) => browserErrors.push(error.message));
      const otherState = await readAccount(otherPage);
      expect(otherState.status).toBe(200);
      expect((otherState.payload as AccountPayload).data.library).toEqual([]);
      expect((otherState.payload as AccountPayload).data.plays).toEqual([]);

      await otherPage.goto(`${APP_ORIGIN}/en/u/${ownerUsername}`);
      await otherPage.getByRole("link", { name: "Report profile" }).click();
      await otherPage.getByLabel("Spam or phishing").check();
      await otherPage.getByLabel(/Additional details/).fill(E2E_REPORT_DETAILS);
      await otherPage.getByRole("button", { name: "Submit report" }).click();
      await expect(
        otherPage.getByRole("heading", { name: "Report received" }),
      ).toBeVisible();
      const reference = (
        await otherPage.locator("p.font-mono").textContent()
      )?.trim();
      expect(reference).toMatch(/^MM-\d{8}-[A-Z0-9]{5}$/);

      const moderator = await createCompletedUser(
        admin,
        moderatorEmail,
        moderatorUsername,
        "Integration Moderator",
      );
      createdUserIds.push(moderator.id);
      const role = await admin
        .from("user_roles")
        .insert({ user_id: moderator.id, role: "moderator" });
      if (role.error) throw role.error;

      const moderatorContext = await browser.newContext();
      extraContexts.push(moderatorContext);
      const moderatorPage = await signInExistingUser(
        moderatorContext,
        moderatorEmail,
      );
      moderatorPage.on("pageerror", (error) =>
        browserErrors.push(error.message),
      );
      await moderatorPage.goto(`${APP_ORIGIN}/en/moderation`);
      await expect(
        moderatorPage.getByText(`Reference: ${reference}`, { exact: true }),
      ).toBeVisible();
      const reportCard = moderatorPage
        .getByRole("article")
        .filter({ hasText: `Reference: ${reference}` });
      await reportCard
        .getByLabel("Internal action reason")
        .fill("Reviewed by the integration moderation journey");
      await reportCard.getByRole("button", { name: "Dismiss report" }).click();
      await expect(
        moderatorPage.getByRole("heading", {
          name: "There are no open reports.",
        }),
      ).toBeVisible();

      const report = await admin
        .from("profile_reports")
        .select("status,resolved_by")
        .eq("public_reference", reference!)
        .single();
      if (report.error) throw report.error;
      expect(report.data).toEqual({
        status: "resolved",
        resolved_by: moderator.id,
      });
      const audit = await admin
        .from("audit_events")
        .select("id")
        .eq("actor_user_id", moderator.id)
        .eq("event_type", "moderation.report.dismiss");
      if (audit.error) throw audit.error;
      expect(audit.data).toHaveLength(1);

      await otherPage.goto(`${APP_ORIGIN}/en/settings`);
      const reporterAvatarInput = otherPage.getByLabel("Profile image");
      await expect(reporterAvatarInput).toBeEnabled();
      await reporterAvatarInput.setInputFiles({
        name: "reporter-avatar.png",
        mimeType: "image/png",
        buffer: AVATAR_PNG,
      });
      await otherPage
        .getByRole("button", { name: "Save profile image" })
        .click();
      await expect(
        otherPage
          .locator("#main-content")
          .getByRole("img", { name: "Integration Reporter" })
          .locator("img"),
      ).toBeVisible();
      await otherPage
        .getByRole("button", { name: "Account", exact: true })
        .click();
      await otherPage
        .getByRole("button", { name: "Delete my account", exact: true })
        .click();
      const deleteDialog = otherPage.getByRole("alertdialog");
      const deleteConfirm = deleteDialog.getByLabel(
        "Type DELETE to confirm account deletion.",
      );
      const deleteAction = deleteDialog.getByRole("button", {
        name: "Delete my account",
      });
      await expect(deleteAction).toBeDisabled();
      await deleteConfirm.fill("DELETE");
      await deleteAction.click();
      await otherPage.waitForURL(`${APP_ORIGIN}/en`);

      const deletionProfile = await admin
        .from("profiles")
        .select("account_status,profile_visibility")
        .eq("user_id", other.id)
        .single();
      if (deletionProfile.error) throw deletionProfile.error;
      expect(deletionProfile.data).toEqual({
        account_status: "deleting",
        profile_visibility: "private",
      });
      const deletionRequest = await admin
        .from("account_deletion_requests")
        .select("id,purge_after,status")
        .eq("user_id", other.id)
        .single();
      if (deletionRequest.error) throw deletionRequest.error;
      expect(deletionRequest.data.status).toBe("requested");
      expect(
        new Date(deletionRequest.data.purge_after).getTime(),
      ).toBeGreaterThan(Date.now() + 29 * 86_400_000);
      await publicPage.goto(`${APP_ORIGIN}/en/u/${otherUsername}`);
      // App Router streams notFound() responses in development, so the final
      // document may use HTTP 200 while still rendering the not-found boundary.
      await expect(
        publicPage.getByRole("heading", { name: "Page not found" }),
      ).toBeVisible();

      const makeDeletionDue = await admin
        .from("account_deletion_requests")
        .update({ purge_after: new Date(Date.now() - 60_000).toISOString() })
        .eq("id", deletionRequest.data.id);
      if (makeDeletionDue.error) throw makeDeletionDue.error;
      const cronResponse = await fetch(`${APP_ORIGIN}/api/cron/bgg-refresh`, {
        headers: { authorization: `Bearer ${CRON_SECRET}` },
      });
      const cronPayload = (await cronResponse.json()) as {
        accountDeletions?: { purged: number; failed: number };
      };
      expect(cronResponse.status, JSON.stringify(cronPayload)).toBe(200);
      expect(cronPayload.accountDeletions).toEqual({ purged: 1, failed: 0 });

      const purgedProfile = await admin
        .from("profiles")
        .select("user_id")
        .eq("user_id", other.id);
      if (purgedProfile.error) throw purgedProfile.error;
      expect(purgedProfile.data).toHaveLength(0);
      const purgedAuthUser = await admin.auth.admin.getUserById(other.id);
      expect(purgedAuthUser.error).not.toBeNull();
      const purgedAvatar = await admin.storage.from("avatars").list(other.id);
      if (purgedAvatar.error) throw purgedAvatar.error;
      expect(purgedAvatar.data).toHaveLength(0);
      const retainedReport = await admin
        .from("profile_reports")
        .select("status,reporter_user_id")
        .eq("public_reference", reference!)
        .single();
      if (retainedReport.error) throw retainedReport.error;
      expect(retainedReport.data).toEqual({
        status: "resolved",
        reporter_user_id: null,
      });
      const retainedDeletionAudit = await admin
        .from("audit_events")
        .select("actor_user_id,subject_user_id")
        .eq("event_type", "account.deletion.requested")
        .contains("metadata", { requestId: deletionRequest.data.id })
        .single();
      if (retainedDeletionAudit.error) throw retainedDeletionAudit.error;
      expect(retainedDeletionAudit.data).toEqual({
        actor_user_id: null,
        subject_user_id: null,
      });
      createdUserIds.splice(createdUserIds.indexOf(other.id), 1);
      expect(browserErrors).toEqual([]);
    } finally {
      await cleanupE2EModerationArtifacts(admin);
      await Promise.all(extraContexts.map((context) => context.close()));
      for (const userId of createdUserIds.reverse()) {
        const avatars = await admin.storage.from("avatars").list(userId);
        if (!avatars.error && avatars.data.length > 0) {
          await admin.storage
            .from("avatars")
            .remove(avatars.data.map((avatar) => `${userId}/${avatar.name}`));
        }
        await admin.auth.admin.deleteUser(userId);
      }
    }
  });
});
