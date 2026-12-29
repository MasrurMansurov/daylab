import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import ts from "typescript"
import { describe, expect, it } from "vitest"

import { en } from "./dictionaries/en"
import { es } from "./dictionaries/es"
import { ru } from "./dictionaries/ru"

/**
 * A "${…}" inside ordinary quotes is not filled in: the visitor sees the raw "${BRAND_NAME}".
 * Two checks: every finished string in the dictionaries, and every quoted string in their
 * source — that one also reaches the strings inside functions, which only run with arguments.
 */
function finishedStrings(value: unknown, path: string, out: { path: string; text: string }[] = []) {
  if (typeof value === "string") out.push({ path, text: value })
  else if (Array.isArray(value)) value.forEach((v, i) => finishedStrings(v, `${path}[${i}]`, out))
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) finishedStrings(v, `${path}.${k}`, out)
  return out
}

function quotedPlaceholders(file: string) {
  const source = readFileSync(fileURLToPath(new URL(`./dictionaries/${file}`, import.meta.url)), "utf8")
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const found: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) && node.text.includes("${")) {
      found.push(`${file}:${tree.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${node.text.slice(0, 60)}`)
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return found
}

describe("dictionaries", () => {
  it.each([
    ["en", en],
    ["ru", ru],
    ["es", es],
  ])("no finished %s string shows an unfilled placeholder", (locale, dict) => {
    const raw = finishedStrings(dict, locale).filter((s) => s.text.includes("${"))
    expect(raw.map((s) => s.path)).toEqual([])
  })

  it.each(["en.ts", "ru.ts", "es.ts"])("%s puts every placeholder in backticks, never in quotes", (file) => {
    expect(quotedPlaceholders(file)).toEqual([])
  })
})
