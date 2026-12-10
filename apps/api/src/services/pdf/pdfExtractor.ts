import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import type * as PdfJsModule from "pdfjs-dist";
import { AppError } from "../../utils/errors";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.mjs") as typeof PdfJsModule;

export interface ExtractedPdfPage {
  pageNumber: number;
  content: string;
  charCount: number;
  requiresOcr: boolean;
}

export interface PdfExtractionResult {
  pageCount: number;
  pages: ExtractedPdfPage[];
  ocrRequiredPages: number;
  requiresOcr: boolean;
}

interface TextItemLike {
  str: string;
  transform: number[];
  hasEOL?: boolean;
}

const pdfjsRoot = path.dirname(require.resolve("pdfjs-dist/package.json"));
const standardFontDataUrl = pathToFileURL(
  path.join(pdfjsRoot, "standard_fonts") + path.sep,
).href;
const cMapUrl = pathToFileURL(path.join(pdfjsRoot, "cmaps") + path.sep).href;

const MIN_TEXT_CHARS_WITH_IMAGES = 20;

function isTextItem(item: unknown): item is TextItemLike {
  return (
    typeof item === "object" &&
    item !== null &&
    "str" in item &&
    typeof (item as { str: unknown }).str === "string" &&
    "transform" in item &&
    Array.isArray((item as { transform: unknown }).transform)
  );
}

function reconstructPageText(items: unknown[]): string {
  const lines: Array<{ y: number; chunks: Array<{ x: number; text: string }> }> =
    [];

  for (const raw of items) {
    if (!isTextItem(raw)) continue;
    const text = raw.str;
    if (!text.trim() && !raw.hasEOL) continue;

    const x = Number(raw.transform[4] ?? 0);
    const y = Number(raw.transform[5] ?? 0);

    let line = lines.find((candidate) => Math.abs(candidate.y - y) <= 3);
    if (!line) {
      line = { y, chunks: [] };
      lines.push(line);
    }

    if (text.trim()) {
      line.chunks.push({ x, text });
    }
  }

  lines.sort((a, b) => b.y - a.y);

  return lines
    .map((line) => {
      line.chunks.sort((a, b) => a.x - b.x);
      return line.chunks
        .map((chunk) => chunk.text.trim())
        .filter(Boolean)
        .join(" ");
    })
    .filter(Boolean)
    .join("\n")
    .trim();
}

function createFileRangeTransport(
  fileHandle: fs.promises.FileHandle,
  fileSize: number,
) {
  class FileRangeTransport extends pdfjsLib.PDFDataRangeTransport {
    override requestDataRange(begin: number, end: number): void {
      const length = Math.max(0, Math.min(end, fileSize) - begin);
      if (length === 0) {
        this.onDataRange(begin, new Uint8Array(0));
        return;
      }

      const buffer = Buffer.allocUnsafe(length);
      void fileHandle
        .read(buffer, 0, length, begin)
        .then(({ bytesRead }) => {
          this.onDataRange(
            begin,
            new Uint8Array(buffer.buffer, buffer.byteOffset, bytesRead),
          );
        })
        .catch(() => {
          this.onDataRange(begin, null);
        });
    }
  }

  return new FileRangeTransport(fileSize, null);
}

function mapPdfExtractionError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const name =
    typeof error === "object" && error !== null && "name" in error
      ? String((error as { name: unknown }).name)
      : "";
  const message =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message: unknown }).message).toLowerCase()
      : "";

  if (name === "PasswordException" || message.includes("password")) {
    return new AppError(
      422,
      "ENCRYPTED_PDF",
      "Encrypted or password-protected PDFs cannot be processed.",
    );
  }

  if (
    name === "InvalidPDFException" ||
    name === "FormatError" ||
    message.includes("invalid pdf") ||
    message.includes("corrupt")
  ) {
    return new AppError(
      422,
      "CORRUPTED_PDF",
      "The PDF file is corrupted or malformed and could not be extracted.",
    );
  }

  return new AppError(
    500,
    "PDF_EXTRACTION_FAILED",
    "Failed to extract text from the PDF document.",
  );
}

export async function extractPdfFromFile(
  filePath: string,
): Promise<PdfExtractionResult> {
  const stat = await fs.promises.stat(filePath);
  if (stat.size <= 0) {
    throw new AppError(422, "EMPTY_PDF", "The PDF file is empty.");
  }

  const fileHandle = await fs.promises.open(filePath, "r");
  let loadingTask: PdfJsModule.PDFDocumentLoadingTask | null = null;
  let pdfDoc: PdfJsModule.PDFDocumentProxy | null = null;

  try {
    const rangeTransport = createFileRangeTransport(fileHandle, stat.size);
    loadingTask = pdfjsLib.getDocument({
      range: rangeTransport,
      disableAutoFetch: true,
      disableStream: true,
      useSystemFonts: true,
      standardFontDataUrl,
      cMapUrl,
      cMapPacked: true,
      verbosity: 0,
    });

    pdfDoc = await loadingTask.promise;

    if (pdfDoc.numPages === 0) {
      throw new AppError(422, "EMPTY_PDF", "The PDF contains no pages.");
    }

    const imageOps = new Set<number>([
      pdfjsLib.OPS.paintImageXObject,
      pdfjsLib.OPS.paintInlineImageXObject,
      pdfjsLib.OPS.paintImageMaskXObject,
    ]);

    const pages: ExtractedPdfPage[] = [];
    let ocrRequiredPages = 0;

    for (let pageNumber = 1; pageNumber <= pdfDoc.numPages; pageNumber += 1) {
      const page = await pdfDoc.getPage(pageNumber);
      try {
        const textContent = await page.getTextContent();
        const content = reconstructPageText(textContent.items);
        const charCount = content.length;

        const opList = await page.getOperatorList();
        const hasImages = opList.fnArray.some((op) => imageOps.has(op));

        const requiresOcr =
          charCount === 0 || (hasImages && charCount < MIN_TEXT_CHARS_WITH_IMAGES);

        if (requiresOcr) {
          ocrRequiredPages += 1;
        }

        pages.push({
          pageNumber,
          content,
          charCount,
          requiresOcr,
        });
      } finally {
        page.cleanup();
      }
    }

    return {
      pageCount: pdfDoc.numPages,
      pages,
      ocrRequiredPages,
      requiresOcr: ocrRequiredPages > 0,
    };
  } catch (error) {
    throw mapPdfExtractionError(error);
  } finally {
    if (pdfDoc) {
      await pdfDoc.cleanup().catch(() => undefined);
    }
    if (loadingTask) {
      await loadingTask.destroy().catch(() => undefined);
    }
    await fileHandle.close().catch(() => undefined);
  }
}

export async function extractPdfFromSignedUrl(
  signedUrl: string,
): Promise<PdfExtractionResult> {
  const tempPath = path.join(os.tmpdir(), `doculens-pdf-${randomUUID()}.pdf`);

  try {
    const response = await fetch(signedUrl);
    if (!response.ok || !response.body) {
      throw new AppError(
        502,
        "STORAGE_DOWNLOAD_FAILED",
        "Unable to download document from storage for processing.",
      );
    }

    const nodeStream = Readable.fromWeb(
      response.body as Parameters<typeof Readable.fromWeb>[0],
    );
    await pipeline(nodeStream, fs.createWriteStream(tempPath));

    return await extractPdfFromFile(tempPath);
  } finally {
    await fs.promises.unlink(tempPath).catch(() => undefined);
  }
}
