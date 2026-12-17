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
};

type Point = { x: number; y: number };

export default function ArtifactGallery({
  images,
  alt,
  photoOf,
  zoomHint,
  prevLabel,
  nextLabel,
}: Props) {
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [lightbox, setLightbox] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const pinchRef = useRef<{
    startDist: number;
    startScale: number;
    last?: Point;
  } | null>(null);
  const panRef = useRef<{ origin: Point; startOffset: Point } | null>(null);
  const swipeRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const count = images.length;
  const current = images[Math.min(index, Math.max(0, count - 1))] || images[0];

  const imagesKey = images.join("|");
  useEffect(() => {
    setIndex(0);
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setLightbox(false);
  }, [imagesKey]);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const go = useCallback(
    (dir: -1 | 1) => {
      if (count < 2) return;
      setIndex((i) => (i + dir + count) % count);
      resetZoom();
    },
    [count, resetZoom],
  );

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      pinchRef.current = { startDist: dist, startScale: scale };
      panRef.current = null;
      swipeRef.current = null;
      return;
    }
    if (e.touches.length === 1) {
      const t = e.touches[0];
      if (scale > 1.05) {
        panRef.current = {
          origin: { x: t.clientX, y: t.clientY },
          startOffset: offset,
        };
      } else {
        swipeRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
      }
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      e.preventDefault();
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const next = Math.min(
        4,
        Math.max(1, (pinchRef.current.startScale * dist) / pinchRef.current.startDist),
      );
      setScale(next);
      if (next <= 1.05) setOffset({ x: 0, y: 0 });
      return;
    }
    if (e.touches.length === 1 && panRef.current && scale > 1.05) {
      e.preventDefault();
      const t = e.touches[0];
      setOffset({
        x: panRef.current.startOffset.x + (t.clientX - panRef.current.origin.x),
        y: panRef.current.startOffset.y + (t.clientY - panRef.current.origin.y),
      });
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) pinchRef.current = null;
    if (e.touches.length === 0) {
      if (swipeRef.current && scale <= 1.05 && count > 1) {
        const dx = (e.changedTouches[0]?.clientX ?? 0) - swipeRef.current.x;
        const dy = (e.changedTouches[0]?.clientY ?? 0) - swipeRef.current.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          go(dx < 0 ? 1 : -1);
        }
      }
      panRef.current = null;
      swipeRef.current = null;
    }
  };

  const toggleZoomClick = () => {
    if (scale > 1.05) {
      resetZoom();
    } else {
      setScale(2.2);
      setOffset({ x: 0, y: 0 });
    }
  };

  const openLightbox = () => {
    setLightbox(true);
    resetZoom();
  };

  const stage = (
    <div
      className={`gallery-stage ${scale > 1.05 ? "is-zoomed" : ""}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onDoubleClick={(e) => {
        e.preventDefault();
        toggleZoomClick();
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={current}
        alt={alt}
        className="artifact-image"
        draggable={false}
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        }}
      />
    </div>
  );

  return (
    <div className="artifact-gallery">
      <div className="artifact-frame">
        {stage}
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
              <p className="gallery-counter">
                {photoOf
                  .replace("{i}", String(index + 1))
                  .replace("{n}", String(count))}
              </p>
            </>
          )}
          <button
            type="button"
            className="gallery-zoom-btn"
            onClick={openLightbox}
            aria-label={zoomHint}
          >
            ＋
          </button>
        </div>
        <p className="gallery-hint">{zoomHint}</p>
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
            <button
              type="button"
              className="gallery-lightbox__close"
              onClick={() => {
                setLightbox(false);
                resetZoom();
              }}
            >
              ✕
            </button>
            <div
              className={`gallery-stage gallery-stage--lightbox ${scale > 1.05 ? "is-zoomed" : ""}`}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              onDoubleClick={(e) => {
                e.preventDefault();
                toggleZoomClick();
              }}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setLightbox(false);
                  resetZoom();
                }
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current}
                alt={alt}
                className="artifact-image artifact-image--lightbox"
                draggable={false}
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                }}
              />
            </div>
            {count > 1 && (
              <div className="gallery-lightbox__bar">
                <button type="button" className="btn btn-ghost" onClick={() => go(-1)}>
                  ‹
                </button>
                <span>
                  {photoOf
                    .split("{i}")
                    .join(String(index + 1))
                    .split("{n}")
                    .join(String(count))}
                </span>
                <button type="button" className="btn btn-ghost" onClick={() => go(1)}>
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
