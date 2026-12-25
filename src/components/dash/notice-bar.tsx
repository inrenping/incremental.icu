'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { IconInfoCircle, IconAlertTriangle } from '@tabler/icons-react';

type NoticeVariant = 'info' | 'warning';

const VARIANT_STYLES: Record<
  NoticeVariant,
  { wrap: string; icon: React.ReactNode }
> = {
  info: {
    wrap: 'border-info-border bg-info-bg text-info dark:border-info-border dark:bg-info-bg dark:text-info',
    icon: <IconInfoCircle className="mt-0.5 h-4 w-4 shrink-0 text-info" />,
  },
  warning: {
    wrap: 'border-warning-border bg-warning-bg text-warning dark:border-warning-border dark:bg-warning-bg dark:text-warning',
    icon: <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />,
  },
};

export function NoticeBar({
  variant = 'info',
  children,
  className,
}: {
  variant?: NoticeVariant;
  children: React.ReactNode;
  className?: string;
}) {
  const styles = VARIANT_STYLES[variant];
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed',
        styles.wrap,
        className
      )}
    >
      {styles.icon}
      <div>{children}</div>
    </div>
  );
}
