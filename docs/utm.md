# utm tracking parameters

How the widget reads marketing/tracking parameters from the URL, and what it puts
into the URLs it generates (share links, donation redirects).

Code: `src/lib/urlparser.js` (`utm()`, `isShareLanding()`), writer in
`src/components/layout/ShareButtons.js` (`shareUrl()`).

## The convention we follow

Google Analytics / Matomo standard, four axes:

| axis | question | example |
|---|---|---|
| `source` | **where** did they come from (specific site/app) | `facebook`, `newsletter`, `www.example.org` |
| `medium` | **how** (channel category) | `social`, `share`, `email`, `search`, `referrer` |
| `campaign` | **what** | `spring-appeal` |
| `content` | which variant (also used for A/B tests) | `variant-b` |

Note the direction: the specific site is `source`, the category is `medium`. A link
shared to Facebook is `utm_source=facebook&utm_medium=share`, **not**
`utm_source=share&utm_medium=facebook`.

Proca generated the inverted form (source=channel, medium=site) until 1.x. See
[legacy links](#legacy-share-links) for how those are still accepted.

## Why `medium=share` and not `medium=social`

A post-action share to Facebook and someone who just found the page on Facebook
both have `source=facebook`. To keep them apart, everything the widget shares
carries `medium=share`, while organic/paid social traffic keeps the usual
`medium=social`:

| traffic | source | medium | campaign |
|---|---|---|---|
| organic or paid Facebook | `facebook` | `social` | – |
| supporter shared to Facebook | `facebook` | `share` | `proca` |
| supporter emailed the page | `email` | `share` | `proca` |

So one group-by on `(source, medium)` separates the two, and `medium=share`
alone means "arrived through a supporter's share", whichever platform it was.

## The compact `utm=` shortcut

Instead of four parameters you can pass one, with dot-separated positions:

    ?utm=<campaign>.<source>.<medium>[.<content>]

Share links leave the campaign position empty and let `utm()` fill it in, so the
common case is just:

    ?utm=.facebook.share

| url | source | medium | campaign | content |
|---|---|---|---|---|
| `?utm=.facebook.share` | `facebook` | `share` | `proca` (filled in) | – |
| `?utm=spring-appeal.newsletter.share` | `newsletter` | `share` | `spring-appeal` | – |
| `?utm=spring-appeal.twitter.social.variant-b` | `twitter` | `social` | `spring-appeal` | `variant-b` |
| `?utm=.share.facebook` | `facebook` | `share` | `proca` (filled in) | – (legacy) |

Empty positions are fine — keep the dots. The shortcut is shorter, but **not**
understood by GTM/GA/Matomo directly; it only works because the widget parses it
and hands the expanded values to the backend. Use the long form if the link is
also consumed by another analytics tool.

## Precedence

`utm()` merges three sources, later wins:

1. `utm=<campaign>.<source>.<medium>.<content>` shortcut
2. `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`
3. `mtm_source`, `mtm_medium`, `mtm_campaign`, `mtm_content` (Matomo)

So a link can carry the compact shortcut *and* override a single axis the
standard way.

A `medium=share` without a campaign is filled with `campaign=proca` — that marks
traffic that arrived through one of our share links. Any campaign set in the
shortcut or by `utm_campaign`/`mtm_campaign` wins over that default.

If no source is known, the referrer is used, and `location` is the page the
supporter landed on.

## What share links carry

`shareUrl()` builds the link for every share button from the current page URL
(or `config.component.share.url` if set), and strips `#hash`, `doi` and `proca_*`.

| share action | `source` | `medium` |
|---|---|---|
| Facebook, Whatsapp, Telegram, Linkedin, Bluesky, Reddit, Messenger, X | `<ButtonName>` | `share` |
| email (mailto body, Gmail) | `email` | `share` |
| copy link | `copy` | `share` |
| native share (mobile) | `native_ios` / `native_android` | `share` |

The campaign is always left to the reader: `proca` unless the page URL already
carries one.

Two output formats:

- `config.component.share.compact` (default `true`): `?utm=.facebook.share`
- `compact: false`: `utm_source=facebook&utm_medium=share&utm_campaign=proca`

Set `config.component.share.utm: false` to leave the tracking parameters off
entirely. See [config.md](config.md).

Arriving on such a link opens the share landing dialog
(`bespoke/ShareLanding.js`, `isShareLanding()`): the condition is simply
`medium=share`. Organic or paid traffic with `medium=social` does not trigger it.

## Legacy share links

Widget 1.x generated `?utm=.share.<platform>`, i.e. `source=share`,
`medium=<platform>`. Those links are in the wild (shared posts, emails), so the
parser still understands them and converts on read:

| legacy url | source | medium | campaign |
|---|---|---|---|
| `?utm=.share.facebook` | `facebook` | `share` | `proca` |
| `?utm=.share.Email` | `Email` | `share` | `proca` |
| `?utm=.share.copy` | `copy` | `share` | `proca` |
| `?utm=.share.native_ios` | `native_ios` | `share` | `proca` |
| `?utm=spring.share.facebook` | `facebook` | `share` | `spring` |

Rules: the leading `share` is dropped, the platform moves from `medium` to
`source`, `medium` becomes `share`, and the campaign is filled with `proca` only
when empty. Historical attribution therefore keeps working without rewriting the
URLs.

## Referrer classification

When no `source` is present, the referring domain is classified:

| referrer | source | medium |
|---|---|---|
| `*.facebook.com` | `facebook` | `social` |
| `org.telegram.messenger` | `telegram` | `social` |
| `twitter.com`, `t.co` | `twitter` | `social` |
| `youtube.com`, `youtu.be` | `youtube` | `social` |
| `linkedin.com`, `lnkd.in` | `linkedin` | `social` |
| `l.instagram.com` | `instagram` | `social` |
| `mail.google.com`, `com.google.android.gm` | `gmail` | `email` |
| `outlook.live.com` | `outlook` | `email` |
| `www.google.com` | `google` | `search` |
| anything else | `<hostname>` | `referrer` |

The unknown case also sets `campaign=<hostname><pathname>` unless a campaign is
already known.

## Database migration (backend)

The backend stores this in `sources(source, medium, campaign, content)`, unique on
`(source, medium, campaign)`. Rows created before the switch hold the inverted
pair, so historical rows need `source` and `medium` swapped — see
[issue #1979](https://github.com/fixthestatusquo/proca/issues/1979) for the SQL
and the collision check (incoming links already use standard axes, so a blind
swap can collide on the unique index).

That swap lands exactly where it should: `(source=share, medium=facebook)` becomes
`(facebook, share)` — a supporter share — while `(source=social,
medium=facebook)` becomes `(facebook, social)` — organic traffic.

## Known limitations

- `utm_term` and `utm_id` are not read (allowlist in `utm()`), so they are
  dropped. `mtm_kwd` (Matomo keyword) is likewise no longer mapped.
- `gclid`, `fbclid`, `msclkid` are ignored: paid traffic is classified by
  referrer only (`google`/`search`, or the generic hostname rules).
- `medium=share` is not a canonical GA medium, so GA's default channel grouping
  files it under Referral/Unassigned rather than Social. A custom channel
  grouping (`medium matches share`) is needed there.
- Casing is not normalised: `source` from a share button is `<ButtonName>`
  (`Facebook`) or `email`/`copy`/`native_ios` for the others, while the referrer
  table produces lowercase (`facebook`). Group by `lower(source)` until this is
  cleaned up.
- A/B test variants are written as `utm_content` (`src/components/ABTest.js`) and
  are **not** stripped from share links, so a recipient inherits the sharer's
  variant.
