"use client";
import { useEffect, useState } from "react";
import { getMyOrders, cancelOrder, confirmPayment } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import ProtectedRoute from "@/components/ProtectedRoute";
import RatingModal from "@/components/RatingModal";
import toast from "react-hot-toast";
import Script from "next/script";
import {
  Package,
  Clock,
  CheckCircle,
  XCircle,
  ShoppingBag,
  ArrowRight,
  MapPin,
  CreditCard,
  Star,
} from "lucide-react";
import Link from "next/link";

const statusConfig = {
  PENDING: {
    color: "bg-amber-50 text-amber-700 border-amber-200",
    icon: <Clock className="w-3.5 h-3.5" />,
    dot: "bg-amber-500",
  },
  CONFIRMED: {
    color: "bg-blue-50 text-blue-700 border-blue-200",
    icon: <Package className="w-3.5 h-3.5" />,
    dot: "bg-blue-500",
  },
  COMPLETED: {
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: <CheckCircle className="w-3.5 h-3.5" />,
    dot: "bg-emerald-500",
  },
  CANCELLED: {
    color: "bg-red-50 text-red-700 border-red-200",
    icon: <XCircle className="w-3.5 h-3.5" />,
    dot: "bg-red-500",
  },
};

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ratingOrder, setRatingOrder] = useState(null);
  const [ratedOrders, setRatedOrders] = useState(new Set());

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    setLoading(true);
    try {
      const data = await getMyOrders();
      setOrders(data);
      const alreadyRated = new Set(data.filter((o) => o.hasRated).map((o) => o.id));
      setRatedOrders(alreadyRated);
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }

  function handlePayNow(order) {
    if (!window.Razorpay) {
      toast.error("Payment gateway is still loading. Please try again in a moment.");
      return;
    }
    const options = {
      key: order.razorpayKeyId,
      amount: Math.round(Number(order.totalAmount) * 100),
      currency: "INR",
      name: "Plateful",
      description: `Order: ${order.foodName}`,
      order_id: order.razorpayOrderId,
      handler: async function (response) {
        try {
          const confirmed = await confirmPayment(order.id, {
            paymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            signature: response.razorpay_signature,
          });
          toast.success(`Payment confirmed! Pickup code: ${confirmed.pickupCode}`);
          loadOrders();
        } catch (err) {
          toast.error(err.message || "Payment verification failed");
        }
      },
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
      },
      theme: { color: "#16a34a" },
    };
    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", () => toast.error("Payment failed. Please try again."));
    rzp.open();
  }

  async function handleCancel(id) {
    if (!confirm("Cancel this order?")) return;
    try {
      await cancelOrder(id);
      toast.success("Order cancelled");
      loadOrders();
    } catch (err) {
      toast.error(err.message || "Cancel failed");
    }
  }

  return (
    <ProtectedRoute roles={["ROLE_CUSTOMER"]}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-3xl font-bold mb-8">My Orders</h1>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-20 h-20 bg-brand-50 rounded-3xl flex items-center justify-center">
              <ShoppingBag className="w-8 h-8 text-brand-300" />
            </div>
            <p className="text-gray-500 font-medium">No orders yet</p>
            <Link
              href="/foods"
              className="btn-primary !py-2.5 !px-5 !text-sm flex items-center gap-2"
            >
              Browse Food <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o, i) => {
              const status = statusConfig[o.orderStatus] || statusConfig.PENDING;
              return (
                <div
                  key={o.id}
                  className="card p-6 animate-fade-in-up opacity-0"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-bold text-lg text-gray-900">
                          {o.foodName}
                        </h3>
                        <span
                          className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${status.color}`}
                        >
                          {status.icon} {o.orderStatus}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">{o.restaurantName}</p>
                      {o.vendorAddress && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 flex-shrink-0" /> {o.vendorAddress}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-surface-50 rounded-xl p-3">
                      <span className="text-xs text-gray-400 block mb-0.5">
                        Quantity
                      </span>
                      <span className="font-semibold text-gray-800">
                        {o.quantity}
                      </span>
                    </div>
                    <div className="bg-surface-50 rounded-xl p-3">
                      <span className="text-xs text-gray-400 block mb-0.5">
                        Total
                      </span>
                      <span className="font-semibold text-gray-800">
                        ₹{o.totalAmount}
                      </span>
                    </div>
                    <div className="bg-surface-50 rounded-xl p-3">
                      <span className="text-xs text-gray-400 block mb-0.5">
                        Payment
                      </span>
                      <span className="font-semibold text-gray-800">
                        {o.paymentStatus}
                      </span>
                    </div>
                    {o.pickupCode && (o.orderStatus === "CONFIRMED" || o.orderStatus === "COMPLETED") && (
                      <div className="bg-brand-50 rounded-xl p-3 border border-brand-100">
                        <span className="text-xs text-brand-500 block mb-0.5">
                          Pickup Code
                        </span>
                        <span className="font-mono font-bold text-brand-700 text-lg">
                          {o.pickupCode}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-gray-400">
                      {new Date(o.createdAt).toLocaleString()}
                    </span>
                    <div className="flex items-center gap-2">
                      {o.orderStatus === "PENDING" && o.paymentStatus === "PENDING" && o.razorpayOrderId && (
                        <button
                          onClick={() => handlePayNow(o)}
                          className="flex items-center gap-1.5 text-sm bg-brand-600 text-white hover:bg-brand-700 px-3.5 py-1.5 rounded-lg font-medium transition-all duration-200 shadow-sm"
                        >
                          <CreditCard className="w-4 h-4" /> Complete Payment
                        </button>
                      )}
                      {o.orderStatus === "PENDING" && (
                        <button
                          onClick={() => handleCancel(o.id)}
                          className="text-sm text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg font-medium transition-all duration-200"
                        >
                          Cancel Order
                        </button>
                      )}
                      {o.orderStatus === "COMPLETED" && !ratedOrders.has(o.id) && (
                        <button
                          onClick={() => setRatingOrder(o)}
                          className="flex items-center gap-1.5 text-sm text-amber-600 hover:text-amber-700 hover:bg-amber-50 px-3 py-1.5 rounded-lg font-medium transition-all duration-200"
                        >
                          <Star className="w-4 h-4" /> Rate Order
                        </button>
                      )}
                      {ratedOrders.has(o.id) && (
                        <span className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg font-medium">
                          <Star className="w-3.5 h-3.5 fill-emerald-500" /> Rated
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Rating Modal */}
        {ratingOrder && (
          <RatingModal
            orderId={ratingOrder.id}
            foodName={ratingOrder.foodName}
            onClose={() => setRatingOrder(null)}
            onRated={() => {
              setRatedOrders((prev) => new Set(prev).add(ratingOrder.id));
              setRatingOrder(null);
            }}
          />
        )}

        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      </div>
    </ProtectedRoute>
  );
}
