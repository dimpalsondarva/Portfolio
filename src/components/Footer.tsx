import { PROFILE } from '../data/portfolio';

export default function Footer() {
  return (
    <footer>
      <div className="container foot">
        <span>© 2026 {PROFILE.name}</span>
        <nav className="foot-links" aria-label="Footer">
          <a href="/about/">About</a>
          <a href="/contact/">Contact</a>
          <a href="/llms.txt">llms.txt</a>
        </nav>
      </div>
    </footer>
  );
}
