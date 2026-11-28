import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MarkerClusterGroup, type MarkerCluster } from 'leaflet.markercluster';
import { DistrictItem } from '../data/districts';
import {
  INITIAL_MAP_CENTER,
  INITIAL_MAP_ZOOM,
  PickupPoint,
} from '../data/pickupPoints';

interface PickupMapProps {
  points: PickupPoint[];
  districts: DistrictItem[];
  selectedPointId: string | null;
  selectedDistrictId: string | null;
  userCoords: [number, number];
  flyToUserTick: number;
  resetViewTick: number;
  fitBoundsTick: number;
  isNationwideView: boolean;
  onSelectPoint: (point: PickupPoint) => void;
  onSelectDistrict: (district: DistrictItem) => void;
  onMapTap?: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createBtsPinIcon(isSelected: boolean): L.DivIcon {
  const width = isSelected ? 46 : 40;
  const height = isSelected ? 56 : 49;
  const fill = isSelected ? '#EA580C' : '#FF6B00';

  const html = `
    <div class="bts-pin ${isSelected ? 'bts-pin--selected' : ''}" style="width:${width}px;height:${height}px;">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 49" width="${width}" height="${height}" fill="none">
        <path
          d="M20 1C9.50659 1 1 9.50659 1 20C1 32.85 17.15 46.12 19.18 47.74C19.66 48.12 20.34 48.12 20.82 47.74C22.85 46.12 39 32.85 39 20C39 9.50659 30.4934 1 20 1Z"
          fill="${fill}"
          stroke="#FFFFFF"
          stroke-width="2"
        />
        <circle cx="20" cy="19.5" r="13.5" fill="#FFFFFF" />
        <text
          x="20"
          y="23"
          text-anchor="middle"
          font-family="'Plus Jakarta Sans', Arial, sans-serif"
          font-size="10.2"
          font-weight="800"
          letter-spacing="-0.3"
          fill="${fill}"
        >BTS</text>
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'bts-pin-wrapper',
    html,
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 2],
  });
}

function createDistrictTmIcon(district: DistrictItem, isSelected: boolean): L.DivIcon {
  const pinW = isSelected ? 54 : 48;
  const pinH = isSelected ? 64 : 58;
  const fill = isSelected ? '#FF6B00' : '#1E293B';
  const stroke = isSelected ? '#FFFFFF' : '#FF6B00';
  const textFill = isSelected ? '#EA580C' : '#1E293B';
  const safeName = escapeHtml(district.shortName);

  const html = `
    <div class="tm-pin-container ${isSelected ? 'tm-pin-container--selected' : ''}" style="width:${pinW}px;">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 58" width="${pinW}" height="${pinH}" fill="none">
        <path
          d="M24 1.5C11.5736 1.5 1.5 11.5736 1.5 24C1.5 39.2 20.65 54.6 23.02 56.47C23.59 56.92 24.41 56.92 24.98 56.47C27.35 54.6 46.5 39.2 46.5 24C46.5 11.5736 36.4264 1.5 24 1.5Z"
          fill="${fill}"
          stroke="${stroke}"
          stroke-width="2.2"
        />
        <circle cx="24" cy="23.5" r="15.5" fill="#FFFFFF" />
        <text
          x="24"
          y="27.5"
          text-anchor="middle"
          font-family="'Plus Jakarta Sans', Arial, sans-serif"
          font-size="12.5"
          font-weight="800"
          letter-spacing="0.2"
          fill="${textFill}"
        >TM</text>
      </svg>
      <div class="tm-name-tag ${isSelected ? 'tm-name-tag--selected' : ''}">${safeName}</div>
    </div>
  `;

  return L.divIcon({
    className: 'tm-pin-wrapper',
    html,
    iconSize: [pinW, pinH],
    iconAnchor: [pinW / 2, pinH - 2],
  });
}

function createUserLocationIcon(): L.DivIcon {
  const html = `
    <div class="relative flex items-center justify-center" style="width:30px;height:30px;">
      <div class="bts-user-tooltip">Siz shu yerdasiz</div>
      <div class="bts-user-dot">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="#14151A" aria-hidden="true">
          <circle cx="12" cy="7.5" r="3.75" />
          <path d="M5.5 19.5C5.5 16.1863 8.41015 13.5 12 13.5C15.5899 13.5 18.5 16.1863 18.5 19.5V20.5H5.5V19.5Z" />
        </svg>
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'bts-user-location-wrapper',
    html,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export function PickupMap({
  points,
  districts,
  selectedPointId,
  selectedDistrictId,
  userCoords,
  flyToUserTick,
  resetViewTick,
  fitBoundsTick,
  isNationwideView,
  onSelectPoint,
  onSelectDistrict,
  onMapTap,
}: PickupMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const btsClusterRef = useRef<MarkerClusterGroup | null>(null);
  const tmClusterRef = useRef<MarkerClusterGroup | null>(null);
  const btsMarkersMapRef = useRef<Map<string, L.Marker>>(new Map());
  const tmMarkersMapRef = useRef<Map<string, { marker: L.Marker; district: DistrictItem }>>(
    new Map()
  );
  const userMarkerRef = useRef<L.Marker | null>(null);

  const onSelectPointRef = useRef(onSelectPoint);
  onSelectPointRef.current = onSelectPoint;

  const onSelectDistrictRef = useRef(onSelectDistrict);
  onSelectDistrictRef.current = onSelectDistrict;

  const onMapTapRef = useRef(onMapTap);
  onMapTapRef.current = onMapTap;

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: INITIAL_MAP_CENTER,
      zoom: INITIAL_MAP_ZOOM,
      zoomControl: false,
      attributionControl: true,
    });

    // Standard free OpenStreetMap street tiles (no API key required)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    // 1. District TM markers cluster layer (behind BTS pins)
    const tmCluster = new MarkerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 56,
      disableClusteringAtZoom: 10,
      animate: true,
      iconCreateFunction: (cluster: MarkerCluster) => {
        const count = cluster.getChildCount();
        const size = count >= 10 ? 46 : 42;
        return L.divIcon({
          className: 'tm-cluster-icon',
          html: `<div class="tm-cluster-circle" style="width:${size}px;height:${size}px;"><span style="font-size:13px;">${count}</span><span style="font-size:8px;letter-spacing:0.3px;opacity:0.9;">TM</span></div>`,
          iconSize: L.point(size, size),
          iconAnchor: L.point(size / 2, size / 2),
        });
      },
    });

    // 2. BTS Express markers cluster layer (vibrant orange #FF6B00)
    const btsCluster = new MarkerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 32,
      disableClusteringAtZoom: 13,
      animate: true,
      iconCreateFunction: (cluster: MarkerCluster) => {
        const count = cluster.getChildCount();
        const size = count >= 10 ? 44 : 40;
        return L.divIcon({
          className: 'bts-cluster-icon',
          html: `<div class="bts-cluster-circle" style="width:${size}px;height:${size}px;font-size:${count >= 10 ? 15 : 14}px;">${count}</div>`,
          iconSize: L.point(size, size),
          iconAnchor: L.point(size / 2, size / 2),
        });
      },
    });

    map.addLayer(tmCluster as unknown as L.Layer);
    map.addLayer(btsCluster as unknown as L.Layer);

    const userMarker = L.marker(userCoords, {
      icon: createUserLocationIcon(),
      zIndexOffset: 900,
      interactive: false,
    }).addTo(map);

    map.on('click', () => {
      onMapTapRef.current?.();
    });

    mapRef.current = map;
    tmClusterRef.current = tmCluster;
    btsClusterRef.current = btsCluster;
    userMarkerRef.current = userMarker;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tmClusterRef.current = null;
      btsClusterRef.current = null;
      userMarkerRef.current = null;
      btsMarkersMapRef.current.clear();
      tmMarkersMapRef.current.clear();
    };
  }, []);

  // Sync filtered BTS pickup point markers
  useEffect(() => {
    const btsCluster = btsClusterRef.current;
    if (!btsCluster) return;

    btsCluster.clearLayers();
    btsMarkersMapRef.current.clear();

    const newMarkers: L.Marker[] = [];

    for (const point of points) {
      const isSelected = point.id === selectedPointId;
      const marker = L.marker(point.coords, {
        icon: createBtsPinIcon(isSelected),
        zIndexOffset: isSelected ? 820 : 220,
        title: point.name,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectPointRef.current(point);
      });

      btsMarkersMapRef.current.set(point.id, marker);
      newMarkers.push(marker);
    }

    btsCluster.addLayers(newMarkers);
  }, [points]);

  // Sync Uzbekistan district "TM" markers
  useEffect(() => {
    const tmCluster = tmClusterRef.current;
    if (!tmCluster) return;

    tmCluster.clearLayers();
    tmMarkersMapRef.current.clear();

    const newMarkers: L.Marker[] = [];

    for (const district of districts) {
      const isSelected = district.id === selectedDistrictId;
      const marker = L.marker(district.coords, {
        icon: createDistrictTmIcon(district, isSelected),
        zIndexOffset: isSelected ? 780 : 80,
        title: `${district.name} (TM)`,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectDistrictRef.current(district);
      });

      tmMarkersMapRef.current.set(district.id, { marker, district });
      newMarkers.push(marker);
    }

    tmCluster.addLayers(newMarkers);
  }, [districts]);

  // Update selected BTS marker icon & fly to it
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    btsMarkersMapRef.current.forEach((marker, id) => {
      const isSelected = id === selectedPointId;
      marker.setIcon(createBtsPinIcon(isSelected));
      marker.setZIndexOffset(isSelected ? 820 : 220);
    });

    if (selectedPointId) {
      const target = points.find((p) => p.id === selectedPointId);
      if (target) {
        const nextZoom = Math.max(map.getZoom(), 14);
        map.flyTo(target.coords, nextZoom, {
          duration: 0.55,
          easeLinearity: 0.25,
        });
      }
    }
  }, [selectedPointId, points]);

  // Update selected District TM marker icon & fly to it
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    tmMarkersMapRef.current.forEach(({ marker, district }, id) => {
      const isSelected = id === selectedDistrictId;
      marker.setIcon(createDistrictTmIcon(district, isSelected));
      marker.setZIndexOffset(isSelected ? 780 : 80);
    });

    if (selectedDistrictId && !selectedPointId) {
      const target = districts.find((d) => d.id === selectedDistrictId);
      if (target) {
        const nextZoom = Math.max(map.getZoom(), 12);
        map.flyTo(target.coords, nextZoom, {
          duration: 0.55,
          easeLinearity: 0.25,
        });
      }
    }
  }, [selectedDistrictId, selectedPointId, districts]);

  // Update user marker position when geolocation updates
  useEffect(() => {
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng(userCoords);
    }
  }, [userCoords]);

  // Fly to user coordinates when GPS button clicked
  useEffect(() => {
    if (flyToUserTick === 0 || !mapRef.current) return;
    mapRef.current.flyTo(userCoords, 13, {
      duration: 0.65,
      easeLinearity: 0.25,
    });
  }, [flyToUserTick, userCoords]);

  // Fit bounds to filtered region or nationwide Uzbekistan view
  useEffect(() => {
    if (fitBoundsTick === 0 || !mapRef.current) return;
    if (isNationwideView) {
      mapRef.current.flyTo([41.35, 64.55], 6, {
        duration: 0.65,
      });
      return;
    }
    const coords = [
      ...points.map((p) => p.coords),
      ...districts.map((d) => d.coords),
    ];
    if (coords.length === 0) return;
    const bounds = L.latLngBounds(coords);
    mapRef.current.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: 12,
      animate: true,
    });
  }, [fitBoundsTick]);

  // Reset map overview when requested
  useEffect(() => {
    if (resetViewTick === 0 || !mapRef.current) return;
    mapRef.current.flyTo(INITIAL_MAP_CENTER, INITIAL_MAP_ZOOM, {
      duration: 0.5,
    });
  }, [resetViewTick]);

  return (
    <div
      ref={containerRef}
      className="relative z-0 h-full w-full"
      aria-label="O'zbekiston bo'ylab BTS Express topshirish punktlari va tuman markazlari xaritasi"
    />
  );
}
