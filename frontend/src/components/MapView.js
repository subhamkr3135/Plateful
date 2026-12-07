"use client";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default marker icon issue in Next.js/webpack
const defaultIcon = typeof window !== "undefined"
  ? L.icon({
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    })
  : null;

export default function MapView({ listings = [], userLat, userLng, radiusKm = 5 }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mounted || !mapRef.current) return;
    if (mapInstanceRef.current) return; // already initialized

    const center = userLat && userLng ? [userLat, userLng] : [20.5937, 78.9629]; // Default: India center
    const zoom = userLat && userLng ? 13 : 5;

    const map = L.map(mapRef.current, {
      center,
      zoom,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    // User location marker
    if (userLat && userLng) {
      const userIcon = L.divIcon({
        className: "",
        html: `<div style="width:16px;height:16px;background:#3b82f6;border:3px solid white;border-radius:50%;box-shadow:0 0 0 4px rgba(59,130,246,0.3),0 2px 8px rgba(0,0,0,0.2);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([userLat, userLng], { icon: userIcon })
        .addTo(map)
        .bindPopup("<b>You are here</b>");

      // Radius circle
      L.circle([userLat, userLng], {
        radius: radiusKm * 1000,
        color: "#3b82f6",
        fillColor: "#3b82f6",
        fillOpacity: 0.06,
        weight: 1.5,
        dashArray: "6 4",
      }).addTo(map);
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [mounted]);

  // Update markers when listings change
  useEffect(() => {
    if (!mapInstanceRef.current || !mounted) return;
    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];

    const bounds = [];

    listings.forEach((listing) => {
      if (!listing.vendorLatitude || !listing.vendorLongitude) return;

      const lat = listing.vendorLatitude;
      const lng = listing.vendorLongitude;
      bounds.push([lat, lng]);

      const isSurprise = listing.listingType === "SURPRISE_BOX";
      const isNearExpiry = listing.listingType === "NEAR_EXPIRY";

      const markerColor = isSurprise ? "#9333ea" : isNearExpiry ? "#f59e0b" : "#16a34a";

      const customIcon = L.divIcon({
        className: "",
        html: `<div style="
          width:32px;height:32px;
          background:${markerColor};
          border:3px solid white;
          border-radius:50%;
          box-shadow:0 2px 8px rgba(0,0,0,0.3);
          display:flex;align-items:center;justify-content:center;
          font-size:14px;color:white;font-weight:bold;
        ">${isSurprise ? "🎁" : isNearExpiry ? "⏰" : "🍽️"}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -34],
      });

      const available = listing.quantityAvailable - (listing.quantitySold || 0);
      const distanceText = listing.distanceKm != null ? `${listing.distanceKm.toFixed(1)} km away` : "";

      const popupContent = `
        <div style="min-width:180px;font-family:system-ui,-apple-system,sans-serif;">
          <h4 style="margin:0 0 4px;font-size:14px;font-weight:700;color:#111827;">${listing.foodName}</h4>
          <p style="margin:0 0 6px;font-size:12px;color:#6b7280;">${listing.restaurantName || ""}</p>
          <div style="display:flex;align-items:baseline;gap:6px;margin-bottom:6px;">
            <span style="font-size:16px;font-weight:700;color:${markerColor};">₹${listing.sellingPrice}</span>
            ${listing.discountPercent > 0 ? `<span style="font-size:11px;color:#9ca3af;text-decoration:line-through;">₹${listing.originalPrice}</span>` : ""}
          </div>
          <div style="display:flex;gap:8px;font-size:11px;color:#9ca3af;">
            <span>${available} left</span>
            ${distanceText ? `<span>• ${distanceText}</span>` : ""}
          </div>
        </div>
      `;

      const marker = L.marker([lat, lng], { icon: customIcon })
        .addTo(map)
        .bindPopup(popupContent, {
          maxWidth: 250,
          className: "custom-popup",
        });

      markersRef.current.push(marker);
    });

    // Fit bounds if we have markers
    if (bounds.length > 0) {
      if (userLat && userLng) {
        bounds.push([userLat, userLng]);
      }
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [listings, mounted]);

  if (!mounted) {
    return (
      <div className="w-full h-[500px] bg-gray-100 rounded-2xl flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative">
      <div
        ref={mapRef}
        className="w-full h-[500px] rounded-2xl overflow-hidden shadow-lg border border-gray-200"
        style={{ zIndex: 0 }}
      />
      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-xl shadow-lg px-4 py-3 z-[1000]">
        <p className="text-xs font-semibold text-gray-600 mb-2">Legend</p>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className="w-3 h-3 rounded-full bg-green-600" /> Regular
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className="w-3 h-3 rounded-full bg-purple-600" /> Surprise Box
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className="w-3 h-3 rounded-full bg-amber-500" /> Near Expiry
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className="w-3 h-3 rounded-full bg-blue-500" /> You
          </div>
        </div>
      </div>
    </div>
  );
}
