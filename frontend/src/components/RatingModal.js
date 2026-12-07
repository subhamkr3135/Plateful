"use client";
import { useState } from "react";
import { Star, X, Send } from "lucide-react";
import { submitRating } from "@/lib/api";
import toast from "react-hot-toast";

export default function RatingModal({ orderId, foodName, onClose, onRated }) {
  const [score, setScore] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (score === 0) {
      toast.error("Please select a rating");
      return;
    }
    setLoading(true);
    try {
      await submitRating({
        orderId,
        score,
        comment: comment.trim() || null,
      });
      toast.success("Thanks for your review!");
      onRated?.();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to submit rating");
    } finally {
      setLoading(false);
    }
  }

  const labels = ["", "Terrible", "Poor", "Okay", "Good", "Excellent"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-8 animate-fade-in-up"
        style={{ animationDuration: "0.2s" }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/20">
            <Star className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Rate Your Order</h2>
          <p className="text-sm text-gray-500 mt-1">{foodName}</p>
        </div>

        {/* Star selector */}
        <div className="flex justify-center gap-2 mb-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setScore(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="group transition-transform duration-200 hover:scale-125 active:scale-95"
            >
              <Star
                className={`w-10 h-10 transition-all duration-200 ${
                  star <= (hover || score)
                    ? "fill-amber-400 text-amber-400 drop-shadow-[0_2px_4px_rgba(251,191,36,0.4)]"
                    : "text-gray-200 hover:text-gray-300"
                }`}
              />
            </button>
          ))}
        </div>

        {/* Label */}
        <p className="text-center text-sm font-medium text-gray-500 mb-5 h-5">
          {labels[hover || score] || "Tap a star to rate"}
        </p>

        {/* Comment */}
        <textarea
          rows={3}
          placeholder="Share your experience (optional)…"
          className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none transition-all resize-none"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={loading || score === 0}
          className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-6 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/25 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4" /> Submit Review
            </>
          )}
        </button>
      </div>
    </div>
  );
}
