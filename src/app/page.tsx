'use client'

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  IconTrendingUp, IconRepeat, IconStack, IconShield, IconChartBar, IconBrandGithubFilled, IconMinusVertical, IconStarFilled,
  IconChevronLeft, IconChevronRight, IconX, IconArrowsExchange, IconDeviceWatch, IconCircleDot, IconMountain, IconEye,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button"
import { useTranslations } from 'next-intl'
import { SiteHeader } from "@/components/login/site-header"
import { SiteFooter } from "@/components/dash/site-footer"
import { StarsCount } from "@/components/githubLink"
export default function Home() {
  const t = useTranslations('IndexPage')
  const td = useTranslations('DocPage')
  const th = useTranslations('SiteHeader')
  const router = useRouter()

  return (
    <div className="flex flex-col min-h-screen">
      <SiteHeader />
      <main className="flex-1">

        <section className="py-4 px-4 text-left bg-cover bg-center bg-no-repeat">
          <div className="max-w-6xl mx-auto space-y-6">
            <h1 className="text-6xl font-black tracking-tighter text-foreground flex items-center justify-start gap-4">
              <Image src="/favicon.svg" alt="Logo" width={64} height={64} className="h-16 w-16" />
              {t("title")}
            </h1>
            <p className="text-5xl text-foreground font-black tracking-tighter">{t('hello')}</p>
            <p className="text-lg text-muted-foreground max-w-xl">{t('description')}</p>
            <PlatformRow />
            <div className="pt-8 flex flex-col items-start gap-6">
              <div className="flex flex-wrap justify-start gap-6">
                <Button
                  onClick={() => router.push('/sign-in')}
                  size="lg"
                  className="h-14 px-8 rounded-full shadow-lg hover:shadow-xl transition-all gap-2 text-lg font-semibold"
                >
                  {t('getStarted')}<IconTrendingUp className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => router.push('/preview/dash')}
                  variant="outline"
                  size="lg"
                  className="h-14 px-8 rounded-full shadow-lg hover:shadow-xl transition-all gap-2 text-lg font-semibold"
                >
                  <IconEye className="h-4 w-4" />
                  {t('previewDemo')}
                </Button>
                <Button
                  onClick={() => router.push('https://github.com/inrenping/incremental.icu')}
                  variant="outline"
                  size="lg"
                  className="h-14 px-8 rounded-full shadow-lg hover:shadow-xl transition-all gap-2 text-lg font-semibold"
                >
                  <IconBrandGithubFilled className="h-4 w-4" />
                  Github
                  <IconMinusVertical className="h-4 w-1" />
                  <IconStarFilled className="h-4 w-4 text-yellow-400" />
                  <StarsCount />
                </Button>
              </div>

              <div className="flex flex-wrap justify-start gap-3">
                <Button variant="outline" size="sm" className="rounded-full h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('/doc/intro')}>
                  {td('menuIntro')}
                </Button>
                <Button variant="outline" size="sm" className="rounded-full h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('/doc/guide')}>
                  {td('menuGuide')}
                </Button>
                <Button variant="outline" size="sm" className="rounded-full h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('https://github.com/users/inrenping/projects/1')}>
                  {t('devProgress')}
                </Button>
                <Button variant="outline" size="sm" className="rounded-full h-9 px-4 text-muted-foreground hover:text-foreground"
                  onClick={() => router.push('https://status.incremental.icu')}>
                  {th('siteStatus')}
                </Button>
              </div>
            </div>
          </div>
          <hr className="max-w-6xl mx-auto border-border/50 mt-6" />
        </section>

        {/* Screenshot carousel: 大图单张切换 + 灯箱 */}
        <section className="pt-4 pb-2">
          <div className="mx-auto max-w-[1400px] px-4">
            <ScreenshotCarousel />
          </div>
        </section>

        <hr className="max-w-6xl mx-auto border-border/50 mt-4" />

        <section className="pb-10 pt-8 px-0 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: t("card1Title"), desc: t("card1Desc"), icon: <IconRepeat className="h-6 w-6" /> },
              { title: t("card2Title"), desc: t("card2Desc"), icon: <IconStack className="h-6 w-6" /> },
              { title: t("card3Title"), desc: t("card3Desc"), icon: <IconShield className="h-6 w-6" /> },
              { title: t("card4Title"), desc: t("card4Desc"), icon: <IconChartBar className="h-6 w-6" /> },
            ].map((feature) => (
              <FeatureCard key={feature.title} {...feature} />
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

function FeatureCard({ title, desc, icon }: { title: string; desc: string; icon: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-black rounded-lg p-6 border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="text-green-500 text-2xl shrink-0">{icon}</div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          {title}
        </h3>
      </div>
      {/* 描述 */}
      <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
        {desc}
      </p>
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
