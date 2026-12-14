import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { LJ_CENTER } from "@/lib/api";

const priceIcon = (label, active) =>
  L.divIcon({ className: "pin-wrap", html: `<div class="price-pin ${active ? "active" : ""}"><span class="dot"></span>${label}</div>`, iconSize: [0, 0] });

export const pinIcon = L.divIcon({ className: "pin-wrap", html: `<div class="price-pin active"><span class="dot"></span>P</div>`, iconSize: [0, 0] });

function FlyTo({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, zoom || map.getZoom(), { duration: 0.6 });
  }, [center?.[0], center?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function Resize() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 150);
    return () => clearTimeout(t);
  });
  return null;
}

function ClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick?.(e.latlng) });
  return null;
}

export function BaseMap({ center = LJ_CENTER, zoom = 13, children, flyTo, flyZoom, onMapClick, className = "h-full w-full", scrollWheelZoom = true }) {
  return (
    <MapContainer center={center} zoom={zoom} className={className} scrollWheelZoom={scrollWheelZoom} zoomControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Resize />
      <FlyTo center={flyTo} zoom={flyZoom} />
      {onMapClick && <ClickHandler onClick={onMapClick} />}
      {children}
    </MapContainer>
  );
}

export function PriceMarkers({ listings, selectedId, onSelect, label }) {
  return listings.map((l) => (
    <Marker
      key={l.id}
      position={[l.lat, l.lng]}
      icon={priceIcon(label(l), l.id === selectedId)}
      zIndexOffset={l.id === selectedId ? 1000 : 0}
      eventHandlers={{ click: () => onSelect(l.id) }}
    />
  ));
}

export { Marker };
