import { headers } from 'next/headers';
import { ComposedFilterBar } from './composed-filter-bar';

export default async function ComposedFiltersPage() {
  const userAgent = (await headers()).get('user-agent') ?? '';
  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <ComposedFilterBar initialMobile={/Mobi/i.test(userAgent)} />
    </main>
  );
}
