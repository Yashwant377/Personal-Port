import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { ChevronLeft, ChevronRight, FileWarning, Loader2, Minus, Plus, RotateCw } from "lucide-react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { openPdf } from "@/lib/pdf";
import { cn } from "@/utils/cn";
import "./pdf.css";

interface Props {
  dataUrl: string;
  locked?: boolean;
}

/** The dashboard and the portfolio use the same plugin-free, paged reader. */
export function PdfPreview({ dataUrl, locked = false }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const nearPage = useInView(frame, { once: true, margin: "400px 0px" });
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [rendered, setRendered] = useState(false);
  const [text, setText] = useState("");
  const activePage = locked ? 1 : page;

  useEffect(() => {
    if (!nearPage) return;
    let stopped = false;
    let task: PDFDocumentLoadingTask | undefined;
    setPdf(null);
    setPage(1);
    setZoom(100);
    setFailed(false);
    setRendered(false);
    async function load() {
      try {
        task = await openPdf(dataUrl);
        if (stopped) {
          void task.promise.catch(() => {});
          await task.destroy();
          return;
        }
        const document = await task.promise;
        if (!stopped) setPdf(document);
      } catch {
        if (!stopped) setFailed(true);
      }
    }
    void load();
    return () => {
      stopped = true;
      if (task) void task.destroy();
    };
  }, [nearPage, dataUrl, attempt]);

  useEffect(() => {
    const element = canvas.current;
    if (!pdf || !element) return;
    let stopped = false;
    let task: RenderTask | undefined;
    setRendered(false);
    setText("");
    viewer.current?.scrollTo(0, 0);
    if (locked) {
      setZoom(100);
      setPage(1);
    }
    pdf.getPage(activePage).then(async (sheet) => {
      if (stopped) return;
      // Only a downsampled first page is painted under the blur.
      const base = sheet.getViewport({ scale: 1 });
      const scale = Math.min((locked ? 300 : 1700) / base.width, 2600 / Math.max(base.width, base.height));
      const viewport = sheet.getViewport({ scale });
      element.width = Math.round(viewport.width);
      element.height = Math.round(viewport.height);
      task = sheet.render({ canvas: element, viewport });
      await task.promise;
      if (stopped) return;
      setRendered(true);
      if (!locked) {
        const content = await sheet.getTextContent().catch(() => null);
        if (content && !stopped) setText(content.items.map((i) => "str" in i ? i.str : "").join(" "));
      }
    }).catch(() => {
      if (!stopped) setFailed(true);
    });
    return () => {
      stopped = true;
      task?.cancel();
    };
  }, [activePage, pdf, locked]);

  return (
    <div ref={frame} className={cn("pdf-reader", locked && "pdf-blurred")} aria-hidden={locked || undefined}>
      {!locked && pdf && !failed && (
        <div className="pdf-tools" role="group" aria-label="Resume preview controls">
          <div>
            {pdf.numPages > 1 && <button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>}
            <span aria-live="polite">Page {page} of {pdf.numPages}</span>
            {pdf.numPages > 1 && <button disabled={page >= pdf.numPages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>}
          </div>
          <div>
            <button aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><Minus size={15} /></button>
            <button onClick={() => setZoom(100)} aria-label="Fit to width" title="Fit to width">{zoom}%</button>
            <button aria-label="Zoom in" disabled={zoom >= 250} onClick={() => setZoom(zoom + 25)}><Plus size={15} /></button>
          </div>
        </div>
      )}
      <div ref={viewer} className="pdf-viewport" role="region" aria-label="Resume preview" tabIndex={locked ? undefined : 0}>
        {!locked && failed && (
          <div className="pdf-state" role="alert">
            <FileWarning size={30} />
            <p>The PDF preview couldn't load.</p>
            <button className="flex items-center gap-2 text-[var(--accent)]" onClick={() => setAttempt((i) => i + 1)}><RotateCw size={15} /> Try again</button>
          </div>
        )}
        {!locked && !failed && !rendered && <div className="pdf-state" role="status"><Loader2 className="animate-spin" />Loading preview...</div>}
        {locked && !rendered && <div className="pdf-silhouette" />}
        <canvas ref={canvas} className={rendered && !failed ? "block" : "hidden"}
          style={{ width: `${zoom}%`, maxWidth: `${zoom * .47}rem` }}
          aria-label={`Resume, page ${page}`} />
        {!locked && text && <p className="sr-only">{text}</p>}
      </div>
    </div>
  );
}