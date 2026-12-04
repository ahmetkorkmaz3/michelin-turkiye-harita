import './leaflet-global';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';
import type { Category, Restaurant } from './types';
import { categoryInfo, isStarred } from './categories';
import { clusterCategory, pinHtml } from './pins';
import { escapeHtml } from './escape';

export interface MapApi {
  setVisible(cats: Set<Category>): void;
  /** Draws our own Turkey map from province shapes. Street tiles then show only when zoomed in. */
  addLand(geo: GeoJSON.FeatureCollection): void;
}

/** Street tiles start at this zoom. Below it the map shows only our own Turkey shape. */
export const STREET_ZOOM = 11;

/** Turkey with some sea around it. The map does not go outside this box. */
const TURKEY_BOX = L.latLngBounds([33.4, 23.0], [44.2, 47.5]);

interface PinMarker extends L.Marker {
  restaurant: Restaurant;
}

const isActivateKey = (e: KeyboardEvent): boolean => e.key === 'Enter' || e.key === ' ';

function makeMarker(r: Restaurant, onSelect: (r: Restaurant) => void): PinMarker {
  const size = r.category === 'two-stars' ? 60 : isStarred(r.category) ? 52 : 42;
  const marker = L.marker([r.lat, r.lng], {
    icon: L.divIcon({ html: pinHtml(r), className: 'pin-icon', iconSize: [size, size] }),
    keyboard: true,
    title: r.name,
    riseOnHover: true,
    zIndexOffset: isStarred(r.category) ? 1000 : 0,
  }) as PinMarker;
  marker.restaurant = r;
  marker.on('click', () => onSelect(r));
  marker.on('keypress', (e: L.LeafletKeyboardEvent) => {
    if (isActivateKey(e.originalEvent)) onSelect(r);
  });
  return marker;
}

function clusterIcon(cluster: L.MarkerCluster): L.DivIcon {
  const children = cluster.getAllChildMarkers() as PinMarker[];
  const cat = clusterCategory(children.map((m) => m.restaurant.category));
  const count = cluster.getChildCount();
  return L.divIcon({
    html: `<div class="cluster cluster--${cat}" style="--c:${categoryInfo(cat).color}"><span>${count}</span></div>`,
    className: 'cluster-icon',
    iconSize: [56, 56],
  });
}

export function createMap(el: HTMLElement, data: Restaurant[], onSelect: (r: Restaurant) => void): MapApi {
  const map = L.map(el, {
    zoomControl: false,
    minZoom: 5,
    maxZoom: 18,
    maxBounds: TURKEY_BOX,
    maxBoundsViscosity: 0.9,
    zoomSnap: 0.25,
  });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  map.attributionControl.setPrefix(false);

  // Our own map sits under the street tiles.
  map.createPane('land').style.zIndex = '150';
  map.createPane('province-labels').style.zIndex = '350';

  const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
  const streetLayers = (minZoom: number) => [
    L.tileLayer(`${esri}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
      attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap',
      className: 'tiles-base',
      minZoom,
      updateWhenIdle: false,
      keepBuffer: 6,
      maxNativeZoom: 16,
      maxZoom: 18,
    }),
    L.tileLayer(`${esri}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, {
      className: 'tiles-labels',
      minZoom,
      updateWhenIdle: false,
      keepBuffer: 6,
      maxNativeZoom: 16,
      maxZoom: 18,
      pane: 'overlayPane',
    }),
  ];
  // Until our own map loads, the street tiles show at every zoom.
  let streets = streetLayers(0);
  streets.forEach((t) => t.addTo(map));

  const syncZoom = () => {
    el.dataset.zoom = String(Math.floor(map.getZoom()));
    el.classList.toggle('map--streets', map.getZoom() >= STREET_ZOOM);
  };
  map.on('zoomend', syncZoom);

  const markers = data.map((r) => makeMarker(r, onSelect));
  const starred = L.layerGroup().addTo(map);
  const clustered = L.markerClusterGroup({
    iconCreateFunction: clusterIcon,
    showCoverageOnHover: false,
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    // 286 pins are few. Keep them all on the page, so a pan does not remove
    // and add them again (that replays the pop-in and looks like a reload).
    removeOutsideVisibleBounds: false,
  }).addTo(map);
  // Enter on a focused cluster zooms into it, like a click.
  clustered.on('clusterkeypress', (e: L.LeafletEvent) => {
    const ev = e as L.LeafletEvent & { layer: L.MarkerCluster; originalEvent: KeyboardEvent };
    if (isActivateKey(ev.originalEvent)) ev.layer.zoomToBounds({ padding: [24, 24] });
  });

  const bounds = L.latLngBounds(data.map((r) => [r.lat, r.lng] as L.LatLngTuple));
  if (bounds.isValid()) {
    // Keep the pins clear of the floating title card and filter dock.
    const narrow = el.clientWidth < 900;
    map.fitBounds(bounds, {
      paddingTopLeft: narrow ? [8, 100] : [40, 140],
      paddingBottomRight: narrow ? [8, 80] : [40, 110],
    });
  } else map.setView([39.0, 35.0], 6);
  syncZoom();
  // Pins pop in once, on the first load. After that, new pins from a zoom show at once.
  window.setTimeout(() => el.classList.add('map--ready'), 1200);

  return {
    addLand(geo) {
      streets.forEach((t) => t.remove());
      streets = streetLayers(STREET_ZOOM);
      streets.forEach((t) => t.addTo(map));
      el.classList.add('map--own');
      map.attributionControl.addAttribution('geoBoundaries (CC BY-SA)');

      L.geoJSON(geo, {
        pane: 'land',
        // Draw the land far past the screen edge, so a pan does not show empty sea.
        // Leaflet passes this option to each polygon. The GeoJSON type does not list it.
        ...({ renderer: L.svg({ pane: 'land', padding: 1.5 }) } as L.PathOptions),
        style: () => ({ className: 'province', weight: 1, fillOpacity: 1 }),
        onEachFeature: (f, layer) => {
          const name = String(f.properties?.name ?? '');
          layer.on('mouseover', () => (layer as L.Path).getElement()?.classList.add('province--hover'));
          layer.on('mouseout', () => (layer as L.Path).getElement()?.classList.remove('province--hover'));
          const at = f.properties?.label as [number, number] | undefined;
          if (!at) return;
          L.marker([at[1], at[0]], {
            pane: 'province-labels',
            interactive: false,
            keyboard: false,
            icon: L.divIcon({ className: 'province-label', html: `<span>${escapeHtml(name)}</span>`, iconSize: [0, 0] }),
          }).addTo(map);
        },
      }).addTo(map);
    },
    setVisible(cats) {
      const visible = markers.filter((m) => cats.has(m.restaurant.category));
      starred.clearLayers();
      clustered.clearLayers();
      visible.filter((m) => isStarred(m.restaurant.category)).forEach((m) => starred.addLayer(m));
      clustered.addLayers(visible.filter((m) => !isStarred(m.restaurant.category)));
    },
  };
}
