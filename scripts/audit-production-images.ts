import { readFileSync } from "node:fs";
import sharp from "sharp";

type InventoryRow = {
  file: string;
  width: number;
  height: number;
  format: string;
};

const rows = (JSON.parse(
  readFileSync("Avatar_videos/piloto-metodo3r/producao/image-audit-inventory.json", "utf8"),
) as InventoryRow[]).filter((row) => !row.file.includes("node_modules/"));

const thumbWidth = 260;
const thumbHeight = 170;
const labelHeight = 54;
const gap = 18;
const columns = 3;

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const items: Buffer[] = [];

for (const row of rows) {
  const label = row.file
    .replace("Avatar_videos/piloto-metodo3r/", "AV/")
    .replace("public/images/", "public/")
    .slice(0, 42);
  const resized = await sharp(row.file)
    .resize({ width: thumbWidth, height: thumbHeight, fit: "inside", background: "#f4f2ec" })
    .png()
    .toBuffer();
  const imageMeta = await sharp(resized).metadata();
  const image = await sharp({
    create: {
      width: thumbWidth,
      height: thumbHeight + labelHeight,
      channels: 3,
      background: "#f4f2ec",
    },
  })
    .composite([
      {
        input: resized,
        left: Math.floor((thumbWidth - (imageMeta.width ?? thumbWidth)) / 2),
        top: Math.floor((thumbHeight - (imageMeta.height ?? thumbHeight)) / 2),
      },
    ])
    .png()
    .toBuffer();
  const labelSvg = Buffer.from(`
    <svg width="${thumbWidth}" height="${thumbHeight + labelHeight}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="${thumbHeight}" width="${thumbWidth}" height="${labelHeight}" fill="#20302d"/>
      <text x="8" y="${thumbHeight + 18}" font-family="Arial" font-size="11" fill="white">${escapeXml(label)}</text>
      <text x="8" y="${thumbHeight + 36}" font-family="Arial" font-size="10" fill="#d5ddda">${row.width}x${row.height} ${row.format}</text>
    </svg>
  `);
  items.push(await sharp(image).composite([{ input: labelSvg, top: 0, left: 0 }]).png().toBuffer());
}

const rowCount = Math.ceil(items.length / columns);
const canvas = sharp({
  create: {
    width: columns * thumbWidth + (columns + 1) * gap,
    height: rowCount * (thumbHeight + labelHeight) + (rowCount + 1) * gap,
    channels: 3,
    background: "#ffffff",
  },
});

await canvas
  .composite(
    items.map((input, index) => ({
      input,
      left: gap + (index % columns) * (thumbWidth + gap),
      top: gap + Math.floor(index / columns) * (thumbHeight + labelHeight + gap),
    })),
  )
  .png()
  .toFile("Avatar_videos/piloto-metodo3r/producao/image-audit-contact-sheet.png");

console.log("Avatar_videos/piloto-metodo3r/producao/image-audit-contact-sheet.png");
