'use client'

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  IconTrendingUp, IconRepeat, IconStack, IconShield, IconChartBar, IconBrandGithubFilled, IconMinusVertical, IconStarFilled,
  IconChevronLeft, IconChevronRight, IconX, IconArrowsExchange, IconDeviceWatch, IconCircleDot, IconMountain,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button"
import { useTranslations } from 'next-intl'
import { SiteHeader } from "@/components/login/site-header"
import { SiteFooter } from "@/components/dash/site-footer"
import { StarsCount } from "@/components/githubLink"
import { cn } from "@/lib/utils"
export default function Home() {
  const t = useTranslations('IndexPage')
  const td = useTranslations('DocPage')
  const th = useTranslations('SiteHeader')
  const router = useRouter()

  return (
    <div className="flex flex-col min-h-screen">
      <SiteHeader />
      <main className="flex-1">

        {/* Hero：纯文字（截图轮播紧随其后作为视觉重心） */}
        <section className="px-4 pt-14 pb-10">
          <div className="max-w-6xl mx-auto space-y-5">
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground flex items-center justify-start gap-4">
              <Image src="/favicon.svg" alt="Logo" width={64} height={64} className="h-14 w-14" />
              {t("title")}
            </h1>
            <p className="text-xl md:text-2xl font-semibold text-foreground">{t('hello')}</p>
            <p className="text-base md:text-lg text-muted-foreground max-w-xl">{t('description')}</p>
            <PlatformRow />
            <div className="pt-6 flex flex-col items-start gap-4">
              <div className="flex flex-wrap justify-start gap-3">
                <Button
                  onClick={() => router.push('/sign-in')}
                  size="lg"
                  className="h-11 px-6 rounded-xl"
                >
                  {t('getStarted')}<IconTrendingUp className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => router.push('/preview/dash')}
                  variant="outline"
                  size="lg"
                  className="h-11 px-6 rounded-xl"
                >
                  {t('previewDemo')}
                </Button>
                <Button
                  onClick={() => router.push('https://github.com/inrenping/incremental.icu')}
                  variant="outline"
                  size="lg"
                  className="h-11 px-6 rounded-xl"
                >
                  <IconBrandGithubFilled className="h-4 w-4" />
                  Github
                  <IconMinusVertical className="h-4 w-1" />
                  <IconStarFilled className="h-4 w-4 text-yellow-400" />
                  <StarsCount />
                </Button>
              </div>

              <div className="flex flex-wrap justify-start gap-2">
                <Button variant="outline" size="sm" className="rounded-xl h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('/doc/intro')}>
                  {td('menuIntro')}
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('/doc/guide')}>
                  {td('menuGuide')}
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('https://github.com/users/inrenping/projects/1')}>
                  {t('devProgress')}
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('https://status.incremental.icu')}>
                  {th('siteStatus')}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Screenshot carousel: 大图单张切换 + 灯箱 */}
        <section className="pt-4 pb-2">
          <div className="mx-auto max-w-[1400px] px-4">
            <ScreenshotCarousel />
          </div>
        </section>

        <hr className="max-w-6xl mx-auto border-border/50 mt-4" />

        {/* 特性：编辑式横排行（打破等高卡片网格） */}
        <section className="pb-12 pt-10 px-4 max-w-6xl mx-auto">
          <div className="border-t border-border">
            {[
              { title: t("card1Title"), desc: t("card1Desc"), icon: <IconRepeat className="h-5 w-5" /> },
              { title: t("card2Title"), desc: t("card2Desc"), icon: <IconStack className="h-5 w-5" /> },
              { title: t("card3Title"), desc: t("card3Desc"), icon: <IconShield className="h-5 w-5" /> },
              { title: t("card4Title"), desc: t("card4Desc"), icon: <IconChartBar className="h-5 w-5" /> },
            ].map((feature, index) => (
              <div
                key={feature.title}
                className={cn(
                  "grid grid-cols-[auto_1fr] items-start gap-4 py-5",
                  index > 0 && "border-t border-border"
                )}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                  {feature.icon}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-foreground">{feature.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>
      <SiteFooter />
    </div>
  )
}

function PlatformRow() {
  const t = useTranslations('IndexPage')

  const platforms = [
    { label: t('garmin'), icon: <IconDeviceWatch className="h-4 w-4" /> },
    { label: t('garminCn'), icon: <IconDeviceWatch className="h-4 w-4" /> },
    { label: t('coros'), icon: <IconCircleDot className="h-4 w-4" /> },
    { label: t('suunto'), icon: <IconMountain className="h-4 w-4" /> },
    { label: t('suuntoCn'), icon: <IconMountain className="h-4 w-4" /> },
  ]

  return (
    <div className="flex flex-wrap items-center gap-2 pt-2">
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        <IconArrowsExchange className="h-4 w-4" />
        {t('supportPlatform')}
      </span>
      {platforms.map((platform) => (
        <span
          key={platform.label}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-sm font-medium text-foreground"
        >
          {platform.icon}
          {platform.label}
        </span>
      ))}
    </div>
  )
}

const CAROUSEL_IMAGES = [
  '/screenshot/dash_0.webp',
  '/screenshot/dash_1.webp',
  '/screenshot/dash_2.webp',
  '/screenshot/dash_3.webp',
  '/screenshot/dash_4.webp',
];

function ScreenshotCarousel() {
  const images = CAROUSEL_IMAGES;
  const count = images.length;
  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const go = useCallback(
    (delta: number) => setActive((prev) => (prev + delta + count) % count),
    [count]
  );

  // 键盘：左右切换，ESC 关闭灯箱
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // 灯箱打开时锁定页面滚动
  useEffect(() => {
    if (!lightboxOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [lightboxOpen]);

  return (
    <div className="w-full">
      {/* 主图（箭头锚定在图片边缘，而不是容器边缘） */}
      <div
        className="flex select-none justify-center"
        onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchStartX.current = null;
        }}
      >
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={active}
            src={images[active]}
            alt={`Dashboard preview ${active + 1}`}
            className="carousel-fade block h-auto max-h-[82vh] w-auto max-w-full cursor-zoom-in rounded-xl border border-border/60 bg-card shadow-lg"
            onClick={() => setLightboxOpen(true)}
          />

          <button
            aria-label="Previous screenshot"
            onClick={() => go(-1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-1.5 shadow-md backdrop-blur transition-colors hover:bg-background sm:left-3 sm:p-2.5"
          >
            <IconChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
          <button
            aria-label="Next screenshot"
            onClick={() => go(1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-1.5 shadow-md backdrop-blur transition-colors hover:bg-background sm:right-3 sm:p-2.5"
          >
            <IconChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>

      {/* 全屏灯箱 */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            aria-label="Close"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
          >
            <IconX className="h-5 w-5" />
          </button>
          <button
            aria-label="Previous screenshot"
            onClick={(e) => { e.stopPropagation(); go(-1); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
          >
            <IconChevronLeft className="h-6 w-6" />
          </button>
          <button
            aria-label="Next screenshot"
            onClick={(e) => { e.stopPropagation(); go(1); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
          >
            <IconChevronRight className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={active}
            src={images[active]}
            alt={`Dashboard preview ${active + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="carousel-fade max-h-[90vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}

      <style>{`
        @keyframes carouselFadeIn {
          from { opacity: 0; transform: scale(0.985); }
          to   { opacity: 1; transform: scale(1); }
        }
        .carousel-fade {
          animation: carouselFadeIn 0.3s ease;
        }
      `}</style>
    </div>
  );
}
