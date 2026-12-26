'use client'

import { useRouter } from 'next/navigation';
import Image from 'next/image';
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

        {/* Hero：品牌行 → 承诺 H1 → 描述 → 平台芯片 → 唯一主 CTA + 信任注脚 */}
        <section className="px-4 pt-14 pb-10">
          <div className="max-w-6xl mx-auto space-y-5">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Image src="/favicon.svg" alt="Incremental" width={20} height={20} className="h-5 w-5" />
              {t('title')}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground">
              {t('headline')}
            </h1>
            <p className="text-base md:text-lg text-muted-foreground max-w-xl">{t('description')}</p>
            <PlatformRow />
            <div className="pt-6 flex flex-col items-start gap-3">
              <Button
                onClick={() => router.push('/sign-in')}
                size="lg"
                className="h-11 px-6 rounded-xl"
              >
                {t('getStarted')}<IconTrendingUp className="h-4 w-4" />
              </Button>
              {/* 信任注脚：最高危时刻（交出平台凭证）的安抚信号 */}
              <p className="flex items-center gap-1.5 text-sm text-foreground/70">
                <IconShield className="h-4 w-4 shrink-0" />
                {t('trustNote')}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <Link href="/doc/intro" className="underline underline-offset-2 hover:text-foreground">{td('menuIntro')}</Link>
                <Link href="/doc/guide" className="underline underline-offset-2 hover:text-foreground">{td('menuGuide')}</Link>
                <a href="https://status.incremental.icu" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">{th('siteStatus')}</a>
              </div>
            </div>
          </div>
        </section>

        {/* 特性：区块标题 + 编辑式横排行（打破等高卡片网格） */}
        <section className="pb-12 pt-10 px-4 max-w-6xl mx-auto">
          <h2 className="pb-4 text-xl font-semibold text-foreground">{t('whyTitle')}</h2>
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
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
        <IconArrowsExchange className="h-4 w-4" />
        {t('supportPlatform')}
      </span>
      {platforms.map((platform) => (
        <span
          key={platform.label}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-sm font-medium text-foreground"
        >
          {platform.icon}
          {platform.label}
        </span>
      ))}
    </div>
  )
}
