import { Noto_Sans_JP, Shippori_Mincho } from 'next/font/google';
import 'katex/dist/katex.min.css';
import '../styles/globals.css';
import NavBar from '../components/NavBar';
import PetalField from '../components/PetalField';

const displayFont = Shippori_Mincho({ weight: ['400', '600', '700'], subsets: ['latin'], display: 'swap' });
const bodyFont = Noto_Sans_JP({ weight: ['300', '400', '500'], subsets: ['latin'], display: 'swap' });

export default function MyApp({ Component, pageProps }) {
  return (
    <>
      <style jsx global>{`
        :root {
          --font-display: ${displayFont.style.fontFamily}, serif;
          --font-body: ${bodyFont.style.fontFamily}, sans-serif;
        }
      `}</style>
      <a className="skip-link" href="#main">Skip to main content</a>
      <PetalField />
      <NavBar />
      <main id="main" className="main-content" tabIndex={-1}>
        <Component {...pageProps} />
      </main>
    </>
  );
}
