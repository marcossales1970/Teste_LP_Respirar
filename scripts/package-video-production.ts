import { copyFile, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type Status = "draft" | "approved_for_packaging" | "rejected";

type ProductionItem = {
  id: string;
  type: string;
  title: string;
  scriptSource: string;
  promptSource: string;
  video: string | null;
  selectedImage: string;
  alternateImages: string[];
  status: Status;
  qaNotes: string[];
};

type ProductionManifest = {
  version: number;
  project: string;
  brand: string;
  presenter: string;
  language: string;
  humanGate: string;
  sourceFiles: Record<string, string>;
  queues: Record<string, string>;
  items: ProductionItem[];
};

type Options = {
  dryRun: boolean;
  clean: boolean;
  includeDrafts: boolean;
  only?: string;
};

const productionRoot = path.resolve("Avatar_videos/piloto-metodo3r/producao");
const manifestPath = path.join(productionRoot, "manifest.json");
const approvedRoot = path.join(productionRoot, "aprovados");

function parseArgs(): Options {
  const options: Options = { dryRun: false, clean: false, includeDrafts: false };

  for (let index = 2; index < process.argv.length; index++) {
    const arg = process.argv[index];
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--clean") options.clean = true;
    else if (arg === "--include-drafts") options.includeDrafts = true;
    else if (arg === "--only") options.only = process.argv[++index];
    else throw new Error(`Unknown option: ${arg}`);
  }

  return options;
}

function loadManifest(): ProductionManifest {
  return JSON.parse(readFileSync(manifestPath, "utf8")) as ProductionManifest;
}

function resolveProductionPath(relativePath: string): string {
  return path.resolve(productionRoot, relativePath);
}

function assertExists(label: string, filePath: string): void {
  if (!existsSync(filePath)) {
    throw new Error(`${label} not found: ${path.relative(process.cwd(), filePath)}`);
  }
}

function packageableItems(manifest: ProductionManifest, options: Options): ProductionItem[] {
  const allowedStatuses = new Set<Status>(["approved_for_packaging"]);
  if (options.includeDrafts) allowedStatuses.add("draft");

  return manifest.items.filter((item) => {
    if (options.only && item.id !== options.only) return false;
    return allowedStatuses.has(item.status);
  });
}

async function copyIfPresent(source: string | null, destinationDirectory: string): Promise<string | null> {
  if (!source) return null;

  const absoluteSource = resolveProductionPath(source);
  assertExists("Asset", absoluteSource);

  const destination = path.join(destinationDirectory, path.basename(source));
  await copyFile(absoluteSource, destination);
  return path.relative(productionRoot, destination).split(path.sep).join("/");
}

const options = parseArgs();
const manifest = loadManifest();
const items = packageableItems(manifest, options);

if (options.only && !manifest.items.some((item) => item.id === options.only)) {
  throw new Error(`Unknown item: ${options.only}`);
}

if (!items.length) {
  throw new Error("No items selected for packaging.");
}

for (const file of Object.values(manifest.sourceFiles)) {
  assertExists("Source file", resolveProductionPath(file));
}

for (const item of items) {
  assertExists(`${item.id} selected image`, resolveProductionPath(item.selectedImage));
  for (const image of item.alternateImages) {
    assertExists(`${item.id} alternate image`, resolveProductionPath(image));
  }
  if (item.status === "approved_for_packaging") {
    assertExists(`${item.id} video`, resolveProductionPath(item.video ?? ""));
  }
}

if (options.dryRun) {
  for (const item of items) {
    console.log(`ok ${item.id}: ${item.status}`);
  }
  process.exit(0);
}

if (options.clean) {
  await rm(approvedRoot, { recursive: true, force: true });
}

await mkdir(approvedRoot, { recursive: true });

const packagedItems = [];

function assertPublicationContract(item: { id: string; selectedImage: string | null; video: string | null; qaNotes: string[] }) {
  const paths = [item.selectedImage, item.video].filter((value): value is string => Boolean(value));
  for (const filePath of paths) {
    if (!filePath.startsWith("aprovados/") || filePath.includes("..")) {
      throw new Error(item.id + " package contract violation: publication files must stay inside aprovados/.");
    }
  }
  if (!item.qaNotes.length) {
    throw new Error(item.id + " package contract violation: qaNotes must record human review.");
  }
}

for (const item of items) {
  const itemRoot = path.join(approvedRoot, item.id);
  await mkdir(itemRoot, { recursive: true });

  const selectedImage = await copyIfPresent(item.selectedImage, itemRoot);
  const video = await copyIfPresent(item.video, itemRoot);
  const alternateImages = [];

  for (const image of item.alternateImages) {
    const copied = await copyIfPresent(image, itemRoot);
    if (copied) alternateImages.push(copied);
  }

  const packagedItem = {
    id: item.id,
    type: item.type,
    title: item.title,
    status: item.status,
    selectedImage,
    alternateImages,
    video,
    qaNotes: item.qaNotes,
  };
  assertPublicationContract(packagedItem);
  packagedItems.push(packagedItem);

  console.log(`packaged ${item.id}`);
}

await writeFile(
  path.join(approvedRoot, "manifest.json"),
  JSON.stringify(
    {
      version: manifest.version,
      project: manifest.project,
      brand: manifest.brand,
      presenter: manifest.presenter,
      language: manifest.language,
      generatedAt: new Date().toISOString(),
      humanGate: manifest.humanGate,
      items: packagedItems,
    },
    null,
    2,
  ) + "\n",
  "utf8",
);

