'use client';

import { useState } from 'react';
import { Button } from '@veli-design/react/button';
import { VeliProvider } from '@veli-design/react/provider';
import { SignInDialog } from '../../components/blocks/sign-in/sign-in-dialog';
import { SignInPage } from '../../components/blocks/sign-in/sign-in';

const copy = {
  en: {
    title: 'Sign in to continue',
    description: 'Use your account to manage your applications.',
    close: 'Close sign-in',
    action: 'Continue with your account',
  },
  dv: {
    title: 'ސައިން އިން ކުރައްވާ',
    description: 'ޚިދުމަތްތައް ބޭނުން ކުރެއްވުމަށް ތިޔަ ގިނަވެރިކަން ބޭނުން ކުރައްވާ.',
    close: 'ބަންދު ކުރައްވާ',
    action: 'ކުރިއަށް ދައްވާ',
  },
};

export default function SignInExample({
  initial,
}: {
  initial: Record<string, string | undefined>;
}) {
  const [open, setOpen] = useState(false);
  const [presses, setPresses] = useState(0);
  const language = initial.lang === 'dv' ? 'dv' : 'en';
  const text = copy[language];
  const emptyCollection =
    initial.slots === 'array' ? (
      []
    ) : initial.slots === 'fragment' ? (
      <>
        {[null, false, ' ']}
        <></>
      </>
    ) : undefined;
  const optional = {
    footer:
      emptyCollection ??
      (initial.slots === 'empty' ? (
        ''
      ) : initial.slots === 'zero' ? (
        <>{0}</>
      ) : (
        'Example account help'
      )),
    back:
      emptyCollection ??
      (initial.slots === 'empty' ? false : <a href="/about">Return to example</a>),
    background:
      emptyCollection ??
      (initial.slots === 'empty' ? null : (
        <span className="absolute inset-0 pointer-events-auto">Decorative fixture artwork</span>
      )),
  };
  // The fixture deliberately supplies an otherwise hit-testable decoration;
  // the block must keep the entire slot non-interactive.
  const content = {
    identity: <span>Example services</span>,
    title: text.title,
    description: initial.long ? Array(28).fill(text.description).join(' ') : text.description,
    action: <Button onPress={() => setPresses((n) => n + 1)}>{text.action}</Button>,
    footer: optional.footer,
    background: optional.background,
  };
  return (
    <VeliProvider language={language} colorScheme="light">
      {initial.view === 'dialog' ? (
        <>
          <Button onPress={() => setOpen(true)}>Open sign-in</Button>
          <SignInDialog {...content} isOpen={open} onOpenChange={setOpen} closeLabel={text.close} />
        </>
      ) : (
        <main>
          <SignInPage {...content} back={optional.back} />
        </main>
      )}
      <span data-testid="sign-in-presses">{presses}</span>
    </VeliProvider>
  );
}
