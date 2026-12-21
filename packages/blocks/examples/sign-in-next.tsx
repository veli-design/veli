'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@veli-design/react/button';
import { VeliProvider } from '@veli-design/react/provider';
import { SignInDialog } from '../components/blocks/sign-in/sign-in-dialog';
import { SignInPage } from '../components/blocks/sign-in/sign-in';

export function ExampleSignIn({
  presentation,
  back,
}: {
  presentation: 'page' | 'overlay';
  back?: ReactNode;
}) {
  const router = useRouter();
  const content = {
    identity: <span className="type-title-2-semibold">Example services</span>,
    title: 'Sign in to continue',
    description: 'Use your account to manage your applications.',
    action: (
      <Button size="lg" intent="secondary" appearance="fill" className="w-full">
        Continue with your account
      </Button>
    ),
    footer: 'Demonstration only. No authentication service is connected.',
  };
  return (
    <VeliProvider language="en" colorScheme="light">
      {presentation === 'page' ? (
        <SignInPage {...content} back={back ?? <Link href="/sign-in-demo">Back to example</Link>} />
      ) : (
        <SignInDialog
          {...content}
          closeLabel="Close sign-in"
          isOpen
          onOpenChange={(open) => {
            if (!open) router.back();
          }}
        />
      )}
    </VeliProvider>
  );
}
