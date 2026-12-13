'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import dayjs from 'dayjs';
import { authFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { CartesianGrid, Line, XAxis, YAxis, Area, AreaChart, ReferenceArea } from 'recharts';
import { IconChevronLeft, IconChevronRight, IconRefresh, IconAlertCircle } from '@tabler/icons-react';

interface HrvDay {
  calendar_date: string;
  hrv_value: number | null;
  weekly_avg: number | null;
  last_night_5min_high: number | null;
  baseline_low: number | null;
  balanced_low: number | null;
  balanced_upper: number | null;
  baseline_marker_value: number | null;
  status: string | null;
  feedback_phrase: string | null;
  sleep_start_at: string | null;
  sleep_end_at: string | null;
}

interface HrvReading {
  reading_time_gmt: string;
  reading_time_local: string;
  hrv_value: number;
}

const CHART_COLORS = {
  hrv_value: '#2563EB',
  weekly_avg: '#94A3B8',
};

/** 佳明状态枚举 → 可读文案（未收录的原样返回） */
function statusLabel(status: string | null): string {
  if (!status) return '—';
  const map: Record<string, string> = {
    PRODUCING_BETTER: '状态良好',
    LOWER: '低于基线',
    HIGHER: '高于基线',
    ONBOARDING: '建立基线中',
    NONE: '—',
  };
  return map[status] ?? status;
}

export function HrvPanel({ className }: { className?: string }) {
  const t = useTranslations('DashPage');
  const th = useTranslations('HrvPanel');

  const [monthStr, setMonthStr] = useState(dayjs().format('YYYY-MM'));
  const [days, setDays] = useState<HrvDay[]>([]);
  const [missingDays, setMissingDays] = useState<string[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [latest, setLatest] = useState<HrvDay | null>(null);
  const [readings, setReadings] = useState<HrvReading[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchMonth = useCallback(async (month: string) => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/v1/garmin/getMonthlyHRV?month=${month}`);
      const json = await res.json();
      if (json.status === 'success') {
        setDays(json.data ?? []);
        setMissingDays(json.missing_days ?? []);
        // 趋势图里挑最近有数据的一天做详情卡
        const last = (json.data ?? []).find((d: HrvDay) => d.hrv_value != null) ?? null;
        setLatest(last);
      }
    } catch (err) {
      console.error('Failed to fetch monthly HRV data:', err);
      setDays([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLatestReadings = useCallback(async (dateStr: string) => {
    setDetailLoading(true);
    try {
      const res = await authFetch(`/api/v1/garmin/getDailyHRV?date_str=${dateStr}`);
      const json = await res.json();
      if (json.status === 'success') {
        setReadings(json.data?.readings ?? []);
      }
    } catch (err) {
      console.error('Failed to fetch daily HRV readings:', err);
      setReadings([]);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    try {
      // 一次同步当前选中月份的整月数据（与睡眠面板同一触发模式）
      await authFetch(`/api/v1/garmin/syncMonthlyHRV?month=${monthStr}`);
      await fetchMonth(monthStr);
      if (latest) await fetchLatestReadings(latest.calendar_date);
    } catch (err) {
      console.error('Failed to sync HRV data:', err);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchMonth(monthStr);
  }, [monthStr, fetchMonth]);

  useEffect(() => {
    if (latest) fetchLatestReadings(latest.calendar_date);
  }, [latest, fetchLatestReadings]);

  const chartData = days.map((d) => ({
    date: dayjs(d.calendar_date).format('MM-DD'),
    hrv_value: d.hrv_value,
    weekly_avg: d.weekly_avg,
    balanced_low: d.balanced_low,
    balanced_upper: d.balanced_upper,
  }));

  const readingsData = readings.map((r) => ({
    time: dayjs(r.reading_time_local).format('HH:mm'),
    hrv_value: r.hrv_value,
  }));

  const avg = days.filter((d) => d.hrv_value != null).length
    ? Math.round(
        days
          .filter((d) => d.hrv_value != null)
          .reduce((sum, d) => sum + (d.hrv_value ?? 0), 0) /
          days.filter((d) => d.hrv_value != null).length,
      )
    : null;

  const chartConfig = {
    hrv_value: { label: th('lastNightLabel'), color: CHART_COLORS.hrv_value },
    weekly_avg: { label: th('weeklyAvgLabel'), color: CHART_COLORS.weekly_avg },
  };

  return (
    <div className={cn('space-y-6 w-full', className)}>
      {/* 月度趋势 */}
      <Card>
        <CardHeader className="has-[[data-slot=card-action]]:grid-cols-[auto_1fr_auto]">
          <div className="col-start-1 row-start-1 flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMonthStr(dayjs(monthStr + '-01').subtract(1, 'month').format('YYYY-MM'))}
              aria-label={th('prevMonth')}
            >
              <IconChevronLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-base">{dayjs(monthStr + '-01').format('YYYY年 M月')} · {t('tabHrv')}</CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMonthStr(dayjs(monthStr + '-01').add(1, 'month').format('YYYY-MM'))}
              aria-label={th('nextMonth')}
            >
              <IconChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <CardAction>
            <Button variant="outline" size="sm" onClick={handleSync} disabled={syncing}>
              <IconRefresh className="h-4 w-4" />
              {syncing ? th('syncing') : th('syncButton')}
            </Button>
          </CardAction>
          <CardDescription>
            {loading ? '…' : th('daysRecorded', { count: days.length })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {days.length === 0 && !loading ? (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-muted-foreground">
              <IconAlertCircle className="h-8 w-8" />
              <p className="text-sm">{th('noData')}</p>
              {missingDays.length > 0 && (
                <p className="text-xs">{th('missingDays', { count: missingDays.length })}</p>
              )}
            </div>
          ) : (
            <ChartContainer
              config={chartConfig}
              className="h-72 w-full"
            >
              <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                <defs>
                  <linearGradient id="hrvBaseline" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.18} />
                  </linearGradient>
                </defs>
                {/* 个人基线 balanced 区间（佳明口径，onboarding 期为空则不画） */}
                {chartData.some((d) => d.balanced_low != null && d.balanced_upper != null) && (
                  <ReferenceArea
                    y1={Math.min(...chartData.filter((d) => d.balanced_low != null).map((d) => d.balanced_low as number))}
                    y2={Math.max(...chartData.filter((d) => d.balanced_upper != null).map((d) => d.balanced_upper as number))}
                    fill="url(#hrvBaseline)"
                    stroke="#10B981"
                    strokeDasharray="4 3"
                    strokeOpacity={0.5}
                  />
                )}
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  tickMargin={6}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={32}
                  domain={['dataMin - 5', 'dataMax + 5']}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="weekly_avg"
                  stroke={CHART_COLORS.weekly_avg}
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="hrv_value"
                  stroke={CHART_COLORS.hrv_value}
                  strokeWidth={2}
                  dot={{ r: 2.5 }}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* 最近一夜详情 */}
      {latest && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">
                {th('latestNight')} · {dayjs(latest.calendar_date).format('M月D日')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-semibold tabular-nums text-primary">
                  {latest.hrv_value ?? '—'}
                </span>
                <span className="text-sm text-muted-foreground">{th('msUnit')}</span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <dt className="text-muted-foreground">{th('weeklyAvgLabel')}</dt>
                  <dd className="font-medium tabular-nums">{latest.weekly_avg ?? '—'} ms</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{th('peak5Label')}</dt>
                  <dd className="font-medium tabular-nums">{latest.last_night_5min_high ?? '—'} ms</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{th('statusLabel')}</dt>
                  <dd className="font-medium">{statusLabel(latest.status)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{th('baselineLabel')}</dt>
                  <dd className="font-medium tabular-nums">
                    {latest.baseline_marker_value != null
                      ? `${latest.baseline_marker_value} ms`
                      : '—'}
                  </dd>
                </div>
              </dl>
              {latest.feedback_phrase && latest.feedback_phrase !== 'NONE' && (
                <p className="text-xs text-muted-foreground">{latest.feedback_phrase}</p>
              )}
              {latest.sleep_start_at && latest.sleep_end_at && (
                <p className="text-xs text-muted-foreground">
                  {th('sleepWindow')}{' '}
                  {dayjs(latest.sleep_start_at).format('HH:mm')} –{' '}
                  {dayjs(latest.sleep_end_at).format('HH:mm')}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">{th('readingsTitle')}</CardTitle>
              <CardDescription>{th('readingsHint')}</CardDescription>
            </CardHeader>
            <CardContent>
              {detailLoading ? (
                <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                  …
                </div>
              ) : readings.length === 0 ? (
                <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                  {th('noReadings')}
                </div>
              ) : (
                <ChartContainer
                  config={chartConfig}
                  className="h-48 w-full"
                >
                  <AreaChart data={readingsData} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                    <defs>
                      <linearGradient id="hrvReadingsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.hrv_value} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={CHART_COLORS.hrv_value} stopOpacity={0.25} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="time"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tickMargin={6}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={32}
                      domain={['dataMin - 3', 'dataMax + 3']}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="hrv_value"
                      stroke={CHART_COLORS.hrv_value}
                      strokeWidth={1.5}
                      fill="url(#hrvReadingsFill)"
                    />
                  </AreaChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {days.length > 0 && avg != null && (
        <p className="text-xs text-muted-foreground">
          {monthStr} · {th('monthAvg', { avg })}
        </p>
      )}
    </div>
  );
}
