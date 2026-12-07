"use client";
import { useEffect, useState } from "react";
import {
  getAllVendors,
  verifyVendor,
  unverifyVendor,
  getAllOrders,
  getAdminAnalytics,
} from "@/lib/api";
import ProtectedRoute from "@/components/ProtectedRoute";
import toast from "react-hot-toast";
import {
  ShieldCheck,
  ShieldOff,
  Store,
  Package,
  TrendingUp,
  AlertCircle,
  BarChart3,
  DollarSign,
  Search,
  Mail,
  Phone,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function AdminPage() {
  const [tab, setTab] = useState("vendors");
  const [vendors, setVendors] = useState([]);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    try {
      const [vendorData, orderData, analyticsData] = await Promise.all([
        getAllVendors(),
        getAllOrders(),
        getAdminAnalytics().catch(() => []),
      ]);
      setVendors(vendorData || []);
      setOrders(orderData || []);

      // Aggregate analytics across vendors by date
      const byDate = {};
      (analyticsData || []).forEach((row) => {
        const key = new Date(row.orderDate).toLocaleDateString();
        if (!byDate[key]) {
          byDate[key] = { dateString: key, totalOrders: 0, totalRevenue: 0, rawDate: new Date(row.orderDate) };
        }
        byDate[key].totalOrders += Number(row.totalOrders || 0);
        byDate[key].totalRevenue += Number(row.totalRevenue || 0);
      });
      const aggregated = Object.values(byDate).sort((a, b) => a.rawDate - b.rawDate);
      setAnalytics(aggregated);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(id) {
    try {
      await verifyVendor(id);
      toast.success("Vendor verified!");
      loadAll();
    } catch (err) {
      toast.error(err.message || "Verification failed");
    }
  }

  async function handleUnverify(id, name) {
    if (!confirm(`Pause verification for ${name}? Their listings will be hidden from customers.`)) return;
    try {
      await unverifyVendor(id);
      toast.success("Vendor verification paused");
      loadAll();
    } catch (err) {
      toast.error(err.message || "Action failed");
    }
  }

  const tabs = [
    { key: "vendors", label: "Vendors", icon: <Store className="w-4 h-4" /> },
    { key: "orders", label: "All Orders", icon: <Package className="w-4 h-4" /> },
    { key: "analytics", label: "Analytics", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const unverified = vendors.filter((v) => !v.verified).length;
  const totalRevenue = analytics.reduce((sum, d) => sum + d.totalRevenue, 0);
  const totalPaidOrders = analytics.reduce((sum, d) => sum + d.totalOrders, 0);

  const filteredVendors = vendors.filter((v) => {
    const q = search.toLowerCase();
    return (
      !q ||
      v.restaurantName?.toLowerCase().includes(q) ||
      v.address?.toLowerCase().includes(q) ||
      v.ownerName?.toLowerCase().includes(q) ||
      v.ownerEmail?.toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) => {
    const q = search.toLowerCase();
    return (
      !q ||
      o.foodName?.toLowerCase().includes(q) ||
      o.restaurantName?.toLowerCase().includes(q) ||
      o.orderStatus?.toLowerCase().includes(q)
    );
  });

  return (
    <ProtectedRoute roles={["ROLE_ADMIN"]}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage vendors, orders, and platform analytics
          </p>
        </div>

        {/* Quick stats */}
        {!loading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <div className="card p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Store className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{vendors.length}</p>
                  <p className="text-xs text-gray-500">Total Vendors</p>
                </div>
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{unverified}</p>
                  <p className="text-xs text-gray-500">Pending Approval</p>
                </div>
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                  <Package className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
                  <p className="text-xs text-gray-500">Total Orders</p>
                </div>
              </div>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    ₹{totalRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </p>
                  <p className="text-xs text-gray-500">Paid GMV</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  tab === t.key
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {t.icon} {t.label}
                {t.key === "vendors" && unverified > 0 && (
                  <span className="bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {unverified}
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab !== "analytics" && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === "vendors" ? "Search vendor, owner, email…" : "Search orders…"}
                className="input !pl-10 !py-2.5 text-sm"
              />
            </div>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          </div>
        ) : tab === "vendors" ? (
          <div className="space-y-3">
            {filteredVendors.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center">
                  <Store className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-gray-500 font-medium">No matching vendors found</p>
              </div>
            ) : (
              filteredVendors.map((v, i) => (
                <div
                  key={v.id}
                  className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up opacity-0"
                  style={{ animationDelay: `${i * 0.04}s` }}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-brand-400 to-brand-600 rounded-xl flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                      {v.restaurantName?.charAt(0)?.toUpperCase()}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-gray-900">{v.restaurantName}</h3>
                        {v.vendorType && (
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                            {v.vendorType}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">{v.address}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-400">
                        {v.ownerName && <span>Owner: {v.ownerName}</span>}
                        {v.ownerEmail && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {v.ownerEmail}
                          </span>
                        )}
                        {v.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {v.phone}
                          </span>
                        )}
                        <span>Rating: {v.rating != null ? Number(v.rating).toFixed(1) : "N/A"} ({v.totalRatings || 0})</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {v.verified ? (
                      <>
                        <span className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium bg-emerald-50 px-3 py-1.5 rounded-lg">
                          <ShieldCheck className="w-4 h-4" /> Verified
                        </span>
                        <button
                          onClick={() => handleUnverify(v.id, v.restaurantName)}
                          className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1 transition"
                        >
                          <ShieldOff className="w-3.5 h-3.5" /> Pause
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleVerify(v.id)}
                        className="btn-primary !py-2 !px-4 !text-sm flex items-center gap-1.5 !from-blue-600 !to-blue-500 !shadow-blue-500/25"
                      >
                        <ShieldCheck className="w-4 h-4" /> Verify
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === "orders" ? (
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 gap-4">
                <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center">
                  <Package className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-gray-500 font-medium">No matching orders found</p>
              </div>
            ) : (
              filteredOrders.map((o, i) => (
                <div
                  key={o.id}
                  className="card p-5 animate-fade-in-up opacity-0"
                  style={{ animationDelay: `${i * 0.04}s` }}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-gray-900">{o.foodName}</h3>
                      <p className="text-sm text-gray-500">{o.restaurantName}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        o.orderStatus === "COMPLETED"
                          ? "bg-emerald-50 text-emerald-700"
                          : o.orderStatus === "CANCELLED"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {o.orderStatus}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-500">
                    <span>Qty: {o.quantity}</span>
                    <span>₹{o.totalAmount}</span>
                    <span>Payment: {o.paymentStatus}</span>
                    {o.createdAt && (
                      <span className="text-xs text-gray-400">
                        {new Date(o.createdAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {analytics.length === 0 ? (
              <div className="card p-12 text-center">
                <BarChart3 className="w-10 h-10 text-brand-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No paid order analytics yet</p>
                <p className="text-gray-400 text-sm mt-1">
                  Platform revenue and daily order trends will appear here once paid orders are placed.
                </p>
              </div>
            ) : (
              <>
                <div className="card p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-2 text-gray-900">
                      <TrendingUp className="w-5 h-5 text-brand-600" /> Platform GMV Trend
                    </h2>
                    <span className="text-xs text-gray-400">
                      {totalPaidOrders} paid orders across {analytics.length} day{analytics.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <defs>
                          <linearGradient id="adminRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#16a34a" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="totalRevenue" stroke="#16a34a" strokeWidth={3} fill="url(#adminRevenue)" name="Revenue (₹)" />
                        <CartesianGrid stroke="#f3f4f6" strokeDasharray="5 5" vertical={false} />
                        <XAxis dataKey="dateString" tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 8px 32px rgba(0,0,0,0.08)" }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card p-6">
                  <h3 className="text-lg font-bold mb-4 text-gray-900">Daily Platform Breakdown</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Date</th>
                          <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Paid Orders</th>
                          <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase">GMV</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.map((d) => (
                          <tr key={d.dateString} className="border-b border-gray-50 hover:bg-gray-50/50">
                            <td className="py-3 px-4 font-medium text-gray-800">{d.dateString}</td>
                            <td className="py-3 px-4 text-right text-gray-600">{d.totalOrders}</td>
                            <td className="py-3 px-4 text-right font-semibold text-emerald-600">
                              ₹{d.totalRevenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
