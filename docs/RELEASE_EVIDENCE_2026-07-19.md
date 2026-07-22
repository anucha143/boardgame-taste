# BoardgameTaste Release Evidence — 2026-07-19

## Release candidate identity

- Public brand: `BoardgameTaste`
- Canonical slug: `boardgame-taste`
- GitHub repository: `https://github.com/anucha143/boardgame-taste`
- Vercel project: `shiniji123s-projects/boardgame-taste`
- Supabase project: `BoardgameTaste` (`zdmoirbonaweohfihgxh`, Singapore)
- Base commit: `a6ffaa3460f381de300127e931300c51359a4dab`
- Candidate state: local verified changes are not committed or pushed yet
- Evidence completed at: `2026-07-19T12:52:43Z`

This record contains no credential values. A preview passing these checks is not authorization to promote production while an owner gate remains open.

## Automated and infrastructure evidence

| Check                    | Result                                                                                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`          | Passed: ESLint, TypeScript, 36 Vitest tests, and optimized Next.js build                                                                                         |
| Fixture browser matrix   | Passed: 56 Playwright tests across Chrome, 320 px mobile Chrome, Firefox, and WebKit; 8 environment-specific performance/real-Supabase tests skipped as designed |
| Supabase migrations      | Local and production histories match through `202607190001`; all 10 migrations applied                                                                           |
| Supabase schema lint     | `supabase db lint --linked --level warning` passed with no schema findings                                                                                       |
| Vercel preview build     | Passed on deployment `Ek5JWbHffuppHxGXB59xdbMjKksc`                                                                                                              |
| Preview routing          | `/` returned `307` to `/en`; page HTML used `lang="en"`                                                                                                          |
| Preview product identity | Landing HTML and manifest returned `BoardgameTaste`                                                                                                              |
| Preview shallow health   | `/api/health` returned `status: ok` and service `boardgame-taste-web`                                                                                            |
| Preview catalog smoke    | Fixture search for `Azul` returned the expected game                                                                                                             |
| Knowledge graph          | `graphify update .` completed after the rename changes                                                                                                           |

Preview URL: `https://boardgame-taste-gq5rxishs-shiniji123s-projects.vercel.app`

## Production configuration prepared

- Vercel is connected to `anucha143/boardgame-taste` on branch `master`.
- Supabase production URL, publishable key, and server secret are stored in Vercel production environment variables.
- `APP_DATA_MODE=supabase`, `BGG_ADAPTER_MODE=live`, and `LOG_LEVEL=info` are configured for production.
- `NEXT_PUBLIC_SITE_URL=https://boardgame-taste.vercel.app` is configured, and Supabase Auth allows the production and current preview English callback URLs.
- Rate-limit, cron, and deep-health secrets were generated independently, stored as sensitive Vercel values, and rewritten without trailing whitespace.
- The protected maintenance cron is scheduled daily at `03:00 UTC` (`10:00 Asia/Bangkok`) to remain compatible with Vercel Hobby. Hourly scheduling requires a different scheduler or Vercel Pro.

## Open production owner gates

- [ ] Owner confirms BGG application approval and adds `BGG_APPLICATION_TOKEN` directly to Vercel; never paste the token into chat or commit it.
- [ ] Owner chooses and tests the public `NEXT_PUBLIC_SUPPORT_EMAIL`.
- [ ] Owner names a primary and backup operator and connects a monitoring provider with tested warning and critical alert delivery.
- [ ] Owner enables an acceptable backup policy and completes an isolated Supabase restore drill. Do not upgrade a paid plan without explicit approval.
- [ ] Owner records an appropriate legal/privacy review and operator identity.
- [ ] The exact release candidate passes real Safari on macOS, keyboard-only, and a manual screen-reader journey.
- [ ] The candidate is committed and pushed after owner approval.
- [ ] Production receives the `boardgame-taste.vercel.app` alias; the legacy `meeple-mate.vercel.app` alias is then removed or redirected.
- [ ] Production deployment, protected deep health, live BGG smoke, auth journey, cron invocation, and client-artifact secret scan pass on the same commit.

## Rollback target

No public production deployment was promoted by this release candidate. The current work can be abandoned by leaving the preview unpromoted. Before production, record the immutable release commit and the prior healthy Vercel deployment ID as the rollback target.

## Next operator action

From the linked project directory, add the two owner-controlled values interactively:

```powershell
vercel env add BGG_APPLICATION_TOKEN production --sensitive
vercel env add NEXT_PUBLIC_SUPPORT_EMAIL production
```

Enter the values only at the Vercel prompts. Then notify the Agent that both variables are set and provide the public support email (not the BGG token) so the remaining configuration and production verification can continue.
