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

function EmptyTrack({ message }: { message: string }) {
  return (
    <div
      className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-sm text-muted-foreground"
      style={{ minHeight: EMPTY_HEIGHT }}
    >
      {message}
    </div>
  );
}

function mapStyleUrl(key: string, dark: boolean): string {
  const style = dark ? 'streets-v2-dark' : 'streets-v2';
  return `https://api.maptiler.com/maps/${style}/style.json?key=${key}`;
}

/** MapLibre + MapTiler：绘制 WGS84 [lat, lon] 轨迹 */
export function RunTrackMap({ track }: RunTrackMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const { resolvedTheme } = useTheme();

  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY?.trim() ?? '';
  const polyline = track?.polyline;
  const hasPoints = (polyline?.length ?? 0) > 0;

  useEffect(() => {
    if (!key || !hasPoints || !polyline || !containerRef.current) return;

    const dark = resolvedTheme === 'dark';
    // Next 16 + Turbopack 打包后 import.meta.url 非 http(s)，maplibre 默认 worker URL 解析为空
    // 导致 new Worker('') 抓到页面 HTML（MIME text/html）。改为指向 public/ 下的 worker 文件。
    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: mapStyleUrl(key, dark),
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

    const clearMarkers = () => {
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
    };

    const addDotMarker = (lat: number, lon: number, color: string) => {
      const el = document.createElement('div');
      el.style.width = '14px';
      el.style.height = '14px';
      el.style.borderRadius = '9999px';
      el.style.background = color;
      el.style.border = '2px solid #fff';
      el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.35)';
      const marker = new maplibregl.Marker({ element: el }).setLngLat([lon, lat]).addTo(map);
      markersRef.current.push(marker);
    };

    const addKmMarker = (lat: number, lon: number, label: number) => {
      const el = document.createElement('div');
      el.textContent = String(label);
      el.style.width = '22px';
      el.style.height = '22px';
      el.style.borderRadius = '9999px';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.fontSize = '11px';
      el.style.fontWeight = '700';
      el.style.color = '#fff';
      el.style.background = '#3b82f6';
      el.style.border = '2px solid #fff';
      el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.3)';
      const marker = new maplibregl.Marker({ element: el }).setLngLat([lon, lat]).addTo(map);
      markersRef.current.push(marker);
    };

    const drawTrack = () => {
      clearMarkers();

      // API 为 [lat, lon]，GeoJSON 需要 [lon, lat]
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
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#3b82f6',
            'line-width': 4,
            'line-opacity': 0.9,
          },
        });
      }

      for (const m of track.km_markers ?? []) {
        addKmMarker(m.lat, m.lon, m.lap_index);
      }

      if (track.start) addDotMarker(track.start[0], track.start[1], '#22c55e');
      if (track.end) addDotMarker(track.end[0], track.end[1], '#ef4444');

      const bounds = coordinates.reduce(
        (b, c) => b.extend(c),
        new maplibregl.LngLatBounds(coordinates[0], coordinates[0]),
      );
      map.fitBounds(bounds, { padding: 48, maxZoom: 16, duration: 0 });
    };

    map.on('load', drawTrack);

    return () => {
      clearMarkers();
      map.remove();
      mapRef.current = null;
    };
  }, [key, hasPoints, polyline, track, resolvedTheme]);

  if (!track) {
    return <EmptyTrack message="轨迹加载中…" />;
  }

  if (track.point_count === 0 || !hasPoints) {
    return <EmptyTrack message="暂无轨迹数据（解析后生成）" />;
  }

  if (!key) {
    return <EmptyTrack message="未配置 NEXT_PUBLIC_MAPTILER_KEY，无法加载地图底图" />;
  }

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-lg border border-border"
      style={{ height: MAP_HEIGHT }}
    />
  );
}
