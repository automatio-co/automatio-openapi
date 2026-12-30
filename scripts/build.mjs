// Makes openapi.json (the core of the Automatio API) from the full file the API serves.
// node scripts/build.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "https://automatio.ai/openapi.json";
const PATHS = [
  "/api/v1/me",
  "/api/v1/agent",
  "/api/v1/agent/{jobId}",
  "/api/v1/tools/web_search",
  "/api/v1/tools/web_read_url",
  "/api/v1/tools/web_screenshot",
];
const TEXT = {
  web_search:
    "Search the web. Returns a ranked list of titles, addresses and short previews. Use \"Read a web page\" for the text of a result. Costs 1 credit per call.",
  web_read_url:
    "Read a web page and return its main content as Markdown. Costs 1 credit per call.",
  web_screenshot:
    "Take a picture of a web page: the visible part, or the whole page with `fullPage`. Returns a link to the picture. Costs 2 credits per call.",
};
const EXAMPLES = {
  run_task: {
    goal: "Compare the opening hours of the three largest public libraries in Tallinn. Name your sources.",
    idempotencyKey: "libraries-2027-01-05",
  },
  web_search: { query: "public libraries in Tallinn opening hours", country: "ee" },
  web_read_url: { url: "https://example.com" },
  web_screenshot: { url: "https://example.com", fullPage: true },
};

const full = await (await fetch(SOURCE)).json();
const paths = {};
for (const path of PATHS) {
  if (!full.paths[path]) throw new Error(`${path} is not in ${SOURCE}`);
  paths[path] = structuredClone(full.paths[path]);
  for (const operation of Object.values(paths[path])) {
    if (TEXT[operation.operationId]) operation.description = TEXT[operation.operationId];
    const body = operation.requestBody?.content["application/json"];
    if (body && EXAMPLES[operation.operationId]) body.example = EXAMPLES[operation.operationId];
  }
}

// Keep only the components these paths use.
const components = { securitySchemes: full.components.securitySchemes };
const seen = new Set();
const collect = (node) => {
  for (const [, kind, name] of JSON.stringify(node).matchAll(/"#\/components\/(\w+)\/([\w-]+)"/g)) {
    if (seen.has(`${kind}/${name}`)) continue;
    seen.add(`${kind}/${name}`);
    components[kind] ??= {};
    components[kind][name] = full.components[kind][name];
    collect(full.components[kind][name]);
  }
};
collect(paths);

const spec = {
  openapi: full.openapi,
  info: {
    title: "Automatio API",
    version: full.info.version,
    summary: "Give an AI agent a task, search the web, read pages and take screenshots.",
    description:
      "Automatio is one AI agent for automation, coding and research. This API hands it a task in plain words and returns the finished result. Three quick calls sit beside it: search the web, read a page, take a screenshot.\n\nMake a key at https://automatio.ai/integrations?tab=api-keys and send it as `Authorization: Bearer aut_…`. An account starts free with 1,000 credits and no card. Each answer says what the call cost.",
    termsOfService: full.info.termsOfService,
    contact: { name: "Automatio", url: "https://automatio.ai", email: "support@automatio.ai" },
  },
  externalDocs: { description: "API documentation", url: "https://automatio.ai/api-docs" },
  servers: full.servers,
  security: full.security,
  tags: [
    { name: "Tasks", description: "Give the agent a goal and read its result." },
    { name: "Web", description: "Search, read and picture web pages." },
    { name: "Account", description: "Check a key." },
  ],
  paths,
  components,
};

const text = `${JSON.stringify(spec, null, 2)}\n`;
if (process.argv.includes("--check")) {
  if (readFileSync("openapi.json", "utf8") !== text) {
    console.error("openapi.json differs from the live API: run node scripts/build.mjs");
    process.exit(1);
  }
  console.log("openapi.json matches the live API");
} else {
  writeFileSync("openapi.json", text);
  console.log(`openapi.json: ${PATHS.length} paths, ${text.length} characters`);
}
