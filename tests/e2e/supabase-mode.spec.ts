import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import {
  createClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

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
      playStyles: string[];
      showInterests: boolean;
      showPlayStyles: boolean;
      showLibrary: boolean;
      showRecentPlays: boolean;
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
    const resetMagicLinkLimit = await admin
      .from("api_rate_limits")
      .delete()
      .eq("bucket", "magic-link");
    if (resetMagicLinkLimit.error) throw resetMagicLinkLimit.error;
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

      await page
        .locator("#main-content")
        .getByRole("link", { name: "Create profile" })
        .click();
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
        await page.locator("#sign-in-password:visible").fill("StrongPass1");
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
      await page.getByLabel("Profile image").setInputFiles({
        name: "avatar.png",
        mimeType: "image/png",
        buffer: AVATAR_PNG,
      });
      await page.getByRole("slider", { name: "Zoom" }).focus();
      await page.getByRole("slider", { name: "Zoom" }).press("ArrowRight");
      await page
        .getByRole("button", { name: "Save photo", exact: true })
        .click();
      await expect(
        page.getByRole("img", { name: "Integration Owner" }).locator("img"),
      ).toBeVisible();
      await expect(
        page.getByRole("status").filter({ hasText: "Profile image saved" }),
      ).toBeVisible({ timeout: 20_000 });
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

      const favoriteGameButtons = page.locator('button[aria-pressed="false"]');
      await expect
        .poll(() => favoriteGameButtons.count(), { timeout: 20_000 })
        .toBeGreaterThanOrEqual(3);
      for (let index = 0; index < 3; index += 1) {
        await favoriteGameButtons.nth(0).click();
      }
      await expect(page.getByText("3 favorite games selected")).toBeVisible();
      await expect
        .poll(
          async () => {
            await page.getByRole("button", { name: "Continue" }).click();
            return page
              .getByRole("heading", { name: "Rank the mechanics you like" })
              .isVisible();
          },
          { timeout: 20_000 },
        )
        .toBe(true);
      await expect(
        page
          .getByRole("list", { name: "Ranked mechanics" })
          .getByRole("button", { name: /^Move .+ down$/ })
          .first(),
      ).toBeVisible();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(
        page.getByRole("heading", { name: "Which games do you own?" }),
      ).toBeVisible();
      await expect(page.getByText("0 owned games selected")).toBeVisible();
      await expect(page.getByText(/Optional.*ready/)).toHaveCount(0);
      await page.getByRole("button", { name: "Skip" }).click();
      await expect(
        page.getByRole("heading", {
          name: "What makes a good game night for you?",
        }),
      ).toBeVisible();
      await page.getByLabel("Medium").check();
      const cooperativeStyle = page.getByRole("checkbox", {
        name: "Cooperative",
        exact: true,
      });
      await cooperativeStyle.locator("..").click();
      await expect(cooperativeStyle).toBeChecked();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(
        page.getByRole("heading", { name: "Your public preview" }),
      ).toBeVisible();
      await page
        .getByRole("checkbox", {
          name: "Show my top play styles on my profile",
        })
        .check();
      await expect(
        page.getByText("I’m open to invitations to play"),
      ).toHaveCount(0);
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
        playStyles: ["cooperative"],
        showPlayStyles: true,
      });
      expect(
        (completedState.payload as AccountPayload).data.profile
          .favoriteMechanics.length,
      ).toBeGreaterThan(0);
      const taxonomyPreferences = await admin
        .from("user_taxonomy_preferences")
        .select("taxonomies!inner(name,taxonomy_type)")
        .eq("user_id", owner.id);
      if (taxonomyPreferences.error) throw taxonomyPreferences.error;
      const savedProfile = (completedState.payload as AccountPayload).data
        .profile;
      const savedTaxonomies = taxonomyPreferences.data.flatMap(
        (item) => item.taxonomies,
      );
      expect(
        savedTaxonomies
          .filter((item) => item.taxonomy_type === "mechanic")
          .map((item) => item.name),
      ).toEqual(expect.arrayContaining(savedProfile.favoriteMechanics));

      await page.goto(`${APP_ORIGIN}/en/settings`);
      await expect(page.getByLabel("Province or broad area")).toHaveCount(0);
      await expect(page.getByLabel("Time zone")).toHaveCount(0);
      await expect(page.getByText("Contact options")).toHaveCount(0);
      await expect(
        page.getByText("I’m open to invitations to play"),
      ).toHaveCount(0);
      await page
        .getByRole("button", { name: "Privacy and visibility" })
        .click();
      await expect(page.getByText("Broad area")).toHaveCount(0);
      await expect(page.getByText("Contact options")).toHaveCount(0);
      await page.getByLabel("Play preferences and interests").check();
      await page.getByLabel("Pinned, favorite, and want-to-play games").check();
      await page.getByLabel("Recent plays").check();
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect
        .poll(
          async () => {
            const state = await readAccount(page);
            if (state.status !== 200) return null;
            const profile = (state.payload as AccountPayload).data.profile;
            return {
              showInterests: profile.showInterests,
              showLibrary: profile.showLibrary,
              showRecentPlays: profile.showRecentPlays,
            };
          },
          { timeout: 20_000 },
        )
        .toEqual({
          showInterests: true,
          showLibrary: true,
          showRecentPlays: true,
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

      const shareCardUrl = `${APP_ORIGIN}/api/profiles/${ownerUsername}/share-card`;
      const shareClient = Date.now().toString(16).slice(-8);
      const shareCardHeaders = {
        "x-forwarded-for": `2001:db8::${shareClient.slice(0, 4)}:${shareClient.slice(4)}`,
      };
      const queueShareCard = await page.request.post(shareCardUrl, {
        headers: { ...shareCardHeaders, origin: APP_ORIGIN },
      });
      expect(queueShareCard.status()).toBe(202);
      await expect
        .poll(
          async () => {
            const artifact = await admin
              .from("profile_social_artifacts")
              .select("projection_hash")
              .eq("user_id", owner.id)
              .is("invalidated_at", null)
              .maybeSingle();
            if (artifact.error) throw artifact.error;
            return artifact.data?.projection_hash.length ?? 0;
          },
          { timeout: 30_000 },
        )
        .toBe(64);
      const generatedShareCard = await page.request.get(shareCardUrl, {
        headers: shareCardHeaders,
      });
      expect(generatedShareCard.status()).toBe(200);
      expect(generatedShareCard.headers()["content-type"]).toContain(
        "image/png",
      );
      expect([...(await generatedShareCard.body()).subarray(0, 8)]).toEqual([
        137, 80, 78, 71, 13, 10, 26, 10,
      ]);

      await page.locator('input[name="visibility"][value="private"]').check();
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect
        .poll(async () => {
          const profile = await admin
            .from("profiles")
            .select("profile_visibility")
            .eq("user_id", owner.id)
            .single();
          if (profile.error) throw profile.error;
          return profile.data.profile_visibility;
        })
        .toBe("private");
      expect(
        (
          await page.request.get(shareCardUrl, { headers: shareCardHeaders })
        ).status(),
      ).toBe(404);

      await page.locator('input[name="visibility"][value="public"]').check();
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect
        .poll(async () => {
          const profile = await admin
            .from("profiles")
            .select("profile_visibility")
            .eq("user_id", owner.id)
            .single();
          if (profile.error) throw profile.error;
          return profile.data.profile_visibility;
        })
        .toBe("public");
      const regenerateShareCard = await page.request.post(shareCardUrl, {
        headers: { ...shareCardHeaders, origin: APP_ORIGIN },
      });
      expect(regenerateShareCard.status()).toBe(202);
      await expect
        .poll(
          async () => {
            const artifact = await admin
              .from("profile_social_artifacts")
              .select("projection_hash")
              .eq("user_id", owner.id)
              .is("invalidated_at", null)
              .maybeSingle();
            if (artifact.error) throw artifact.error;
            return artifact.data?.projection_hash.length ?? 0;
          },
          { timeout: 30_000 },
        )
        .toBe(64);
      expect(
        (
          await page.request.get(shareCardUrl, { headers: shareCardHeaders })
        ).status(),
      ).toBe(200);

      await page.goto(`${APP_ORIGIN}/en/games/266192`);
      await page.getByRole("button", { name: "I own it", exact: true }).click();
      await expect(
        page.getByRole("button", { name: "I own it", exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect
        .poll(async () => {
          const state = await readAccount(page);
          if (state.status !== 200) return [];
          return (
            (state.payload as AccountPayload).data.library.find(
              (item) => item.gameId === 266192,
            )?.statuses ?? []
          );
        })
        .toContain("owned");
      await page.goto(`${APP_ORIGIN}/en/profile`);
      await page
        .getByRole("button", { name: "Share profile", exact: true })
        .click();
      const pngDownload = page.waitForEvent("download");
      await page
        .getByRole("button", { name: "Download favorite games card (PNG)" })
        .click();
      const download = await pngDownload;
      const pngPath = testInfo.outputPath("profile-card.png");
      await download.saveAs(pngPath);
      const png = readFileSync(pngPath);
      expect([...png.subarray(0, 8)]).toEqual([
        137, 80, 78, 71, 13, 10, 26, 10,
      ]);
      expect(png.readUInt32BE(16)).toBe(1080);
      expect(png.readUInt32BE(20)).toBe(1350);

      await page
        .getByRole("button", { name: "Games I can bring", exact: true })
        .click();
      const ownedDownload = page.waitForEvent("download");
      await page
        .getByRole("button", { name: "Download owned games card (PNG)" })
        .click();
      const ownedCard = await ownedDownload;
      expect(ownedCard.suggestedFilename()).toBe(
        ownerUsername + "-games-i-can-bring.png",
      );
      const ownedPath = testInfo.outputPath("owned-card.png");
      await ownedCard.saveAs(ownedPath);
      expect(readFileSync(ownedPath).equals(png)).toBe(false);

      await page.goto(`${APP_ORIGIN}/en/games/${GAME_ID}`);
      await page.getByRole("button", { name: "Favorite" }).click();
      await page.getByRole("button", { name: "8 / 10" }).click();
      await page
        .getByRole("textbox", { name: "Private note" })
        .fill("owner-only strategy note");
      await page.getByRole("checkbox", { name: "Pinned to profile" }).check();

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
          statuses: ["favorite"],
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
        .eq("games.bgg_id", GAME_ID)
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
        "boardgametaste-data-export.json",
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
      await expect(
        publicPage.getByRole("link", { name: "Table group" }),
      ).toHaveCount(0);
      await expect(
        publicPage.getByText("owner-only strategy note"),
      ).toHaveCount(0);
      await expect(publicPage.getByText("private play note")).toHaveCount(0);
      await expect(publicPage.getByText("Private game cafe")).toHaveCount(0);
      await expect(publicPage.getByText("Guest Player")).toHaveCount(0);
      await expect(
        publicPage.getByRole("complementary").getByText("Total plays"),
      ).toBeVisible();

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
        .getByRole("button", { name: "Save photo", exact: true })
        .click();
      await expect(
        otherPage
          .getByRole("img", { name: "Integration Reporter" })
          .locator("img"),
      ).toBeVisible();
      await expect(
        otherPage
          .getByRole("status")
          .filter({ hasText: "Profile image saved" }),
      ).toBeVisible({ timeout: 20_000 });
      await otherPage
        .getByRole("button", { name: "Account", exact: true })
        .click();
      await otherPage
        .getByRole("button", { name: "Delete my account", exact: true })
        .click();
      const deleteDialog = otherPage.getByRole("alertdialog");
      await expect(
        deleteDialog.getByText(/This cannot be undone/),
      ).toBeVisible();
      const avatarProfile = await admin
        .from("profiles")
        .select("avatar_path")
        .eq("user_id", other.id)
        .single();
      if (avatarProfile.error || !avatarProfile.data.avatar_path)
        throw new Error("Missing test avatar");
      const orphanAvatar = await admin.storage
        .from("avatars")
        .copy(avatarProfile.data.avatar_path, `${other.id}/unreferenced.webp`);
      if (orphanAvatar.error) throw orphanAvatar.error;
      const oldCard = await admin.storage
        .from("profile-social-cards")
        .upload(`${other.id}/old-card.png`, AVATAR_PNG, {
          contentType: "image/png",
        });
      if (oldCard.error) throw oldCard.error;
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
      const purgedCards = await admin.storage
        .from("profile-social-cards")
        .list(other.id);
      if (purgedCards.error) throw purgedCards.error;
      expect(purgedCards.data).toHaveLength(0);
      const cleanupJob = await admin
        .from("account_storage_cleanup_jobs")
        .select("auth_deleted_at")
        .eq("user_id", other.id)
        .single();
      if (cleanupJob.error) throw cleanupJob.error;
      expect(cleanupJob.data.auth_deleted_at).not.toBeNull();
      await admin
        .from("account_storage_cleanup_jobs")
        .delete()
        .eq("user_id", other.id);
      const recreated = await admin.auth.admin.createUser({
        email: otherEmail,
        password: "StrongPass1",
        email_confirm: true,
        user_metadata: {
          display_name: "Recreated test",
          terms_version: "2026-07-30",
          privacy_version: "2026-07-30",
        },
      });
      if (recreated.error) throw recreated.error;
      createdUserIds.push(recreated.data.user.id);
      expect(recreated.data.user.id).not.toBe(other.id);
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
      createdUserIds.splice(createdUserIds.indexOf(other.id), 1);
      expect(browserErrors).toEqual([]);
    } finally {
      await cleanupE2EModerationArtifacts(admin);
      await Promise.all(extraContexts.map((context) => context.close()));
      for (const userId of createdUserIds.reverse()) {
        for (const bucket of ["avatars", "profile-social-cards"]) {
          const files = await admin.storage
            .from(bucket)
            .list(userId, { limit: 1000 });
          const paths = (files.data ?? [])
            .filter((file) => file.id)
            .map((file) => `${userId}/${file.name}`);
          if (paths.length) await admin.storage.from(bucket).remove(paths);
        }
        await admin.auth.admin.deleteUser(userId);
        await admin
          .from("account_storage_cleanup_jobs")
          .delete()
          .eq("user_id", userId);
      }
    }
  });
});
