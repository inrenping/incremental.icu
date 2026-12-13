'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import dayjs from 'dayjs';
import { useParams, useRouter } from 'next/navigation';
import { IconArrowLeft, IconDownload, IconRefresh, IconSend } from '@tabler/icons-react';
import { authFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import type { RunTrackData } from '@/components/dash/run-track-map';

const RunTrackMap = dynamic(
  () => import('@/components/dash/run-track-map').then((m) => m.RunTrackMap),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-sm text-muted-foreground"
        style={{ minHeight: 220 }}
      >
        地图加载中…
      </div>
    ),
  },
);

interface ActivitySummary {
  id: number;
  activity_id: number;
  activity_name: string;
  source_type: string;
  sport_type_raw: string | null;
  start_time_local: string;
  distance_meters: number | null;
  duration_seconds: number | null;
  moving_duration_seconds: number | null;
  calories: number | null;
  average_hr: number | null;
  max_hr: number | null;
  elevation_gain: number | null;
}

interface Split {
  lap_index: number;
  start_time: string | null;
  distance_m: number | null;
  duration_s: number | null;
  pace_s: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  elevation_gain: number | null;
  avg_cadence: number | null;
}

interface RunFitData {
  activity_id: number;
  splits: Split[];
  split_count: number;
}

interface AppConfig {
  id: number;
  account: string;
  source_type: string;
  region: string;
  is_active: boolean;
}

const formatDuration = (seconds: number | null | undefined) => {
  if (seconds === null || seconds === undefined) return '--';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts = [m.toString().padStart(2, '0'), s.toString().padStart(2, '0')];
  if (h > 0) parts.unshift(h.toString().padStart(2, '0'));
  return parts.join(':');
};

const formatPace = (paceS: number | null | undefined) => {
  if (paceS === null || paceS === undefined || paceS <= 0) return '--';
  const m = Math.floor(paceS / 60);
  const s = Math.round(paceS % 60);
  return `${m}'${s.toString().padStart(2, '0')}"`;
};

export default function RunFitPage() {
  const params = useParams();
  const router = useRouter();
  const activityId = Number(params.activityId);

  const [activity, setActivity] = useState<ActivitySummary | null>(null);
  const [runFit, setRunFit] = useState<RunFitData | null>(null);
  const [track, setTrack] = useState<RunTrackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [apps, setApps] = useState<AppConfig[]>([]);
  const [pushing, setPushing] = useState(false);
  const [pushResult, setPushResult] = useState<{ success: boolean; msg: string } | null>(null);

  const fetchActivity = useCallback(async () => {
    try {
      const res = await authFetch(`/api/v1/base/getActivity?id=${activityId}`);
      const result = await res.json();
      if (result.status === 'success') setActivity(result.data as ActivitySummary);
    } catch (err) {
      console.error('fetchActivity error:', err);
    }
  }, [activityId]);

  const fetchRunFit = useCallback(async () => {
    try {
      const res = await authFetch(`/api/v1/base/getRunFit/${activityId}`);
      const result = await res.json();
      // getRunFit 返回裸数据（无 status 包装），直接按 splits 数组判断
      if (Array.isArray(result.splits)) setRunFit(result as RunFitData);
      else setRunFit({ activity_id: activityId, splits: [], split_count: 0 });
    } catch {
      setRunFit({ activity_id: activityId, splits: [], split_count: 0 });
    }
  }, [activityId]);

  const fetchTrack = useCallback(async () => {
    try {
      const res = await authFetch(`/api/v1/base/getRunFitTrack/${activityId}`);
      const result = await res.json();
      // getRunFitTrack 同样返回裸数据
      if (result && (Array.isArray(result.polyline) || result.point_count === 0)) {
        setTrack(result as RunTrackData);
      } else {
        setTrack(null);
      }
    } catch {
      setTrack(null);
    }
  }, [activityId]);

  const fetchApps = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/base/getConnectConfigs');
      const data = await res.json();
      if (Array.isArray(data)) setApps(data as AppConfig[]);
    } catch (err) {
      console.error('fetchApps error:', err);
    }
  }, []);

  useEffect(() => {
    if (!activityId) return;
    setLoading(true);
    Promise.all([fetchActivity(), fetchRunFit(), fetchTrack(), fetchApps()]).finally(() => setLoading(false));
  }, [activityId, fetchActivity, fetchRunFit, fetchTrack, fetchApps]);

  const handleParse = async () => {
    if (parsing) return;
    setParsing(true);
    try {
      const res = await authFetch(`/api/v1/base/parseRunFit/${activityId}`, { method: 'POST' });
      const result = await res.json();
      if (result.status === 'success') {
        toast.success(`解析完成：${result.split_count} 分段 / ${result.record_count} 点位`);
        await Promise.all([fetchRunFit(), fetchTrack()]);
      } else {
        toast.error(result.detail || '解析失败');
      }
    } catch (err) {
      console.error('parse error:', err);
      toast.error('解析请求失败');
    } finally {
      setParsing(false);
    }
  };

  const handleDownload = async () => {
    if (!activity || downloading) return;
    setDownloading(true);
    try {
      const res = await authFetch(`/api/v1/base/downloadActivity/${activity.id}`);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${activity.source_type}.fit`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('download error:', err);
      toast.error('下载失败');
    } finally {
      setDownloading(false);
    }
  };

  const handlePushToPlatform = async (targetConnectId: number) => {
    if (pushing || !activity) return;
    setPushing(true);
    setPushResult(null);
    try {
      const res = await authFetch(`/api/v1/base/uploadActivity2Target/${activity.id}/${targetConnectId}`, { method: 'POST' });
      const result = await res.json();
      if (result.status === 'success') {
        setPushResult({ success: true, msg: `已推送到 ${apps.find((a) => a.id === targetConnectId)?.source_type ?? '目标账号'}` });
        toast.success('推送成功');
      } else {
        setPushResult({ success: false, msg: result.detail || '推送失败' });
        toast.error('推送失败');
      }
    } catch (err) {
      console.error('push error:', err);
      toast.error('推送请求失败');
    } finally {
      setPushing(false);
    }
  };

  const splits = runFit?.splits ?? [];
  const hasSplits = splits.length > 0;
  const avgPaceS = useMemo(() => {
    const valid = splits.filter((s) => s.pace_s && s.pace_s > 0);
    if (!valid.length) return null;
    return valid.reduce((sum, s) => sum + (s.pace_s as number), 0) / valid.length;
  }, [splits]);
  const bestPace = useMemo(() => {
    const valid = splits.filter((s) => s.pace_s && s.pace_s > 0);
    if (!valid.length) return null;
    return Math.min(...valid.map((s) => s.pace_s as number));
  }, [splits]);

  if (loading) {
    return (
      <div className="p-8 text-center text-muted-foreground">加载中…</div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      {/* 头部 */}
      <div className="mb-4 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <IconArrowLeft size={18} />
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-foreground">
            {activity?.activity_name ?? `活动 #${activityId}`}
          </h1>
          <p className="text-xs text-muted-foreground">
            {activity ? `${activity.source_type} · ${dayjs(activity.start_time_local).format('YYYY-MM-DD HH:mm')}` : ''}
          </p>
        </div>
      </div>

      {/* 操作区 */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {!hasSplits ? (
          <Button onClick={handleParse} disabled={parsing} className="shrink-0">
            {parsing ? <IconRefresh size={16} className="animate-spin" /> : null}
            {parsing ? '解析中…' : '解析明细'}
          </Button>
        ) : (
          <Button variant="outline" onClick={handleParse} disabled={parsing} className="shrink-0">
            {parsing ? <IconRefresh size={16} className="animate-spin" /> : null}
            {parsing ? '重新解析…' : '重新解析'}
          </Button>
        )}
        <Button variant="outline" onClick={handleDownload} disabled={downloading} className="shrink-0">
          {downloading ? <IconRefresh size={16} className="animate-spin" /> : <IconDownload size={16} />}
          {downloading ? '下载中…' : '下载 FIT'}
        </Button>
        {apps.filter((a) => a.is_active).map((target) => (
          <Button
            key={target.id}
            variant="outline"
            onClick={() => handlePushToPlatform(target.id)}
            disabled={pushing}
            className="shrink-0"
          >
            {pushing ? <IconRefresh size={16} className="animate-spin" /> : <IconSend size={16} />}
            推送到 {target.source_type}_{target.region}({target.account})
          </Button>
        ))}
        {pushResult && (
          <span className={`text-xs ${pushResult.success ? 'text-green-600' : 'text-red-600'}`}>
            {pushResult.msg}
          </span>
        )}
      </div>

      {/* 轨迹 */}
      <div className="mb-6">
        <div className="mb-2 text-sm font-medium text-foreground">轨迹</div>
        <RunTrackMap track={track} />
        <div className="mt-1.5 flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-green-500" /> 起点
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500" /> 终点
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-primary/40" /> 每公里
          </span>
        </div>
      </div>

      {/* 汇总卡片 */}
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: '距离', value: activity?.distance_meters != null ? `${(activity.distance_meters / 1000).toFixed(2)} km` : '--' },
          { label: '运动时间', value: formatDuration(activity?.moving_duration_seconds ?? activity?.duration_seconds) },
          { label: '平均配速', value: formatPace(avgPaceS) },
          { label: '平均心率', value: activity?.average_hr ? `${activity.average_hr} bpm` : '--' },
          { label: '累计上升', value: activity?.elevation_gain != null ? `${activity.elevation_gain} m` : '--' },
          { label: '卡路里', value: activity?.calories != null ? `${activity.calories} kcal` : '--' },
        ].map((card) => (
          <div key={card.label} className="rounded-lg border border-border bg-card p-3">
            <div className="text-xs text-muted-foreground">{card.label}</div>
            <div className="mt-1 font-mono text-lg font-semibold text-foreground">{card.value}</div>
          </div>
        ))}
      </div>

      {/* 分段表 */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-sm font-medium text-foreground">分段详情</div>
          {!hasSplits && <span className="text-xs text-muted-foreground">{activity?.sport_type_raw && !isRunningSport(activity.sport_type_raw) ? '非跑步类活动不支持解析' : ''}</span>}
        </div>
        {!hasSplits ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
            {activity?.sport_type_raw && !isRunningSport(activity.sport_type_raw)
              ? '该活动不是跑步类，暂不支持解析'
              : '暂无分段数据，点击上方「解析明细」生成'}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-muted-foreground">
                  <th className="px-3 py-2 text-left font-medium">圈数</th>
                  <th className="px-3 py-2 text-right font-medium">距离</th>
                  <th className="px-3 py-2 text-right font-medium">时间</th>
                  <th className="px-3 py-2 text-right font-medium">平均配速</th>
                  <th className="px-3 py-2 text-right font-medium">平均心率</th>
                  <th className="px-3 py-2 text-right font-medium sm:hidden">最高心率</th>
                  <th className="px-3 py-2 text-right font-medium sm:hidden">爬升</th>
                  <th className="px-3 py-2 text-right font-medium sm:hidden">步频</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {splits.map((s) => {
                  const isBest = bestPace != null && s.pace_s === bestPace;
                  return (
                    <tr key={s.lap_index} className={`${isBest ? 'bg-primary/10' : ''} ${isBest ? 'font-semibold' : ''}`}>
                      <td className="px-3 py-2 text-foreground">{s.lap_index}</td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                        {s.distance_m != null ? `${(s.distance_m / 1000).toFixed(2)} km` : '--'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground">{formatDuration(s.duration_s)}</td>
                      <td className={`px-3 py-2 text-right font-mono ${isBest ? 'text-primary' : 'text-muted-foreground'}`}>
                        {formatPace(s.pace_s)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                        {s.avg_hr ? `${s.avg_hr}` : '--'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground sm:hidden">
                        {s.max_hr ?? '--'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground sm:hidden">
                        {s.elevation_gain != null ? `${Math.round(s.elevation_gain)} m` : '--'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-muted-foreground sm:hidden">
                        {s.avg_cadence ?? '--'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function isRunningSport(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return ['running', 'treadmill_running', 'indoor_running', 'trail_running', 'track_running'].includes(raw.toLowerCase());
}
