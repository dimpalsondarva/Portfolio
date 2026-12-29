import Navbar from '../components/Navbar';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import { PROFILE } from '../data/portfolio';

export default function ContactPage() {
  return (
    <>
      <Navbar isHome={false} />
      <main id="top">
        <header className="hero container relative overflow-hidden">
          <p className="eyebrow">Contact</p>
          <h1>
            Contact <em>{PROFILE.name}</em>
          </h1>
          <p className="subtitle">{PROFILE.contactPageIntro}</p>
        </header>
        <Contact showHeading={false} />
      </main>
      <Footer />
    </>
  );
}
