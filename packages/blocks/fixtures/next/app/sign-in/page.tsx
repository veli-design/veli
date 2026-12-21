import SignInExample from './example';

export default async function SignInExamplePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  return <SignInExample initial={await searchParams} />;
}
