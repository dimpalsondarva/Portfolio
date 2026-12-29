import { PROFILE } from '../data/portfolio';
import HeroWaves from './HeroWaves';

export default function Hero() {
  return (
    <section className="hero container relative overflow-hidden">
      <HeroWaves />
      <div className="relative z-10">
      <p className="eyebrow">
        Available for opportunities • 3rd Semester
      </p>
      <h1>
        {PROFILE.firstName} <em>{PROFILE.lastName}</em>
        <span className="sr-only"> — Student Portfolio</span>
      </h1>
      <p className="subtitle">{PROFILE.intro}</p>
      <div className="hero-actions">
        <a href="#projects" className="btn btn-dark">
          View Work
        </a>
        <a href="#contact" className="btn btn-light">
          Get in Touch
        </a>
      </div>
      <div className="hero-meta">
        <div>
          <strong>Currently</strong>
          <span>
            3rd Semester, {PROFILE.university}
          </span>
        </div>
        <div>
          <strong>Focus</strong>
          <span>React • TypeScript • Design</span>
        </div>
        <div>
          <strong>Location</strong>
          <span>{PROFILE.location}</span>
        </div>
      </div>
      </div>
    </section>
  );
}
