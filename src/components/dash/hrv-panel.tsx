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
} from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { CartesianGrid, Line, XAxis, YAxis, Area, AreaChart, ReferenceArea } from 'recharts';
import { IconAlertCircle } from '@tabler/icons-react';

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

/** 佳明 HRV 状态 → 数据点颜色（按佳明官方配色） */
const STATUS_COLORS: Record<string, string> = {
  PRODUCING_BETTER: '#10B981', // 平衡 - 绿
  HIGHER: '#F59E0B', // 高于基线 - 橙
  LOWER: '#F59E0B', // 不平衡 - 橙
  LOW: '#EF4444', // 低 - 红
  POOR: '#B91C1C', // 差 - 深红
  ONBOARDING: '#94A3B8', // 建立基线中 - 灰
};

function statusColor(status: string | null): string {
  if (!status) return CHART_COLORS.hrv_value;
  return STATUS_COLORS[status] ?? CHART_COLORS.hrv_value;
}

/** 佳明状态枚举 → 可读文案（未收录的原样返回） */
function statusLabel(status: string | null): string {
  if (!status) return '—';
  const map: Record<string, string> = {
    PRODUCING_BETTER: '平衡',
    HIGHER: '高于基线',
    LOWER: '不平衡',
    LOW: '低',
    POOR: '差',
    ONBOARDING: '建立基线中',
    NONE: '—',
  };
  return map[status] ?? status;
}

export function HrvPanel({
  month,
  day,
  className,
}: {
  month: string;
  /** 睡眠日历点选的日期（YYYY-MM-DD）；null 时回退显示最近一夜 */
  day?: string | null;
  className?: string;
}) {
  const th = useTranslations('HrvPanel');

  const [days, setDays] = useState<HrvDay[]>([]);
  const [missingDays, setMissingDays] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [latest, setLatest] = useState<HrvDay | null>(null);
  const [detail, setDetail] = useState<HrvDay | null>(null);
  const [readings, setReadings] = useState<HrvReading[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchMonth = useCallback(
    async (m: string) => {
      setLoading(true);
      try {
        const res = await authFetch(`/api/v1/garmin/getMonthlyHRV?month=${m}`);
        const json = await res.json();
        if (json.status === 'success') {
          setDays(json.data ?? []);
          setMissingDays(json.missing_days ?? []);
          // 趋势图里挑最近有数据的一天做详情卡（正序返回 → 取最后一个）
          setLatest(
            (json.data ?? []).filter((d: HrvDay) => d.hrv_value != null).pop() ??
              null,
          );
        }
      } catch (err) {
        console.error('Failed to fetch monthly HRV data:', err);
        setDays([]);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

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

  useEffect(() => {
    fetchMonth(month);
  }, [month, fetchMonth]);

  // 点选某天：拉该日详情；没同步到的日期 detail 为 null → 空态
  useEffect(() => {
    if (!day) return;
    let cancelled = false;
    setDetail(null);
    setReadings([]);
    setDetailLoading(true);
    authFetch(`/api/v1/garmin/getDailyHRV?date_str=${day}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json.status === 'success') {
          setDetail(json.data?.daily ?? null);
          setReadings(json.data?.readings ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) console.error('Failed to fetch daily HRV:', err);
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [day]);

  // 未点选时：详情卡显示最近一夜，并补拉读数
  useEffect(() => {
    if (day) return;
    if (latest) fetchLatestReadings(latest.calendar_date);
  }, [day, latest, fetchLatestReadings]);

  const chartData = days.map((d) => ({
    date: dayjs(d.calendar_date).format('MM-DD'),
    hrv_value: d.hrv_value,
    weekly_avg: d.weekly_avg,
    balanced_low: d.balanced_low,
    balanced_upper: d.balanced_upper,
    status: d.status,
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
        <CardHeader>
          <CardTitle className="text-base">
            {th('sectionTitle')} · {dayjs(month + '-01').format('YYYY年 M月')}
          </CardTitle>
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
                  connectNulls={false}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="hrv_value"
                  stroke={CHART_COLORS.hrv_value}
                  strokeWidth={2}
                  connectNulls={false}
                  dot={({ cx, cy, payload }) => {
                    if (payload.hrv_value == null) return null;
                    const color = statusColor(payload.status as string | null);
                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={3}
                        fill={color}
                        stroke="none"
                      />
                    );
                  }}
                />
              </AreaChart>
            </ChartContainer>
          )}
          {days.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="font-medium">状态：</span>
              {[
                { label: '平衡', color: STATUS_COLORS.PRODUCING_BETTER },
                { label: '高于基线', color: STATUS_COLORS.HIGHER },
                { label: '不平衡', color: STATUS_COLORS.LOWER },
                { label: '低', color: STATUS_COLORS.LOW },
                { label: '差', color: STATUS_COLORS.POOR },
                { label: '建立基线中', color: STATUS_COLORS.ONBOARDING },
              ].map((s) => (
                <span key={s.label} className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: s.color }}
                  />
                  {s.label}
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 详情：点选了日历某天 → 显示该日；未点选 → 最近一夜；该日没同步 → 空态 */}
      {day ? (
        detailLoading ? (
          <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
            …
          </div>
        ) : detail ? (
          <HrvDetailGrid detail={detail} readings={readingsData} chartConfig={chartConfig} th={th} />
        ) : (
          <div className="flex h-24 flex-col items-center justify-center gap-1 text-muted-foreground">
            <IconAlertCircle className="h-6 w-6" />
            <p className="text-sm">{th('noDayHrv')}</p>
          </div>
        )
      ) : (
        latest && (
          <HrvDetailGrid detail={latest} readings={readingsData} chartConfig={chartConfig} th={th} />
        )
      )}

      {days.length > 0 && avg != null && (
        <p className="text-xs text-muted-foreground">
          {month} · {th('monthAvg', { avg })}
        </p>
      )}
    </div>
  );
}

/** 详情卡 + 读数曲线（详情卡 1 列 / 读数图 2 列） */
function HrvDetailGrid({
  detail,
  readings,
  chartConfig,
  th,
}: {
  detail: HrvDay;
  readings: { time: string; hrv_value: number }[];
  chartConfig: {
    hrv_value: { label: string; color: string };
    weekly_avg: { label: string; color: string };
  };
  th: ReturnType<typeof useTranslations>;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="text-base">
            {th('latestNight')} · {dayjs(detail.calendar_date).format('M月D日')}
          </CardTitle>
        </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-semibold tabular-nums text-primary">
                  {detail.hrv_value ?? '—'}
                </span>
                <span className="text-sm text-muted-foreground">{th('msUnit')}</span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <dt className="text-muted-foreground">{th('weeklyAvgLabel')}</dt>
                  <dd className="font-medium tabular-nums">{detail.weekly_avg ?? '—'} ms</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{th('peak5Label')}</dt>
                  <dd className="font-medium tabular-nums">{detail.last_night_5min_high ?? '—'} ms</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{th('statusLabel')}</dt>
                  <dd className="font-medium">{statusLabel(detail.status)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{th('baselineLabel')}</dt>
                  <dd className="font-medium tabular-nums">
                    {detail.baseline_marker_value != null
                      ? `${detail.baseline_marker_value} ms`
                      : '—'}
                  </dd>
                </div>
              </dl>
              {detail.feedback_phrase && detail.feedback_phrase !== 'NONE' && (
                <p className="text-xs text-muted-foreground">{detail.feedback_phrase}</p>
              )}
              {detail.sleep_start_at && detail.sleep_end_at && (
                <p className="text-xs text-muted-foreground">
                  {th('sleepWindow')}{' '}
                  {dayjs(detail.sleep_start_at).format('HH:mm')} –{' '}
                  {dayjs(detail.sleep_end_at).format('HH:mm')}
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
              {readings.length === 0 ? (
                <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                  {th('noReadings')}
                </div>
              ) : (
                <ChartContainer
                  config={chartConfig}
                  className="h-48 w-full"
                >
                  <AreaChart data={readings} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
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
  );
}
