import Link from 'next/link';

/**
 * Reached only for paths outside the locale segment, where no translations are
 * loaded. Kept deliberately plain and in English for that reason.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '100dvh',
          margin: 0,
          background: '#FCF9F2',
          color: '#17120E',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        <div>
          <p style={{ fontSize: '3rem', fontWeight: 800, color: '#D22B27', margin: 0 }}>404</p>
          <h1 style={{ fontSize: '1.25rem', marginTop: '0.5rem' }}>Page not found</h1>
          <p style={{ marginTop: '0.5rem' }}>
            <Link href="/" style={{ color: '#0C6B57', fontWeight: 600 }}>
              Go to the home page
            </Link>
          </p>
        </div>
      </body>
    </html>
  );
}
