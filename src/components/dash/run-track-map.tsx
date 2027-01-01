'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export interface RunTrackData {
  activity_id: number;
  polyline: number[][];
  start: number[] | null;
  end: number[] | null;
  km_markers: { lap_index: number; lat: number; lon: number }[];
  point_count: number;
}

interface RunTrackMapProps {
  track: RunTrackData | null;
}

const EMPTY_HEIGHT = 220;
const MAP_HEIGHT = 360;

function mapStyleUrl(key: string, dark: boolean): string {
  const style = dark ? 'streets-v2-dark' : 'streets-v2';
  return `https://api.maptiler.com/maps/${style}/style.json?key=${key}`;
}

/** 把浏览器计算后的任意颜色（lab/oklch/display-p3 等）归一化成 rgb()/rgba() 字符串 */
function normalizeColor(color: string): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '';
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  if (a === 255) return `rgb(${r}, ${g}, ${b})`;
  return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}

/** MapLibre style spec 不认 CSS 变量和 lab()/oklch()：用 probe 取计算色，再用 canvas 归一化成 rgb() */
function resolveCssVar(name: string): string {
  if (typeof document === 'undefined') return '';
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return normalizeColor(color) || color;
}

/** chart-3 token 的兜底色（probe 失败时用）：浅色蓝 / 深色金 */
const TRACK_COLOR_FALLBACK: Record<'light' | 'dark', string> = {
  light: '#3f5285',
  dark: '#d9a64c',
};

/** MapLibre + MapTiler：绘制 WGS84 [lat, lon] 轨迹 */
export function RunTrackMap({ track }: RunTrackMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const { resolvedTheme } = useTheme();
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY?.trim() ?? '';
  const polyline = track?.polyline;
  const hasPoints = (polyline?.length ?? 0) > 0;

  useEffect(() => {
    if (!key || !hasPoints || !polyline || !containerRef.current) return;

    const dark = resolvedTheme === 'dark';
    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: mapStyleUrl(key, dark),
      attributionControl: { compact: true },
    });
    mapRef.current = map;

    map.on('load', () => {
      const coordinates = polyline.map(([lat, lon]) => [lon, lat] as [number, number]);
      if (map.getSource('run-track')) {
        (map.getSource('run-track') as maplibregl.GeoJSONSource).setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates },
        });
      } else {
        map.addSource('run-track', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates },
          },
        });
        map.addLayer({
          id: 'run-track-line',
          type: 'line',
          source: 'run-track',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': resolveCssVar('--chart-3') || TRACK_COLOR_FALLBACK[dark ? 'dark' : 'light'],
            'line-width': 4,
            'line-opacity': 0.9,
          },
        });
      }

      const bounds = coordinates.reduce(
        (b, c) => b.extend(c),
        new maplibregl.LngLatBounds(coordinates[0], coordinates[0]),
      );
      map.fitBounds(bounds, { padding: 48, maxZoom: 16, duration: 0 });
    });

    return () => { map.remove(); mapRef.current = null; };
  }, [key, hasPoints, polyline, track, resolvedTheme]);

  if (!track) {
    return <div style={{ minHeight: EMPTY_HEIGHT }} className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-sm text-muted-foreground">轨迹加载中…</div>;
  }

  if (track.point_count === 0 || !hasPoints) {
    return <div style={{ minHeight: EMPTY_HEIGHT }} className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-sm text-muted-foreground">暂无轨迹数据（解析后生成）</div>;
  }

  if (!key) {
    return <div style={{ minHeight: EMPTY_HEIGHT }} className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-sm text-muted-foreground">未配置 NEXT_PUBLIC_MAPTILER_KEY，无法加载地图底图</div>;
  }

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-lg border border-border"
      style={{ height: MAP_HEIGHT }}
    />
  );
}
