# Bitview stats

What Bitview's operators can see about its visitors, and its traffic in the open: <https://stats.bitview.space>

## What we can see

Bitview is served through Cloudflare, which records every request it answers and offers the operators its records
through an analytics API. The table below lists every kind of field Cloudflare offers this account on its plan, built
from the API's own list of datasets and fields each day, and what this repository does with each.

The operators could query the fields marked *not published*. Nothing of ours does: the one script,
[`pull.py`](pull.py), reads only the datasets named under the table every hour, plus the zone's name, its DNS host
names and the status of the tunnels that carry its requests. Once a day it also reads how long each answer took from
our servers' own logs, described [below](#server-logs).

<!-- inventory: written by pull.py -->
| What Cloudflare records | Here | How or why | Cloudflare keeps it | Fields |
|---|---|---|---|---|
| Requests, bandwidth, cached share, page views, unique IPs | published | Totals per day, and per hour but for unique IPs. | up to 1 year | `bytes`, `cachedBytes`, `cachedRequests`, `count`, `edgeResponseBytes`, `pageViews`, `requests`, `uniques` |
| Country | published | Daily counts per country. | up to 1 year | `clientCountryName`, `countryName` |
| Status code | published | Counts per code, per day and per hour. | up to 1 year | `edgeResponseStatus` |
| Firewall event | published | Counts per hour, and per day by action, by security feature and by rule name. | up to 1 month | `action`, `description`, `source` |
| Origin response time | published | The median and the 95th percentile, per day and per hour; per API template and day, also the 90th and 99th percentile. | up to 1 month | `originResponseDurationMs`, `originResponseDurationMsP50`, `originResponseDurationMsP90`, `originResponseDurationMsP95`, `originResponseDurationMsP99` |
| Browser | published | Daily counts per browser family, without version. | up to 1 year | `uaBrowserFamily`, `userAgentBrowser` |
| Operating system | published | Daily counts per system, without version. | up to 6 months | `userAgentOS` |
| Device type | published | Daily counts: desktop, mobile, tablet. | up to 6 months | `clientDeviceType`, `deviceType` |
| Verified bot | published | Daily counts per Cloudflare bot category. | up to 1 month | `verifiedBotCategory` |
| IP reputation class | published | Daily counts per Cloudflare class (search engine, Tor…), never the IP. | up to 1 year | `clientIPClass`, `ipType` |
| Content type | published | Daily counts per type. | up to 1 year | `edgeResponseContentTypeName` |
| Cache status | published | Daily counts per status. | up to 1 month | `cacheStatus` |
| HTTP version | published | Daily counts per version. | up to 1 year | `clientHTTPProtocol`, `clientRequestHTTPProtocol` |
| TLS version | published | Daily counts per version. | up to 1 year | `clientSSLProtocol` |
| Cloudflare location | published | Daily counts per Cloudflare data center. | up to 1 month | `coloCode`, `coloName`, `edgeColoName` |
| Day, sample rate | published | Every count is per UTC day or hour, with Cloudflare's sample rate. | up to 1 year | `date`, `sampleInterval` |
| Time | grouped | Reduced to the hour for totals, status codes, firewall events and origin times; everything else is per day. | up to 1 year | `datetime`, `datetimeHour` |
| Host | grouped | Only Bitview's public hosts are counted, where Cloudflare can tell hosts apart: the ones its home page names and the others their servers answer for. Development hosts are left out. | up to 6 months | `clientRequestHTTPHost`, `requestHost` |
| Path | grouped | Reduced to its route: the API template from openapi.json, or a first folder the sitemap or home page names, else (other). A path holds the address, transaction or search someone looked up. | up to 6 months | `clientRequestPath`, `requestPath` |
| IP address | not published | Identifies a person or a household. | up to 1 month | `clientIP`, `destinationIP`, `ip`, `originIP`, `sourceIP`, `upstreamIP` |
| Device model, email sender, user id | not published | Point to one person or one device. | up to 1 month | `deviceModel`, `deviceVendor`, `fraudUserId`, `headerFrom` |
| Full user agent | not published | Detailed enough to single out one browser. | up to 1 month | `userAgent` |
| Network (ASN) | not published | On a small network it points to a person or a company. | up to 1 month | `clientASNDescription`, `clientAsn` |
| Query string | not published | Holds what people looked up. | up to 1 month | `clientRequestQuery` |
| Referring site and page | not published | Where someone came from. Counts by host were published until 2026-11-17, from Web Analytics, which was then turned off; those counts are now deleted. | up to 6 months | `clientRefererHost`, `clientRefererPath`, `clientRefererQuery`, `refererHost`, `refererPath` |
| Page address in Web Analytics | not published | The full address of a page someone viewed, which holds what they looked up. Web Analytics was deleted on 2026-11-17; its records could still be read right after, and Cloudflare doesn't document whether deleting drops them. | up to 6 months | `cumulativeLayoutShiftPath`, `firstInputDelayPath`, `interactionToNextPaintPath`, `largestContentfulPaintObjectPath`, `largestContentfulPaintPath`, `pageUrl`, `url`, `urlParams`, `urlPath` |
| Request and session ids | not published | Tie a record to one request or one visitor. | up to 1 month | `apiGatewayMatchedSessionIdentifier`, `messageId`, `originatorRayName`, `rayName`, `sessionId`, `sessionIdHash` |
| Minutes | not published | Hours at most: on a quiet minute, a breakdown can single out one visit. | up to 1 year | `datetimeFifteenMinutes`, `datetimeFiveMinutes`, `datetimeHalfOfHour`, `datetimeMinute` |
| Everything else | not published | Not read: browser and system versions, security rules and their matches, performance timings, and fields of other Cloudflare features. | up to 1 year | 656 more, in `data/inventory.json` |

Cloudflare offers this account 274 datasets. The table covers the 53 that record Bitview's visitors: bitview.space's own, and Web Analytics. The other 221 belong to Cloudflare's other products on the account. `pull.py` reads `firewallEventsAdaptive` (1 month), `httpRequests1dGroups` (1 year), `httpRequestsAdaptiveGroups` (1 month).
<!-- end of inventory -->

The full list, dataset by dataset and field by field, is in [`data/inventory.json`](data/inventory.json).

### Server logs

Bitview's own server logs one line per request: the time, the method, the status, the path with its query, and how
long the answer took. No IP address, no user agent, nothing else about who sent it: Cloudflare passes each visitor's
IP address on in the `X-Forwarded-For` header, and the server neither reads nor logs it. The lines are kept in daily
files that the server deletes after seven days. The last 1,000 lines are public, on the
[Logs page](https://bitview.space/logs/) and at [`/api/server/logs`](https://bitview.space/api/server/logs). The MCP
server logs only its start. Bitview's
[privacy page](https://bitview.space/privacy/) says the same.

From these logs `pull.py` publishes one thing: how long our servers worked on each kind of API request, as totals per
API template and day. The lines are counted on the servers themselves: each path is matched to its template there, and
only counts per template, hour and time taken leave the server. No path, query or address does, and nothing published
is split by server. Counted are answers with a 2xx status; errors and 304s ("nothing changed since you last asked")
are left out, being other work, and so are the lines the logger drops when more come in a second than it takes, 1 to 3%
of them on a busy day.

## What these numbers are

**Source.** Cloudflare's own counts of the requests it answered for Bitview's public hosts, the ones its home page
names and the others their servers answer for (today bitview.space, mcp.bitview.space and stats.bitview.space), pulled
every hour from its GraphQL Analytics API. The development hosts that share the zone (next and the test servers) are
left out of every count Cloudflare can split by host: all of them but unique IPs and IP reputation classes, which it
counts only for the whole zone. A day records the hosts it counts as `hosts`; a day without it counts the whole zone.
Nothing was added to Bitview's pages for them. Days and hours are UTC.

**Referring sites:** counts by host were published until 2026-11-17 and are now deleted, history included. They came
from Cloudflare Web Analytics, a script Cloudflare added to Bitview's pages for visitors outside the EU, which was
turned off and deleted that day.

- **Requests:** every request Cloudflare answered for the public hosts: browsers, bots, API and MCP clients alike.
- **Unique IPs** (`uniques`): Cloudflare's approximate count of distinct client IP addresses in a day. One person can
  use several and many can share one, and they can't be added up across days. Counted for the whole zone only.
- **Page views** (`pageViews`): responses that are pages: HTML with status 200, as Cloudflare's daily totals count
  them (on 2026-11-28 the two counts were 550,307 and 549,981).
- **Page views by page** (`pages`): the same, by the first folder of the path, the front page under `""`; for each full day
  since 2026-11-25.
- **Bandwidth** (`bytes`): bytes sent to clients; `cachedRequests` and `cachedBytes` are the part served from cache,
  a cache hit, as Cloudflare's daily totals count it.
- **Origin times** (`origin`): how long Cloudflare waited for Bitview's servers on the requests it passed on, the trip there
  and back included, as the median (`p50`) and 95th percentile (`p95`) in milliseconds.
- **Endpoint waits** (`wait`, in `data/endpoints/`): how long Cloudflare waited for Bitview's servers on the requests it passed
  on, in milliseconds, for each API template and each full day, all traffic together:
  `[requests, p50, p90, p95, p99, sampleInterval]`, the count, the median and the 90th, 95th and 99th percentile, and
  Cloudflare's sample rate for that template that day. It is the trip to the server and back plus the server's work, never a
  visitor's whole wait. A template counts only the paths that match it exactly: no empty or trailing segment, and nothing a more
  specific template takes, so `/api/tx/:txid` leaves out `/api/tx/…/status` (a plain `/api/tx/%` match would count the two
  together). Only the template is stored, never a path; a template none of whose requests reached the servers on a day has no
  entry for it.
- **Endpoint work** (`work`, in `data/endpoints/`): how long our servers themselves worked on an answer, from their
  [own logs](#server-logs), in milliseconds, for each API template and each full UTC day, all servers together:
  `[answers, p50, p90, p95, p99, spread of p50, spread of p90]`. A spread is how far apart that day's hours usually lay: the
  90th percentile of the hours' values over the 10th, `null` with fewer than six hours of 30 answers. `dropped` is how many lines
  the loggers left out that day, `missing` how many servers didn't answer when they were read: a day with some missing is read
  again once they're back.
- **The page's endpoint times** (`data/endpoints.json`): for each template answered at least 1,000 times on a typical day, its
  median work and wait on a typical one of the last seven days on record, and, only when it clearly got faster or slower,
  its median on its first day (`was`, `on`) and the day it changed (`since`). Clearly: the median and the 90th percentile both
  moved the same way, by at least 1.5 times and by more than their spread on either side.
- **Firewall events** (`firewall`, `firewallActions`, `firewallSources`, `firewallRules`): requests a Cloudflare
  security feature acted on, per hour, and per day by action, by feature and by rule name.

**Layout.** `data/YYYY-MM.json` holds one line per day; a day's `hours` holds its hours, keyed `00` to `23`.
`data/endpoints/YYYY-MM.json` holds each day's times per API template, `wait` and `work`, and `data/endpoints.json` what the page
shows of them.
`data/page.json` holds the other sums the page shows, made by the same run from the days above, as of its `through`:
requests in an average second over thirteen stretches of 30 full days, a twelfth of a year apart (`perSecond`), and the middle
day's unique IPs in each of them, days of a flood left out (`uniques`); the share of requests that got a 5xx, by day and over
the last 24 hours (`failed`); origin times of all requests of the last 24 hours, asked of Cloudflare as
one, and by week those of its middle day (`origin`).
Of the last 30 full days: what came of the requests, by status: answered, not there (404 and 410), hung up on before the answer
(499), any other 4xx, failed (`ends`); the bytes sent, those of them from Cloudflare's copies (cache hits only, so at least that many), and the size of the whole blockchain from Bitview's own `block_size_cumulative` (`sent`); requests in an
average second of each UTC hour of the day (`clock`), with the least and the most busy hour since the public hosts are counted
apart; the requests by use, bot category and operating system, the ten largest of each and the sum of all (`uses`, `bots`,
`systems`); the page views in all and of the ten pages opened most, a page being its first folder with every page inside it
(`pages`); the requests a second of each of the seven largest countries, and of all others together under "", each on its own
middle day (`countries`); the ten API templates asked most (`asked`); and the requests a day to the MCP address, at its own host and
at `/mcp`, without the openings of the page about it (`mcp`).
`data/now.json` says when the last pull ran, its last complete hour, the public hosts it counts (`hosts`), and the
status of each tunnel carrying requests to Bitview, by the hosts its ingress serves, with `public` true when Bitview's
home page names one of them; the others serve development hosts. The page doesn't read it: each visitor's browser asks
Bitview itself whether it is up.

**Exact or estimated.** Each breakdown is stored as `{"counts": {...}, "sampleInterval": N}`, and each day, hour,
origin time and endpoint wait counting the public hosts carries its own `sampleInterval`. Only Cloudflare's sampled data tells hosts
apart, so those are estimates: Cloudflare keeps one request in N and scales its counts up; N is the
estimate over the requests it kept. Unique IPs, IP classes and every field of a day without `hosts` come from
Cloudflare's daily rollups, which count every request of the whole zone: N is 1.

**Routes.** Each request is reduced to its route in memory, before anything is written: an API path to its template in
Bitview's [OpenAPI spec](https://bitview.space/openapi.json) (`/api/address/:address/txs`), any other path to its first
folder when Bitview's [sitemap](https://bitview.space/sitemap.xml) or home page names it, with its host, always one of
the public hosts. Everything else counts as `(other)`. A path can carry whatever was typed, so this is what keeps
lookups private.

**How far back.** On Bitview's plan Cloudflare keeps a year of daily totals for the whole zone and a month of
sampled data. The pull started on 2026-11-17 and keeps every day and hour from then on, so the history starts that far
before it and only grows. Days count the public hosts alone from 2026-10-31, the first day of the sampled month when
that began. Endpoint waits start on the oldest full day of the sampled month when they were first pulled
(2026-11-21), endpoint work on 2026-12-20, the oldest full day the servers' logs held, and each full day joins once it is over. A day or hour missing from the data is missing, never zero.
