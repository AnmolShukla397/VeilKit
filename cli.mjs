#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { sanitize, csv } from "./lib/engine.mjs";
const [file, format = "json", mode = "dev"] = process.argv.slice(2);
if (!file || file === "--help") {
  console.log("Usage: node dist/cli.mjs input.json [json|csv|har]");
  process.exit(file ? 0 : 2);
}
try {
  if (!"json|csv|har".split("|").includes(format))
    throw Error("Unsupported output format.");
  const raw = await readFile(file, "utf8");
  if (new TextEncoder().encode(raw).length > 2000000)
    throw Error("Input file limit exceeded.");
  const parsed = JSON.parse(raw),
    input = parsed.input?.har || parsed.har || parsed,
    report = sanitize(input);
  let output = JSON.stringify(report.har, null, 2) + "\n";
  if (format === "csv") output = csv(report);
  process.stdout.write(output);
} catch (e) {
  console.error("veilkit: " + e.message);
  process.exitCode = 1;
}
