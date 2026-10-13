# Social export release checkpoint — 2026-10-13

- Implemented nine-game PNG selection and 3×3 rendering in Share profile.
- Passed typecheck, scoped ESLint, 4 component tests and 12 packaged browser tests (desktop/mobile), including PNG download.
- Production build and Worker size-budget checks passed.
- Built member bundle: `member-AH2TPDQN.js`.
- Artifact SHA: `f67bc9bf7f51f20615f2103eb6d4a0172327edbc652f87c02982ed391393e9d0`.
- **BoardgameTaste deployed:** OAuth callback initially timed out; authentication was renewed successfully. Version `ae8a8ba5-7d72-4139-8018-81f1265884e0` deployed to 100% of production traffic. Public `/en/profile/` returned HTTP 200 and linked `member-AH2TPDQN.js`; that bundle returned HTTP 200 and contained the nine-game selection copy. Signed-in export was previously tested in the packaged browser suite; no real user's private games were exported during production verification.
- Portfolio deployed successfully at https://anucha143.github.io/; both game projects replaced by BoardgameTaste. Latest commit: `4f0bb2eedc8d03f84f59ee65cd8f7a5158db36bc`. GitHub Pages run `38284208112` succeeded. Public HTML verified.
- Summary: `docs/PROJECT_SUMMARY_2026-10-13.md`, also published at https://anucha143.github.io/assets/boardgametaste-project-summary.md.
- Existing unrelated workspace changes were preserved.

## Subsequent production updates

- Facebook sign-in entry points hidden; Google and X use equal-width columns.
- Social cards use a larger game grid, word wrapping, optional personal text and a compact public-profile QR footer.
- Final headings omit counts: `My Favorite Board Games` and `My Board Games`.
- Latest verified production version: `df3d8c43-a3b6-46e8-9a7f-8dfdfe4af00b`, bundle `member-424OTHRD.js`. Profile HTTP 200 and both count-free headings verified in the deployed bundle.
- The renderer was pushed in `bec0881`; the remaining deployed application and infrastructure sources were recorded in commits `9d627f0` and `2fb6404`.
