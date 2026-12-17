# Ramees AK Portfolio Blueprint

Final reference, updated 9 December 2026. Visual reference: [clickable prototype](https://claude.ai/artifact/WRhi7cCvVfePCqTQxaaUQm) (placeholder media).

## 1. Site structure

One page: hero, work, contact. The work is on screen within one scroll.

```
[ RAMEES AK ]                            [ Work ]  [ Contact ]

1. HERO (full screen)
   Muted showreel loop
   Name + one line: "Videographer & Video Editor, [city]"
   [ Watch showreel ]

2. WORK
   Sticky bar: Selected | Reels | Events | Scripted Ads | BTS |
               Fashion | Real Estate | Photos | Videos
   Media grid (changes with the selected tab)

3. CONTACT FOOTER
   [Short bio, 2 lines max]
   WhatsApp | Email | Instagram | Behance
```

- **Hero:** 10–20 second loop. 16:9 cut on desktop, separate 9:16 cut on phones. The button opens the full showreel with sound.
- **Work:** opens on Selected, 8–12 of his strongest pieces across categories.
- **Footer:** direct links only, no contact form. WhatsApp opens with a pre-filled message.
- **Left out:** services, pricing, tool lists, testimonials, blog, separate About page.
- **Look:** near-black background, off-white type, one accent colour.
- **Vibe reference:** [Dimble](https://dimble.vercel.app/) for the "watch reel" hero and tap-to-play vertical clips only.

## 2. Browsing the 8 categories

Sticky filter tabs over one grid. Reels, Photos and Videos describe a format; Events, Fashion and Real Estate describe a subject. So each item has one main category and one optional second category.

| Tab | Layout (desktop / phone) | What a tap does |
| --- | --- | --- |
| Selected | Justified rows, mixed shapes / single and pairs | Opens lightbox |
| Reels | 4 across, 9:16 / 2 across | Reels viewer |
| Events, Scripted Ads, Real Estate, Videos | 2 across, 16:9, first full width / 1 across | Cinema player with sound |
| Photos | Justified gallery, original ratios / 2 across | Photo viewer |
| BTS, Fashion | Justified rows, mixed shapes / 2 across | Player or photo viewer |

- Justified rows keep one height per row and let widths follow each item's ratio, so nothing is cropped.
- If a landscape or Reels tab holds mixed shapes, it switches to justified rows.
- Tab bar sticks after the hero. On phones it scrolls sideways with the active tab centred.
- Each tab has its own link, such as `/work/real-estate`.
- The lightbox moves through the current tab. Esc or the phone's back button closes it and keeps scroll position.
- Empty categories hide. Load 12 items first, then more on scroll.

### Reels viewer

- Only three players exist at once: previous, active, next. Everything else is a poster.
- Only the active reel plays. Neighbours start buffering a little after it is playing smoothly.
- Grid previews pause while the viewer is open. On data saver or slow connections, neighbours stay as posters.
- Opening stops Lenis and locks page scroll. Closing restores both and the scroll position.
- Touch uses native vertical snap. On desktop, one wheel gesture or arrow key moves exactly one reel.

### Photo viewer

- The grid loads only each set's cover. The rest of a set (up to 30 images) loads as the visitor steps through.
- Images come resized from the Sanity image CDN with automatic format and quality around 80. Originals are never served.
- Grid widths about 400–1200 px. The viewer picks a width for the screen, never above 3000 px.
- A tiny blurred placeholder shows first. Prefetch only previous and next, after the current image loads.
- Swiping moves through a set, then to the next item. Data saver turns prefetching off.

## 3. CMS (Sanity Studio)

### Work item

| Field | Input | Required | Rule or default |
| --- | --- | --- | --- |
| `title` | Short text | Yes | Max 60 characters |
| `mediaType` | Video or Photos | Yes | Defaults to Video; shows the matching upload box |
| `video` | Mux upload | If Video | One file, must be Ready |
| `photos` | Multi-image upload | If Photos | 1–30 images |
| `category` | Pick one of 8 | Yes | Fixed list |
| `secondCategory` | Pick one of 8 | No | Differs from `category` |
| `featured` | On/off | No | Shows in Selected |
| `coverImage` | Image | No | Else video frame or first photo |
| `previewStart` | Seconds | No | Default 1 |
| `client` | Short text | No | Shown in lightbox |
| `year` | Number | No | Current year |
| `role` | Shot, Edited, Both | No | Shown in lightbox |
| `orderRank` | Hidden | Auto | Set by drag-and-drop |

Shape (9:16, 16:9 or other) is read from the file.

### Site settings (single page)

| Field | Purpose |
| --- | --- |
| `heroLoopDesktop`, `heroLoopMobile` | Hero loops |
| `showreel` | Full showreel with sound |
| `name`, `tagline`, `bio` | Hero and footer text |
| `whatsapp`, `email`, `instagram`, `behance` | Footer links |
| `shareImage` | Link preview image |

### Upload flow

1. Open the Studio link and sign in.
2. Press **New work**, add a title, drop the file, pick a category. It saves as a draft.
3. Wait for the video status to show **Ready**.
4. Press **Publish**. The item appears at the next page load (target: under a minute).
5. To reorder, open a category's list and drag.

### Publish status

| Status | What Ramees sees | On the site |
| --- | --- | --- |
| Draft | Saved, not published | Hidden |
| Processing | "Video is processing", Publish blocked | Hidden |
| Failed | "Upload failed, add the file again", Publish blocked | Hidden |
| Published | Live | Visible |
| Published with edits | Draft changes waiting | Old version until republished |
| Unpublished | Back to draft | Removed |

### Updates without rebuilds

- `/` and `/work/...` render on demand on Cloudflare, reading only published content from the Sanity API CDN.
- No rebuild or content webhook is needed to publish. Rebuild only when code changes.
- A Mux webhook calls an endpoint on the same Worker when a video is ready or failed. It verifies Mux's signature and updates the status in Sanity, even if the Studio is closed. Keep the signing secret and Sanity write token in Worker secrets.
- Test publish-to-live time. Add page caching only if needed, purged by a Sanity webhook (free plan includes two).

### Guardrails

- **Publish is blocked** until: title and category are filled; a Video item has a Ready video; a Photos item has 1–30 images; the second category differs from the first. The video check needs a custom validation rule.
- The site query also skips anything without ready media.
- One list per category using the [drag-to-order plugin](https://www.sanity.io/plugins/orderable-document-list). Each item has one shared order, so moving it also shifts its place in Selected and its second category.
- Scheduled publishing is not on the free plan.
- Free-plan datasets are public. Keep unreleased or confidential client work out until cleared, including as drafts.
- The free plan has only Administrator and Viewer roles. Give Ramees a one-page upload guide.

## 4. Tech stack and cost

Expected running cost is the domain only, if page rendering stays within Cloudflare's free limits.

| Layer | Choice | Expected cost |
| --- | --- | --- |
| Site | Astro, TypeScript, Cloudflare adapter | Free |
| Motion | GSAP (ScrollTrigger, Flip) and Lenis | Free |
| Hosting | Cloudflare Workers: static files free; 100,000 rendered requests a day free | Free |
| CMS | Sanity free plan: 100 GB assets, 100 GB bandwidth a month, no overages | Free |
| Video | Mux pay-as-you-go | Covered by credit |
| Photos | Sanity image CDN | Free within limits |
| Domain | e.g. rameesak.com (availability unchecked) | About ₹800–1,500 a year (estimate) |

- **Mux:** 100,000 delivery minutes and a $20 usage credit each month. 1080p storage is $0.003 per minute per month, so 300 minutes is about $0.90. Needs a card; the no-card plan stops at 10 videos.
- **Rendering limit:** the free plan allows 10 ms of processing per request. Measure during the build; if exceeded, the paid plan starts at $5 a month.
- **Not chosen:** Vercel Hobby (non-commercial only), Bunny Stream (fallback; no official Sanity upload plugin), YouTube or Vimeo embeds (branding).

### Mux billing and account safety

**Mux has no hard spending limit.** Spending alerts only send email and never pause service. Spending caps were still being explored when checked.

- [ ] Set three alerts (Organization Settings > Billing > Alerts), for example $10, $20, $30, to Ramees and the support person
- [ ] Check whether alert amounts count before or after the $20 credit
- [ ] Cap uploads at 1080p
- [ ] Two-step sign-in on Mux, Sanity, Cloudflare and the domain
- [ ] Monthly usage review; delete videos no longer on the site

**Support for the first three months:** Ramees owns the accounts and card and only uses the Studio. A named technical admin handles alerts, billing questions, failed uploads and updates, then hands over with a short guide. If usage spikes, the admin checks the source and can restrict playback to the site's domain.

### Speed rules

- Grid shows posters first. Video loads only on hover (desktop) or when centred (phone).
- At most two grid previews play at once; off-screen videos stop.
- The full player loads only when the lightbox opens.
- The hero shows a poster instantly, then fades into the loop.
- Targets: main content within 2.5 seconds on 4G; under 150 KB compressed JavaScript at first load.

**Export guide for Ramees:** H.264 MP4 at 1080p (1080×1920 for reels). JPEG photos about 3000 px on the long edge. Keep originals; the site is not a backup.

## 5. Animation direction

Move like a good edit: clean cuts, confident timing, nothing competing with the footage.

| Where | Effect | Timing |
| --- | --- | --- |
| First load | Letterbox bars open; name rises line by line | Under 1.2 s, once per visit |
| Hero scroll | Reel scales down and dims as Work slides over | Follows scroll |
| Tab bar | Underline slides to active category | 250 ms |
| Category switch | Old fade, shared items glide, new stagger in | About 500 ms |
| Grid reveal | Frames unmask from bottom with slight zoom-out | 600 ms, 60 ms stagger |
| Hover (desktop) | Muted preview, title and duration, others dim | 200 ms |
| Cursor (desktop) | "Play" or "View" label over media | Instant |
| Phone scroll | Most centred video previews | On settle |
| Lightbox | Thumbnail expands; background goes black | 400 ms |
| Footer | "Let's shoot" reveals; links shift on hover | On enter |

**Limits:** smooth scroll on desktop only; no scroll-jacking, pinned horizontal galleries or percentage preloader; animate only position, scale, opacity and masks; the hero loop has a visible pause button.

**Touch devices**

- Nothing depends on hover. Titles and durations are always visible; one tap opens the item.
- No cursor label or dimming. Buttons and tabs at least 44 px tall.
- Keyboard focus on desktop shows the same details as hover.

**Reduced motion (`prefers-reduced-motion`)**

- No letterbox opening, hero scaling, staggered reveals, gliding grid or smooth scroll.
- No autoplay: still hero poster, still grid previews.
- Tabs and lightbox change instantly or with a short fade.
- Videos still play when the visitor presses play.

## 6. Content to collect

Behance ([rameesak03](https://www.behance.net/rameesak03)) could not be read automatically.

- [ ] `[SHOWREEL]` full cut, plus 16:9 and 9:16 hero loops
- [ ] `[WORK FILES]` original exports, 3–6 strong pieces per category
- [ ] `[SELECTED]` his 8–12 best pieces
- [ ] `[TAGLINE]`, `[BIO]`, `[CITY]`
- [ ] `[WHATSAPP]`, `[EMAIL]`, `[INSTAGRAM]`
- [ ] Client permission for any commercial work shown

## 7. Confirm with Ramees before the build

- [ ] Label: "Scripted Ads" (proposed) or "Script add"
- [ ] "Videos" holds only video work that fits no subject category (proposed)
- [ ] Accent colour: warm amber `#d8a25e` as in the prototype, or one from his grade
- [ ] Contact and social details: WhatsApp, email, Instagram, Behance
- [ ] Opening tab is Selected; each item may have one second category
- [ ] He accepts a card on Mux with alerts but no hard limit
- [ ] Who gives technical support, and for how long (proposed: three months)
- [ ] He owns the domain, Sanity, Mux and Cloudflare accounts
- [ ] Domain name

## Sources

Prices and limits checked December 2026; recheck before building.

- [Sanity pricing](https://www.sanity.io/pricing)
- [Mux pricing](https://www.mux.com/pricing.md), [video rates](https://docs.mux.com/pricing/video), [free plan](https://www.mux.com/docs/changelog/video-free-plan)
- [Mux spending alerts](https://www.mux.com/docs/pricing/spending-alerts), [spending caps](https://www.mux.com/beta/spending-caps)
- [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [plans](https://www.cloudflare.com/plans)
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
