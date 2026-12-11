import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DAY_COLORS = ['#f4b13f', '#2ec4b6', '#ff7a5c', '#5aa9ff', '#c38bff', '#a6d65b', '#ffd166'];

/**
 * Route map: one numbered pin per stop, coloured by day, joined in order.
 * Before the plan finishes it shows just the destination.
 */
export default function TripMap({ place, trip }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile,
      tap: false,
    }).setView([20, 10], 2);
    addTiles(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    const ro = new ResizeObserver(() => map.current?.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    layer.current.clearLayers();
    const days = trip?.days?.filter((d) => d.places.length) || [];

    if (days.length) {
      const all = [];
      let n = 0;
      days.forEach((d, di) => {
        const color = DAY_COLORS[di % DAY_COLORS.length];
        d.places.forEach((p) => {
          n += 1;
          all.push([p.lat, p.lng]);
          L.marker([p.lat, p.lng], {
            icon: L.divIcon({
              className: 'pin',
              html: `<span style="--c:${color}">${n}</span>`,
              iconSize: [28, 28],
              iconAnchor: [14, 14],
            }),
            title: p.name,
          })
            .bindTooltip(`<strong>Day ${d.day}</strong> · ${escapeHtml(p.name)}`, {
              direction: 'top',
              offset: [0, -12],
            })
            .addTo(layer.current);
        });
      });
      if (all.length > 1) {
        // Like a navigation app: a bright route line with a soft white glow.
        L.polyline(all, { color: '#ffffff', weight: 8, opacity: 0.35, lineCap: 'round', lineJoin: 'round' }).addTo(
          layer.current,
        );
        L.polyline(all, { color: '#f4b13f', weight: 3.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(
          layer.current,
        );
      }
      m.fitBounds(L.latLngBounds(all).pad(0.25), { maxZoom: 12, animate: true });
    } else if (place) {
      L.marker([place.lat, place.lng], {
        icon: L.divIcon({ className: 'pin pin-dest', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
        title: place.name,
      }).addTo(layer.current);
      m.setView([place.lat, place.lng], 9, { animate: true });
    }
  }, [place, trip]);

  const count = trip?.days?.reduce((s, d) => s + d.places.length, 0) || 0;

  return (
    <section className="panel map-panel" aria-label="Route map">
      <header className="panel-head">
        <h3>Route map</h3>
        <span className="panel-note">
          {count ? `${count} stops` : place ? 'Pins appear when the plan is ready' : ''}
        </span>
      </header>
      <div className="map" ref={el} />
      {trip?.days?.length > 0 && (
        <ul className="map-key">
          {trip.days.map((d, i) => (
            <li key={d.day}>
              <span className="swatch" style={{ background: DAY_COLORS[i % DAY_COLORS.length] }} />
              Day {d.day}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Free map tiles, no key needed. The default is real satellite imagery with
 * English place names and roads on top (Esri World Imagery + reference
 * layers), so the route looks like the real place. A switch in the corner
 * offers a plain street map. If imagery fails to load, the street map is used.
 */
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const tile = (path, maxZoom) =>
  L.tileLayer(`${ESRI}/${path}/MapServer/tile/{z}/{y}/{x}`, {
    maxZoom,
    crossOrigin: true,
    attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
  });

function addTiles(map) {
  const satellite = L.layerGroup([
    tile('World_Imagery', 19),
    tile('Reference/World_Transportation', 19),
    tile('Reference/World_Boundaries_and_Places', 19),
  ]);
  const street = L.layerGroup([
    tile('Canvas/World_Light_Gray_Base', 16),
    tile('Canvas/World_Light_Gray_Reference', 16),
  ]);
  satellite.addTo(map);
  L.control
    .layers({ Satellite: satellite, Map: street }, undefined, { position: 'topright', collapsed: false })
    .addTo(map);

  // No imagery at all (blocked or offline): switch to the street map.
  const base = /** @type {L.TileLayer} */ (satellite.getLayers()[0]);
  let loaded = 0;
  let errors = 0;
  base.on('tileload', () => (loaded += 1));
  base.on('tileerror', () => {
    errors += 1;
    if (errors >= 4 && loaded === 0 && map.hasLayer(satellite)) {
      map.removeLayer(satellite);
      street.addTo(map);
    }
  });
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
