import type { PDFDocumentLoadingTask } from "pdfjs-dist";
import runtime from "pdfjs-dist/legacy/build/pdf.min.mjs?url&no-inline";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url&no-inline";
import { dataUrlToBlob, readAsDataUrl, validateFile } from "./files";

// Keep the matched renderer and worker local, but out of the landing page bundle.
export async function openPdf(dataUrl: string): Promise<PDFDocumentLoadingTask> {
  const bytes = new Uint8Array(await dataUrlToBlob(dataUrl, "application/pdf").arrayBuffer());
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes("%PDF-")) {
    throw new Error("Select a valid PDF document.");
  }
  const pdfjs = await import(/* @vite-ignore */ runtime) as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  return pdfjs.getDocument({ data: bytes, isEvalSupported: false, maxImageSize: 32_000_000 });
}

// Reject broken or encrypted uploads before replacing a working resume.
export async function readResume(file: File): Promise<string> {
  const invalid = validateFile(file, "pdf");
  if (invalid) throw new Error(invalid);
  const dataUrl = await readAsDataUrl(file);
  const task = await openPdf(dataUrl);
  try {
    const doc = await task.promise;
    await doc.getPage(1);
    return dataUrl;
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") {
      throw new Error("Choose a PDF without password protection so it can be previewed.");
    }
    throw new Error("Could not read the PDF. Check the file and try again.");
  } finally {
    await task.destroy();
  }
}