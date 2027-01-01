'use client'

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  IconTrendingUp, IconRepeat, IconStack, IconShield, IconChartBar,
  IconArrowsExchange, IconDeviceWatch, IconCircleDot, IconMountain,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button"
import { useTranslations } from 'next-intl'
import { SiteHeader } from "@/components/login/site-header"
import { SiteFooter } from "@/components/dash/site-footer"
import { cn } from "@/lib/utils"
export default function Home() {
  const t = useTranslations('IndexPage')
  const td = useTranslations('DocPage')
  const th = useTranslations('SiteHeader')
  const router = useRouter()

  return (
    <div className="flex flex-col min-h-screen">
      <SiteHeader variant="minimal" />
      <main className="flex-1">

        {/* Hero：承诺 H1 → 一句话 → 唯一主 CTA + 信任注脚 → 辅助链接与平台 */}
        <section className="px-4 pt-14 pb-14">
          <div className="max-w-6xl mx-auto space-y-5">
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground">
              {t('headline')}
            </h1>
            <p className="text-base md:text-lg text-muted-foreground max-w-xl">{t('description')}</p>
            <div className="pt-2 flex flex-col items-start gap-3">
              <Button
                onClick={() => router.push('/sign-in')}
                size="lg"
                className="h-11 px-6 rounded-xl transition-[transform,background-color] duration-150 active:scale-[0.97]"
              >
                {t('getStarted')}<IconTrendingUp className="h-4 w-4" />
              </Button>
              {/* 信任注脚：最高危时刻（交出平台凭证）的安抚信号 */}
              <p className="flex items-center gap-1.5 text-sm text-foreground/70">
                <IconShield className="h-4 w-4 shrink-0" />
                {t('trustNote')}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <Link href="/doc/intro" className="underline underline-offset-2 hover:text-foreground transition-colors duration-200">{td('menuIntro')}</Link>
                <Link href="/doc/guide" className="underline underline-offset-2 hover:text-foreground transition-colors duration-200">{td('menuGuide')}</Link>
                <a href="https://status.incremental.icu" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground transition-colors duration-200">{th('siteStatus')}</a>
              </div>
            </div>
            <PlatformRow />
          </div>
        </section>

        {/* 特性：编辑式横排行（打破等高卡片网格） */}
        <section className="pb-16 px-4 max-w-6xl mx-auto">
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
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary shrink-0 whitespace-nowrap">
        <IconArrowsExchange className="h-4 w-4" />
        {t('supportPlatform')}
      </span>
      {platforms.map((platform) => (
        <span
          key={platform.label}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-sm font-medium text-foreground shrink-0 whitespace-nowrap"
        >
          {platform.icon}
          {platform.label}
        </span>
      ))}
    </div>
  )
}
