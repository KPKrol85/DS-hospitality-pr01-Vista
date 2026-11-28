#!/usr/bin/env node

// Synchronizes the canonical header and footer partials into the marked regions of every root HTML page.
// `--check` renders the same output and reports stale regions without writing any file.
//
// Page-specific output is derived from the page file name only:
// - list-item links (`<li><a href="page.html">`) to the current page receive aria-current="page";
// - same-page links with a fragment (`href="page.html#id"`) become fragment-only links;
// - pages served at arbitrary URLs (ROOT_RELATIVE_PAGES) resolve local href/src references from the domain root.

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Synchronized components, in their required page order.
const COMPONENTS = [
  { name: "header", element: "header", className: "site-header" },
  { name: "footer", element: "footer", className: "site-footer" },
];

// The error document is served at arbitrary URLs; build-dist.mjs applies the same root-relative contract to its assets.
const ROOT_RELATIVE_PAGES = new Set(["404.html"]);

// Any comment that starts like a synchronization marker must match a canonical marker exactly.
const MARKER_CANDIDATE = /<!--\s*partial:[\s\S]*?-->/g;

const partialPath = (name) => `partials/${name}.html`;
const startMarker = (name) => `<!-- partial:${name}:start (edit ${partialPath(name)}, then run npm run sync:partials) -->`;
const endMarker = (name) => `<!-- partial:${name}:end -->`;
const CANONICAL_MARKERS = new Set(COMPONENTS.flatMap(({ name }) => [startMarker(name), endMarker(name)]));

function lineAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function countMatches(text, pattern) {
  return [...text.matchAll(pattern)].length;
}

function findAll(text, literal) {
  const indexes = [];
  for (let index = text.indexOf(literal); index !== -1; index = text.indexOf(literal, index + literal.length)) {
    indexes.push(index);
  }
  return indexes;
}

function rootElementPattern({ element, className }) {
  return new RegExp(`<${element}\\b[^>]*\\bclass="[^"]*\\b${className}\\b[^"]*"`, "g");
}

// True when the text is exactly one element of the component type, without nested elements of the same name.
function isSingleElement(text, { element }) {
  const trimmed = text.trim();
  return (
    new RegExp(`^<${element}\\b`).test(trimmed) &&
    trimmed.endsWith(`</${element}>`) &&
    countMatches(trimmed, new RegExp(`<${element}\\b`, "g")) === 1 &&
    countMatches(trimmed, new RegExp(`</${element}\\s*>`, "g")) === 1
  );
}

async function listHtmlPages() {
  // Same discovery convention as build-dist.mjs: regular root *.html files.
  const entries = await readdir(ROOT_DIR, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => entry.name)
    .sort();
}

async function loadPartial(component, errors) {
  const file = partialPath(component.name);
  let text;
  try {
    text = await readFile(path.join(ROOT_DIR, ...file.split("/")), "utf8");
  } catch (error) {
    errors.push(`${file}: cannot read the canonical partial (${error.code ?? error.message}).`);
    return null;
  }

  text = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").replace(/\s+$/, "");

  const problems = [];
  if (!new RegExp(`^<${component.element}\\b`).test(text) || !isSingleElement(text, component)) {
    problems.push(`must contain exactly one <${component.element}> element, starting on the first line without indentation`);
  } else if (countMatches(text, rootElementPattern(component)) !== 1) {
    problems.push(`the <${component.element}> element must have the "${component.className}" class`);
  }
  if (/<!--\s*partial:/.test(text)) {
    problems.push("must not contain synchronization markers");
  }
  if (/\baria-current\b/.test(text)) {
    problems.push("must not contain aria-current; current-page state is derived for each page");
  }
  if (/\s(?:href|src)\s*=\s*(?!")/.test(text)) {
    problems.push("href and src attributes must use double quotes");
  }
  if (/\s(?:srcset|imagesrcset)\s*=/.test(text)) {
    problems.push("srcset attributes are not supported by root-relative rendering");
  }

  for (const problem of problems) {
    errors.push(`${file}: ${problem}.`);
  }
  return problems.length ? null : text;
}

function hrefOf(attributes) {
  return /\shref="([^"]*)"/.exec(attributes)?.[1];
}

// Relative local references only: no root-relative, protocol-relative, fragment-only, query-only, or scheme URLs.
function isRelativeLocalUrl(url) {
  return url !== "" && !/^(?:[/#?]|[a-z][a-z\d+.-]*:)/i.test(url);
}

function renderComponent(partialText, page, indent, eol) {
  let html = partialText.replace(/<li><a\b([^>]*)>/g, (tag, attributes) =>
    hrefOf(attributes) === page ? `<li><a${attributes} aria-current="page">` : tag
  );

  html = html.split(` href="${page}#`).join(' href="#');

  if (ROOT_RELATIVE_PAGES.has(page)) {
    html = html.replace(/(\s(?:href|src)=")([^"]*)"/g, (attribute, prefix, url) =>
      isRelativeLocalUrl(url) ? `${prefix}/${url}"` : attribute
    );
  }

  return html
    .split("\n")
    .map((line) => (line.trim() ? indent + line : ""))
    .join(eol) + eol;
}

function markerLine(source, index, marker) {
  const lineStart = source.lastIndexOf("\n", index - 1) + 1;
  const newline = source.indexOf("\n", index);
  const lineEnd = newline === -1 ? source.length : newline;
  const indent = source.slice(lineStart, index);
  const trailing = source.slice(index + marker.length, lineEnd);
  return {
    lineStart,
    lineEnd,
    newline,
    indent,
    line: lineAt(source, index),
    ownLine: /^[ \t]*$/.test(indent) && /^\r?$/.test(trailing),
    eol: trailing === "\r" ? "\r\n" : "\n",
  };
}

function locateRegion(source, component, report) {
  const { name, element } = component;
  const markers = { start: startMarker(name), end: endMarker(name) };
  const found = { start: findAll(source, markers.start), end: findAll(source, markers.end) };

  let complete = true;
  for (const kind of ["start", "end"]) {
    if (found[kind].length === 0) {
      const placement = kind === "start" ? "directly before" : "directly after";
      report(`missing ${name} ${kind} marker; add "${markers[kind]}" on its own line ${placement} the <${element}> element.`);
      complete = false;
    } else if (found[kind].length > 1) {
      report(`duplicate ${name} ${kind} marker at lines ${found[kind].map((index) => lineAt(source, index)).join(", ")}.`);
      complete = false;
    }
  }
  if (!complete) return null;

  const start = markerLine(source, found.start[0], markers.start);
  const end = markerLine(source, found.end[0], markers.end);

  if (!start.ownLine || !end.ownLine) {
    report(`${name} markers (lines ${start.line} and ${end.line}) must each be on their own line.`);
    return null;
  }
  if (start.newline === -1 || end.lineStart <= start.lineEnd) {
    report(`${name} end marker (line ${end.line}) must be on a line after its start marker (line ${start.line}).`);
    return null;
  }
  if (start.indent !== end.indent) {
    report(`${name} start and end markers (lines ${start.line} and ${end.line}) must use the same indentation.`);
    return null;
  }

  const contentStart = start.newline + 1;
  const content = source.slice(contentStart, end.lineStart);
  // An empty region between valid markers is filled by synchronization; any other content must be one complete element.
  if (content.trim() && !isSingleElement(content, component)) {
    report(`${name} region (lines ${start.line}-${end.line}) must contain exactly one <${element}> element; check the marker placement.`);
    return null;
  }

  return {
    component,
    markerStart: start.lineStart,
    markerEnd: end.lineEnd,
    contentStart,
    contentEnd: end.lineStart,
    content,
    indent: start.indent,
    eol: start.eol,
    firstLine: start.line + 1,
  };
}

function firstDifferentLine(actual, expected) {
  const actualLines = actual.split("\n");
  const expectedLines = expected.split("\n");
  const index = expectedLines.findIndex((line, lineIndex) => line !== actualLines[lineIndex]);
  return index === -1 ? Math.min(actualLines.length, expectedLines.length) - 1 : index;
}

function processPage(page, source, partials) {
  const errors = [];
  const report = (message) => errors.push(`${page}: ${message}`);

  for (const match of source.matchAll(MARKER_CANDIDATE)) {
    if (!CANONICAL_MARKERS.has(match[0])) {
      report(`malformed synchronization marker at line ${lineAt(source, match.index)}: ${match[0]}`);
    }
  }

  const regions = COMPONENTS.map((component) => locateRegion(source, component, report));
  if (errors.length) return { errors };

  for (let index = 1; index < regions.length; index += 1) {
    if (regions[index].markerStart <= regions[index - 1].markerEnd) {
      report(`${regions[index].component.name} region must follow the ${regions[index - 1].component.name} region without overlapping.`);
    }
  }
  if (errors.length) return { errors };

  let outside = source;
  for (const region of [...regions].reverse()) {
    outside = outside.slice(0, region.contentStart) + outside.slice(region.contentEnd);
  }
  for (const component of COMPONENTS) {
    if (countMatches(outside, rootElementPattern(component)) > 0) {
      report(`<${component.element} class="${component.className}"> markup found outside the synchronized ${component.name} region.`);
    }
  }
  if (errors.length) return { errors };

  const stale = [];
  let output = "";
  let cursor = 0;
  for (const region of regions) {
    const expected = renderComponent(partials.get(region.component.name), page, region.indent, region.eol);
    if (region.content !== expected) {
      stale.push(`${region.component.name} region differs from ${partialPath(region.component.name)} at line ${region.firstLine + firstDifferentLine(region.content, expected)}`);
    }
    output += source.slice(cursor, region.contentStart) + expected;
    cursor = region.contentEnd;
  }
  output += source.slice(cursor);

  return { errors, stale, output };
}

function fail(title, issues, note) {
  console.error(`${title} with ${issues.length} issue(s):`);
  for (const issue of issues) {
    console.error(`- ${issue}`);
  }
  if (note) console.error(note);
  process.exitCode = 1;
}

async function main() {
  const args = process.argv.slice(2);
  const unknownArgs = args.filter((arg) => arg !== "--check");
  if (unknownArgs.length) {
    fail("Invalid arguments", unknownArgs.map((arg) => `unsupported option: ${arg}`), "Usage: node scripts/sync-partials.mjs [--check]");
    return;
  }
  const checkOnly = args.includes("--check");
  const failureTitle = checkOnly ? "Partials check failed" : "Partials synchronization failed";
  const failureNote = checkOnly ? undefined : "No files were written.";

  const errors = [];
  const partials = new Map();
  for (const component of COMPONENTS) {
    const text = await loadPartial(component, errors);
    if (text !== null) partials.set(component.name, text);
  }

  const pages = await listHtmlPages();
  if (pages.length === 0) {
    errors.push("No root HTML pages were found.");
  }
  if (errors.length) {
    fail(failureTitle, errors, failureNote);
    return;
  }

  // Every page is validated and rendered in memory before any write.
  const results = [];
  for (const page of pages) {
    const source = await readFile(path.join(ROOT_DIR, page), "utf8");
    const result = processPage(page, source, partials);
    errors.push(...result.errors);
    results.push({ page, source, ...result });
  }
  if (errors.length) {
    fail(failureTitle, errors, failureNote);
    return;
  }

  if (checkOnly) {
    const stale = results.flatMap(({ page, stale: regions }) => regions.map((region) => `${page}: ${region}.`));
    if (stale.length) {
      fail(failureTitle, stale, "Run npm run sync:partials to update the synchronized regions.");
      return;
    }
    console.log(`Partials check passed: header and footer are synchronized in ${pages.length} HTML page(s).`);
    return;
  }

  const changed = results.filter(({ source, output }) => output !== source);
  for (const { page, output } of changed) {
    await writeFile(path.join(ROOT_DIR, page), output, "utf8");
  }

  if (changed.length) {
    console.log(`Synchronized partials in ${changed.length} of ${pages.length} HTML page(s): ${changed.map(({ page }) => page).join(", ")}.`);
  } else {
    console.log(`Partials already synchronized in ${pages.length} HTML page(s); no files were written.`);
  }
}

main().catch((error) => {
  console.error(`Partials synchronization failed: ${error.message}`);
  process.exitCode = 1;
});
