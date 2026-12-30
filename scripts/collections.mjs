// Makes the Bruno, Hoppscotch and .http collections from openapi.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const spec = JSON.parse(readFileSync("openapi.json", "utf8"));
const requests = [];
for (const [path, methods] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    requests.push({
      name: op.summary,
      path,
      method: method.toUpperCase(),
      body: op.requestBody?.content["application/json"].example,
      docs: op.description,
    });
  }
}
const slug = (name) => name.toLowerCase().replaceAll(" ", "-");

// Bruno
mkdirSync("collections/bruno/environments", { recursive: true });
writeFileSync(
  "collections/bruno/bruno.json",
  `${JSON.stringify({ version: "1", name: "Automatio API", type: "collection", ignore: ["node_modules", ".git"] }, null, 2)}\n`
);
writeFileSync(
  "collections/bruno/collection.bru",
  `auth {\n  mode: bearer\n}\n\nauth:bearer {\n  token: {{apiKey}}\n}\n\ndocs {\n  Make a key at https://automatio.ai/integrations?tab=api-keys and set it as the secret apiKey of the Automatio environment.\n}\n`
);
writeFileSync(
  "collections/bruno/environments/Automatio.bru",
  "vars {\n  baseUrl: https://automatio.ai\n  jobId: \n}\nvars:secret [\n  apiKey\n]\n"
);
requests.forEach((r, i) => {
  const verb = r.method.toLowerCase();
  const lines = [
    `meta {\n  name: ${r.name}\n  type: http\n  seq: ${i + 1}\n}`,
    `${verb} {\n  url: {{baseUrl}}${r.path.replace("{jobId}", "{{jobId}}")}\n  body: ${r.body ? "json" : "none"}\n  auth: inherit\n}`,
  ];
  if (r.body) {
    // A new task needs a value of its own, so the collection makes one per send.
    const body = r.body.idempotencyKey ? { ...r.body, idempotencyKey: "{{$guid}}" } : r.body;
    lines.push(`body:json {\n${JSON.stringify(body, null, 2).replace(/^/gm, "  ")}\n}`);
  }
  if (r.name === "Run a task") lines.push(`script:post-response {\n  bru.setVar("jobId", res.body.jobId);\n}`);
  lines.push(`docs {\n${r.docs.replace(/^/gm, "  ")}\n}`);
  writeFileSync(`collections/bruno/${slug(r.name)}.bru`, `${lines.join("\n\n")}\n`);
});

// .http (httpYac, VS Code REST Client, JetBrains)
const http = [
  "# Automatio API. Set AUTOMATIO_API_KEY in your environment or in a .env file beside this one.",
  "# Make a key at https://automatio.ai/integrations?tab=api-keys",
  "@baseUrl = https://automatio.ai",
  "",
];
for (const r of requests) {
  http.push(`### ${r.name}`);
  if (r.name === "Run a task") http.push("# @name task");
  if (r.name === "Get a task") http.push("# @ref task");
  http.push(
    `${r.method} {{baseUrl}}${r.path.replace("{jobId}", "{{task.jobId}}")}`,
    "Authorization: Bearer {{$processEnv AUTOMATIO_API_KEY}}"
  );
  if (r.body) {
    const body = r.body.idempotencyKey ? { ...r.body, idempotencyKey: "{{$guid}}" } : r.body;
    http.push("Content-Type: application/json", "", JSON.stringify(body, null, 2));
  }
  http.push("");
}
writeFileSync("collections/automatio.http", http.join("\n"));

// Hoppscotch
const hopp = {
  v: 6,
  name: "Automatio API",
  folders: [],
  requests: requests.map((r) => ({
    v: "11",
    name: r.name,
    method: r.method,
    endpoint: `<<baseUrl>>${r.path.replace("{jobId}", "<<jobId>>")}`,
    params: [],
    headers: [],
    preRequestScript: "",
    testScript: "",
    auth: { authType: "inherit", authActive: true },
    body: r.body
      ? {
          contentType: "application/json",
          body: JSON.stringify(
            r.body.idempotencyKey ? { ...r.body, idempotencyKey: "<<$guid>>" } : r.body,
            null,
            2
          ),
        }
      : { contentType: null, body: null },
    requestVariables: [],
    responses: {},
  })),
  auth: { authType: "bearer", authActive: true, token: "<<apiKey>>" },
  headers: [],
};
writeFileSync("collections/hoppscotch.json", `${JSON.stringify(hopp, null, 2)}\n`);
writeFileSync(
  "collections/hoppscotch-environment.json",
  `${JSON.stringify(
    {
      v: 1,
      name: "Automatio",
      variables: [
        { key: "baseUrl", value: "https://automatio.ai", secret: false },
        { key: "apiKey", value: "", secret: false },
        { key: "jobId", value: "", secret: false },
      ],
    },
    null,
    2
  )}\n`
);
console.log(`${requests.length} requests in three collections`);
