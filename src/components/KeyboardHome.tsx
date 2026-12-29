import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, MouseEvent, PointerEvent } from 'react';
import { PROFILE, SOCIALS } from '../data/portfolio';
import { playKeyboardRun, playKeyNote } from '../lib/piano';
import {
  playVandeMataram,
  VANDE_MATARAM_DURATION,
  VANDE_MATARAM_LYRICS,
} from '../lib/vandeMataram';

const KEYS = [
  {
    letter: 'D',
    title: 'About',
    sub: 'Student',
    href: '/about/',
    saysTitle: 'About',
    says: PROFILE.aboutLead,
  },
  {
    letter: 'I',
    title: 'Education',
    sub: 'Dr. Subhash University',
    href: '/about/#education',
    saysTitle: 'Education',
    says: "Bachelor's, 3rd semester at Dr. Subhash University in Gujarat, India (2024 - Present), building foundations in computer studies, design thinking and the web.",
  },
  {
    letter: 'M',
    title: 'Skills',
    sub: 'React & TypeScript',
    href: '/about/#skills',
    saysTitle: 'Skills',
    says: 'HTML, CSS and basic JavaScript, moving into React, TypeScript and Vite. Tools I use: VS Code, Git, GitHub and Canva.',
  },
  {
    letter: 'P',
    title: 'Projects',
    sub: 'Portfolio v2',
    href: '/about/#projects',
    saysTitle: 'Projects',
    says: 'Personal Portfolio v2 is live. A semester mini project and design explorations are coming soon.',
  },
  {
    letter: 'A',
    title: 'Instagram',
    sub: '@dimpal__.11',
    href: 'https://www.instagram.com/dimpal__.11',
    external: true,
    saysTitle: 'Instagram',
    says: 'UI experiments, layouts and everyday learning, posted as I go.',
  },
  {
    letter: 'L',
    title: 'Contact',
    sub: "Let's talk",
    href: '/contact/',
    saysTitle: 'Contact',
    says: 'Open to internships, collaboration and mentorship. Reach out on GitHub, LinkedIn or Instagram.',
  },
];

type KeyItem = (typeof KEYS)[number];

const SOCIAL_PATHS: Record<string, string> = {
  GitHub:
    'M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.15c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.75 2.69 1.25 3.35.95.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12v3.15c0 .3.2.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z',
  LinkedIn:
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  Instagram:
    'M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.8 3.8 0 0 1-1.38-.9 3.8 3.8 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2Zm0 1.8c-3.15 0-3.5.01-4.74.07-1.14.05-1.76.24-2.17.4-.55.21-.94.47-1.35.88-.41.41-.67.8-.88 1.35-.16.41-.35 1.03-.4 2.17C2.4 8.5 2.4 8.85 2.4 12s0 3.5.06 4.74c.05 1.14.24 1.76.4 2.17.21.55.47.94.88 1.35.41.41.8.67 1.35.88.41.16 1.03.35 2.17.4 1.24.06 1.59.06 4.74.06s3.5 0 4.74-.06c1.14-.05 1.76-.24 2.17-.4.55-.21.94-.47 1.35-.88.41-.41.67-.8.88-1.35.16-.41.35-1.03.4-2.17.06-1.24.06-1.59.06-4.74s0-3.5-.06-4.74c-.05-1.14-.24-1.76-.4-2.17a3.6 3.6 0 0 0-.88-1.35 3.6 3.6 0 0 0-1.35-.88c-.41-.16-1.03-.35-2.17-.4C15.5 4.01 15.15 4 12 4Zm0 3.06a4.94 4.94 0 1 1 0 9.88 4.94 4.94 0 0 1 0-9.88Zm0 1.8a3.14 3.14 0 1 0 0 6.28 3.14 3.14 0 0 0 0-6.28Zm5.15-2.1a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Z',
};

export default function KeyboardHome() {
  const [active, setActive] = useState<string | null>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [lyric, setLyric] = useState<string | null>(null);
  const jumpTimer = useRef<number | null>(null);
  const navTimer = useRef<number | null>(null);
  const lyricTimers = useRef<number[]>([]);
  const rippleId = useRef(0);
  const keysRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    return () => {
      if (jumpTimer.current) window.clearTimeout(jumpTimer.current);
      if (navTimer.current) window.clearTimeout(navTimer.current);
      lyricTimers.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const pointerEnter = (event: PointerEvent<HTMLElement>, letter: string) => {
    if (event.pointerType !== 'touch') setActive(letter);
  };

  const focusKey = (event: FocusEvent<HTMLElement>, letter: string) => {
    if (event.currentTarget.matches(':focus-visible')) setActive(letter);
  };

  const playKeys = () => {
    const keys = keysRef.current;
    if (!keys) return;
    if (jumpTimer.current) window.clearTimeout(jumpTimer.current);
    keys.classList.remove('jump');
    void keys.offsetWidth;
    keys.classList.add('jump');
    jumpTimer.current = window.setTimeout(() => keys.classList.remove('jump'), 1000);
  };

  const onKeyClick = (event: MouseEvent<HTMLAnchorElement>, key: KeyItem) => {
    if (key.external) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const href = key.href;
    if (navTimer.current) window.clearTimeout(navTimer.current);
    navTimer.current = window.setTimeout(() => {
      navTimer.current = null;
      window.location.assign(href);
    }, 170);
  };

  const onPhotoClick = () => {
    playKeyboardRun();
    playKeys();
  };

  const clearLyricTimers = () => {
    lyricTimers.current.forEach((timer) => window.clearTimeout(timer));
    lyricTimers.current = [];
  };

  const playVande = () => {
    clearLyricTimers();
    playVandeMataram();
    setLyric(VANDE_MATARAM_LYRICS[0].text);
    VANDE_MATARAM_LYRICS.slice(1).forEach((line) => {
      lyricTimers.current.push(window.setTimeout(() => setLyric(line.text), line.at * 1000));
    });
    lyricTimers.current.push(
      window.setTimeout(() => setLyric(null), VANDE_MATARAM_DURATION * 1000),
    );
  };

  const addRipple = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX ? event.clientX - rect.left : rect.width / 2;
    const y = event.clientY ? event.clientY - rect.top : rect.height / 2;
    rippleId.current += 1;
    const id = rippleId.current;
    setRipples((current) => [...current.slice(-4), { id, x, y }]);
  };

  return (
    <div className="home">
      <div className="top">
        <div className="says" data-on={active ? '' : undefined}>
          <div className="me">
            <h1>{PROFILE.name}</h1>
            <p>
              I&apos;m a 3rd-semester student at <a href="/about/">{PROFILE.university}</a> in Gujarat, India,
              learning React, TypeScript and modern web design.
            </p>
            <p>
              I build simple, clean interfaces and am open to internships, collaboration and mentorship. Find me
              on <a href="https://github.com/dimpalsondarva" target="_blank" rel="noopener">GitHub</a>,{' '}
              <a href="https://www.linkedin.com/in/dimpal-sondarva" target="_blank" rel="noopener">LinkedIn</a> or
              through the <a href="/contact/">contact page</a>.
            </p>
          </div>
          {KEYS.map((key) => (
            <div
              key={key.letter}
              className="one"
              data-for={key.letter}
              data-on={active === key.letter ? '' : undefined}
              aria-hidden={active === key.letter ? undefined : true}
            >
              <b>{key.saysTitle}</b>
              <p>{key.says}</p>
            </div>
          ))}
          <div
            className="one"
            data-for="space"
            data-on={active === 'space' ? '' : undefined}
            aria-hidden={active === 'space' ? undefined : true}
          >
            <b>Vande Mataram</b>
            <p>India&apos;s national song, played softly on the piano. Press the space bar to listen.</p>
          </div>
        </div>

        <button
          className="photo"
          type="button"
          aria-label="Dimpal Sondarva, play all six keys"
          onClick={onPhotoClick}
        >
          <img src="/avatar.svg" width={480} height={480} alt="Dimpal Sondarva" />
        </button>
      </div>

      <ul className="keys" ref={keysRef}>
        {KEYS.map((key, index) => (
          <li key={key.letter}>
            <a
              className={`key key--${key.letter.toLowerCase()}`}
              href={key.href}
              style={{ '--i': index } as CSSProperties}
              {...(key.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              aria-label={`${key.title}, ${key.sub}`}
              onPointerEnter={(event) => pointerEnter(event, key.letter)}
              onPointerLeave={() => setActive(null)}
              onPointerDown={(event) => {
                if (event.button === 0) playKeyNote(key.letter);
              }}
              onKeyDown={(event) => {
                if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) playKeyNote(key.letter);
              }}
              onFocus={(event) => focusKey(event, key.letter)}
              onBlur={() => setActive(null)}
              onClick={(event) => onKeyClick(event, key)}
            >
              <span className="key-letter">{key.letter}</span>
            </a>
            <div className="label">
              {key.title}
              <span>{key.sub}</span>
            </div>
          </li>
        ))}
      </ul>

      <div className="under">
        <nav className="social" aria-label="Elsewhere">
          {SOCIALS.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer me"
              aria-label={social.label}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d={SOCIAL_PATHS[social.label]} />
              </svg>
            </a>
          ))}
        </nav>

        <div className="spot">
          <button
            className="space"
            type="button"
            aria-label="Play Vande Mataram"
            onPointerEnter={(event) => pointerEnter(event, 'space')}
            onPointerLeave={() => setActive(null)}
            onPointerDown={(event) => {
              if (event.button === 0) playVande();
            }}
            onKeyDown={(event) => {
              if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) playVande();
            }}
            onFocus={(event) => focusKey(event, 'space')}
            onBlur={() => setActive(null)}
            onClick={addRipple}
          >
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                className="ripple"
                style={{ left: ripple.x, top: ripple.y }}
                onAnimationEnd={() => setRipples((current) => current.filter((item) => item.id !== ripple.id))}
              />
            ))}
          </button>
          <div className="label">
            Vande Mataram
            <span>Press to play</span>
          </div>
          <div className={`vande-lyrics ${lyric ? 'show' : ''}`} aria-live="polite" aria-atomic="true">
            {lyric ?? '\u00A0'}
          </div>
        </div>
      </div>
    </div>
  );
}
