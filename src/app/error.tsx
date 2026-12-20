"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap py-16">
      <h1>That didn’t load.</h1>
      <button className="btn primary mt-6" onClick={() => reset()}>
        Try again
      </button>
    </main>
  );
}
