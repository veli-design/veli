import { headers } from 'next/headers';
import { ApplicationFilterBar } from '../../filter-bar-adapter';

export default async function FiltersPage() {
  const userAgent = (await headers()).get('user-agent') ?? '';
  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <h1 className="type-display-md-medium">Publications</h1>
      <ApplicationFilterBar initialMobile={/Mobi/i.test(userAgent)} />
    </main>
  );
}
