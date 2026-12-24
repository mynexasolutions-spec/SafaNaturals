"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Sparkles,
  Leaf,
  ShieldCheck,
  Star,
  Package,
  Phone,
  CheckCircle2,
  FileText,
  HelpCircle,
  Sprout,
} from "lucide-react";
import { submitReview } from "@/actions/reviews";

type ProductTabsSectionProps = {
  productId: string;
  productName: string;
  description?: string | null;
  shortDescription?: string | null;
  specs: { id?: string; label: string; value: string }[];
  faqs: { id: string; question: string; answer: string }[];
  reviews: {
    id: string;
    rating: number;
    review_text: string | null;
    created_at: string;
    user: { full_name: string } | null;
  }[];
  isAuthenticated: boolean;
  averageRating?: number;
};

export function ProductTabsSection({
  productId,
  productName,
  description,
  shortDescription,
  specs = [],
  faqs = [],
  reviews = [],
  isAuthenticated,
  averageRating = 0,
}: ProductTabsSectionProps) {
  const [activeTab, setActiveTab] = useState<
    "about" | "specs" | "faqs" | "reviews"
  >("about");

  const calculatedRating =
    reviews.length > 0
      ? averageRating > 0
        ? averageRating
        : reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
      : 0;
  const roundedStars = Math.min(5, Math.max(1, Math.round(calculatedRating)));

  // Review Form state
  const [writeReviewOpen, setWriteReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // FAQ Accordion state
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    faqs.length > 0 ? faqs[0].id : null,
  );

  useEffect(() => {
    const handleHash = () => {
      if (
        typeof window !== "undefined" &&
        window.location.hash === "#reviews"
      ) {
        setActiveTab("reviews");
        setWriteReviewOpen(true);
        const el = document.getElementById("reviews");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }
    };
    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  const handleReviewSubmit = async (formData: FormData) => {
    setIsSubmittingReview(true);
    setReviewError(null);
    setReviewSuccess(false);

    formData.append("product_id", productId);
    formData.append("rating", reviewRating.toString());

    const result = await submitReview({}, formData);
    if (result.error) {
      setReviewError(result.error);
    } else {
      setReviewSuccess(true);
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    }
    setIsSubmittingReview(false);
  };

  // Shown when a product has no specifications of its own
  const defaultSpecs = [
    { label: "Dietary Preference", value: "100% Vegetarian & Vegan Pure" },
    {
      label: "Preservatives & Additives",
      value: "None added",
    },
    {
      label: "Storage Instructions",
      value: "Store in an airtight container in a cool, dry place",
    },
  ];

  const displaySpecs =
    specs.length > 0
      ? specs.map((s: any) => ({
          id: s.id,
          label: s.label || s.title || "Specification",
          value: s.value || s.content || "",
        }))
      : defaultSpecs;

  return (
    <div
      id="reviews"
      className="mt-10 sm:mt-16 bg-white rounded-[5px] border border-[#EDE4D9] shadow-sm overflow-hidden scroll-mt-[calc(var(--header-height)+1rem)]"
    >
      {/* ─── Tab Navigation Bar (Exact Reference Image Pill Styling) ─── */}
      <div className="border-b border-[#EDE4D9] bg-[#FDF6EF] px-3 sm:px-6">
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar py-2.5 sm:py-3.5">
          {/* About & Origin */}
          <button
            type="button"
            onClick={() => setActiveTab("about")}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-[5px] text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "about"
                ? "bg-[#9A5F08] text-white shadow-xs"
                : "text-[#6E5951] hover:text-[#1E120D] hover:bg-white/80"
            }`}
          >
            <Leaf className="w-4 h-4 fill-current/20" />
            <span>About &amp; Origin</span>
          </button>

          {/* Specifications */}
          <button
            type="button"
            onClick={() => setActiveTab("specs")}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-[5px] text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "specs"
                ? "bg-[#9A5F08] text-white shadow-xs"
                : "text-[#6E5951] hover:text-[#1E120D] hover:bg-white/80"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Specifications</span>
          </button>

          {/* FAQs & Care */}
          <button
            type="button"
            onClick={() => setActiveTab("faqs")}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-[5px] text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "faqs"
                ? "bg-[#9A5F08] text-white shadow-xs"
                : "text-[#6E5951] hover:text-[#1E120D] hover:bg-white/80"
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>FAQs &amp; Care</span>
          </button>

          {/* Customer Reviews */}
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-[5px] text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "reviews"
                ? "bg-[#9A5F08] text-white shadow-xs"
                : "text-[#6E5951] hover:text-[#1E120D] hover:bg-white/80"
            }`}
          >
            <Star className="w-4 h-4 fill-current/20" />
            <span>Customer Reviews ({reviews.length})</span>
          </button>
        </div>
      </div>

      {/* ─── Tab 1: About & Origin (Exact Reference Image 2-Column Layout) ─── */}
      {activeTab === "about" && (
        <div className="p-6 sm:p-8 lg:p-10 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Product Story & Pure Tradition Callout */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#1E120D]">
                The Story of{" "}
                <span className="text-[#9A5F08]">{productName}</span>
              </h3>

              <div className="text-base text-[#5A433B] leading-relaxed space-y-3 whitespace-pre-wrap font-normal">
                {description ||
                  shortDescription ||
                  `${productName} from SAFA Naturals, with nothing added.`}
              </div>

              {/* Pure Tradition Highlight Callout Banner */}
              <div className="p-4 sm:p-5 rounded-[5px] bg-[#FFF8F2] border border-[#E9A93A]/35 text-[#8A5A12] text-xs sm:text-sm font-medium flex items-start gap-3.5 mt-5 shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-[#EAF5ED] text-[#5B7A1F] flex items-center justify-center shrink-0 mt-0.5">
                  <Leaf className="w-4 h-4 fill-[#5B7A1F]/20" />
                </div>
                <p className="text-base leading-relaxed text-[#6B4B28]">
                  <strong className="text-[#9A5F08] font-extrabold">
                    Good to know:
                  </strong>{" "}
                  Seeds are a natural product, so colour and size can vary a little
                  from batch to batch. Keep the pouch closed and dry after opening.
                </p>
              </div>
            </div>

            {/* Right Column: 4 Content-Driven Icon Cards */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 sm:gap-3">
              {/* Card 1: Hygienically Packed */}
              <div className="bg-[#FDF6EF] rounded-[5px] border border-[#EDE4D9] p-3 sm:p-3.5 text-center flex flex-col items-center justify-center shadow-2xs group hover:shadow-xs hover:border-[#9A5F08]/40 hover:bg-white transition-all">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-[5px] bg-[#FFF4E6] border border-[#9A5F08]/25 flex items-center justify-center text-[#9A5F08] mb-2 sm:mb-2.5 shadow-2xs group-hover:scale-110 transition-transform duration-300">
                  <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <span className="block text-xs font-bold text-[#1E120D] leading-tight">
                  Hygienically Packed
                </span>
                <span className="block text-xs text-[#7A6458] mt-1 leading-tight">
                  Sealed &amp; Resealable
                </span>
              </div>

              {/* Card 2: 100% Pure */}
              <div className="bg-[#FDF6EF] rounded-[5px] border border-[#EDE4D9] p-3 sm:p-3.5 text-center flex flex-col items-center justify-center shadow-2xs group hover:shadow-xs hover:border-[#5B7A1F]/40 hover:bg-white transition-all">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-[5px] bg-[#EAF5ED] border border-[#5B7A1F]/25 flex items-center justify-center text-[#5B7A1F] mb-2 sm:mb-2.5 shadow-2xs group-hover:scale-110 transition-transform duration-300">
                  <Leaf className="w-5 h-5 sm:w-6 sm:h-6 fill-[#5B7A1F]/20" />
                </div>
                <span className="block text-xs font-bold text-[#1E120D] leading-tight">
                  100% Pure
                </span>
                <span className="block text-xs text-[#7A6458] mt-1 leading-tight">
                  Zero Artificial Colors
                </span>
              </div>

              {/* Card 3: Farm Origin */}
              <div className="bg-[#FDF6EF] rounded-[5px] border border-[#EDE4D9] p-3 sm:p-3.5 text-center flex flex-col items-center justify-center shadow-2xs group hover:shadow-xs hover:border-[#9A5F08]/40 hover:bg-white transition-all">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-[5px] bg-[#FAF3EB] border border-[#9A5F08]/25 flex items-center justify-center text-[#9A5F08] mb-2 sm:mb-2.5 shadow-2xs group-hover:scale-110 transition-transform duration-300">
                  <Sprout className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <span className="block text-xs font-bold text-[#1E120D] leading-tight">
                  Farm Origin
                </span>
                <span className="block text-xs text-[#7A6458] mt-1 leading-tight">
                  Trusted Farms
                </span>
              </div>

              {/* Card 4: Premium Grade */}
              <div className="bg-[#FDF6EF] rounded-[5px] border border-[#EDE4D9] p-3 sm:p-3.5 text-center flex flex-col items-center justify-center shadow-2xs group hover:shadow-xs hover:border-[#9A5F08]/40 hover:bg-white transition-all">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-[5px] bg-[#FAF3E8] border border-[#9A5F08]/25 flex items-center justify-center text-[#9A5F08] mb-2 sm:mb-2.5 shadow-2xs group-hover:scale-110 transition-transform duration-300">
                  <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <span className="block text-xs font-bold text-[#1E120D] leading-tight">
                  Premium Grade
                </span>
                <span className="block text-xs text-[#7A6458] mt-1 leading-tight">
                  Clean, Whole Seeds
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tab 2: Specifications ─────────────────────────────────────────── */}
      {activeTab === "specs" && (
        <div className="p-6 sm:p-8 lg:p-10 space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#1E120D]">
              Product Specifications &amp; Quality
            </h3>
            <span className="text-xs text-[#9A5F08] font-semibold bg-[#FAF3EB] px-3 py-1 rounded-[5px] border border-[#E9A93A]/30">
              Product Details
            </span>
          </div>

          <div className="overflow-hidden bg-white border border-[#EDE4D9] rounded-[5px] shadow-xs">
            <table className="min-w-full divide-y divide-[#EDE4D9]">
              <tbody className="divide-y divide-[#EDE4D9]">
                {displaySpecs.map((spec, index) => (
                  <tr
                    key={spec.label || index}
                    className={index % 2 === 0 ? "bg-white" : "bg-[#FDF6EF]"}
                  >
                    <td className="py-3.5 pl-4 sm:pl-6 pr-3 text-xs sm:text-sm font-bold text-[#1E120D] w-2/5 sm:w-1/3 border-r border-[#EDE4D9]">
                      {spec.label}
                    </td>
                    <td className="px-4 sm:px-6 py-3.5 text-xs sm:text-sm text-[#5A433B] font-medium whitespace-pre-wrap">
                      {spec.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Tab 3: FAQs & Care ────────────────────────────────────────────── */}
      {activeTab === "faqs" && (
        <div className="p-6 sm:p-8 lg:p-10 space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#1E120D]">
                Frequently Asked Questions
              </h3>
              <p className="text-xs sm:text-sm text-[#6E5951] mt-0.5">
                Everything you need to know about this product, how to use it
                shelf life, and storage.
              </p>
            </div>
          </div>

          {faqs.length > 0 ? (
            <div className="space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="border border-[#EDE4D9] rounded-[5px] overflow-hidden bg-white shadow-xs transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between p-4 sm:p-5 text-left group cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-bold text-[#1E120D] group-hover:text-[#9A5F08] transition-colors pr-4">
                        {faq.question}
                      </span>
                      <span aria-hidden="true" className="shrink-0 text-xl leading-none text-[#9A5F08]">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="text-base px-4 pb-5 sm:px-5 sm:pb-6 text-[#5A433B] leading-relaxed border-t border-[#EDE4D9]/60 pt-3 whitespace-pre-line bg-[#FDF6EF]/60">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-[#FDF6EF] border border-[#EDE4D9] text-center space-y-3">
              <Package className="w-8 h-8 text-[#6E5951] mx-auto" />
              <p className="text-sm font-semibold text-[#1E120D]">
                Have questions about {productName}?
              </p>
              <p className="text-xs text-[#6E5951] max-w-md mx-auto">
                Speak directly with our team on WhatsApp for
                cooking tips, bulk supply, or doorstep delivery queries.
              </p>
              <a
                href={`https://wa.me/919540048786?text=${encodeURIComponent(
                  `Hi SAFA Naturals, I have a query about ${productName}`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 shadow-xs transition-all"
              >
                <Phone className="w-3.5 h-3.5" />
                Ask on WhatsApp
              </a>
            </div>
          )}
        </div>
      )}

      {/* ─── Tab 4: Customer Reviews ───────────────────────────────────────── */}
      {activeTab === "reviews" && (
        <div className="p-6 sm:p-8 lg:p-10 space-y-8 animate-in fade-in duration-200">
          {/* Rating Summary Header */}
          <div className="p-5 sm:p-6 rounded-[5px] bg-[#FDF6EF] border border-[#EDE4D9] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="w-16 h-16 rounded-[5px] bg-white border border-[#EDE4D9] flex flex-col items-center justify-center shadow-xs">
                <span className="text-2xl font-black text-[#9A5F08]">
                  {reviews.length > 0 ? calculatedRating.toFixed(1) : "5.0"}
                </span>
                <span className="text-xs font-bold text-amber-600 flex items-center tracking-widest">
                  {reviews.length > 0
                    ? "★".repeat(roundedStars) + "☆".repeat(5 - roundedStars)
                    : "★★★★★"}
                </span>
              </div>
              <div>
                <h4 className="font-serif text-lg font-bold text-[#1E120D]">
                  Customer Reviews &amp; Ratings
                </h4>
                <p className="text-xs text-[#6E5951] mt-0.5">
                  {reviews.length > 0
                    ? `Based on ${reviews.length} verified customer ${
                        reviews.length === 1 ? "review" : "reviews"
                      }`
                    : "Be the first to review this product!"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setWriteReviewOpen(!writeReviewOpen)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[5px] bg-[#9A5F08] text-white text-xs sm:text-sm font-bold shadow-xs hover:bg-[#8F5806] transition-all cursor-pointer"
            >
              <Star className="w-4 h-4 fill-white" />
              <span>
                {writeReviewOpen ? "Close Review Form" : "Write a Review"}
              </span>
            </button>
          </div>

          {/* Write Review Form */}
          {writeReviewOpen && (
            <div className="p-6 rounded-[5px] bg-white border-2 border-[#9A5F08]/40 shadow-sm animate-in fade-in duration-200">
              <h4 className="font-serif text-lg font-bold text-[#1E120D] mb-4">
                Share Your Experience with {productName}
              </h4>

              {reviewSuccess ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    Thank you! Your review has been submitted for verification.
                  </span>
                </div>
              ) : (
                <form action={handleReviewSubmit} className="space-y-4">
                  {reviewError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                      {reviewError}
                    </div>
                  )}

                  {/* Star Rating Selector */}
                  <div>
                    <label className="block text-xs font-bold text-[#1E120D] uppercase tracking-wider mb-1.5">
                      Your Rating
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setReviewRating(s)}
                          onMouseEnter={() => setHoveredRating(s)}
                          onMouseLeave={() => setHoveredRating(0)}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              s <= (hoveredRating || reviewRating)
                                ? "fill-amber-400 text-amber-500"
                                : "text-stone-300"
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-bold text-[#9A5F08] ml-2">
                        {reviewRating} out of 5 Stars
                      </span>
                    </div>
                  </div>

                  {/* Review Textarea */}
                  <div>
                    <label className="block text-xs font-bold text-[#1E120D] uppercase tracking-wider mb-1.5">
                      Your Review
                    </label>
                    <textarea
                      name="review_text"
                      rows={4}
                      required
                      placeholder={`Tell us about the taste, freshness and packing of ${productName}...`}
                      className="w-full bg-[#FDF6EF] border border-[#EDE4D9] rounded-[5px] p-3 text-xs sm:text-sm text-[#1E120D] placeholder-[#6E5951] focus:outline-none focus:border-[#9A5F08] focus:bg-white transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[5px] bg-[#1E120D] text-white text-xs sm:text-sm font-bold shadow-xs hover:bg-[#9A5F08] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmittingReview ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Existing Reviews List */}
          {reviews.length > 0 ? (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="p-5 rounded-2xl bg-[#FDF6EF] border border-[#EDE4D9] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-[#9A5F08]/15 text-[#9A5F08] font-bold text-xs flex items-center justify-center">
                        {(review.user?.full_name || "V")[0].toUpperCase()}
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-[#1E120D]">
                        {review.user?.full_name || "Verified Customer"}
                      </span>
                    </div>
                    <span className="text-xs text-[#6E5951]">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 text-amber-500 text-xs">
                    {"★".repeat(
                      Math.min(5, Math.max(1, Math.round(review.rating))),
                    )}
                  </div>

                  <p className="text-base text-[#5A433B] leading-relaxed">
                    {review.review_text}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-[#6E5951] text-xs sm:text-sm">
              No reviews yet. Be the first to try this product and write a
              review!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
