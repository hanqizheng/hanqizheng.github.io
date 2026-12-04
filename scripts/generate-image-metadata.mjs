import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

const publicDir = join(process.cwd(), "public");
const outputPath = join(process.cwd(), "lib", "generated-image-metadata.json");
const supportedExtensions = new Set([".gif", ".jpeg", ".jpg", ".png", ".webp"]);
const checkOnly = process.argv.includes("--check");
const metadata = Object.fromEntries(
  listImageFiles(publicDir).map((filePath) => {
    const publicPath = `/${relative(publicDir, filePath).split(sep).join("/")}`;
    return [publicPath, readImageDimensions(filePath)];
  })
);
const output = `${JSON.stringify(metadata, null, 2)}\n`;

if (checkOnly) {
  const current = existsSync(outputPath) ? readFileSync(outputPath, "utf8") : "";

  if (current !== output) {
    console.error("Image metadata is stale. Run `pnpm images:metadata` and commit the result.");
    process.exitCode = 1;
  } else {
    console.log(`Image metadata is current (${Object.keys(metadata).length} images).`);
  }
} else {
  writeFileSync(outputPath, output);
  console.log(`Generated metadata for ${Object.keys(metadata).length} images.`);
}

function listImageFiles(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const filePath = join(directory, entry.name);

      if (entry.isDirectory()) {
        return listImageFiles(filePath);
      }

      return supportedExtensions.has(extname(entry.name).toLowerCase()) ? [filePath] : [];
    });
}

function readImageDimensions(filePath) {
  const buffer = readFileSync(filePath);
  const dimensions =
    readPngDimensions(buffer) ??
    readGifDimensions(buffer) ??
    readWebpDimensions(buffer) ??
    readJpegDimensions(buffer);

  if (!dimensions || dimensions.width < 1 || dimensions.height < 1) {
    throw new Error(`Unable to read image dimensions: ${filePath}`);
  }

  return dimensions;
}

function readPngDimensions(buffer) {
  if (buffer.length < 24 || buffer.toString("ascii", 1, 4) !== "PNG") {
    return null;
  }

  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20)
  };
}

function readGifDimensions(buffer) {
  if (buffer.length < 10 || !buffer.toString("ascii", 0, 6).startsWith("GIF")) {
    return null;
  }

  return {
    width: buffer.readUInt16LE(6),
    height: buffer.readUInt16LE(8)
  };
}

function readJpegDimensions(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return null;
  }

  let offset = 2;

  while (offset + 8 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = buffer[offset + 1];
    offset += 2;

    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }

    const segmentLength = buffer.readUInt16BE(offset);

    if (isStartOfFrame(marker)) {
      return {
        width: buffer.readUInt16BE(offset + 5),
        height: buffer.readUInt16BE(offset + 3)
      };
    }

    if (segmentLength < 2) {
      return null;
    }

    offset += segmentLength;
  }

  return null;
}

function isStartOfFrame(marker) {
  return (
    marker >= 0xc0 &&
    marker <= 0xcf &&
    ![0xc4, 0xc8, 0xcc].includes(marker)
  );
}

function readWebpDimensions(buffer) {
  if (
    buffer.length < 30 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return null;
  }

  const chunkType = buffer.toString("ascii", 12, 16);
  const dataOffset = 20;

  if (chunkType === "VP8 ") {
    return {
      width: buffer.readUInt16LE(dataOffset + 6) & 0x3fff,
      height: buffer.readUInt16LE(dataOffset + 8) & 0x3fff
    };
  }

  if (chunkType === "VP8L") {
    const bits = buffer.readUInt32LE(dataOffset + 1);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >>> 14) & 0x3fff) + 1
    };
  }

  if (chunkType === "VP8X") {
    return {
      width: readUInt24LE(buffer, dataOffset + 4) + 1,
      height: readUInt24LE(buffer, dataOffset + 7) + 1
    };
  }

  return null;
}

function readUInt24LE(buffer, offset) {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
}
