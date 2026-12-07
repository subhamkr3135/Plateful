"use client";
import { useEffect, useState } from "react";
import { getVendorRatings } from "@/lib/api";
import {
  X,
  MapPin,
  Clock,
  Star,
  ShoppingBag,
  Gift,
  AlertTriangle,
  Sparkles,
  Zap,
  Minus,
  Plus,
  ExternalLink,
  MessageSquare,
} from "lucide-react";

export default function ListingDetailModal({
  listing,
  onClose,
  onOrder,
  ordering = false,
}) {
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [imgError, setImgError] = useState(false);

  const isSurpriseBox = listing.listingType === "SURPRISE_BOX";
  const isNearExpiry = listing.listingType === "NEAR_EXPIRY";
  const discount = listing.discountPercent || 0;
  const maxQty = Math.max(listing.quantityAvailable || 0, 0);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    if (!listing.vendorId) {
      setLoadingReviews(false);
      return;
    }
    setLoadingReviews(true);
    getVendorRatings(listing.vendorId)
      .then((data) => {
        if (!cancelled) setReviews(data || []);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReviews(false);
      });
    return () => {
      cancelled = true;
    };
  }, [listing.vendorId]);

  const mapsUrl =
    listing.vendorLatitude && listing.vendorLongitude
      ? `https://www.google.com/maps/search/?api=1&query=${listing.vendorLatitude},${listing.vendorLongitude}`
      : listing.vendorAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(listing.vendorAddress)}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={listing.foodName}
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in-up">
        {/* Close */}
        <button
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-4 right-4 z-10 w-9 h-9 bg-white/90 backdrop-blur-sm rounded-full shadow flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Hero image */}
        <div
          className={`h-60 relative flex items-center justify-center overflow-hidden ${
            isSurpriseBox
              ? "bg-gradient-to-br from-purple-100 via-pink-50 to-purple-100"
              : isNearExpiry
              ? "bg-gradient-to-br from-amber-50 to-orange-100"
              : "bg-gradient-to-br from-brand-50 to-brand-100"
          }`}
        >
          {listing.imageUrl && !imgError ? (
            <img
              src={listing.imageUrl}
              alt={listing.foodName}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : isSurpriseBox ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                <Gift className="w-8 h-8 text-white" />
              </div>
              <span className="text-xs font-medium text-purple-500">Mystery Box</span>
            </div>
          ) : (
            <ShoppingBag className="w-12 h-12 text-brand-300" />
          )}

          {listing.category && (
            <span className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm text-brand-700 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
              {listing.category}
            </span>
          )}

          {isSurpriseBox ? (
            <span className="absolute bottom-4 left-4 bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow flex items-center gap-1">
              <Gift className="w-3.5 h-3.5" /> Surprise Box
            </span>
          ) : isNearExpiry ? (
            <span className="absolute bottom-4 left-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Near Expiry
            </span>
          ) : discount > 0 ? (
            <span className="absolute bottom-4 left-4 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> {discount}% OFF
            </span>
          ) : null}
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Title & Price */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {listing.foodName}
              </h2>
              <p className="text-sm font-medium text-gray-600 mt-0.5">
                {listing.restaurantName}
              </p>
              {listing.vendorRating > 0 && (
                <div className="flex items-center gap-1 mt-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= Math.round(Number(listing.vendorRating))
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-200"
                      }`}
                    />
                  ))}
                  <span className="text-xs font-semibold text-gray-600 ml-1">
                    {Number(listing.vendorRating).toFixed(1)}
                  </span>
                </div>
              )}
            </div>

            <div className="text-left sm:text-right">
              <p
                className={`text-3xl font-extrabold ${
                  isSurpriseBox ? "text-purple-600" : "text-brand-600"
                }`}
              >
                ₹{listing.sellingPrice}
              </p>
              {isSurpriseBox && listing.boxValue ? (
                <p className="text-xs text-gray-400 line-through">
                  Worth ₹{listing.boxValue}
                </p>
              ) : discount > 0 ? (
                <p className="text-xs text-gray-400 line-through">
                  ₹{listing.originalPrice}
                </p>
              ) : null}
            </div>
          </div>

          {listing.description && (
            <p className="text-sm text-gray-600 leading-relaxed">
              {listing.description}
            </p>
          )}

          {/* Pickup & Location Info */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="bg-surface-50 border border-gray-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                <Clock className="w-3.5 h-3.5 text-brand-500" /> Pickup Window
              </div>
              <p className="text-sm font-semibold text-gray-800">
                {listing.pickupStartTime
                  ? new Date(listing.pickupStartTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Now"}{" "}
                –{" "}
                {listing.pickupEndTime
                  ? new Date(listing.pickupEndTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : ""}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {maxQty} portion{maxQty === 1 ? "" : "s"} remaining
              </p>
            </div>

            <div className="bg-surface-50 border border-gray-100 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <MapPin className="w-3.5 h-3.5 text-brand-500" /> Pickup Address
                </span>
                {listing.distanceKm != null && (
                  <span className="text-xs font-medium text-brand-600">
                    {listing.distanceKm.toFixed(1)} km
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-gray-800">
                {listing.vendorAddress || "Address provided at store"}
              </p>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 mt-1.5"
                >
                  Open in Google Maps <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {listing.dynamicPricingEnabled && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-700 flex items-center gap-2">
              <Zap className="w-4 h-4 flex-shrink-0" />
              <span>
                <strong>Dynamic Pricing Active:</strong> Price automatically drops closer to the end of the pickup window to prevent waste.
              </span>
            </div>
          )}

          {/* Reserve Controls */}
          {maxQty > 0 && (
            <div className="border-t border-b border-gray-100 py-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center justify-between sm:justify-start gap-4">
                <span className="text-sm font-medium text-gray-600">Quantity</span>
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(q - 1, 1))}
                    disabled={qty <= 1}
                    className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-600 disabled:opacity-30"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-bold text-gray-900 text-sm">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(q + 1, maxQty))}
                    disabled={qty >= maxQty}
                    className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-600 disabled:opacity-30"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                onClick={() => onOrder?.(listing, qty)}
                disabled={ordering || maxQty <= 0}
                className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-lg disabled:opacity-50 ${
                  isSurpriseBox
                    ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-purple-500/25"
                    : "btn-primary"
                }`}
              >
                {ordering
                  ? "Processing…"
                  : `Reserve for ₹${(Number(listing.sellingPrice) * qty).toFixed(2)}`}
              </button>
            </div>
          )}

          {/* Vendor Reviews */}
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-3">
              <MessageSquare className="w-4 h-4 text-brand-600" />
              Customer Reviews ({reviews.length})
            </h3>
            {loadingReviews ? (
              <p className="text-xs text-gray-400">Loading reviews…</p>
            ) : reviews.length === 0 ? (
              <p className="text-xs text-gray-400 bg-gray-50 rounded-xl p-4">
                No reviews for this vendor yet. Be the first to rescue a meal and leave feedback!
              </p>
            ) : (
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className="bg-surface-50 border border-gray-100 rounded-xl p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-800">
                        {r.userName}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= r.score
                                ? "fill-amber-400 text-amber-400"
                                : "text-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {r.comment && (
                      <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                        {r.comment}
                      </p>
                    )}
                    <p className="text-[10px] text-gray-400 mt-1">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
