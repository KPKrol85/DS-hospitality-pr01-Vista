# Changelog

All significant changes to Vista Hotels & Travel are documented in this file.

## Entry policy

A change is significant when a future maintainer or the project owner would reasonably need to know that one of the following changed:

- user-visible behavior, including meaningful UI, UX, or public content changes;
- accessibility behavior or accessibility contracts;
- build behavior, build guards, or npm scripts;
- test infrastructure or verification tooling;
- the dependency set;
- deployment or hosting workflow;
- PWA, service-worker, cache, or offline behavior;
- architecture, sources of truth, or important project maintenance contracts.

Judge by impact, not by file count. A small visual change is recorded when it affects behavior, accessibility, or a shared component contract. Editing a file alone does not justify an entry.

Not recorded: improvement-report status updates and archiving, commit-only or tracking-document changes, temporary verification probes, minor internal documentation corrections, and isolated cosmetic adjustments without broader impact.

For each implementation task, determine `Changelog: yes` or `Changelog: no`. Add entries only when authorized within the approved task scope.

## [Unreleased]

## [1.0.0] - 2026-12-04

### Added

- Imported the Vista multi-page hospitality demonstration with room, offer, gallery, contact, legal, error, and offline pages.
- Added URL-persistent room and gallery filters, tabs, keyboard-accessible lightboxes, and photo-position indicators.
- Added responsive navigation, persisted light/dark/auto theme preferences, and a dismissible project notice.
- Implemented a validated Netlify Forms inquiry flow with offer prefill and a confirmation page, without reservation processing.
- Introduced a web app manifest, versioned service worker, cached assets and pages, and an offline fallback.
- Added a production-only PWA install banner shown after 10 seconds of visible browsing when the browser offers installation, with a 14-day dismissal period.
- Added page metadata, JSON-LD, sitemap and robots rules, Netlify headers and redirects, and a custom 404 route.

### Documentation

- Adopted bilingual KP_Code proprietary licensing and aligned package license metadata.
- Updated legal disclosures for the demonstration, inquiry form, browser storage, offline caching, and embedded map.
- Aligned displayed contact formatting, form placeholders, and the cookies-policy operator identity with the owner-approved author details.
- Documented inquiry legal bases, form-submission and correspondence retention periods, and Netlify's Akismet spam-filtering subprocessor in the privacy policy.
- Corrected public disclosures about embedded map loading, offline caching, and optional inquiry fields.
- Clarified inquiry data retention, email handling, and the limits of the form confirmation page.
- Clarified the privacy policy’s disclosures on technical data, service providers, international transfers, retention, and safeguards.

### Build and Tooling

- Established modular CSS and JavaScript sources with PostCSS, esbuild, and reproducible clean `dist/` builds.
- Added Sharp image optimization and responsive AVIF, WebP, and fallback assets.
- Extended `img:opt` to crop configured single-image masters to their display ratios and generate responsive widths without upscaling.
- Enabled `img:opt` to export several focus-positioned art-direction crops from one master.
- Configured Netlify to publish `dist/` with rewritten asset references and a content-versioned service worker.
- Restricted service worker registration to production builds and scoped development cache cleanup.
- Added local development with live reload and production-package preview servers.
- Introduced `qa:fast` validation for links, syntax, structured data, image descriptors, and booking-date behavior.
- Added GitHub Actions CI running `qa:fast` and production builds for `main`, with accessibility checks on pull requests and manual runs.
- Packaged third-party license notices with production assets and verified their presence during builds.
- Established canonical header and footer partials synchronized into all root pages by `sync:partials`, with a read-only `check:partials` gate in `qa:fast` and production builds.
- Updated Sharp to 0.35.6 (requiring Node.js 20.9 or later) and patched vulnerable transitive build dependencies, resolving all 11 reported npm audit findings.

### Changed

- Made offline access opt-in, added a control to remove offline data, and retired earlier automatic service worker caches.
- Replaced the automatic PWA install banner with a user-initiated footer action that does not store browsing time or dismissal state.
- Identified testimonials and offers as fictional demonstration content and broadened contact messaging to all KP_Code Digital Studio projects.
- Replaced the automatic project modal with permanent footer disclosures identifying the fictional brand, illustrative content, and KP_Code authorship.
- Clarified contact CTAs and the PWA shortcut to distinguish project inquiries from hotel reservations.
- Aligned homepage offer cards with the offers catalogue and routed their CTAs to prefilled project inquiries.
- Reworded the offer-prefilled inquiry message and the About page 24/7 figure to keep fictional hotel services separate from the author's real contact channels.
- Unified the featured Luxury Suite name across the homepage and room catalogue and aligned offers page metadata with the current catalogue.
- Consolidated theme colours and gradients into shared palette tokens.
- Migrated canonical URLs, social metadata, structured data, the sitemap, and the robots sitemap reference to the `ds-hospitality-pr01-vista.netlify.app` public origin.
- Replaced repeated inline SVG icons with a cached, reusable 15-symbol sprite.
- Replaced the 1.7 MB raster-embedded theme-toggle graphics with original sun and moon sprite symbols selected by the resolved theme from first paint, with a reduced-motion-aware rotating cross-fade.
- Redesigned the contact page with a responsive two-column layout, integrated map, and clearer form hierarchy.
- Refined responsive grids, content alignment, heading scales, and button sizing.
- Standardized theme-aware focus rings, form typography, and active navigation and filter states.
- Consolidated phone and guest validation across contact-form input and submission handlers.
- Established an editorial type hierarchy with display section titles, a body-size hero statement, unified card titles, tracked offer kickers, and tabular room specifications.
- Replaced the universal card with Ground, Frame and Surface material roles, reserving elevation tokens and hover lift for actionable components.
- Replaced the homepage hero, room, featured Luxury Room and About photographs with approved imagery, descriptive alt text and correctly sized responsive variants.
- Replaced the homepage and gallery-page photographs with 26 approved images, descriptive alt text and captions, and correctly sized responsive variants.
- Replaced the social-sharing graphics with approved branded images identifying the demonstration project, using the landscape version for X cards and accurate image alt text and JSON-LD captions.
- Re-composed the homepage Hero around one full-width photograph with contrast-safe overlaid content, a dedicated mobile portrait crop and matching per-crop preloads.
- Re-composed the rooms page as alternating full-width, image-led entries with display titles and tabular spec lines, and the homepage Luxury Room highlight as an asymmetric photographic chapter.
- Re-composed offer cards to lead with the occasion and title, presenting inclusions as spec rows and discounts as secondary unfilled tags, and added occasion labels to the homepage offer teasers.
- Expanded the rooms-page descriptions and added three hairline-divided highlights to each room within the existing image-led composition.
- Re-composed the homepage and gallery-page galleries as responsive mosaics led by one photograph, with visible captions on the gallery page and unchanged lightbox and filter order.
- Unified the light and dark themes on one Sea Blue accent family, including primary-button gradients, focus rings and the skip-link highlight, and replaced the yellow and saturated blue page washes with restrained brass and sea tones.
- Re-composed the "O nas" page as an editorial brand story led by a larger framed photograph, with numbered philosophy and value principles, one pull statement and the figures as a single ruled line.
- Redesigned the homepage offer previews as a responsive four-up row with header-aligned discounts, the catalogue inclusion lists and subgrid-aligned content and CTAs.
- Replaced the mandatory inquiry-form privacy checkbox with an informational data-controller notice linking to the privacy policy.
- Made inquiry stay dates and guest count optional, accepting supplied dates only as a valid future pair, and removed the unreachable inline success message.
- Excluded the offline fallback page from search indexing.
- Replaced the embedded Google Maps view with a local map image and an external link to prevent automatic Google Maps requests from the contact page.
- Consolidated the footer brand description and demonstration notice into a single disclosure beneath the footer brand.
- Renamed the confirmation, about, privacy-policy, and terms pages and their JSON-LD files to English kebab-case URLs, with permanent Netlify redirects from the previous Polish paths.
- Replaced the footer offline-mode button with a compact accessible switch that reports only confirmed offline states and moves recovery operations to separate labelled actions.
- Replaced the footer PWA install button with a dismissible bottom-right banner shown after 10 seconds of visible browsing, deferred during conflicting interactions and suppressed for the rest of the tab session after dismissal or an installation attempt.

### Fixed

- Removed inaccurate primary-image structured data from five pages while preserving social-sharing metadata.
- Aligned the header brand link's accessible name with its visible Vista Hotels & Travel label to meet WCAG 2.5.3.
- Corrected homepage project inquiry CTAs to open the contact form instead of the footer-adjacent CTA section.
- Prevented the expanded mobile navigation from obscuring the contact form heading without JavaScript.
- Corrected footer contact addresses and identified Kamil Król as the data controller.
- Excluded `noindex` legal pages from the sitemap while retaining their public routes and canonical URLs.
- Corrected responsive-image width and `sizes` descriptors to match generated assets and rendered layouts.
- Improved offer-badge, skip-link, and form-error contrast across supported themes.
- Raised primary-button and contact-form placeholder contrast to WCAG AA across light, dark, and auto themes, including hover and active states.
- Raised the selected room and gallery filter border above 3:1 non-text contrast in the light theme.
- Made gallery category scrolling jump immediately when reduced motion is requested.
- Enforced integer guest counts from 1 to 6 and restored native form validation without JavaScript.
- Corrected past-arrival date rejection and valid Netlify Forms inquiry submission.
- Improved first-invalid-field focus, live validation feedback, and error recovery.
- Resolved custom 404 assets, structured data, and recovery links from the domain root.
- Fixed the permanent redirect from `/index.html` to `/` on Netlify.
- Fixed offline PWA launch at `/` immediately after Service Worker activation.
- Removed hidden mobile navigation links from keyboard traversal and reset menu state at desktop widths.
- Preserved reveal content without JavaScript and contained dialog focus with restoration on dismissal.
- Hardened room and gallery URL-filter handling against malformed fragments.
- Restored interactive map visibility after delayed iframe loading while retaining its fallback.
- Updated image cache revalidation to prevent stale same-URL assets after deployment.
- Made one-shot image optimization report processing failures through a non-zero exit status.
- Aligned contact landmarks and structured data with the site's demonstrational scope.
- Added the missing footer current-page indicator on the about page for accessibility without JavaScript.
- Removed the initial mobile header layout shift by applying the JavaScript-enhanced layout before first paint.
- Aligned the homepage Hero image preload with its AVIF source to prevent a redundant WebP download.
- Corrected the homepage Luxury Room image aspect ratio to match its 16:9 sources and prevent distorted rendering.
- Replaced combined `any maskable` manifest icons with standard icons and dedicated opaque, safe-area-padded maskable icons, and declared the manifest `id`, `lang`, and Polish `description`.

### Testing

- Added JSON-LD fallback equivalence and Warsaw-relative booking-date Edge Function checks.
- Added responsive-image descriptor validation and browser candidate-selection coverage.
- Added focused regression coverage for form validation, theme contrast, navigation, dialogs, and 404 behavior.
- Added reduced-motion regression coverage for gallery category scrolling.
- Added optional stay-detail coverage for contact-only, partial-date and invalid-pair inquiries with and without JavaScript.
- Fixed the navigation breakpoint accessibility scenario to verify the current cross-page contact CTA instead of a removed in-page anchor.
