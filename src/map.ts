import './leaflet-global';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';
import type { Category, Restaurant } from './types';
import { categoryInfo, isStarred } from './categories';
import { clusterCategory, pinHtml } from './pins';

export interface MapApi {
  setVisible(cats: Set<Category>): void;
}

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
  const map = L.map(el, { zoomControl: false, minZoom: 4, maxZoom: 18 });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
  L.tileLayer(`${esri}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
    attribution: 'Zemin &copy; Esri, HERE, Garmin, &copy; OpenStreetMap katkıcıları',
    className: 'tiles-base',
    maxNativeZoom: 16,
    maxZoom: 18,
  }).addTo(map);
  L.tileLayer(`${esri}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, {
    className: 'tiles-labels',
    maxNativeZoom: 16,
    maxZoom: 18,
    pane: 'overlayPane',
  }).addTo(map);

  const markers = data.map((r) => makeMarker(r, onSelect));
  const starred = L.layerGroup().addTo(map);
  const clustered = L.markerClusterGroup({
    iconCreateFunction: clusterIcon,
    showCoverageOnHover: false,
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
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

  return {
    setVisible(cats) {
      const visible = markers.filter((m) => cats.has(m.restaurant.category));
      starred.clearLayers();
      clustered.clearLayers();
      visible.filter((m) => isStarred(m.restaurant.category)).forEach((m) => starred.addLayer(m));
      clustered.addLayers(visible.filter((m) => !isStarred(m.restaurant.category)));
    },
  };
}
