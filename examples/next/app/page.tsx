import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>Tyre shop</h1>
      <p>
        <Link href="/book">Book a visit</Link>
      </p>
    </main>
  );
}
