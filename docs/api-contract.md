# Rank Command API contract

The front end builds against this contract; the backend implements it. There are two kinds of endpoint:

| | Endpoint | Called by | Returns |
| --- | --- | --- | --- |
| 1 | `GET {VITE_API_BASE}/lol/{region}/{gameName}/{tagLine}/{queue}` or `GET {VITE_API_BASE}/chesscom/{username}/{scope}[?peak=true]` | The chatbot, every time someone types `!rank` | One value: `Gold II 45 LP`, `1482` |
| 2 | `GET {VITE_API_BASE}/riot/{gameName}/{tagLine}/exists` | The builder's "Check player" button, League of Legends, next to 4 | Riot's spelling of the Riot ID, `application/json` |
| 3 | `GET {VITE_API_BASE}/chesscom/{username}/{scope}[?peak=true]` | The builder's "Check player" button, Chess.com | The current or peak rating, `application/json` |
| 4 | `GET {VITE_API_BASE}/lol/{region}/{gameName}/{tagLine}/{queue}` | The builder's "Check player" button, League of Legends | The rank, `application/json` |

"Check player" asks the same URLs the bot fetches (3 and 4 are endpoint 1), with `Accept: application/json`.

`VITE_API_BASE` has no trailing slash. In production it is `https://api.rankcmd.com/v1`.

There are no accounts and nothing is stored. Everything the API needs is in the URL.

## How the command uses the API

The API never sees the message. The site builds it: it writes `{player}`, `{region}`/`{mode}` and `{game}` into the command as text, and swaps each live variable (`{rank}`, `{rating}`, `{peak}`) for the bot's URL fetch of that one value. The template `{player} is {rating} in {mode}. Peak {peak}.` becomes, for Nightbot:

```
!commands add !rank nightowl is $(urlfetch https://api.rankcmd.com/v1/chesscom/nightowl/blitz) in Blitz. Peak $(urlfetch https://api.rankcmd.com/v1/chesscom/nightowl/blitz?peak=true).
```

So a message can make more than one request per `!rank`, one per live variable it uses.

## Path parameters

Each game has its own path. The front end builds both in `src/lib/command.ts` (`playerPath`).

| Game | Path | Example |
| --- | --- | --- |
| League of Legends | `lol/{region}/{gameName}/{tagLine}/{queue}` | `lol/na/Hide%20on%20bush/KR1/solo` |
| Chess.com | `chesscom/{username}/{scope}` | `chesscom/nightowl/blitz` |

| Segment | Values |
| --- | --- |
| `{region}` | `na`, `euw`, `eune`, `kr`. The API also takes `jp`, `br`, `lan`, `las`, `oce`, `tr`, `ru`, `me`, `sg`, `tw`, `vn`; the builder doesn't offer them. |
| `{gameName}`, `{tagLine}` | The Riot ID split at the `#`: `Hide on bush#KR1` is `Hide on bush` and `KR1`, each trimmed. |
| `{queue}` | `solo` (Ranked Solo/Duo) or `flex` (Ranked Flex), from the builder's Queue control. Solo/Duo is the default. |
| `{username}` | Chess.com username |
| `{scope}` | Time control: `rapid`, `blitz`, `bullet`, `daily` |

Encoding rules:

- `{region}` and `{scope}` are sent lowercase. The API accepts any case.
- Each name part is percent-encoded with `encodeURIComponent`, plus `!'()*`. Spaces become `%20` and a `/` becomes `%2F`. The `(` and `)` matter, because the URL sits inside the bot's `$(urlfetch …)` or `$(customapi …)`, and a bare `)` would end it early.
- `{player}` is case-insensitive. Riot IDs can contain spaces and non-Latin letters. Chess.com usernames never contain spaces, and the front end drops a leading `@` before sending.

## Variable values

Both endpoints use the same values. Endpoint 1 returns one of them as the whole body and endpoint 2 returns them all as JSON, so the builder can show what the bot will post. Every value is a **display string**, already formatted.

### League of Legends

In the queue picked: Solo/Duo (`RANKED_SOLO_5x5`) or Flex (`RANKED_FLEX_SR`).

| Variable | URL | Example | Notes |
| --- | --- | --- | --- |
| `rank` | `/lol/{region}/{gameName}/{tagLine}/{queue}` | `Platinum II 63 LP` | Tier, division and LP, in one value. Master and above have no division: `Grandmaster 412 LP`. Unranked: `Unranked`. |

There is no `{lp}` (it's part of `{rank}`) and no `{peak}`: Riot's API has no official peak rank.

### Chess.com

For the time control in `{scope}`.

| Variable | URL | Example | Notes |
| --- | --- | --- | --- |
| `rating` | `/chesscom/{player}/{scope}` | `1482` | Current rating, a plain number with no thousands separator. No games in this time control: `Unrated`. |
| `peak` | `/chesscom/{player}/{scope}?peak=true` | `1560` | Best rating in this time control. No games: `Unrated`. |

A Chess.com number is a **rating**, never a "rank", in every response.

## 1. Value: `GET /lol/{region}/{gameName}/{tagLine}/{queue}` or `GET /chesscom/{username}/{scope}[?peak=true]`

This is the URL the chatbot fetches. The bot puts the response body into the message where the fetch sits, so the body is only the value: no sentence around it.

| Query | League of Legends | Chess.com |
| --- | --- | --- |
| none | `{rank}` | `{rating}` |
| `?peak=true` | (400) | `{peak}` |

### 200 OK

```
Content-Type: text/plain; charset=utf-8
Cache-Control: public, max-age=60
```

The body is the value, one line, with no trailing newline.

### Errors

The body lands in the middle of the streamer's sentence ("nightowl is ___ in Blitz"), so it has to read as a value too: a word or two, never a full sentence, JSON or a stack trace.

Answer **`200`** even on failure, with the body below. StreamElements doesn't post the body of a status of 400 or above: it posts "The remote server returned status code 404" instead. Fossabot ignores the status. Log the real outcome on the server.

| Outcome | Body |
| --- | --- |
| Unknown `{game}`, a `{scope}` or `?peak=true` the game doesn't have, or a malformed `{player}` | `setup error` |
| The player doesn't exist (or, for League of Legends, isn't on that region) | `player not found` |
| Too many requests, ours or the upstream's | `busy, try later` |
| Riot or Chess.com is down or timing out | `unavailable` |

### Caching

Each `!rank` can make two requests for the same player (`{rating}` and `{peak}`), within milliseconds. Fetch the player's stats from Riot or Chess.com once and answer both from that, so a message with two values costs one upstream call.

### Examples

League of Legends:

```http
GET /v1/lol/na/nightowl/NA1/solo HTTP/1.1
Host: api.rankcmd.com
```

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
Cache-Control: public, max-age=60

Platinum II 63 LP
```

Chess.com rating, then peak:

```http
GET /v1/chesscom/nightowl/blitz HTTP/1.1
Host: api.rankcmd.com
```

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
Cache-Control: public, max-age=60

1482
```

```http
GET /v1/chesscom/nightowl/blitz?peak=true HTTP/1.1
Host: api.rankcmd.com
```

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
Cache-Control: public, max-age=60

1560
```

Not found:

```http
GET /v1/lol/na/nightowl/NA2/solo HTTP/1.1
```

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8

player not found
```

## 2. Riot ID check: `GET /riot/{gameName}/{tagLine}/exists`

Called from the browser by "Check player" for League of Legends, at the same time as the rank (section 4), only to get Riot's spelling of the Riot ID. The builder splits the Riot ID at the `#`: `Hide on bush#KR1` is sent as `/riot/Hide%20on%20bush/KR1/exists`, each part encoded with the rules above. There is no region: a Riot ID is global. The rank decides what the builder shows; if this check fails or says the account doesn't exist, the builder shows the Riot ID as typed.

```json
{ "gameName": "NightOwl", "tagLine": "NA1", "exists": true }
```

| Status | Body | The builder |
| --- | --- | --- |
| `200` | `exists: true`, with Riot's spelling of `gameName` and `tagLine` | Uses `gameName#tagLine` for `{player}` |
| `200` | `exists: false` (the path's own spelling echoed) | Keeps the Riot ID as typed |
| anything else | | Keeps the Riot ID as typed |

The CORS rules below apply.

### Lookup: `GET /lookup/{game}/{player}/{scope}` (not used)

The builder no longer calls this. It's kept as the shape for a check that returns the player's numbers too.

### CORS

This endpoint is called from the site, so every response, **including errors**, needs:

```
Access-Control-Allow-Origin: <the site's origin>
Access-Control-Expose-Headers: Retry-After
```

Without `Access-Control-Allow-Origin` on a 404 or 429, the browser hides the status, and the builder can only say the lookup couldn't be reached. Without `Expose-Headers`, it can't read `Retry-After`. It's a plain `GET` with no custom headers, so there is no preflight.

### 200 OK

```
Content-Type: application/json; charset=utf-8
Cache-Control: public, max-age=60
```

| Field | Type | Notes |
| --- | --- | --- |
| `game` | `"lol"` \| `"chesscom"` | Echoes `{game}`. |
| `scope` | string | Echoes `{scope}`, lowercase. |
| `player` | string | The **canonical** name, as Riot or Chess.com writes it: `NightOwl#NA1`, not `nightowl#na1`. The builder shows this in the chat preview. |
| `variables` | object | The game's variables, as display strings. See [Variable values](#variable-values). Every key is always present. |

`variables` has exactly these keys:

- League of Legends: `rank`
- Chess.com: `rating`, `peak`

`player`, `region`/`mode` and `game` aren't in `variables`: the builder already knows them.

### Errors

```
Content-Type: application/json; charset=utf-8
```

```json
{ "error": { "code": "player_not_found", "message": "No player called nightowl#NA2 in NA." } }
```

The builder branches on the status code and writes its own copy. `code` and `message` are for logs and other clients.

| Status | `code` | When |
| --- | --- | --- |
| `400` | `bad_request` | Unknown `{game}`, a `{scope}` the game doesn't have, or a malformed `{player}` |
| `404` | `player_not_found` | The player doesn't exist (or, for League of Legends, isn't on that region) |
| `429` | `rate_limited` | Too many requests. **Must** send `Retry-After` in seconds. |
| `503` | `upstream_unavailable` | Riot or Chess.com is down or timing out. Send `Retry-After` when it's known. |

The builder treats any other status, or a 200 body that doesn't match the shape above, as "couldn't reach the lookup".

### Examples

League of Legends:

```http
GET /v1/lookup/lol/nightowl%23na1/na HTTP/1.1
Host: api.rankcmd.com
Origin: https://rankcommand.example
```

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Access-Control-Allow-Origin: https://rankcommand.example
Access-Control-Expose-Headers: Retry-After
Cache-Control: public, max-age=60
```

```json
{
  "game": "lol",
  "scope": "na",
  "player": "NightOwl#NA1",
  "variables": {
    "rank": "Platinum II 63 LP"
  }
}
```

Chess.com:

```http
GET /v1/lookup/chesscom/nightowl/rapid HTTP/1.1
Host: api.rankcmd.com
Origin: https://rankcommand.example
```

```json
{
  "game": "chesscom",
  "scope": "rapid",
  "player": "NightOwl",
  "variables": {
    "rating": "1482",
    "peak": "1560"
  }
}
```

Not found:

```http
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8
Access-Control-Allow-Origin: https://rankcommand.example
Access-Control-Expose-Headers: Retry-After
```

```json
{ "error": { "code": "player_not_found", "message": "No Chess.com member called nightowl2." } }
```

Rate limited:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json; charset=utf-8
Access-Control-Allow-Origin: https://rankcommand.example
Access-Control-Expose-Headers: Retry-After
Retry-After: 30
```

```json
{ "error": { "code": "rate_limited", "message": "Too many lookups. Try again in 30 seconds." } }
```

Upstream down:

```http
HTTP/1.1 503 Service Unavailable
Content-Type: application/json; charset=utf-8
Access-Control-Allow-Origin: https://rankcommand.example
Access-Control-Expose-Headers: Retry-After
Retry-After: 60
```

```json
{ "error": { "code": "upstream_unavailable", "message": "Couldn't reach Riot." } }
```

## 3. Chess.com rating: `GET /chesscom/{username}/{scope}`

Called from the browser by "Check player" for Chess.com, twice at once: without a query for the current rating and with `?peak=true` for the best. `{scope}` is the time control, lowercase. The CORS rules of the lookup apply. The builder gives each request 10 seconds, then says it couldn't reach the lookup; the API waits up to 100 seconds for Chess.com.

```json
{ "username": "nightowl", "rankType": "Blitz", "peak": true, "rating": 1560, "date": "2026-03-02T18:04:11+00:00", "game": "https://www.chess.com/game/live/123456789" }
```

`username` echoes the path; the builder shows it. `rating` is a number; the builder shows it as is (`1560`). The live API answers with the bare number (`1560`) instead of this object; the builder reads both. `game` is only on a peak, and only when Chess.com knows the game; the builder links it ("View peak game") if it's an `https` Chess.com URL. `date` is read but not shown.

Errors are `application/problem+json`. Both kinds of `404` share a status, so the builder tells them apart by `title`:

| Status | `title` | When |
| --- | --- | --- |
| `400` | | Blank username, or a time control the API doesn't have |
| `404` | `No rating.` | The member exists but has no rating of that kind in that time control. Common: many members never play Daily. |
| `404` | `Player not found.` | No such member |
| `502` | | Chess.com answered something other than 200 or 404 (a 429 or 5xx), or couldn't be reached |
| `504` | | Chess.com timed out |

The builder shows the member as found if either request is rated or says `No rating.`; with no rating in either, it shows "Not rated" as an empty state, not an error. Any other `404` is "not found". It treats `502`, `503` and `504` as "couldn't reach Chess.com", and any other error, or a `200` without `username` and a whole-number `rating`, as "couldn't reach the lookup".

The builder doesn't use the win/loss/draw record, FIDE, tactics or Puzzle Rush: the API doesn't return them.

## 4. League of Legends rank: `GET /lol/{region}/{gameName}/{tagLine}/{queue}`

Called from the browser by "Check player" for League of Legends, with the queue picked (`solo` or `flex`), alongside the Riot ID check (section 2). The CORS rules of the lookup apply, and the builder gives it 10 seconds, as for Chess.com.

With `Accept: application/json` the rank comes back as a JSON string:

```json
"Gold II 45 LP"
```

The builder shows it as is and puts it in the chat preview. Master and above have no division: `"Master 230 LP"`.

Errors are `application/problem+json`. Both kinds of `404` share a status, so the builder tells them apart by `title`:

| Status | `title` | When | The builder shows |
| --- | --- | --- | --- |
| `400` | | Blank game name or tag line, or a region or queue the API doesn't have | "Couldn't reach the lookup" (the form blocks this first) |
| `404` | `Unranked.` | The account exists but has no rank in that queue on that region this season. Common: the region is wrong. | "Unranked", an empty state that asks for the region they play on |
| `404` | `Player not found.` | No Riot account has that Riot ID | "Not found" |
| `502` | `Riot request failed.` | Riot answered something unexpected (401, 429, 5xx) or couldn't be reached | "Couldn't reach Riot" |
| `504` | `Riot request timed out.` | Riot timed out | "Couldn't reach Riot" |

Any other `404` is "not found". A `429` shows "Lookup busy". Any other status, or a `200` that isn't a non-empty string, is "couldn't reach the lookup".

## Open questions for the backend

- **More than one fetch per command.** A Chess.com message with `{rating}` and `{peak}` puts two fetches in one command. None of the Nightbot, StreamElements or Fossabot docs say whether that works. Test a two-fetch command on each bot before launch.
- **Errors as `200`.** The table above answers `200` so StreamElements posts the body. Check what Nightbot does with a 4xx or 5xx, and agree on the error words, since they show up mid-sentence in chat.
- **Cache times.** `max-age=60` is a starting point. Riot's rate limits may need longer, and Chess.com's own data can lag behind the site anyway.
- **One path, two answers.** The bot and the builder's check fetch the same URLs (`/chesscom/{player}/{scope}[?peak=true]` and `/lol/{region}/{gameName}/{tagLine}/{queue}`). The bot needs the bare value (`1482`, `Gold II 45 LP`) with errors as a `200` word. The API answers successes correctly for bots (ASP.NET sends a string as `text/plain` unless JSON is asked for), but errors with `404`/`502` problems, which bots post as-is or replace with a status message. Either the API picks by `Accept` (the builder sends `application/json`, bots don't), or the builder's check moves to separate lookup URLs and the value paths answer errors as plain-text words.
- **"Not rated" and "Unranked" by title.** The builder tells `No rating.` and `Unranked.` from `Player not found.` by the problem `title`, because all are `404`. A distinct `type`, or a `200` with a `null` value, would be sturdier.
- **Two Riot account lookups per check.** "Check player" for League of Legends calls the rank and the Riot ID check at once, and both look the account up on Riot. If Riot's rate limit gets tight, the rank response could carry Riot's spelling of the Riot ID and the builder could drop the second call.
