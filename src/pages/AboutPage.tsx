import Navbar from '../components/Navbar';
import About from '../components/About';
import Education from '../components/Education';
import Skills from '../components/Skills';
import Projects from '../components/Projects';
import Footer from '../components/Footer';
import { PROFILE } from '../data/portfolio';

export default function AboutPage() {
  return (
    <div className="page-shell">
      <Navbar />
      <main id="top">
        <header className="hero">
          <p className="eyebrow">About</p>
          <h1>
            About <em>{PROFILE.name}</em>
          </h1>
          <p className="subtitle">{PROFILE.aboutPageIntro}</p>
        </header>
        <About showHeading={false} />
        <Education />
        <Skills />
        <Projects />
      </main>
      <Footer />
    </div>
  );
}
