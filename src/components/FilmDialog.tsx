import { useEffect, useRef, useState } from 'react';
import type { Film } from '../data/portfolio';

interface FilmDialogProps {
  open: boolean;
  films: Film[];
  onClose: () => void;
}

export default function FilmDialog({ open, films, onClose }: FilmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const film = films[index] ?? films[0];

  // Open and close the native modal dialog, remembering where focus came from.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      const active = document.activeElement;
      restoreRef.current = active instanceof HTMLElement ? active : null;
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Load only the current film while the dialog is open; release it on close.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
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
  }, [open, film]);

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
    setIndex((value) => (value + 1) % Math.max(films.length, 1));
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      setPaused(false);
      const started = video.play();
      if (started) started.catch(() => setPaused(true));
    } else {
      video.pause();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="film-dialog"
      aria-labelledby="film-dialog-title"
      onClose={handleNativeClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {film && (
        <div className="film-frame">
          <video
            ref={videoRef}
            className="film-video"
            playsInline
            muted
            loop
            preload="none"
            aria-label={`${film.title} preview, click to ${paused ? 'play' : 'pause'}`}
            onClick={togglePlayback}
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
          />
          <div className="film-strip">
            <div className="film-copy">
              <p className="film-title">
                <b id="film-dialog-title">{film.title}</b>
                <span>{film.meta}</span>
              </p>
              <p className="film-desc">{film.description}</p>
            </div>
            <div className="film-actions">
              <a href={film.source} target="_blank" rel="noopener noreferrer">
                Source
              </a>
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
