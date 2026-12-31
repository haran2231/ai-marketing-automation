import { useEffect, useState } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import api from "../../api/axios";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

const BADGE_LABELS = {
  limited_stock: { text: "Limited Stock", cls: "bg-red-600 text-white" },
  festival_arrival: { text: "Festival Arrival", cls: "bg-purple-600 text-white" },
  new_arrival: { text: "New Arrival", cls: "bg-teal-600 text-white" },
  bestseller: { text: "Bestseller", cls: "bg-amber-500 text-white" },
  trending: { text: "Trending", cls: "bg-blue-600 text-white" },
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");
  const [activeTab, setActiveTab] = useState("details");
  const { refreshCartCount } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => {
        setProduct(res.data);
        setSelectedSize(res.data.ageGroup || "Standard");
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!product || !user) return;
    api
      .post("/events", {
        eventType: "product_viewed",
        metadata: {
          productId: product._id,
          productName: product.name,
          ageGroup: product.ageGroup,
          category: product.category,
          price: product.price,
        },
      })
      .catch(() => {}); // silent fail so browsing is never interrupted
  }, [product, user]);

  const handleAddToCart = async () => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    try {
      await api.post("/cart", {
        productId: product._id,
        size: selectedSize,
        quantity: qty,
      });
      await refreshCartCount();
      alert("Added to cart!");
    } catch (err) {
      alert(err.response?.data?.message || "Could not add to cart");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-500 text-sm">Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <p className="text-slate-700 font-medium text-lg">Product not found.</p>
        <Link
          to="/"
          className="mt-4 px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800"
        >
          Back to Collection
        </Link>
      </div>
    );
  }

  const isInStock = product.inStock !== false;
  const sizeOptions = [product.ageGroup, "Comfort Fit"];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb */}
        <nav className="text-sm text-slate-500 mb-6 flex items-center gap-2 flex-wrap">
          <Link to="/" className="hover:text-teal-600 transition">
            Home
          </Link>
          <span>/</span>
          <span className="text-slate-600">{product.ageGroup}</span>
          <span>/</span>
          <span className="text-slate-900 font-medium truncate">
            {product.name}
          </span>
        </nav>

        {/* Main Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Left: Product Image */}
          <div className="lg:sticky lg:top-8 self-start">
            <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <img
                src={product.imageUrl}
                alt={product.name}
                className={`w-full h-full object-cover ${
                  !isInStock ? "opacity-75 grayscale-[30%]" : ""
                }`}
              />
              <span className="absolute top-4 left-4 bg-white/95 backdrop-blur px-3 py-1 rounded-full text-xs font-semibold text-slate-800 shadow-sm">
                {product.ageGroup}
              </span>

              {!isInStock ? (
                <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold bg-slate-900/90 text-white shadow-sm">
                  Out of Stock
                </span>
              ) : (
                product.badge &&
                BADGE_LABELS[product.badge] && (
                  <span
                    className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold shadow-sm ${BADGE_LABELS[product.badge].cls}`}
                  >
                    {BADGE_LABELS[product.badge].text}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Right: Product Info */}
          <div className="flex flex-col">
            {/* Category, Gender & Stock Tags */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
                {product.category}
              </span>
              {product.gender && (
                <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                  {product.gender}
                </span>
              )}
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-md ${
                  isInStock
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {isInStock ? "In Stock" : "Out of Stock"}
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mt-4 leading-tight">
              {product.name}
            </h1>

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-bold text-slate-900">
                ₹{product.price}
              </span>
              <span className="text-sm text-slate-500">
                Inclusive of all taxes
              </span>
            </div>

            <p className="mt-5 text-slate-600 leading-relaxed">
              {product.description}
            </p>

            <hr className="my-6 border-slate-200" />

            {/* Size Selector */}
            <div>
              <p className="text-sm font-semibold text-slate-800 mb-2.5">
                Select Fit / Age Size
              </p>
              <div className="flex gap-2.5 flex-wrap">
                {sizeOptions.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
                      selectedSize === size
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:border-slate-500"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <div className="flex items-center justify-between border border-slate-300 rounded-lg px-2 h-12 sm:w-32">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={!isInStock}
                  className="w-8 h-8 flex items-center justify-center text-lg font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  −
                </button>
                <span className="font-semibold text-sm">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  disabled={!isInStock}
                  className="w-8 h-8 flex items-center justify-center text-lg font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                disabled={!isInStock}
                onClick={handleAddToCart}
                className="flex-1 h-12 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition shadow-sm cursor-pointer"
              >
                {isInStock ? "Add to Cart" : "Out of Stock"}
              </button>
            </div>

            {/* Highlights Grid */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-slate-800">
                  Kid-Safe Fabric
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Soft & breathable lining
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-slate-800">
                  Free Delivery
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  On orders above ₹999
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-slate-800">
                  Easy Exchange
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  7-day size exchange
                </p>
              </div>
            </div>

            {/* Tabs: Specs / Care / Shipping */}
            <div className="mt-8">
              <div className="flex border-b border-slate-200 gap-6">
                {[
                  { key: "details", label: "Product Details" },
                  { key: "care", label: "Wash & Care" },
                  { key: "shipping", label: "Shipping" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`pb-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
                      activeTab === tab.key
                        ? "border-teal-600 text-teal-700"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="pt-4 text-sm text-slate-600 space-y-2">
                {activeTab === "details" && (
                  <div className="grid grid-cols-2 gap-y-2">
                    <span className="text-slate-500">Age Group</span>
                    <span className="font-medium text-slate-800">
                      {product.ageGroup}
                    </span>
                    <span className="text-slate-500">Category</span>
                    <span className="font-medium text-slate-800">
                      {product.category}
                    </span>
                    {product.gender && (
                      <>
                        <span className="text-slate-500">Ideal For</span>
                        <span className="font-medium text-slate-800">
                          {product.gender}
                        </span>
                      </>
                    )}
                    <span className="text-slate-500">SKU</span>
                    <span className="font-medium text-slate-800 uppercase">
                      {product.slug}
                    </span>
                  </div>
                )}

                {activeTab === "care" && (
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Gentle cold machine wash or mild hand wash.</li>
                    <li>Do not bleach or tumble dry.</li>
                    <li>Warm iron on reverse side if needed.</li>
                  </ul>
                )}

                {activeTab === "shipping" && (
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Dispatched within 24–48 hours (demo test order).</li>
                    <li>Estimated delivery: 3–5 business days across India.</li>
                    <li>Easy 7-day return or size exchange.</li>
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}