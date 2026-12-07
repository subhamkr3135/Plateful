"use client";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { getImpact, getFoods } from "@/lib/api";
import { useEffect, useState } from "react";
import {
  Leaf,
  ShoppingBag,
  Zap,
  TrendingUp,
  ArrowRight,
  MapPin,
  Clock,
  Shield,
  Sparkles,
  ChevronRight,
  Heart,
  Utensils,
  Gift,
} from "lucide-react";

export default function HomeClientPage() {
  const { user } = useAuth();
  const [impact, setImpact] = useState(null);
  const [featuredDeals, setFeaturedDeals] = useState([]);

  useEffect(() => {
    getImpact().then(setImpact).catch(() => {});
    getFoods()
      .then((list) => setFeaturedDeals((list || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <div className="overflow-hidden">
      {/* ──── EDITORIAL HERO ──── */}
      <section className="relative py-20 lg:py-28 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 overflow-hidden">
        {/* Subtle ambient lighting */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-32 w-[30rem] h-[30rem] bg-brand-400/15 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-32 w-[28rem] h-[28rem] bg-accent-500/15 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.04),transparent_40%)]" />
        </div>

        <div className="relative max-w-6xl mx-auto px-6">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/15 rounded-full px-4 py-1.5 mb-6 animate-fade-in">
                <Sparkles className="w-4 h-4 text-accent-400" />
                <span className="text-xs sm:text-sm font-medium text-brand-100">
                  Local surplus food rescued daily · Up to 50% off
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-[4rem] font-extrabold mb-6 leading-[1.06] animate-fade-in-up">
                <span className="text-white">Rescue Great Food.</span>
                <br />
                <span className="gradient-text-hero">Spend Half.</span>
                <br />
                <span className="text-brand-100">Waste Nothing.</span>
              </h1>

              <p className="text-base sm:text-lg text-brand-200/90 mb-8 max-w-xl mx-auto lg:mx-0 leading-relaxed animate-fade-in-up stagger-2 opacity-0">
                Discover freshly prepared surplus meals, bakery surprise boxes, and near-expiry groceries from verified neighborhood spots — ready for quick pickup.
              </p>

              <div className="flex gap-3.5 justify-center lg:justify-start flex-wrap animate-fade-in-up stagger-3 opacity-0">
                <Link href="/foods" className="btn-primary !py-3.5 !px-7 !text-base flex items-center gap-2">
                  Explore Deals Near You <ArrowRight className="w-4 h-4" />
                </Link>
                {!user && (
                  <Link
                    href="/register?role=VENDOR"
                    className="btn-secondary !border-white/25 !text-white hover:!bg-white/10 !py-3.5 !px-6 !text-base"
                  >
                    Partner Your Store
                  </Link>
                )}
              </div>
            </div>

            {/* Right Live Preview Stack */}
            <div className="lg:col-span-5 animate-fade-in-up stagger-3 opacity-0">
              <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand-200 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
                    {featuredDeals.length > 0 ? "Live Deals Right Now" : "Sample Daily Rescues"}
                  </span>
                  <Link href="/foods" className="text-xs font-semibold text-accent-300 hover:text-accent-200 flex items-center gap-0.5">
                    See all <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="space-y-3">
                  {(featuredDeals.length > 0
                    ? featuredDeals
                    : [
                        { id: "sample-1", foodName: "Evening Bakery Surprise Box", restaurantName: "Neighborhood Artisan Bakery", sellingPrice: 149, originalPrice: 350, discountPercent: 57, listingType: "SURPRISE_BOX" },
                        { id: "sample-2", foodName: "Chef's North Indian Thali", restaurantName: "Local Spice Kitchen", sellingPrice: 129, originalPrice: 260, discountPercent: 50, listingType: "REGULAR" },
                        { id: "sample-3", foodName: "Organic Dairy & Pantry Bundle", restaurantName: "FreshMart Express", sellingPrice: 99, originalPrice: 220, discountPercent: 55, listingType: "NEAR_EXPIRY" },
                      ]
                  ).map((item) => (
                    <Link
                      key={item.id}
                      href={item.listingType === "SURPRISE_BOX" ? "/foods?type=SURPRISE_BOX" : item.listingType === "NEAR_EXPIRY" ? "/foods?type=NEAR_EXPIRY" : "/foods"}
                      className="flex items-center justify-between gap-3 bg-white/10 hover:bg-white/15 border border-white/10 rounded-2xl p-3.5 transition-all"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{item.foodName}</p>
                        <p className="text-xs text-brand-200/80 truncate">{item.restaurantName}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-base font-extrabold text-accent-300">₹{item.sellingPrice}</p>
                        {item.originalPrice && (
                          <p className="text-[11px] text-brand-300 line-through">₹{item.originalPrice}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Hero stats */}
          {impact && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-14 animate-fade-in-up stagger-4 opacity-0">
              <HeroStat
                value={Number(impact.mealsSaved || 0).toLocaleString("en-IN")}
                label="Meals Saved"
                icon={<ShoppingBag className="w-5 h-5" />}
              />
              <HeroStat
                value={`${Number(impact.co2SavedKg || 0).toFixed(0)} kg`}
                label="CO₂ Prevented"
                icon={<Leaf className="w-5 h-5" />}
              />
              <HeroStat
                value={`₹${Number(impact.revenueRecovered || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`}
                label="Revenue Recovered"
                icon={<TrendingUp className="w-5 h-5" />}
              />
              <HeroStat
                value={Number(impact.totalOrders || 0).toLocaleString("en-IN")}
                label="Total Orders"
                icon={<Zap className="w-5 h-5" />}
              />
            </div>
          )}
        </div>
      </section>

      {/* ──── HOW IT WORKS ──── */}
      <section className="py-24 px-6 bg-white relative">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-brand-200 to-transparent" />
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-brand-600 font-semibold text-sm uppercase tracking-wider">
              Simple & Quick
            </span>
            <h2 className="text-4xl font-bold mt-2 mb-4">How It Works</h2>
            <p className="text-gray-500 max-w-lg mx-auto">
              Three simple steps to save food, save money, and help the
              environment.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-12 left-[20%] right-[20%] h-0.5 bg-gradient-to-r from-brand-200 via-brand-400 to-brand-200" />
            <Step
              n="1"
              icon={<MapPin className="w-6 h-6" />}
              title="Discover"
              desc="Browse surplus food from restaurants, bakeries, and cafes near you."
            />
            <Step
              n="2"
              icon={<ShoppingBag className="w-6 h-6" />}
              title="Order & Pay"
              desc="Place your order instantly and pay securely through the platform."
            />
            <Step
              n="3"
              icon={<Utensils className="w-6 h-6" />}
              title="Pick Up & Enjoy"
              desc="Collect your food using your unique pickup code. Enjoy!"
            />
          </div>
        </div>
      </section>

      {/* ──── SURPRISE BOXES ──── */}
      <section className="py-24 px-6 bg-gradient-to-br from-purple-50 via-pink-50 to-white">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 rounded-full px-4 py-1.5 text-sm font-medium mb-4">
                <Gift className="w-4 h-4" />
                New Feature
              </div>
              <h2 className="text-4xl font-bold mb-4 text-gray-900">
                Surprise Boxes
              </h2>
              <p className="text-gray-500 mb-6 leading-relaxed">
                Inspired by Too Good To Go — vendors pack a mystery box with
                surplus food worth <strong className="text-gray-700">2-3x</strong> the
                price you pay. You never know exactly what you&apos;ll get, but
                it&apos;s always a great deal!
              </p>
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600 text-sm font-bold">✓</div>
                  <span className="text-gray-700">Get ₹500 worth of food for just ₹199</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600 text-sm font-bold">✓</div>
                  <span className="text-gray-700">Discover new dishes you&apos;ve never tried</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600 text-sm font-bold">✓</div>
                  <span className="text-gray-700">Zero food waste — every item gets rescued</span>
                </div>
              </div>
              <Link
                href="/foods?type=SURPRISE_BOX"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold px-6 py-3 rounded-xl shadow-lg shadow-purple-500/25 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
              >
                <Gift className="w-4 h-4" /> Browse Surprise Boxes
              </Link>
            </div>
            <div className="flex justify-center">
              <div className="relative">
                <div className="w-64 h-72 bg-gradient-to-br from-purple-400 to-pink-500 rounded-3xl shadow-2xl shadow-purple-500/30 flex items-center justify-center">
                  <div className="text-center text-white">
                    <Gift className="w-16 h-16 mx-auto mb-4 animate-float" />
                    <p className="text-3xl font-extrabold">₹199</p>
                    <p className="text-purple-200 text-sm mt-1">Worth ₹500+</p>
                    <p className="text-xs text-purple-200 mt-3 px-4">What&apos;s inside? Order to find out! 🎉</p>
                  </div>
                </div>
                <div className="absolute -top-4 -right-4 w-20 h-20 bg-white rounded-2xl shadow-lg flex items-center justify-center text-3xl animate-float-delayed">🍛</div>
                <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-white rounded-2xl shadow-lg flex items-center justify-center text-2xl animate-float-slow">🥐</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ──── FOR SUPERMARKETS ──── */}
      <section className="py-24 px-6 bg-gradient-to-br from-amber-50 via-orange-50 to-white">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1 flex justify-center">
              <div className="grid grid-cols-2 gap-4 max-w-xs">
                <div className="bg-white rounded-2xl shadow-lg p-5 text-center">
                  <span className="text-3xl">🏪</span>
                  <p className="text-sm font-semibold text-gray-800 mt-2">Supermarkets</p>
                  <p className="text-xs text-gray-400 mt-1">List near-expiry stock</p>
                </div>
                <div className="bg-white rounded-2xl shadow-lg p-5 text-center">
                  <span className="text-3xl">🛒</span>
                  <p className="text-sm font-semibold text-gray-800 mt-2">Retail Stores</p>
                  <p className="text-xs text-gray-400 mt-1">Sell before it expires</p>
                </div>
                <div className="bg-white rounded-2xl shadow-lg p-5 text-center col-span-2">
                  <span className="text-3xl">📉</span>
                  <p className="text-sm font-semibold text-gray-800 mt-2">Reduce Shrinkage</p>
                  <p className="text-xs text-gray-400 mt-1">Turn waste into revenue</p>
                </div>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-700 rounded-full px-4 py-1.5 text-sm font-medium mb-4">
                <Clock className="w-4 h-4" />
                For Businesses
              </div>
              <h2 className="text-4xl font-bold mb-4 text-gray-900">
                Supermarkets & Stores
              </h2>
              <p className="text-gray-500 mb-6 leading-relaxed">
                Got products approaching their expiry date? List them on
                Plateful at a discount instead of throwing them away. Customers
                get great deals, you recover revenue, and less food goes to
                landfill.
              </p>
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600 text-sm font-bold">✓</div>
                  <span className="text-gray-700">Expiry countdown for urgency</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600 text-sm font-bold">✓</div>
                  <span className="text-gray-700">Brand-level product information</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600 text-sm font-bold">✓</div>
                  <span className="text-gray-700">Turn shrinkage into sales</span>
                </div>
              </div>
              <Link
                href="/register?role=VENDOR"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold px-6 py-3 rounded-xl shadow-lg shadow-amber-500/25 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
              >
                Register Your Store
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ──── WHY PLATEFUL ──── */}
      <section className="py-24 px-6 bg-gradient-to-b from-surface-50 to-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-brand-600 font-semibold text-sm uppercase tracking-wider">
              Why Choose Us
            </span>
            <h2 className="text-4xl font-bold mt-2 mb-4">
              Good for You. Good for the Planet.
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<TrendingUp className="w-6 h-6" />}
              title="Save up to 50%"
              desc="Get quality meals from top restaurants at dramatically reduced prices."
              color="brand"
            />
            <FeatureCard
              icon={<Leaf className="w-6 h-6" />}
              title="Reduce Food Waste"
              desc="Each meal saved prevents 2.5 kg of CO₂ from entering the atmosphere."
              color="green"
            />
            <FeatureCard
              icon={<MapPin className="w-6 h-6" />}
              title="Local & Fresh"
              desc="Discover hidden gems and popular spots in your neighborhood."
              color="blue"
            />
            <FeatureCard
              icon={<Clock className="w-6 h-6" />}
              title="Quick Pickup"
              desc="Order and pick up in minutes. No waiting, no delivery fees."
              color="amber"
            />
            <FeatureCard
              icon={<Shield className="w-6 h-6" />}
              title="Safe & Secure"
              desc="All transactions are secure. Unique pickup codes for every order."
              color="purple"
            />
            <FeatureCard
              icon={<Heart className="w-6 h-6" />}
              title="Make an Impact"
              desc="Join a community of food rescuers making a tangible difference daily."
              color="red"
            />
          </div>
        </div>
      </section>

      {/* ──── CTA ──── */}
      <section className="py-20 px-6 bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.15),transparent_50%)]" />
        </div>
        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to Save Your First Meal?
          </h2>
          <p className="text-brand-100 text-lg mb-8 max-w-xl mx-auto">
            Join thousands of food rescuers and start making a difference today.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link
              href="/foods"
              className="bg-white text-brand-700 font-semibold px-8 py-4 rounded-xl hover:bg-brand-50 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center gap-2"
            >
              Start Browsing <ChevronRight className="w-5 h-5" />
            </Link>
            {!user && (
              <Link
                href="/register"
                className="border-2 border-white/40 text-white font-semibold px-8 py-4 rounded-xl hover:bg-white/10 transition-all duration-300"
              >
                Create Account
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function HeroStat({ value, label, icon }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-5 text-center">
      <div className="text-brand-300 flex justify-center mb-2">{icon}</div>
      <p className="text-2xl sm:text-3xl font-bold text-white">{value}</p>
      <p className="text-xs text-brand-300 mt-1">{label}</p>
    </div>
  );
}

function Step({ n, icon, title, desc }) {
  return (
    <div className="text-center relative">
      <div className="w-24 h-24 bg-gradient-to-br from-brand-500 to-brand-700 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-brand-500/20 relative z-10">
        <div className="text-white">{icon}</div>
        <span className="absolute -top-2 -right-2 w-7 h-7 bg-accent-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg">
          {n}
        </span>
      </div>
      <h3 className="font-bold text-xl mb-2 text-gray-900">{title}</h3>
      <p className="text-gray-500 leading-relaxed">{desc}</p>
    </div>
  );
}

const colorMap = {
  brand: "bg-brand-50 text-brand-600 border-brand-100",
  green: "bg-emerald-50 text-emerald-600 border-emerald-100",
  blue: "bg-blue-50 text-blue-600 border-blue-100",
  amber: "bg-amber-50 text-amber-600 border-amber-100",
  purple: "bg-purple-50 text-purple-600 border-purple-100",
  red: "bg-red-50 text-red-600 border-red-100",
};

function FeatureCard({ icon, title, desc, color }) {
  const c = colorMap[color] || colorMap.brand;
  return (
    <div className="card-hover p-6 group">
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 border ${c} transition-transform duration-300 group-hover:scale-110`}
      >
        {icon}
      </div>
      <h3 className="font-semibold text-lg mb-2 text-gray-900">{title}</h3>
      <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
    </div>
  );
}
