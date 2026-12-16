'use client';

import { useEffect, useId, useRef } from 'react';
import { BankIcon, CaretDownIcon, LockSimpleIcon } from '@phosphor-icons/react';
import { Divider } from '@veli-design/react/divider';
import { motion } from 'motion/react';

import { HeaderLanguageMenu, type SiteHeaderLanguageOption } from './header-controls';
import {
  caretTransition,
  EASE_SPEC,
  officialBannerDetailsTransition,
  officialBannerHideExpandedTransition,
  officialBannerHideTransition,
  officialBannerShowTransition,
} from './motion';
import { OFFICIAL_BANNER_COLLAPSED_HEIGHT } from './use-header-scroll';

export type OfficialBannerLabels = {
  label: string;
  howToIdentify: string;
  officialLinksTitle: string;
  officialLinksDescription: string;
  secureWebsitesTitle: string;
  secureWebsitesDescription: string;
  languageLabel: string;
  languageChange: string;
};

export function OfficialWebsiteBanner({
  expanded,
  hidden,
  flagSrc,
  languages,
  language,
  onLanguageChange,
  labels,
  onDetailsHeightChange,
  onResizeAnimationComplete,
  onToggle,
  prefersReducedMotion,
}: {
  expanded: boolean;
  hidden: boolean;
  flagSrc: string;
  languages: SiteHeaderLanguageOption[];
  language: string;
  onLanguageChange: (id: string) => void;
  labels: OfficialBannerLabels;
  onDetailsHeightChange: (height: number) => void;
  onResizeAnimationComplete: () => void;
  onToggle: () => void;
  prefersReducedMotion: boolean | null;
}) {
  const detailsId = useId();
  const detailsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const details = detailsRef.current;
    if (!details) return;

    const updateHeight = () => onDetailsHeightChange(details.getBoundingClientRect().height);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(details);
    return () => observer.disconnect();
  }, [onDetailsHeightChange]);

  const hiddenOffset = expanded ? -8 : -OFFICIAL_BANNER_COLLAPSED_HEIGHT;
  const bannerTransition = prefersReducedMotion
    ? { duration: 0.15, ease: EASE_SPEC }
    : hidden
      ? expanded
        ? officialBannerHideExpandedTransition
        : officialBannerHideTransition
      : officialBannerShowTransition;

  return (
    <motion.aside
      initial={false}
      animate={
        prefersReducedMotion
          ? { opacity: hidden ? 0 : 1 }
          : {
              opacity: hidden ? 0 : 1,
              transform: hidden ? `translateY(${hiddenOffset}px)` : 'translateY(0px)',
            }
      }
      transition={bannerTransition}
      className={`from-accent-100 to-surface-raised overflow-hidden bg-linear-to-b from-[31.843%] ${
        hidden ? 'pointer-events-none' : ''
      }`}
      inert={hidden || undefined}
      aria-hidden={hidden || undefined}
    >
      <div className="flex items-center justify-between gap-4 px-4 sm:gap-2 md:px-8">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={detailsId}
          className="focus-visible:ring-border-focus flex h-11 min-w-0 cursor-pointer items-center gap-2 rounded-md bg-transparent text-start focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none"
        >
          <span className="flex shrink-0 items-center justify-center p-1">
            <img src={flagSrc} alt="" width={18} height={12} />
          </span>
          <span className="type-caption-medium text-text-base min-w-0 truncate">
            {labels.label}
          </span>
          <span className="type-caption-medium text-text-links flex shrink-0 items-center gap-1.5">
            <span className="hidden sm:inline">{labels.howToIdentify}</span>
            <motion.span
              className="inline-flex"
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={prefersReducedMotion ? { duration: 0 } : caretTransition}
            >
              <CaretDownIcon size={12} weight="regular" aria-hidden />
            </motion.span>
          </span>
        </button>

        {languages.length >= 2 && (
          <div className="flex shrink-0 items-center gap-4">
            <Divider
              orientation="vertical"
              appearance="strong"
              aria-hidden="true"
              className="h-3 min-h-0 self-center sm:hidden"
            />
            <HeaderLanguageMenu
              variant={languages.length === 2 ? 'banner' : 'icon'}
              languages={languages}
              language={language}
              onLanguageChange={onLanguageChange}
              labels={labels}
            />
          </div>
        )}
      </div>

      <motion.div
        id={detailsId}
        initial={false}
        animate={{ height: expanded ? 'auto' : 0, opacity: expanded ? 1 : 0 }}
        transition={
          prefersReducedMotion || hidden ? { duration: 0 } : officialBannerDetailsTransition
        }
        onAnimationComplete={onResizeAnimationComplete}
        className="overflow-hidden"
        inert={!expanded || undefined}
        aria-hidden={!expanded || undefined}
      >
        <div ref={detailsRef} className="flex flex-col gap-6 px-4 pt-6 md:px-8">
          <div className="grid gap-6 pb-4 md:grid-cols-2 md:gap-14">
            <div className="flex gap-2">
              <BankIcon weight="fill" className="text-icon-primary size-6 shrink-0" aria-hidden />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="type-body-md-semibold text-text-base-emphasis">
                  {labels.officialLinksTitle}
                </p>
                <p className="type-body-md-regular text-text-base-strong">
                  {labels.officialLinksDescription}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <LockSimpleIcon
                weight="fill"
                className="text-accent-500 size-6 shrink-0"
                aria-hidden
              />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="type-body-md-semibold text-text-base-emphasis">
                  {labels.secureWebsitesTitle}
                </p>
                <p className="type-body-md-regular text-text-base-strong">
                  {labels.secureWebsitesDescription}
                </p>
              </div>
            </div>
          </div>
          <Divider appearance="subtle" className="w-full" />
        </div>
      </motion.div>
    </motion.aside>
  );
}
