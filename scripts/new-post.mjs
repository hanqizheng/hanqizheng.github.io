import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const options = parseArguments(process.argv.slice(2));

if (options.help) {
  printUsage();
  process.exit(0);
}

const title = requiredOption(options, "title");
const slug = validateSlug(requiredOption(options, "slug"), "slug");
const locale = options.locale ?? "zh";
const publishedAt = options.date ?? localDate();
const translationKey = validateSlug(options.translationKey ?? slug, "translation-key");
const author = options.author ?? "Qizheng Han";
const excerpt = options.excerpt ?? "";

if (!["zh", "en"].includes(locale)) {
  fail('locale must be "zh" or "en".');
}

if (!isValidDate(publishedAt)) {
  fail("date must be a real calendar date in YYYY-MM-DD format.");
}

const fileName = `${publishedAt}-${slug}.${locale}.md`;
const relativePostPath = join("content", "posts", fileName);
const postPath = join(process.cwd(), relativePostPath);
const relativeImagePath = join("public", "assets", "img", publishedAt);
const imagePath = join(process.cwd(), relativeImagePath);
const content = createPostContent({
  title,
  slug,
  locale,
  translationKey,
  author,
  excerpt,
  publishedAt
});

if (options.dryRun) {
  console.log(`Would create ${relativePostPath}`);
  console.log(`Would ensure ${relativeImagePath}/ exists`);
  console.log("");
  console.log(content);
  process.exit(0);
}

if (existsSync(postPath)) {
  fail(`post already exists: ${relativePostPath}`);
}

mkdirSync(join(process.cwd(), "content", "posts"), { recursive: true });
mkdirSync(imagePath, { recursive: true });
writeFileSync(postPath, content, { flag: "wx" });

console.log(`Created ${relativePostPath}`);
console.log(`Image directory: ${relativeImagePath}/`);
console.log("The post is a draft. Add content, then run `pnpm validate:content`.");

function parseArguments(args) {
  const parsed = {};
  const booleanOptions = new Set(["dry-run", "help"]);
  const optionNames = new Set([
    "author",
    "date",
    "dry-run",
    "excerpt",
    "help",
    "locale",
    "slug",
    "title",
    "translation-key"
  ]);

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];

    if (!argument.startsWith("--")) {
      fail(`unexpected argument: ${argument}`);
    }

    const name = argument.slice(2);

    if (!optionNames.has(name)) {
      fail(`unknown option: --${name}`);
    }

    const key = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

    if (booleanOptions.has(name)) {
      parsed[key] = true;
      continue;
    }

    const value = args[index + 1];

    if (!value || value.startsWith("--")) {
      fail(`--${name} requires a value.`);
    }

    parsed[key] = value;
    index += 1;
  }

  return parsed;
}

function requiredOption(options, name) {
  const key = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  const value = options[key];

  if (!value) {
    printUsage();
    fail(`--${name} is required.`);
  }

  return value;
}

function validateSlug(value, field) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)) {
    fail(`${field} must contain lowercase letters, numbers, and single hyphens only.`);
  }

  return value;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function localDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createPostContent(input) {
  const opening =
    input.locale === "zh"
      ? "开场段落。直接进入文章主题，不要重复页面标题。"
      : "Opening paragraph. Start with the subject without repeating the page title.";
  const section = input.locale === "zh" ? "第一个章节" : "First section";

  return `---
title: ${JSON.stringify(input.title)}
slug: ${input.slug}
locale: ${input.locale}
translationKey: ${input.translationKey}
author: ${JSON.stringify(input.author)}
publishedAt: ${input.publishedAt}
status: draft
excerpt: ${JSON.stringify(input.excerpt)}
cover: null
coverPosition: null
coverTextTone: null
featured: false
---

${opening}

## ${section}

`;
}

function printUsage() {
  console.log(`Create a localized Markdown draft and its image directory.

Usage:
  pnpm new:post -- --title "文章标题" --slug my-post [options]

Options:
  --locale zh|en             Defaults to zh
  --date YYYY-MM-DD          Defaults to today
  --translation-key value    Defaults to slug; reuse it for a translation
  --author value             Defaults to Qizheng Han
  --excerpt value            Optional plain-text summary
  --dry-run                  Preview without writing files
  --help                     Show this help
`);
}

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}
