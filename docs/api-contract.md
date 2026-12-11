# Rank Command API contract

The front end builds against this contract; the backend implements it. There are two endpoints:

| | Endpoint | Called by | Returns |
| --- | --- | --- | --- |
| 1 | `GET {VITE_API_BASE}/{game}/{scope}/{player}?msg={template}` | The chatbot, every time someone types `!rank` | The filled message, `text/plain` |
| 2 | `GET {VITE_API_BASE}/lookup/{game}/{scope}/{player}` | The builder's "Check player" button | The player's numbers, `application/json` |

`VITE_API_BASE` has no trailing slash, e.g. `https://api.rankcommand.example/v1` (a placeholder until the real host exists).

There are no accounts and nothing is stored. Everything the API needs is in the URL.

## Path parameters

Both endpoints take the same three path segments. The front end builds them in `src/lib/command.ts` (`playerPath`).

| Segment | League of Legends | Chess.com |
| --- | --- | --- |
| `{game}` | `lol` | `chesscom` |
| `{scope}` | Region: `na`, `euw`, `eune`, `kr`, `br`, `oce` | Time control: `rapid`, `blitz`, `bullet`, `daily` |
| `{player}` | Riot ID, `name#tag` | Chess.com username |

Encoding rules:

- `{scope}` is sent lowercase. The API should accept any case.
- `{player}` is percent-encoded with `encodeURIComponent`, plus `!'()*`. The `#` in a Riot ID becomes `%23` and spaces become `%20`: `Hide on bush#KR1` is sent as `Hide%20on%20bush%23KR1`.
- `{player}` is case-insensitive. Riot IDs can contain spaces and non-Latin letters. Chess.com usernames never contain spaces, and the front end drops a leading `@` before sending.
- `msg` (endpoint 1 only) is encoded the same way. The `(` and `)` matter, because the URL sits inside the bot's `$(urlfetch …)` or `$(customapi …)`, and a bare `)` would end it early.

## Variable values

Both endpoints use the same values. Endpoint 1 puts them into the message and endpoint 2 returns them as JSON, so the builder can show exactly what the bot will post. Every value is a **display string**, already formatted.

### League of Legends

Solo/Duo queue (`RANKED_SOLO_5x5`).

| Variable | Example | Notes |
| --- | --- | --- |
| `rank` | `Platinum II` | Tier and division. Master and above have no division: `Grandmaster`. Unranked: `Unranked`. |
| `lp` | `63 LP` | Includes the unit. Unranked: `0 LP`. |
| `wins` | `48` | This season. |
| `losses` | `41` | This season. |
| `winrate` | `54%` | `wins / (wins + losses)`, rounded to a whole percent. No games: `0%`. |

Endpoint 1 also fills `{player}` (the canonical Riot ID), `{region}` (`NA`, `EUW`, … in uppercase) and `{game}` (`League of Legends`). There is no `{peak}`: Riot's API has no official peak rank.

### Chess.com

For the time control in `{scope}`.

| Variable | Example | Notes |
| --- | --- | --- |
| `rating` | `1,482` | Current rating, with a thousands separator. No games in this time control: `Unrated`. |
| `peak` | `1,560` | Best rating in this time control. No games: `Unrated`. |
| `wins` | `210` | |
| `losses` | `180` | |
| `draws` | `12` | |
| `winrate` | `52%` | `wins / (wins + losses + draws)`, rounded to a whole percent. No games: `0%`. |

Endpoint 1 also fills `{player}` (the canonical username), `{mode}` (`Rapid`, `Blitz`, `Bullet` or `Daily`) and `{game}` (`Chess.com`).

A Chess.com number is a **rating**, never a "rank", in every response and message.

## 1. Message: `GET /{game}/{scope}/{player}?msg={template}`

This is the URL the chatbot fetches. The response body is posted to chat as is.

### Query

| Param | Required | Notes |
| --- | --- | --- |
| `msg` | Yes | The message template, e.g. `{player} is {rank} ({lp})`. Up to 500 characters. |

### Filling the template

- Every `{variable}` the game has is replaced with its value.
- A `{variable}` the game doesn't have (e.g. `{lp}` on Chess.com, or a typo) is left as written. The builder already warns about these.
- Everything else, including emoji and punctuation, is returned unchanged.
- The API doesn't trim the result to a bot's limit (Nightbot 400 characters, StreamElements 400 bytes, Fossabot 500 characters). The builder warns when a message runs over.

### 200 OK

```
Content-Type: text/plain; charset=utf-8
Cache-Control: public, max-age=60
```

The body is the filled message, one line, with no trailing newline.

### Errors

The body is always plain text: one short sentence a viewer can read, because some bots post the body whatever the status. No JSON, no stack traces.

| Status | When | Body |
| --- | --- | --- |
| `400` | Unknown `{game}`, a `{scope}` the game doesn't have, a malformed `{player}`, or `msg` missing or empty | `This !rank command is set up wrong. Rebuild it at rankcommand.example.` |
| `404` | The player doesn't exist (or, for League of Legends, isn't on that region) | `No player called nightowl#NA2 in NA.` / `No Chess.com member called nightowl2.` |
| `429` | Too many requests, either ours or the upstream's. Send `Retry-After` in seconds. | `Too many lookups right now. Try again in a minute.` |
| `503` | Riot or Chess.com is down or timing out. Send `Retry-After` when it's known. | `Couldn't reach Riot. Try again in a minute.` / `Couldn't reach Chess.com. Try again in a minute.` |

### Examples

League of Legends:

```http
GET /v1/lol/na/nightowl%23NA1?msg=%7Bplayer%7D%20is%20%7Brank%7D%20%28%7Blp%7D%29 HTTP/1.1
Host: api.rankcommand.example
```

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
Cache-Control: public, max-age=60

NightOwl#NA1 is Platinum II (63 LP)
```

Chess.com:

```http
GET /v1/chesscom/blitz/nightowl?msg=%7Bplayer%7D%20is%20%7Brating%7D%20in%20%7Bmode%7D.%20Peak%20%7Bpeak%7D. HTTP/1.1
Host: api.rankcommand.example
```

```http
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
Cache-Control: public, max-age=60

NightOwl is 1,482 in Blitz. Peak 1,560.
```

Not found:

```http
GET /v1/lol/na/nightowl%23NA2?msg=%7Brank%7D HTTP/1.1
```

```http
HTTP/1.1 404 Not Found
Content-Type: text/plain; charset=utf-8

No player called nightowl#NA2 in NA.
```

Rate limited:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: text/plain; charset=utf-8
Retry-After: 30

Too many lookups right now. Try again in a minute.
```

Upstream down:

```http
HTTP/1.1 503 Service Unavailable
Content-Type: text/plain; charset=utf-8
Retry-After: 60

Couldn't reach Chess.com. Try again in a minute.
```

## 2. Lookup: `GET /lookup/{game}/{scope}/{player}`

Called from the browser by "Check player". It returns the player's numbers and their canonical name, so the builder can confirm the account exists and show it as the bot will.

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

- League of Legends: `rank`, `lp`, `wins`, `losses`, `winrate`
- Chess.com: `rating`, `peak`, `wins`, `losses`, `draws`, `winrate`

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
GET /v1/lookup/lol/na/nightowl%23na1 HTTP/1.1
Host: api.rankcommand.example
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
    "rank": "Platinum II",
    "lp": "63 LP",
    "wins": "48",
    "losses": "41",
    "winrate": "54%"
  }
}
```

Chess.com:

```http
GET /v1/lookup/chesscom/rapid/nightowl HTTP/1.1
Host: api.rankcommand.example
Origin: https://rankcommand.example
```

```json
{
  "game": "chesscom",
  "scope": "rapid",
  "player": "NightOwl",
  "variables": {
    "rating": "1,482",
    "peak": "1,560",
    "wins": "210",
    "losses": "180",
    "draws": "12",
    "winrate": "52%"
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

## Mock

Until the backend exists, set `VITE_USE_MOCK_API=true` (see `.env.example`). The lookup is then answered in the browser by `src/lib/api.mock.ts`, which follows this contract:

- Any player ending in `2` returns `404`.
- Any player ending in `9` returns `429` with `Retry-After: 30`.
- Everyone else gets the game's sample numbers after a short delay. For a Riot ID, the canonical name has the tag in uppercase.

Endpoint 1 isn't mocked: the chatbot fetches it, not the site.

## Open questions for the backend

- **How each bot handles a non-200.** The error table assumes Nightbot, StreamElements and Fossabot post the body of a 4xx or 5xx. If one posts its own error text instead, endpoint 1 may need to answer `200` with the error sentence. Test each bot before launch.
- **Cache times.** `max-age=60` is a starting point. Riot's rate limits may need longer, and Chess.com's own data can lag behind the site anyway.
- **The host in the 400 message.** `rankcommand.example` is a placeholder, like the API base.
