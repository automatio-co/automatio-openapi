# Automatio OpenAPI

The OpenAPI 3.1 description of the [Automatio](https://automatio.ai) API, with ready-made requests for Bruno, Hoppscotch and `.http` files.

Automatio is one AI agent for automation, coding and research. The API hands it a task in plain words and returns the finished result. Three quick calls sit beside it.

| Request | Address | Cost |
|---|---|---|
| Run a task | `POST /api/v1/agent` | what the task uses |
| Get a task | `GET /api/v1/agent/{jobId}` | free |
| Search the web | `POST /api/v1/tools/web_search` | 1 credit |
| Read a web page | `POST /api/v1/tools/web_read_url` | 1 credit |
| Take a screenshot of a web page | `POST /api/v1/tools/web_screenshot` | 2 credits |
| Check the API key | `GET /api/v1/me` | free |

## Start

1. Make a key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys). An account starts free with 1,000 credits and no card. Running tasks needs a key with agent runs switched on.
2. Send a request:

```bash
curl https://automatio.ai/api/v1/tools/web_read_url \
  -H "Authorization: Bearer $AUTOMATIO_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

```json
{ "success": true, "data": { "url": "https://example.com", "title": "Example Domain", "content": "..." } }
```

A task runs for 10 seconds to many minutes. Start it, keep the `jobId`, and ask for it every 3 to 5 seconds until the status is `completed`, `failed`, `cancelled` or `awaiting_input`. Send the same `idempotencyKey` when you repeat a request that failed on the way, and a new one for each new task.

## Files

| File | Open it with |
|---|---|
| `openapi.json` | any OpenAPI tool: Insomnia, Postman, Scalar, Swagger UI, code generators |
| `collections/bruno` | [Bruno](https://www.usebruno.com): Open Collection, choose the Automatio environment, set `apiKey` |
| `collections/automatio.http` | [httpYac](https://httpyac.github.io), with `AUTOMATIO_API_KEY` in the environment |
| `collections/hoppscotch.json` | [Hoppscotch](https://hoppscotch.io): Import, then import `hoppscotch-environment.json` under Environments |

`openapi.json` holds the core of the API. The full file, with every tool, is at [automatio.ai/openapi.json](https://automatio.ai/openapi.json), and the documentation at [automatio.ai/api-docs](https://automatio.ai/api-docs).

## Update

```bash
node scripts/build.mjs         # takes the current description from the live API
node scripts/collections.mjs   # makes the collections from it
```

A weekly check fails when the live API has changed and this file has not.

MIT licence. Questions: support@automatio.ai
