"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Props = {
  images: string[];
  alt: string;
  photoOf: string;
  zoomHint: string;
  prevLabel: string;
  nextLabel: string;
  zoomInLabel: string;
  zoomOutLabel: string;
  largerViewLabel: string;
  closeLabel: string;
};

type Point = { x: number; y: number };

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const ZOOM_STEP = 1.6;

function clampScale(n: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, n));
}

export default function ArtifactGallery({
  images,
  alt,
  photoOf,
  zoomHint,
  prevLabel,
  nextLabel,
  zoomInLabel,
  zoomOutLabel,
  largerViewLabel,
  closeLabel,
}: Props) {
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [lightbox, setLightbox] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [dragging, setDragging] = useState(false);

  const scaleRef = useRef(scale);
  const offsetRef = useRef(offset);
  scaleRef.current = scale;
  offsetRef.current = offset;

  const pinchRef = useRef<{ startDist: number; startScale: number } | null>(null);
  const panRef = useRef<{
    pointerId: number;
    origin: Point;
    startOffset: Point;
  } | null>(null);
  const swipeRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastTapRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const activePointers = useRef(new Set<number>());
  const inlineStageRef = useRef<HTMLDivElement | null>(null);
  const lightStageRef = useRef<HTMLDivElement | null>(null);
  const inlineImgRef = useRef<HTMLImageElement | null>(null);
  const lightImgRef = useRef<HTMLImageElement | null>(null);

  const clampOffset = useCallback((next: Point, nextScale = scaleRef.current): Point => {
    if (nextScale <= 1.05) return { x: 0, y: 0 };
    const stage = lightbox ? lightStageRef.current : inlineStageRef.current;
    const img = lightbox ? lightImgRef.current : inlineImgRef.current;
    if (!stage || !img) return next;
    const stageW = stage.clientWidth;
    const stageH = stage.clientHeight;
    const baseW = img.clientWidth;
    const baseH = img.clientHeight;
    if (!stageW || !stageH || !baseW || !baseH) return next;
    const scaledW = baseW * nextScale;
    const scaledH = baseH * nextScale;
    const maxX = Math.max(0, (scaledW - stageW) / 2);
    const maxY = Math.max(0, (scaledH - stageH) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, next.x)),
      y: Math.min(maxY, Math.max(-maxY, next.y)),
    };
  }, [lightbox]);

  const count = images.length;
  const current = images[Math.min(index, Math.max(0, count - 1))] || images[0];
  const zoomed = scale > 1.05;

  useEffect(() => {
    setMounted(true);
  }, []);

  const imagesKey = images.join("|");
  useEffect(() => {
    setIndex(0);
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setLightbox(false);
    setDragging(false);
  }, [imagesKey]);

  useEffect(() => {
    if (!lightbox) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [lightbox]);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setDragging(false);
  }, []);

  const go = useCallback(
    (dir: -1 | 1) => {
      if (count < 2) return;
      setIndex((i) => (i + dir + count) % count);
      resetZoom();
    },
    [count, resetZoom],
  );

  const setZoomAround = useCallback((nextScale: number) => {
    const next = clampScale(nextScale);
    setScale(next);
    setOffset((prev) => clampOffset(next <= 1.05 ? { x: 0, y: 0 } : prev, next));
  }, [clampOffset]);

  const toggleZoom = useCallback(() => {
    if (scaleRef.current > 1.05) {
      resetZoom();
    } else {
      setZoomAround(ZOOM_STEP);
    }
  }, [resetZoom, setZoomAround]);

  const zoomBy = useCallback(
    (factor: number) => {
      setZoomAround(scaleRef.current * factor);
    },
    [setZoomAround],
  );

  const openLightbox = () => {
    setLightbox(true);
    resetZoom();
  };

  const closeLightbox = () => {
    setLightbox(false);
    resetZoom();
  };

  // Non-passive wheel so preventDefault works for zoom
  useEffect(() => {
    const nodes = [inlineStageRef.current, lightStageRef.current].filter(
      Boolean,
    ) as HTMLDivElement[];
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setZoomAround(scaleRef.current * factor);
    };
    for (const node of nodes) {
      node.addEventListener("wheel", onWheel, { passive: false });
    }
    return () => {
      for (const node of nodes) {
        node.removeEventListener("wheel", onWheel);
      }
    };
  }, [lightbox, setZoomAround]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    activePointers.current.add(e.pointerId);

    if (activePointers.current.size > 1 || pinchRef.current) {
      panRef.current = null;
      swipeRef.current = null;
      setDragging(false);
      return;
    }

    const point = { x: e.clientX, y: e.clientY };

    if (scaleRef.current > 1.05) {
      panRef.current = {
        pointerId: e.pointerId,
        origin: point,
        startOffset: offsetRef.current,
      };
      swipeRef.current = null;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }

    swipeRef.current = { x: point.x, y: point.y, t: Date.now() };
    panRef.current = null;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panRef.current || panRef.current.pointerId !== e.pointerId) return;
    if (scaleRef.current <= 1.05) return;
    e.preventDefault();
    setOffset(
      clampOffset({
        x: panRef.current.startOffset.x + (e.clientX - panRef.current.origin.x),
        y: panRef.current.startOffset.y + (e.clientY - panRef.current.origin.y),
      }),
    );
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(e.pointerId);

    if (panRef.current?.pointerId === e.pointerId) {
      panRef.current = null;
      setDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      return;
    }

    if (swipeRef.current && scaleRef.current <= 1.05 && count > 1) {
      const dx = e.clientX - swipeRef.current.x;
      const dy = e.clientY - swipeRef.current.y;
      const dt = Date.now() - swipeRef.current.t;
      if (dt < 600 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        go(dx < 0 ? 1 : -1);
        swipeRef.current = null;
        lastTapRef.current = null;
        return;
      }
    }

    // Double-tap (touch only; mouse uses onDoubleClick)
    if (
      e.pointerType === "touch" &&
      swipeRef.current &&
      scaleRef.current <= 1.05
    ) {
      const dx = Math.abs(e.clientX - swipeRef.current.x);
      const dy = Math.abs(e.clientY - swipeRef.current.y);
      const dt = Date.now() - swipeRef.current.t;
      if (dx < 14 && dy < 14 && dt < 320) {
        const prev = lastTapRef.current;
        const now = { t: Date.now(), x: e.clientX, y: e.clientY };
        if (
          prev &&
          now.t - prev.t < 340 &&
          Math.abs(now.x - prev.x) < 30 &&
          Math.abs(now.y - prev.y) < 30
        ) {
          toggleZoom();
          lastTapRef.current = null;
        } else {
          lastTapRef.current = now;
        }
      }
    }

    swipeRef.current = null;
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      pinchRef.current = { startDist: dist, startScale: scaleRef.current };
      panRef.current = null;
      swipeRef.current = null;
      setDragging(false);
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      e.preventDefault();
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const next = clampScale(
        (pinchRef.current.startScale * dist) / pinchRef.current.startDist,
      );
      setScale(next);
      setOffset((prev) => clampOffset(next <= 1.05 ? { x: 0, y: 0 } : prev, next));
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) pinchRef.current = null;
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    toggleZoom();
  };

  const counterText = photoOf
    .replace("{i}", String(index + 1))
    .replace("{n}", String(count));

  const stageHandlers = {
    onPointerDown,
    onPointerMove,
    onPointerUp: endPointer,
    onPointerCancel: endPointer,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onDoubleClick,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };

  const imageStyle = {
    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
  };

  return (
    <div className="artifact-gallery">
      <div className="artifact-frame">
        <div
          ref={inlineStageRef}
          className={`gallery-stage ${zoomed ? "is-zoomed" : ""} ${dragging ? "is-dragging" : ""}`}
          {...stageHandlers}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={inlineImgRef}
            src={current}
            alt={alt}
            className="artifact-image"
            draggable={false}
            style={imageStyle}
          />
        </div>
        <div className="gallery-chrome">
          {count > 1 && (
            <>
              <button
                type="button"
                className="gallery-nav gallery-nav--prev"
                onClick={() => go(-1)}
                aria-label={prevLabel}
              >
                ‹
              </button>
              <button
                type="button"
                className="gallery-nav gallery-nav--next"
                onClick={() => go(1)}
                aria-label={nextLabel}
              >
                ›
              </button>
              <p className="gallery-counter">{counterText}</p>
            </>
          )}
          <div className="gallery-zoom-tools">
            <button
              type="button"
              className="gallery-zoom-btn"
              onClick={() => zoomBy(1 / ZOOM_STEP)}
              aria-label={zoomOutLabel}
              disabled={scale <= MIN_SCALE + 0.01}
            >
              −
            </button>
            <button
              type="button"
              className="gallery-zoom-btn"
              onClick={() => zoomBy(ZOOM_STEP)}
              aria-label={zoomInLabel}
            >
              ＋
            </button>
            <button
              type="button"
              className="gallery-zoom-btn gallery-zoom-btn--expand"
              onClick={openLightbox}
              aria-label={largerViewLabel}
              title={largerViewLabel}
            >
              ⛶
            </button>
          </div>
        </div>
        {!zoomed && <p className="gallery-hint">{zoomHint}</p>}
      </div>

      {mounted &&
        lightbox &&
        createPortal(
          <div
            className="gallery-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={alt}
          >
            <div className="gallery-lightbox__top">
              <div className="gallery-lightbox__zoom">
                <button
                  type="button"
                  className="gallery-zoom-btn"
                  onClick={() => zoomBy(1 / ZOOM_STEP)}
                  aria-label={zoomOutLabel}
                >
                  −
                </button>
                <button
                  type="button"
                  className="gallery-zoom-btn"
                  onClick={() => zoomBy(ZOOM_STEP)}
                  aria-label={zoomInLabel}
                >
                  ＋
                </button>
              </div>
              <button
                type="button"
                className="gallery-lightbox__close"
                onClick={closeLightbox}
                aria-label={closeLabel}
              >
                ✕
              </button>
            </div>
            <div
              ref={lightStageRef}
              className={`gallery-stage gallery-stage--lightbox ${zoomed ? "is-zoomed" : ""} ${dragging ? "is-dragging" : ""}`}
              {...stageHandlers}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={lightImgRef}
                src={current}
                alt={alt}
                className="artifact-image artifact-image--lightbox"
                draggable={false}
                style={imageStyle}
              />
            </div>
            {count > 1 && (
              <div className="gallery-lightbox__bar">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => go(-1)}
                  aria-label={prevLabel}
                >
                  ‹
                </button>
                <span>{counterText}</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => go(1)}
                  aria-label={nextLabel}
                >
                  ›
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
