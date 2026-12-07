"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { getNearbyFoods, getFoods, getFoodsByType, createOrder, confirmPayment } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import FoodCard from "@/components/FoodCard";
import ListingDetailModal from "@/components/ListingDetailModal";
import SkeletonCard from "@/components/SkeletonCard";
import toast from "react-hot-toast";
import { Search, MapPin, Utensils, Sparkles, Gift, AlertTriangle, Map, LayoutGrid, Columns2, ArrowUpDown, Zap, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import Script from "next/script";

// Dynamic import to avoid SSR issues with Leaflet
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[500px] bg-gray-100 rounded-2xl flex items-center justify-center">
      <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
    </div>
  ),
});

const categories = [
  "All",
  "Indian",
  "Chinese",
  "Italian",
  "Bakery",
  "South Indian",
  "Street Food",
  "Beverages",
  "Desserts",
  "Dairy",
  "Snacks",
  "Groceries",
  "Frozen",
];

const listingTabs = [
  { key: "ALL", label: "All Food", icon: <Utensils className="w-4 h-4" /> },
  { key: "SURPRISE_BOX", label: "Surprise Boxes", icon: <Gift className="w-4 h-4" /> },
  { key: "NEAR_EXPIRY", label: "Near Expiry", icon: <AlertTriangle className="w-4 h-4" /> },
];

export default function FoodsClientPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeTab, setActiveTab] = useState("ALL");
  const [usingLocation, setUsingLocation] = useState(false);
  const [viewMode, setViewMode] = useState("list"); // "list", "split", or "map"
  const [userCoords, setUserCoords] = useState({ lat: null, lng: null });
  const [radiusKm, setRadiusKm] = useState(5);
  const [sortBy, setSortBy] = useState("newest");
  const [under150Only, setUnder150Only] = useState(false);
  const [dynamicOnly, setDynamicOnly] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [orderingId, setOrderingId] = useState(null);
  const { user } = useAuth();
  const router = useRouter();

  // Sync user's preferred radius
  useEffect(() => {
    if (user?.nearMeRadiusKm) {
      setRadiusKm(user.nearMeRadiusKm);
    }
  }, [user?.nearMeRadiusKm]);

  // Read initial ?search= and ?type= from URL on client mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("search");
    const type = params.get("type")?.toUpperCase();
    if (q) setSearch(q);
    if (type && ["ALL", "SURPRISE_BOX", "NEAR_EXPIRY"].includes(type)) {
      setActiveTab(type);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchListings() {
      setLoading(true);
      try {
        let data;
        if (usingLocation && userCoords.lat != null && userCoords.lng != null) {
          const nearby = await getNearbyFoods(userCoords.lat, userCoords.lng, radiusKm);
          data = activeTab === "ALL" ? nearby : nearby.filter((l) => l.listingType === activeTab);
        } else if (activeTab === "ALL") {
          data = await getFoods();
        } else {
          data = await getFoodsByType(activeTab);
        }
        if (!cancelled) setListings(data);
      } catch {
        if (!cancelled) toast.error("Failed to load listings");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchListings();
    return () => { cancelled = true; };
  }, [activeTab, usingLocation, userCoords.lat, userCoords.lng, radiusKm]);

  async function loadNearby() {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setUsingLocation(true);
      },
      () => {
        toast.error("Location access denied");
        setLoading(false);
        setUsingLocation(false);
      }
    );
  }

  async function handleOrder(listing, qty = 1) {
    if (orderingId) return;
    if (!user) {
      toast.error("Please login to order");
      router.push("/login");
      return;
    }
    if (user.role !== "ROLE_CUSTOMER") {
      toast.error("Only customers can place orders");
      return;
    }
    setOrderingId(listing.id);
    try {
      const order = await createOrder({ listingId: listing.id, quantity: qty });

      if (order.razorpayOrderId && order.paymentStatus === "PENDING") {
        if (!window.Razorpay) {
          toast("Order reserved! Complete payment on your Orders page.", { icon: "💳" });
          router.push("/orders");
          return;
        }
        const options = {
          key: order.razorpayKeyId,
          amount: Math.round(Number(order.totalAmount) * 100),
          currency: "INR",
          name: "Plateful",
          description: `Order: ${listing.foodName}`,
          order_id: order.razorpayOrderId,
          handler: async function (response) {
            try {
              const confirmed = await confirmPayment(order.id, {
                paymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                signature: response.razorpay_signature,
              });
              toast.success(`Payment confirmed! Pickup code: ${confirmed.pickupCode}`);
              router.push("/orders");
            } catch (err) {
              toast.error(err.message || "Payment verification failed");
            }
          },
          prefill: {
            name: user.name,
            email: user.email,
          },
          theme: {
            color: "#16a34a",
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", () => toast.error("Payment failed. You can retry from My Orders."));
        rzp.open();
      } else {
        toast.success("Order placed!");
        router.push("/orders");
      }
    } catch (err) {
      toast.error(err.message || "Order failed");
    } finally {
      setOrderingId(null);
    }
  }

  const filtered = listings
    .filter((l) => {
      const matchSearch =
        l.foodName?.toLowerCase().includes(search.toLowerCase()) ||
        (l.category || "").toLowerCase().includes(search.toLowerCase()) ||
        (l.restaurantName || "").toLowerCase().includes(search.toLowerCase()) ||
        (l.brand || "").toLowerCase().includes(search.toLowerCase());
      const matchCategory =
        activeCategory === "All" ||
        (l.category || "").toLowerCase() === activeCategory.toLowerCase();
      const matchUnder150 = !under150Only || Number(l.sellingPrice) <= 150;
      const matchDynamic = !dynamicOnly || Boolean(l.dynamicPricingEnabled);
      return matchSearch && matchCategory && matchUnder150 && matchDynamic;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") return Number(a.sellingPrice) - Number(b.sellingPrice);
      if (sortBy === "discount_desc") return (b.discountPercent || 0) - (a.discountPercent || 0);
      if (sortBy === "ending_soon") {
        return new Date(a.pickupEndTime || 0) - new Date(b.pickupEndTime || 0);
      }
      if (sortBy === "nearest") {
        return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-brand-600 text-sm font-semibold mb-1">
          <Sparkles className="w-4 h-4" />
          Fresh picks, big savings
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">
          Available Food
        </h1>
      </div>

      {/* Listing type tabs */}
      <div className="flex gap-2 mb-6">
        {listingTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setActiveCategory("All"); }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === tab.key
                ? tab.key === "SURPRISE_BOX"
                  ? "bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-lg shadow-purple-500/25"
                  : tab.key === "NEAR_EXPIRY"
                  ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/25"
                  : "bg-brand-600 text-white shadow-lg shadow-brand-500/25"
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Search + Location bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            placeholder="Search food, category, vendor, brand…"
            className="input !pl-11 !rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={usingLocation ? () => { setUsingLocation(false); setUserCoords({ lat: null, lng: null }); } : loadNearby}
            className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium transition-all duration-200 whitespace-nowrap ${
              usingLocation
                ? "bg-brand-600 text-white shadow-lg shadow-brand-500/25"
                : "border-2 border-gray-200 text-gray-600 hover:border-brand-500 hover:text-brand-600 hover:bg-brand-50"
            }`}
          >
            <MapPin className="w-4 h-4" />
            {usingLocation ? "Show All" : "Near Me"}
          </button>
          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <select
              aria-label="Sort food listings"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="pl-8 pr-3 py-3 rounded-xl border-2 border-gray-200 bg-white text-sm font-medium text-gray-600 focus:border-brand-500 outline-none"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="discount_desc">Biggest Discount</option>
              <option value="ending_soon">Ending Soonest</option>
              {usingLocation && <option value="nearest">Nearest First</option>}
            </select>
          </div>
          {usingLocation && (
            <select
              aria-label="Search radius"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="px-3 py-3 rounded-xl border-2 border-brand-200 bg-brand-50 text-sm font-semibold text-brand-700 outline-none"
            >
              {[2, 5, 10, 20, 50].map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          )}
          <div className="flex items-center bg-white border-2 border-gray-200 rounded-xl p-0.5">
            <button
              onClick={() => setViewMode("list")}
              title="Grid View"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                viewMode === "list"
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-gray-600 hover:text-brand-600"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">List</span>
            </button>
            <button
              onClick={() => setViewMode("split")}
              title="Split List & Map View"
              className={`hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                viewMode === "split"
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-gray-600 hover:text-brand-600"
              }`}
            >
              <Columns2 className="w-4 h-4" /> Split
            </button>
            <button
              onClick={() => setViewMode("map")}
              title="Map View"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                viewMode === "map"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 hover:text-blue-600"
              }`}
            >
              <Map className="w-4 h-4" />
              <span className="hidden sm:inline">Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category pills + Quick filters */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <button
          onClick={() => setUnder150Only((v) => !v)}
          className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all border ${
            under150Only
              ? "bg-brand-900 text-white border-brand-900 shadow-sm"
              : "bg-white text-gray-600 border-gray-200 hover:border-brand-400"
          }`}
        >
          Under ₹150
        </button>
        <button
          onClick={() => setDynamicOnly((v) => !v)}
          className={`flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-semibold transition-all border ${
            dynamicOnly
              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
              : "bg-white text-gray-600 border-gray-200 hover:border-blue-400"
          }`}
        >
          <Zap className="w-3 h-3" /> Price Drops
        </button>
        <div className="w-px h-5 bg-surface-200 mx-1 hidden sm:block" />
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide flex-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                activeCategory === cat
                  ? "bg-brand-600 text-white shadow-md shadow-brand-500/25"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-brand-300 hover:text-brand-600"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Surprise Box promo banner */}
      {activeTab === "SURPRISE_BOX" && (
        <div className="mb-8 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">Surprise Boxes</h3>
              <p className="text-purple-100 text-sm">
                Grab a mystery box packed with food worth much more than you pay!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Near Expiry promo banner */}
      {activeTab === "NEAR_EXPIRY" && (
        <div className="mb-8 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">Near-Expiry Deals</h3>
              <p className="text-amber-100 text-sm">
                Quality products from supermarkets and stores at deep discounts before their expiry date.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-20 h-20 bg-brand-50 rounded-3xl flex items-center justify-center">
            {activeTab === "SURPRISE_BOX" ? (
              <Gift className="w-8 h-8 text-purple-300" />
            ) : activeTab === "NEAR_EXPIRY" ? (
              <AlertTriangle className="w-8 h-8 text-amber-300" />
            ) : (
              <Utensils className="w-8 h-8 text-brand-300" />
            )}
          </div>
          <p className="text-gray-600 font-semibold">
            {activeTab === "SURPRISE_BOX"
              ? "No surprise boxes available right now"
              : activeTab === "NEAR_EXPIRY"
              ? "No near-expiry items available right now"
              : "No matching food listings found"}
          </p>
          <p className="text-gray-400 text-sm">
            Try clearing your filters or check back soon — new deals drop daily!
          </p>
          {(search || activeCategory !== "All" || under150Only || dynamicOnly || usingLocation) && (
            <button
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
                setUnder150Only(false);
                setDynamicOnly(false);
                setUsingLocation(false);
                setUserCoords({ lat: null, lng: null });
              }}
              className="btn-secondary !py-2 !px-4 !text-sm flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
            </button>
          )}
        </div>
      ) : viewMode === "map" ? (
        <MapView
          listings={filtered}
          userLat={userCoords.lat}
          userLng={userCoords.lng}
          radiusKm={radiusKm}
        />
      ) : viewMode === "split" ? (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            {filtered.map((l, i) => (
              <div
                key={l.id}
                className="animate-fade-in-up opacity-0"
                style={{ animationDelay: `${i * 0.04}s` }}
              >
                <FoodCard
                  listing={l}
                  onOrder={handleOrder}
                  onSelect={setSelectedListing}
                  ordering={orderingId === l.id}
                />
              </div>
            ))}
          </div>
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <MapView
              listings={filtered}
              userLat={userCoords.lat}
              userLng={userCoords.lng}
              radiusKm={radiusKm}
            />
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((l, i) => (
            <div
              key={l.id}
              className="animate-fade-in-up opacity-0"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <FoodCard
                listing={l}
                onOrder={handleOrder}
                onSelect={setSelectedListing}
                ordering={orderingId === l.id}
              />
            </div>
          ))}
        </div>
      )}

      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          onClose={() => setSelectedListing(null)}
          onOrder={handleOrder}
          ordering={orderingId === selectedListing.id}
        />
      )}

      {/* Razorpay Checkout Script */}
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
    </div>
  );
}
