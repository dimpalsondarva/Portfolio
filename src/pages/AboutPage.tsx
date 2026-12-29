import Navbar from '../components/Navbar';
import About from '../components/About';
import Education from '../components/Education';
import Skills from '../components/Skills';
import Footer from '../components/Footer';
import { PROFILE } from '../data/portfolio';

export default function AboutPage() {
  return (
    <>
      <Navbar isHome={false} />
      <main id="top">
        <header className="hero container relative overflow-hidden">
          <p className="eyebrow">About</p>
          <h1>
            About <em>{PROFILE.name}</em>
          </h1>
          <p className="subtitle">{PROFILE.aboutPageIntro}</p>
        </header>
        <About showHeading={false} />
        <Education />
        <Skills />
      </main>
      <Footer />
    </>
  );
}
