import Link from "next/link";
import { Leaf, ArrowLeft, Utensils } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 py-20">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 bg-brand-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <Leaf className="w-10 h-10 text-brand-500" />
        </div>
        <p className="text-sm font-semibold text-brand-600 uppercase tracking-wider mb-2">
          404 — Page Not Found
        </p>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          Looks like this plate is empty
        </h1>
        <p className="text-gray-500 text-sm mb-8 leading-relaxed">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
          Head back to browse fresh surplus deals near you.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/foods" className="btn-primary !py-2.5 !px-5 !text-sm flex items-center gap-2">
            <Utensils className="w-4 h-4" /> Browse Food
          </Link>
          <Link href="/" className="btn-secondary !py-2.5 !px-5 !text-sm flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" /> Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}
