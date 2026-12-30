import { useEffect, useRef, useState } from 'react';
import { BOX_PANELS, FILMS } from '../data/portfolio';
import type { BoxLink, BoxPanel, Film, KeyDef } from '../data/portfolio';
import { paintKeyArtwork } from '../lib/glass-keys';

interface KeyDialogProps {
  open: boolean;
  keyDef: KeyDef | null;
  onClose: () => void;
}

type Slide =
  | { kind: 'film'; film: Film }
  | { kind: 'panel'; panel: BoxPanel; keyDef: KeyDef };

function slidesFor(keyDef: KeyDef | null): Slide[] {
  if (!keyDef) return [];
  if (keyDef.action === 'films') return FILMS.map((film) => ({ kind: 'film' as const, film }));
  return (BOX_PANELS[keyDef.id] ?? []).map((panel) => ({ kind: 'panel' as const, panel, keyDef }));
}

export default function KeyDialog({ open, keyDef, onClose }: KeyDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const artRef = useRef<HTMLCanvasElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const keyId = keyDef?.id ?? '';
  const isFilms = keyDef?.action === 'films';
  const slides = slidesFor(keyDef);
  const slide = slides[index] ?? slides[0];

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // Start from the first slide whenever a different box opens or closes.
  useEffect(() => {
    setIndex(0);
    setPaused(false);
  }, [keyId, open]);

  // Open and close the native modal dialog, remembering where focus came from.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      const active = document.activeElement;
      restoreRef.current = active instanceof HTMLElement ? active : null;
      if (!dialog.open) {
        dialog.showModal();
        // Hold focus on the dialog itself so the stage toggle does not start outlined.
        dialog.focus({ preventScroll: true });
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Load only the current film while the dialog is open; release it on close.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const film = isFilms ? FILMS[index] : undefined;
    if (!open || !film) {
      video.pause();
      video.removeAttribute('src');
      video.removeAttribute('poster');
      video.load();
      return;
    }
    video.muted = true;
    video.defaultMuted = true;
    video.pause();
    video.poster = film.poster;
    video.src = film.src;
    video.load();
    const started = video.play();
    if (started) started.catch(() => setPaused(true));
  }, [open, keyId, index, isFilms]);

  // Paint the key's artwork behind its details whenever an info slide is shown.
  useEffect(() => {
    if (!open || !keyDef || isFilms) return;
    const canvas = artRef.current;
    if (!canvas) return;
    paintKeyArtwork(canvas, keyDef);
  }, [open, keyDef, index, isFilms]);

  const stopPlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
  };

  const handleNativeClose = () => {
    stopPlayback();
    setPaused(false);
    setIndex(0);
    closeRef.current();
    const target = restoreRef.current;
    restoreRef.current = null;
    if (target && document.contains(target)) {
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  };

  const close = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    else closeRef.current();
  };

  const next = () => {
    setPaused(false);
    setIndex((value) => (value + 1) % Math.max(slides.length, 1));
  };

  const togglePlayback = () => {
    if (slide?.kind !== 'film') {
      setPaused((value) => !value);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      setPaused(false);
      const started = video.play();
      if (started) started.catch(() => setPaused(true));
    } else {
      video.pause();
      setPaused(true);
    }
  };

  const title = slide ? (slide.kind === 'film' ? slide.film.title : slide.panel.title) : '';
  const meta = slide ? (slide.kind === 'film' ? slide.film.meta : slide.panel.meta) : '';
  const description = slide ? (slide.kind === 'film' ? slide.film.description : slide.panel.description) : '';
  const link: BoxLink | null = slide
    ? slide.kind === 'film'
      ? { label: 'Source', href: slide.film.source, external: true }
      : slide.panel.link
    : null;

  return (
    <dialog
      ref={dialogRef}
      className="film-dialog"
      tabIndex={-1}
      aria-labelledby="film-dialog-title"
      onClose={handleNativeClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {slide && (
        <div className="film-frame">
          {slide.kind === 'film' ? (
            <video
              ref={videoRef}
              className="film-video"
              playsInline
              muted
              loop
              preload="none"
              aria-label={`${slide.film.title} preview, click to ${paused ? 'play' : 'pause'}`}
              onClick={togglePlayback}
              onPlay={() => setPaused(false)}
              onPause={() => setPaused(true)}
            />
          ) : (
            <div className={`box-stage${paused ? ' is-paused' : ''}`}>
              <canvas ref={artRef} className="box-art" aria-hidden="true" />
              <div className="box-scrim" aria-hidden="true" />
              <div className="box-panel" key={`${slide.keyDef.id}-${index}`}>
                <p className="box-kicker">
                  <span className="box-letter" aria-hidden="true">
                    {slide.keyDef.letter}
                  </span>
                  {slide.keyDef.title}
                  <span>{slide.keyDef.sub}</span>
                </p>
                <dl className="box-details">
                  {slide.panel.details.map((detail) => (
                    <div className="box-detail" key={detail.label}>
                      <dt>{detail.label}</dt>
                      <dd>{detail.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <button
                type="button"
                className="box-toggle"
                aria-label={`${slide.panel.title} details, click to ${paused ? 'resume' : 'pause'} motion`}
                onClick={togglePlayback}
              />
              <span className="box-paused" aria-hidden="true" data-on={paused ? '' : undefined}>
                Paused
              </span>
            </div>
          )}
          <div className="film-strip">
            <div className="film-copy">
              <p className="film-title">
                <b id="film-dialog-title">{title}</b>
                <span>{meta}</span>
              </p>
              <p className="film-desc">{description}</p>
            </div>
            <div className="film-actions">
              {link && (
                <a
                  href={link.href}
                  {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {link.label}
                </a>
              )}
              <button type="button" onClick={close}>
                Close
              </button>
              <button type="button" onClick={next}>
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
