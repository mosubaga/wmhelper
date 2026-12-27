import Head from 'next/head';
import Link from 'next/link';

// Old address of the statistics page, kept so that existing links still lead somewhere
export default function StatisticsMoved() {
  return (
    <>
      <Head>
        <title>Statistics has moved - MathHelper</title>
        <meta name="robots" content="noindex" />
      </Head>

      <div className="page-header">
        <h1>Statistics <span>has moved</span></h1>
        <p className="mb-3">The statistics tools are ready to use on their new page.</p>
        <Link href="/stats/" className="sakura-btn sakura-btn-primary">Open Statistics</Link>
      </div>
    </>
  );
}
