import '../../index.css';
import { ClientOnly } from './client';

// The legacy React Router app. "/" is now the static landing page served by src/app/route.ts.
export function generateStaticParams() {
  return [
    { slug: ['projects'] },
    { slug: ['showcase'] },
  ];
}

export default function Page() {
  return <ClientOnly />;
}
