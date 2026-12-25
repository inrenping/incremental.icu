'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { authFetch } from '@/lib/api';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLayout } from '@/hooks/use-layout';
import dayjs from 'dayjs';
import {
  IconCalendar,
  IconRefresh,
  IconEye,
  IconCheck,
} from '@tabler/icons-react';

interface SyncResult {
  calendar_id: string;
  window: [string, string];
  sleep_days: number;
  naps: number;
  activities: number;
  desired_events: number;
  created: number;
  updated: number;
  skipped: number;
  deleted: number;
  errors?: { event_id: string; error: string }[];
}

const MAX_SPAN_DAYS = 31;

export default function CalendarSyncPage() {
  const t = useTranslations('DashPage');
  const { layout } = useLayout();

  const today = dayjs();
  const yesterday = today.subtract(1, 'day');

  const [startDate, setStartDate] = useState(yesterday.format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState(today.format('YYYY-MM-DD'));
  const [dryRun, setDryRun] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const spanDays = dayjs(endDate).diff(dayjs(startDate), 'day') + 1;
  const spanValid = spanDays >= 1 && spanDays <= MAX_SPAN_DAYS;

  const handleSync = useCallback(async () => {
    if (!spanValid) {
      toast.error(t('calendarSyncInvalidSpan', { max: MAX_SPAN_DAYS }));
      return;
    }
    setSyncing(true);
    setError(null);
    setResult(null);
    try {
      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate,
        dry_run: String(dryRun),
      });
      const resp = await authFetch(
        `/api/v1/google/syncCalendar?${params.toString()}`,
        { method: 'POST' },
      );
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(body.detail || `HTTP ${resp.status}`);
      }
      const data = await resp.json();
      if (data.status === 'success' && data.data) {
        setResult(data.data as SyncResult);
        if (dryRun) {
          toast.success(t('calendarSyncDryRunDone'));
        } else {
          toast.success(t('calendarSyncDone'));
        }
      } else {
        throw new Error(data.detail || t('calendarSyncFailed'));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSyncing(false);
    }
  }, [startDate, endDate, dryRun, spanValid, t]);

  // Quick presets
  const setLast2Days = () => {
    setStartDate(yesterday.format('YYYY-MM-DD'));
    setEndDate(today.format('YYYY-MM-DD'));
  };
  const setLast7Days = () => {
    setStartDate(today.subtract(7, 'day').format('YYYY-MM-DD'));
    setEndDate(today.format('YYYY-MM-DD'));
  };
  const setLast30Days = () => {
    setStartDate(today.subtract(30, 'day').format('YYYY-MM-DD'));
    setEndDate(today.format('YYYY-MM-DD'));
  };

  const statCards = result
    ? [
        { label: t('calendarSyncCreated'), value: result.created, color: 'text-emerald-700 dark:text-emerald-300' },
        { label: t('calendarSyncUpdated'), value: result.updated, color: 'text-blue-600' },
        { label: t('calendarSyncSkipped'), value: result.skipped, color: 'text-slate-500' },
        { label: t('calendarSyncDeleted'), value: result.deleted, color: 'text-red-600' },
      ]
    : [];

  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-1 flex-col gap-6 bg-background p-6 text-sm transition-all duration-300',
        layout === 'fixed' ? 'max-w-3xl' : 'max-w-none',
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2">
        <IconCalendar className="h-5 w-5 text-muted-foreground" />
        <h1 className="text-lg font-semibold tracking-tight">{t('calendarSyncTitle')}</h1>
      </div>

      {/* Sync card */}
      <Card className="gap-0 py-0 shadow-sm">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle className="text-base">{t('calendarSyncTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 px-5 py-5">
          {/* Date range */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              {t('calendarSyncDateRange')}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
              <span className="text-muted-foreground">→</span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                max={today.format('YYYY-MM-DD')}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
              <Badge
                variant={spanValid ? 'secondary' : 'destructive'}
                className="shrink-0"
              >
                {spanDays} {t('calendarSyncDays')}
              </Badge>
            </div>
            {!spanValid && (
              <p className="text-xs text-destructive">
                {t('calendarSyncSpanExceed', { max: MAX_SPAN_DAYS })}
              </p>
            )}
          </div>

          {/* Presets */}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={setLast2Days}>
              {t('calendarSyncPreset2d')}
            </Button>
            <Button variant="outline" size="sm" onClick={setLast7Days}>
              {t('calendarSyncPreset7d')}
            </Button>
            <Button variant="outline" size="sm" onClick={setLast30Days}>
              {t('calendarSyncPreset30d')}
            </Button>
          </div>

          {/* Dry run toggle */}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
              className="rounded"
            />
            {t('calendarSyncDryRun')}
          </label>

          {/* Sync button */}
          <Button
            onClick={handleSync}
            disabled={syncing || !spanValid}
            className="w-full"
          >
            {syncing ? (
              <>
                <IconRefresh className="h-4 w-4 animate-spin" />
                {t('calendarSyncing')}
              </>
            ) : (
              <>
                <IconCalendar className="h-4 w-4" />
                {dryRun ? t('calendarSyncDryRunBtn') : t('calendarSyncBtn')}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Result */}
      {error && (
        <Card className="gap-0 py-0 shadow-sm border-red-200 dark:border-red-900">
          <CardContent className="px-5 py-4 text-sm text-destructive">
            {error}
          </CardContent>
        </Card>
      )}

      {result && (
        <Card className="gap-0 py-0 shadow-sm">
          <CardHeader className="border-b px-5 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                {t('calendarSyncResult')}
              </CardTitle>
              {dryRun && (
                <Badge variant="outline" className="text-amber-600 border-amber-300">
                  <IconEye className="h-3 w-3" />
                  {t('calendarSyncDryRun')}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-5 py-5">
            {/* Window info */}
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span>
                {t('calendarSyncWindow')}: {result.window[0]} → {result.window[1]}
              </span>
              <span>
                {t('calendarSyncSleepDays')}: {result.sleep_days}
              </span>
              <span>
                {t('calendarSyncNaps')}: {result.naps}
              </span>
              <span>
                {t('calendarSyncActivities')}: {result.activities}
              </span>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {statCards.map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border bg-card p-3 text-center"
                >
                  <p className={cn('text-2xl font-semibold', s.color)}>
                    {s.value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Errors */}
            {result.errors && result.errors.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-destructive">
                  {t('calendarSyncErrors')} ({result.errors.length})
                </p>
                {result.errors.slice(0, 5).map((e, i) => (
                  <p key={i} className="text-xs text-muted-foreground truncate">
                    {e.event_id}: {e.error}
                  </p>
                ))}
                {result.errors.length > 5 && (
                  <p className="text-xs text-muted-foreground">
                    {t('calendarSyncMoreErrors', { count: result.errors.length - 5 })}
                  </p>
                )}
              </div>
            )}

            {result.created === 0 && result.updated === 0 && result.deleted === 0 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <IconCheck className="h-4 w-4 text-emerald-500" />
                {t('calendarSyncNoChanges')}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Info */}
      <p className="text-xs text-muted-foreground">
        {t('calendarSyncInfo')}
      </p>
    </div>
  );
}
