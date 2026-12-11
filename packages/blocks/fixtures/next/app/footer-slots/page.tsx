'use client';

import { useState } from 'react';
import { Button } from '@veli-design/react/button';
import { VeliProvider } from '@veli-design/react/provider';
import { SiteFooter, SiteFooterThemeToggle } from '../../components/blocks/site-footer/site-footer';

export default function Page() {
  const [language, setLanguage] = useState<'en' | 'dv'>('en');
  const [dark, setDark] = useState(false);
  const [pressed, setPressed] = useState(0);
  const icon = (
    <Button
      iconOnly
      size="sm"
      aria-label="Custom footer action"
      onPress={() => setPressed(pressed + 1)}
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="8" cy="8" r="4" />
      </svg>
    </Button>
  );
  const links = {
    startLabel: 'Service information',
    endLabel: 'Policies',
    startLinks: [{ id: 'about', label: language === 'en' ? 'About' : 'ތަޢާރަފު', href: '/about' }],
    endLinks: [
      { id: 'privacy', label: language === 'en' ? 'Privacy' : 'ޕްރައިވަސީ', href: '/privacy' },
    ],
  };
  return (
    <VeliProvider language={language} colorScheme={dark ? 'dark' : 'light'}>
      <main
        lang={language}
        dir={language === 'dv' ? 'rtl' : 'ltr'}
        className="bg-surface-raised text-text-base min-h-screen"
      >
        <h1>Footer slot regression fixture</h1>
        <button onClick={() => setLanguage(language === 'en' ? 'dv' : 'en')}>
          Fixture language
        </button>{' '}
        <button onClick={() => setDark(!dark)}>Fixture theme</button>
        <output aria-label="Custom action count">{pressed}</output>
        <section aria-label="Direct icon">
          <SiteFooter {...links} endSlot={icon} />
        </section>
        <section aria-label="Wrapped icon">
          <SiteFooter {...links} endSlot={<div className="flex">{icon}</div>} />
        </section>
        <section aria-label="Hidden toggle">
          <SiteFooter
            {...links}
            endSlot={
              <SiteFooterThemeToggle
                className="hidden lg:flex"
                colorScheme="system"
                labels={{
                  change: 'Change theme',
                  label: 'Theme',
                  light: 'Light',
                  dark: 'Dark',
                  auto: 'Automatic',
                }}
                onColorSchemeChange={() => {}}
              />
            }
          />
        </section>
        <section aria-label="No slot">
          <SiteFooter {...links} />
        </section>
        <section aria-label="Text slot">
          <SiteFooter {...links} endSlot="Version 2.4.0" />
        </section>
      </main>
    </VeliProvider>
  );
}
