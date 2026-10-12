import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { t } from '../i18n';

/**
 * Worksite pin and its check-in zone (tolerance circle) on OpenStreetMap.
 * A drawn pin (divIcon) avoids Leaflet's default marker images, which bundlers break.
 */
export function SiteMap({
  latitude,
  longitude,
  toleranceM,
  name,
}: {
  latitude: number;
  longitude: number;
  toleranceM: number;
  name: string;
}) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    const centre: L.LatLngExpression = [latitude, longitude];
    const map = L.map(el.current, { scrollWheelZoom: false, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    // Fit the check-in zone with a margin. latLng.toBounds needs no map view, unlike
    // circle.getBounds(), which crashes before the map has one.
    map.fitBounds(L.latLng(latitude, longitude).toBounds(toleranceM * 2).pad(0.6));
    L.circle(centre, {
      radius: toleranceM,
      color: '#15803d',
      weight: 2,
      fillColor: '#15803d',
      fillOpacity: 0.12,
    }).addTo(map);
    L.marker(centre, {
      title: name,
      alt: name,
      icon: L.divIcon({ className: 'site-pin', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28] }),
    })
      .addTo(map)
      .bindPopup(`<strong>${escapeHtml(name)}</strong><br>${escapeHtml(t('worksite.map.zone', { radius: toleranceM }))}`);
    return () => {
      map.remove();
    };
  }, [latitude, longitude, toleranceM, name]);

  return (
    <div>
      <div ref={el} className="site-map z-0 mb-2" role="img" aria-label={t('worksite.map.label', { name })} />
      <p className="text-secondary small mb-0">
        {t('worksite.map.legend', { radius: toleranceM })} · {latitude.toFixed(6)}, {longitude.toFixed(6)}
      </p>
    </div>
  );
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}
