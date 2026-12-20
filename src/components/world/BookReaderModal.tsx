'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  List,
  MapPin,
  RotateCcw,
  X,
  ZoomIn,
} from 'lucide-react';
import type { EngineeringBookSpec } from '@/config/engineering-books';
import {
  getBookChapterToc,
  getVirtualBookSpread,
} from '@/lib/real-book-engine';
import type { BookLoanRecord } from '@/lib/library-books';
import { getBookTimeoutMs } from '@/lib/library-books';
import { sfx } from '@/lib/sfx-engine';

interface ShelfBookPickerModalProps {
  open: boolean;
  shelfLabel: string;
  books: EngineeringBookSpec[];
  loans: Record<string, BookLoanRecord>;
  localPlayerId: string;
  activeBookId: string | null;
  onClose: () => void;
  onPickupBook: (book: EngineeringBookSpec) => void;
  onOpenReader: (book: EngineeringBookSpec) => void;
  onReturnBook: (bookId: string) => void;
}

export function ShelfBookPickerModal({
  open,
  shelfLabel,
  books,
  loans,
  localPlayerId,
  activeBookId,
  onClose,
  onPickupBook,
  onOpenReader,
  onReturnBook,
}: ShelfBookPickerModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      data-testid="shelf-picker-modal"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-3xl rounded-2xl border border-[#C8A464]/30 bg-[var(--panel-deep)]/96 text-[#F5EFE6] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#141720]">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#C8A464]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Global Engineering Stack · Open Catalog</span>
            </div>
            <h2 className="text-lg font-semibold mt-0.5 text-[#F8F3EC]">{shelfLabel}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bookshelf picker"
            className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[68vh] overflow-y-auto">
          {books.map((book) => {
            const loan = loans[book.id];
            const heldByMe = loan?.holderId === localPlayerId;
            const heldByOther = Boolean(loan && loan.holderId !== localPlayerId);

            return (
              <div
                key={book.id}
                data-testid={`shelf-book-card-${book.id}`}
                className="flex gap-3.5 p-3.5 rounded-xl border border-white/10 bg-[#151821] hover:border-[#C8A464]/45 transition-colors"
              >
                {/* Academic Cloth/Leather Spine Swatch */}
                <div
                  className="w-11 shrink-0 rounded-md border border-white/15 flex flex-col justify-between p-1.5 shadow-inner"
                  style={{ backgroundColor: book.spineColor }}
                >
                  <div
                    className="h-1 w-full rounded-full opacity-90"
                    style={{ backgroundColor: book.accentColor }}
                  />
                  <span className="text-[8px] font-bold tracking-wider uppercase text-white/95 [writing-mode:vertical-rl] rotate-180 self-center line-clamp-1">
                    {book.shortSpineTitle}
                  </span>
                  <div
                    className="h-1 w-full rounded-full opacity-80"
                    style={{ backgroundColor: book.accentColor }}
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/8 text-[#D4AF6E]">
                        {book.courseCode}
                      </span>
                      <span className="text-[10px] font-mono text-white/55 tabular-nums">
                        {book.pageCount} pp. · {book.callNumber}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#F8F3EC] mt-1.5 leading-snug">
                      {book.title}
                    </h3>
                    <p className="text-xs text-white/60 mt-0.5 truncate">
                      {book.author} · {book.edition}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/8">
                    {heldByOther ? (
                      <span className="text-[11px] text-amber-300/90 truncate">
                        Checked out · {loan?.holderName}
                      </span>
                    ) : heldByMe ? (
                      <span className="text-[11px] text-emerald-300 flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        {activeBookId === book.id ? 'In hand / on desk' : 'Held by you'}
                      </span>
                    ) : (
                      <a
                        href={book.opacUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-white/55 hover:text-[#D4AF6E]"
                      >
                        Source
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}

                    <div className="flex items-center gap-1.5">
                      {heldByMe ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenReader(book)}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#D4AF6E] text-[#14100C] hover:bg-[#E2C58E] transition-colors"
                          >
                            Read
                          </button>
                          <button
                            type="button"
                            onClick={() => onReturnBook(book.id)}
                            className="px-2 py-1 rounded-md text-xs text-white/75 hover:text-white bg-white/8 hover:bg-white/15 transition-colors"
                          >
                            Return
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={heldByOther}
                          data-testid={`take-book-${book.id}`}
                          onClick={() => onPickupBook(book)}
                          className="px-3 py-1 rounded-md text-xs font-medium bg-[#D4AF6E] text-[#14100C] hover:bg-[#E2C58E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          Take Book
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3 bg-[#11131A] border-t border-white/10 flex items-center justify-between text-xs text-white/55">
          <span>Physical slot tracking across Floors G–7F · 50–600 page volumes</span>
          <span>Auto-returns after 10 min of no interaction</span>
        </div>
      </motion.div>
    </div>
  );
}

interface BookReaderModalProps {
  open: boolean;
  book: EngineeringBookSpec | null;
  loan: BookLoanRecord | null;
  isSeated: boolean;
  onClose: () => void;
  onPageInteract: (
    bookId: string,
    nextPage: number,
    options?: { toggleBookmark?: boolean; addHighlight?: string }
  ) => void;
  onPlaceOnDesk: (bookId: string) => void;
  onReturnToShelf: (bookId: string) => void;
}

export function BookReaderModal({
  open,
  book,
  loan,
  isSeated,
  onClose,
  onPageInteract,
  onPlaceOnDesk,
  onReturnToShelf,
}: BookReaderModalProps) {
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');
  const [isFlipping, setIsFlipping] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [gotoInput, setGotoInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [zoomMode, setZoomMode] = useState<'fit' | '100' | '125'>('fit');
  const [modeOverride, setModeOverride] = useState<{
    bookId?: string;
    mode: 'edition' | 'pdf';
  } | null>(null);
  const readerMode: 'edition' | 'pdf' =
    modeOverride && modeOverride.bookId === book?.id
      ? modeOverride.mode
      : book?.pdfUrl
        ? 'pdf'
        : 'edition';
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');
  const [pdfPageTotal, setPdfPageTotal] = useState<number | null>(null);
  const [pdfToc, setPdfToc] = useState<{ title: string; startPage: number }[] | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const wheelLockRef = useRef(0);
  const leftPdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightPdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);

  const basePages = book ? Math.max(50, Math.min(600, book.pageCount)) : 50;
  const totalPages = readerMode === 'pdf' && pdfPageTotal ? pdfPageTotal : basePages;
  // Convert 0-based stored index -> 1-based anchor page (1..totalPages)
  const anchorPage = Math.max(1, Math.min(totalPages, (loan?.currentPage ?? 0) + 1));
  const oddAnchor = anchorPage % 2 === 1 ? anchorPage : Math.max(1, anchorPage - 1);

  const { leftPage, rightPage } = useMemo(() => {
    if (!book) {
      return { leftPage: null, rightPage: null };
    }
    return getVirtualBookSpread(book, oddAnchor);
  }, [book, oddAnchor]);

  const toc = useMemo(() => {
    if (readerMode === 'pdf' && pdfToc && pdfToc.length > 0) {
      return pdfToc.map((item, idx) => ({
        chapterIndex: idx,
        title: item.title,
        startPage: item.startPage,
        endPage:
          idx + 1 < pdfToc.length
            ? Math.max(item.startPage, pdfToc[idx + 1].startPage - 1)
            : totalPages,
      }));
    }
    return book ? getBookChapterToc(book) : [];
  }, [book, readerMode, pdfToc, totalPages]);

  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [open]);

  // Reset PDF stream state cleanly when switching books or closing
  useEffect(() => {
    return () => {
      if (pdfDocRef.current?.destroy) {
        void pdfDocRef.current.destroy();
        pdfDocRef.current = null;
      }
      setPdfPageTotal(null);
      setPdfToc(null);
      setPdfStatus('idle');
    };
  }, [book?.id, book?.pdfUrl, open]);

  // Lazy-load pdfjs-dist & render strict 2-page Byte-Range PDF spread ONLY when Stream PDF mode active
  useEffect(() => {
    if (!open || !book?.pdfUrl || readerMode !== 'pdf') return;
    let cancelled = false;
    const proxyUrl = `/api/books/proxy?url=${encodeURIComponent(book.pdfUrl)}`;

    async function syncPdfSpread() {
      try {
        setPdfStatus((prev) => (prev === 'ready' ? 'ready' : 'loading'));
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.mjs';

        let doc = pdfDocRef.current;
        if (!doc) {
          const loadingTask = pdfjs.getDocument({
            url: proxyUrl,
            disableAutoFetch: true,
            disableStream: false,
            rangeChunkSize: 65536,
          });
          doc = await loadingTask.promise;
          if (cancelled) {
            void doc.destroy();
            return;
          }
          pdfDocRef.current = doc;
          setPdfPageTotal(doc.numPages);

          // Extract authentic PDF outline entries into the TOC sidebar
          try {
            const outline = await doc.getOutline();
            if (!cancelled && Array.isArray(outline) && outline.length > 0) {
              const items: { title: string; startPage: number }[] = [];
              for (const entry of outline.slice(0, 18)) {
                let pageNum = 1;
                try {
                  let dest = entry.dest;
                  if (typeof dest === 'string') {
                    dest = await doc.getDestination(dest);
                  }
                  if (Array.isArray(dest) && dest[0]) {
                    const idx = await doc.getPageIndex(dest[0]);
                    pageNum = idx + 1;
                  }
                } catch {
                  pageNum = 1;
                }
                if (entry.title) {
                  items.push({ title: String(entry.title), startPage: pageNum });
                }
              }
              if (items.length > 0) setPdfToc(items);
            }
          } catch {
            // Keep syllabus TOC if PDF has no outline metadata
          }
        }

        const renderOne = async (pageNum: number, canvas: HTMLCanvasElement | null) => {
          if (!canvas) return;
          if (pageNum < 1 || pageNum > doc.numPages) {
            const ctx = canvas.getContext('2d');
            if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
          }
          const page = await doc.getPage(pageNum);
          if (cancelled) {
            page.cleanup();
            return;
          }
          const scaleMult = zoomMode === '125' ? 1.55 : zoomMode === '100' ? 1.25 : 1.05;
          const viewport = page.getViewport({
            scale: scaleMult * Math.min(window.devicePixelRatio || 1, 1.75),
          });
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          }
          page.cleanup();
        };

        await Promise.all([
          renderOne(oddAnchor, leftPdfCanvasRef.current),
          renderOne(oddAnchor + 1, rightPdfCanvasRef.current),
        ]);
        if (!cancelled) setPdfStatus('ready');
      } catch {
        if (!cancelled) {
          setPdfStatus('fallback');
          setModeOverride({ bookId: book?.id, mode: 'edition' });
        }
      }
    }

    void syncPdfSpread();
    return () => {
      cancelled = true;
    };
  }, [open, book?.id, book?.pdfUrl, readerMode, oddAnchor, zoomMode]);

  const jumpToPage = (target1Based: number, dir?: 'next' | 'prev') => {
    if (!book) return;
    const clamped = Math.max(1, Math.min(totalPages, Math.floor(target1Based)));
    const targetOdd = clamped % 2 === 1 ? clamped : Math.max(1, clamped - 1);
    const chosenDir = dir ?? (targetOdd >= oddAnchor ? 'next' : 'prev');

    setFlipDirection(chosenDir);
    setIsFlipping(true);
    sfx.playPageTurn();
    // Store 0-based page so unit tests & VirtualSpread stay synchronized
    onPageInteract(book.id, targetOdd - 1);

    window.setTimeout(() => {
      setIsFlipping(false);
    }, 240);
  };

  const handleTurnSpread = (dir: 'next' | 'prev') => {
    if (!book || isFlipping) return;
    const delta = dir === 'next' ? 2 : -2;
    const target = oddAnchor + delta;
    if (dir === 'prev' && oddAnchor <= 1) return;
    if (dir === 'next' && oddAnchor + 1 >= totalPages) return;
    jumpToPage(Math.max(1, Math.min(totalPages, target)), dir);
  };

  useEffect(() => {
    if (!open || !book) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.code === 'Space') {
        e.preventDefault();
        handleTurnSpread('next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleTurnSpread('prev');
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, book?.id, oddAnchor, totalPages, isFlipping]);

  if (!open || !book || !leftPage) return null;

  const timeoutMs = getBookTimeoutMs();
  const elapsedMs = loan ? Math.max(0, nowMs - loan.lastInteractedAt) : 0;
  const remainingSec = Math.max(0, Math.ceil((timeoutMs - elapsedMs) / 1000));
  const remMin = Math.floor(remainingSec / 60);
  const remSec = remainingSec % 60;
  const isBookmarked = Boolean(loan?.bookmarks.includes(oddAnchor - 1));
  const canGoPrev = oddAnchor > 1;
  const canGoNext = oddAnchor + 1 < totalPages;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-md p-3 sm:p-5"
      data-testid="book-reader-modal"
    >
      <div className="w-full max-w-6xl flex flex-col gap-2.5">
        {/* Top Metadata & Official OPAC Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-white/14 bg-[var(--panel-deep)]/94 text-[#F5EFE6]">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-3 h-7 rounded-sm border border-[#C8A464]/50 shrink-0"
              style={{ backgroundColor: book.spineColor }}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#D4AF6E]">
                <span className="font-mono">{book.courseCode}</span>
                <span>·</span>
                <span>{book.department}</span>
                <span>·</span>
                <span className="font-mono text-white/60 tabular-nums">{book.pageCount} pages</span>
                <a
                  href={book.opacUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-white/80 hover:text-[#D4AF6E]"
                >
                  Source
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
                <a
                  href={book.nptelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-white/80 hover:text-[#D4AF6E]"
                >
                  Licence and details
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              <h2 className="text-sm font-semibold truncate">{book.title}</h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {book.pdfUrl && (
              <button
                type="button"
                data-testid="book-pdf-toggle"
                onClick={() =>
                  setModeOverride({
                    bookId: book?.id,
                    mode: readerMode === 'pdf' ? 'edition' : 'pdf',
                  })
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                  readerMode === 'pdf'
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-white/6 text-white/80 hover:bg-white/12'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                {readerMode === 'pdf'
                  ? pdfStatus === 'loading'
                    ? 'Loading the book…'
                    : 'Reading the book'
                  : 'Read the book (PDF)'}
              </button>
            )}
            <button
              type="button"
              data-testid="book-zoom-btn"
              onClick={() =>
                setZoomMode((z) => (z === 'fit' ? '100' : z === '100' ? '125' : 'fit'))
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-white/15 bg-white/6 text-white/80 hover:bg-white/12"
            >
              <ZoomIn className="w-3.5 h-3.5 text-[#D4AF6E]" />
              {zoomMode === 'fit' ? 'Fit' : `${zoomMode}%`}
            </button>
            <button
              type="button"
              data-testid="book-toc-toggle"
              onClick={() => setTocOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                tocOpen
                  ? 'border-[#C8A464]/60 bg-[#C8A464]/20 text-[#E5C98E]'
                  : 'border-white/15 bg-white/6 text-white/80 hover:bg-white/12'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Contents
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/8 text-white/80 font-mono tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#D4AF6E]" />
              {remMin}:{remSec.toString().padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader"
              className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Book Viewport with Side Effortless Page Turn Edge Buttons & Optional TOC */}
        <div className="relative flex gap-3 items-stretch">
          {/* Collapsible 1-Click Chapter Jump TOC Sidebar */}
          <AnimatePresence>
            {tocOpen && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 240, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="shrink-0 overflow-hidden rounded-2xl border border-white/14 bg-[var(--panel-deep)]/96 p-3 flex flex-col justify-between"
                data-testid="book-toc-sidebar"
              >
                <div className="overflow-y-auto space-y-1.5 pr-1 max-h-[400px]">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-[#C8A464] px-1">
                    Table of Contents
                  </p>
                  {toc.map((entry) => {
                    const active = leftPage.chapterIndex === entry.chapterIndex;
                    return (
                      <button
                        key={entry.chapterIndex}
                        type="button"
                        onClick={() => jumpToPage(entry.startPage)}
                        className={`w-full text-left rounded-lg px-2.5 py-2 text-xs transition-colors ${
                          active
                            ? 'bg-[#C8A464]/20 border border-[#C8A464]/45 text-[#F6E5C0]'
                            : 'bg-white/5 hover:bg-white/10 text-white/75'
                        }`}
                      >
                        <div className="font-medium leading-snug">{entry.title}</div>
                        <div className="font-mono text-[10px] text-white/45 mt-0.5 tabular-nums">
                          pp. {entry.startPage}–{entry.endPage}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Left Edge Big Effortless Arrow Button */}
          <button
            type="button"
            aria-label="Previous spread edge button"
            disabled={!canGoPrev || isFlipping}
            onClick={() => handleTurnSpread('prev')}
            className="hidden lg:flex w-11 shrink-0 items-center justify-center rounded-xl border border-white/14 bg-[var(--panel-deep)]/90 text-white/75 hover:bg-[#1B202C] hover:text-white disabled:opacity-25 transition"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* Open Hardcover Perspective Spread (Wheel + Single-Click Left/Right Turn Enabled) */}
          <div
            className="relative flex-1 rounded-2xl p-2 sm:p-3 shadow-[0_32px_90px_rgba(0,0,0,0.78)]"
            style={{ backgroundColor: book.spineColor, perspective: '1600px' }}
            onWheel={(e) => {
              const now = performance.now();
              if (now - wheelLockRef.current < 180) return;
              if (Math.abs(e.deltaY) < 12) return;
              wheelLockRef.current = now;
              handleTurnSpread(e.deltaY > 0 ? 'next' : 'prev');
            }}
          >
            <div className="relative grid grid-cols-1 md:grid-cols-2 rounded-xl overflow-hidden shadow-inner border border-[#B99E72]/45 bg-[#F5EDD9] text-[#1F1912]">
              {/* Center Spine Fold Shadow */}
              <div
                aria-hidden="true"
                className="hidden md:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-14 z-20"
                style={{
                  background:
                    'linear-gradient(to right, rgba(35,24,14,0) 0%, rgba(35,24,14,0.14) 36%, rgba(20,13,7,0.34) 50%, rgba(35,24,14,0.14) 64%, rgba(35,24,14,0) 100%)',
                }}
              />

              {/* GPU-Composited 240ms Page-Curl Transition */}
              <AnimatePresence mode="wait">
                {isFlipping && (
                  <motion.div
                    key={`curl-${leftPage.pageNumber}-${flipDirection}`}
                    initial={{ rotateY: flipDirection === 'next' ? 0 : -180, opacity: 0.96 }}
                    animate={{ rotateY: flipDirection === 'next' ? -180 : 0, opacity: 0.85 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformStyle: 'preserve-3d',
                      transformOrigin: 'left center',
                      left: '50%',
                      willChange: 'transform',
                    }}
                    className="hidden md:block pointer-events-none absolute inset-y-0 right-0 z-30 bg-gradient-to-l from-[#EFE5CE] via-[#F7F1E2] to-[#E2D4B7] border-l border-[#8E7351]/30 shadow-2xl"
                  />
                )}
              </AnimatePresence>

              {/* Left Page (Single Click Anywhere Flips Backward!) */}
              <div
                data-testid="book-left-page-surface"
                onClick={() => canGoPrev && handleTurnSpread('prev')}
                title={canGoPrev ? 'Click left page to flip back' : undefined}
                className={`p-6 sm:p-8 min-h-[390px] flex flex-col justify-between bg-[radial-gradient(circle_at_25%_25%,#FAF6EA_0%,#EFE4CE_100%)] border-b md:border-b-0 md:border-r border-[#C8B796]/65 ${
                  canGoPrev ? 'cursor-pointer hover:brightness-[0.985]' : ''
                }`}
              >
                {readerMode === 'pdf' ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center overflow-auto min-h-[380px]">
                    {pdfStatus === 'loading' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg bg-[#FAF6EA]/85 text-xs font-mono text-[#5B4530]">
                        <span>Loading pages from the publisher…</span>
                      </div>
                    )}
                    <canvas
                      ref={leftPdfCanvasRef}
                      data-testid="book-left-pdf-canvas"
                      className="max-w-full max-h-[450px] w-auto rounded shadow-md bg-white"
                    />
                  </div>
                ) : (
                  <div
                    data-testid="book-left-body"
                    className={`select-text ${
                      zoomMode === '125' ? 'text-[15px]' : zoomMode === '100' ? 'text-[14px]' : ''
                    }`}
                  >
                    <p className="mb-3 rounded-md bg-[#6D3B26]/10 px-2.5 py-1.5 text-[11px] leading-snug text-[#5B3A24]" data-testid="book-notes-disclaimer">
                      {pdfStatus === 'fallback'
                        ? 'The book’s PDF couldn’t load, so these are StudySquad study notes on its topics. They are not text from the book.'
                        : 'StudySquad study notes on this book’s topics. They are not text from the book. Use “Read the book (PDF)” for the real thing.'}
                    </p>
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#7D664B] pb-2.5 border-b border-[#CBBAA0]/60">
                      <span>StudySquad notes</span>
                      <span className="truncate pl-2">{book.title}</span>
                    </div>

                    <div className="mt-4">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6D3B26] bg-[#6D3B26]/10 px-2.5 py-0.5 rounded">
                        <Layers className="w-3 h-3" />
                        {leftPage.chapterTitle}
                      </div>
                      <h3
                        className="text-lg sm:text-xl font-serif font-bold text-[#1D160F] mt-2 leading-snug"
                        data-testid="book-section-title"
                      >
                        {leftPage.sectionTitle}
                      </h3>
                      <div className="mt-2.5 space-y-2 leading-relaxed text-[#352C22] font-serif">
                        {leftPage.bodyParagraphs.map((para, i) => (
                          <p key={i}>{para}</p>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 rounded-lg border border-[#C3B192] bg-[#EAE0C8]/80 p-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6D563B]">
                        Technical Schematic &amp; Architecture Note
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#2D241B] font-mono">
                        {leftPage.schematicNote}
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-3 mt-4 border-t border-[#CBBAA0]/50 flex items-center justify-between text-xs text-[#6E5A43]">
                  <span>← Click left folio or press ← to flip back</span>
                  <span className="font-mono font-semibold tabular-nums" data-testid="book-left-page-num">
                    p. {readerMode === 'pdf' ? oddAnchor : leftPage.pageNumber}
                  </span>
                </div>
              </div>

              {/* Right Page (Single Click Anywhere Flips Forward!) */}
              <div
                data-testid="book-right-page-surface"
                onClick={() => canGoNext && handleTurnSpread('next')}
                title={canGoNext ? 'Click right page to flip forward' : undefined}
                className={`relative p-6 sm:p-8 min-h-[390px] flex flex-col justify-between bg-[radial-gradient(circle_at_75%_25%,#FAF6EA_0%,#ECE0C5_100%)] ${
                  canGoNext ? 'cursor-pointer hover:brightness-[0.985]' : ''
                }`}
              >
                {readerMode === 'pdf' ? (
                  <div className="relative flex-1 flex flex-col items-center justify-center overflow-auto min-h-[380px]">
                    <canvas
                      ref={rightPdfCanvasRef}
                      data-testid="book-right-pdf-canvas"
                      className="max-w-full max-h-[450px] w-auto rounded shadow-md bg-white"
                    />
                  </div>
                ) : (
                  <div data-testid="book-right-body" className="select-text">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#7D664B] pb-2.5 border-b border-[#CBBAA0]/60">
                    <span className="truncate">{rightPage ? rightPage.sectionTitle : book.title}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPageInteract(book.id, oddAnchor - 1, { toggleBookmark: true });
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                        isBookmarked
                          ? 'bg-[#6D3B26] text-[#FAF5EB]'
                          : 'text-[#6D563B] hover:bg-[#DFD2B8]'
                      }`}
                    >
                      <Bookmark className="w-3 h-3" />
                      {isBookmarked ? 'Saved' : 'Bookmark'}
                    </button>
                  </div>

                  <div className="mt-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6D563B]">
                      Core Engineering Equations
                    </div>
                    <ul className="mt-2 space-y-1.5">
                      {(rightPage ?? leftPage).equations.map((formula, idx) => (
                        <li
                          key={idx}
                          className="px-3 py-1.5 rounded-lg bg-[#FDFBF5] border border-[#D4C4A5] font-mono text-xs text-[#1A2E44] shadow-sm"
                        >
                          {formula}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Worked Numerical Example */}
                  {rightPage && (
                    <div className="mt-3.5 rounded-lg border border-[#C5B392] bg-[#F3EAD5] p-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5C1F26]">
                        Worked Example
                      </div>
                      <p className="mt-1 text-xs text-[#2B2219] leading-snug">
                        {rightPage.workedExample.problem}
                      </p>
                      <p className="mt-1 text-xs font-mono text-[#1C3D2E] leading-snug">
                        {rightPage.workedExample.solution}
                      </p>
                    </div>
                  )}

                  {/* Highlight Note Form (stops page-turn propagation!) */}
                  <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                    <form
                      className="flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = noteInput.trim();
                        if (!trimmed) return;
                        onPageInteract(book.id, oddAnchor - 1, { addHighlight: trimmed });
                        setNoteInput('');
                      }}
                    >
                      <input
                        type="text"
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder={`Add margin note (${loan?.highlights.length ?? 0} saved)...`}
                        className="flex-1 rounded-md border border-[#C6B392] bg-[#FAF6EA] px-2.5 py-1.5 text-xs text-[#231C14] placeholder:text-[#8E7A61] focus:outline-none focus:ring-1 focus:ring-[#6D3B26]"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-md bg-[#241C16] text-[#F5EFE6] text-xs font-medium hover:bg-[#382B22] transition-colors"
                      >
                        Save Note
                      </button>
                    </form>
                  </div>
                </div>
                )}

                <div className="pt-3 mt-4 border-t border-[#CBBAA0]/50 flex items-center justify-between text-xs text-[#6E5A43]">
                  <span>Click right folio, press → / Space, or scroll wheel</span>
                  <span className="font-mono font-semibold tabular-nums" data-testid="book-right-page-num">
                    p. {readerMode === 'pdf' ? Math.min(totalPages, oddAnchor + 1) : (rightPage ? rightPage.pageNumber : totalPages)} / {totalPages}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Edge Big Effortless Arrow Button */}
          <button
            type="button"
            aria-label="Next spread edge button"
            disabled={!canGoNext || isFlipping}
            onClick={() => handleTurnSpread('next')}
            className="hidden lg:flex w-11 shrink-0 items-center justify-center rounded-xl border border-white/14 bg-[var(--panel-deep)]/90 text-white/75 hover:bg-[#1B202C] hover:text-white disabled:opacity-25 transition"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {/* Bottom Scrubber Slider + Go-To-Page Jump + Desk/Shelf Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-white/14 bg-[var(--panel-deep)]/94 text-[#F5EFE6]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="book-prev-page"
              disabled={!canGoPrev || isFlipping}
              onClick={() => handleTurnSpread('prev')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/6 hover:bg-white/12 disabled:opacity-35 text-xs font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              data-testid="book-next-page"
              disabled={!canGoNext || isFlipping}
              onClick={() => handleTurnSpread('next')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF6E] text-[#14100C] hover:bg-[#E2C58E] disabled:opacity-35 text-xs font-semibold transition-colors"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive Page Scrubber Slider & Direct Page Input */}
          <div className="flex flex-1 min-w-[220px] max-w-md items-center gap-3">
            <span className="font-mono text-xs text-[#D4AF6E] whitespace-nowrap tabular-nums" data-testid="book-page-indicator">
              Page {readerMode === 'pdf' ? oddAnchor : leftPage.pageNumber} / {totalPages}
            </span>
            <input
              type="range"
              aria-label="Page scrubber slider"
              min={1}
              max={totalPages}
              value={readerMode === 'pdf' ? oddAnchor : leftPage.pageNumber}
              onChange={(e) => jumpToPage(Number(e.target.value))}
              className="flex-1 accent-[#D4AF6E] cursor-pointer"
            />
            <form
              className="flex items-center gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(gotoInput);
                if (Number.isFinite(parsed) && parsed >= 1) {
                  jumpToPage(parsed);
                  setGotoInput('');
                }
              }}
            >
              <input
                type="number"
                min={1}
                max={totalPages}
                value={gotoInput}
                onChange={(e) => setGotoInput(e.target.value)}
                data-testid="book-goto-page-input"
                placeholder="Go"
                className="w-14 rounded-md border border-white/15 bg-black/45 px-2 py-1 text-center font-mono text-xs text-white placeholder:text-white/40 focus:border-[#D4AF6E] focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="book-place-desk"
              onClick={() => {
                onPlaceOnDesk(book.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C8A464]/45 bg-[#C8A464]/14 text-[#E5C98E] hover:bg-[#C8A464]/22 text-xs font-medium transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              {isSeated ? 'Place on Desk' : 'Keep in Hand'}
            </button>
            <button
              type="button"
              data-testid="book-return-shelf"
              onClick={() => {
                onReturnToShelf(book.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/6 hover:bg-rose-500/20 hover:border-rose-400/40 text-xs font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
