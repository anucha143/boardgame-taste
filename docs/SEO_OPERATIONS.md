# BoardgameTaste SEO operations

This runbook covers the no-cost steps required after deploying the site's SEO implementation.

## One-time setup

1. Confirm `NEXT_PUBLIC_SITE_URL` is the public Production origin, with no path or trailing slash.
2. Create a free Google Search Console property for the Production URL.
3. Choose the HTML tag verification method, copy only the token from the `content` attribute, and set it as `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Production.
4. Redeploy and complete verification in Search Console.
5. Submit both sitemap locations:
   - `/sitemap.xml` for the homepage, game finder, and public policy pages.
   - `/game-sitemaps/index.xml` for game detail pages that have complete cached metadata.
6. Use URL Inspection to request indexing for `/en` and `/en/discover` once after the verified deployment.

## What is generated automatically

- Every indexable page has a self-referencing canonical URL.
- Sign-in, account, settings, moderation, and other private workflow pages use `noindex, nofollow`.
- Public pages provide Open Graph and X card metadata.
- The homepage provides Organization, WebSite, WebApplication, and site-search structured data.
- Hydrated game pages provide Game structured data and are split into sitemap files of at most 10,000 URLs.
- When catalog v2 search is enabled, the full title index remains available to product search without asking crawlers to open every unhydrated title and trigger unnecessary BoardGameGeek requests.

## Monthly checks

- Review Search Console's Page indexing and Core Web Vitals reports.
- Check queries for the brand spelling `BoardgameTaste` and relevant intent such as `board game finder`, `board game collection tracker`, and `board game play tracker`.
- Inspect unexpected canonical, redirect, soft-404, or server-error reports.
- Confirm `/robots.txt`, `/sitemap.xml`, and `/game-sitemaps/index.xml` return successfully in Production.
- Refresh public copy when the indexed-title count or core product promise materially changes.

Search ranking and sitelinks are controlled by search engines and are not immediate. Avoid paid submission services, keyword stuffing, bulk doorway pages, and automated indexing schemes.

Official references: [Google canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), and [robots meta guidance](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
