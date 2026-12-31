import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const AGE_GROUPS = ["All", "0-2 yrs", "3-5 yrs", "6-8 yrs", "9-12 yrs"];
const CATEGORIES = [
  "All",
  "Party Wear",
  "Casual",
  "Ethnic",
  "Festive",
  "Sleepwear",
];

const BADGE_LABELS = {
  limited_stock: { text: "Limited Stock", cls: "bg-red-600 text-white" },
  festival_arrival: { text: "Festival Arrival", cls: "bg-purple-600 text-white" },
  new_arrival: { text: "New Arrival", cls: "bg-teal-600 text-white" },
  bestseller: { text: "Bestseller", cls: "bg-amber-500 text-white" },
  trending: { text: "Trending", cls: "bg-blue-600 text-white" },
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [ageGroup, setAgeGroup] = useState("All");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (ageGroup !== "All") params.ageGroup = ageGroup;
    if (category !== "All") params.category = category;

    api
      .get("/products", { params })
      .then((res) => setProducts(res.data))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [ageGroup, category]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold uppercase tracking-wider">
              New Season Collection · 0–12 Years
            </span>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight mt-4">
              Comfort Meets Style for Every Little Milestone
            </h1>
            <p className="text-slate-300 mt-4 max-w-xl leading-relaxed">
              Discover breathable cotton everyday wear, twirl-worthy party
              frocks, and festive ethnic outfits crafted for happy, active kids.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#collection"
                className="px-6 py-3 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm transition"
              >
                Explore Collection
              </a>
              <Link
                to="/register"
                className="px-6 py-3 rounded-lg border border-white/25 hover:bg-white/10 text-white font-semibold text-sm transition"
              >
                Join for Updates
              </Link>
            </div>
          </div>

          {/* Right Highlight Card */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "0–2 yrs", desc: "Organic Rompers & Soft Frocks" },
              { label: "3–5 yrs", desc: "Party Wear & Night Suits" },
              { label: "6–8 yrs", desc: "Ethnic Sets & Casual Combos" },
              { label: "9–12 yrs", desc: "Festive Lehengas & Jackets" },
            ].map((tile) => (
              <div
                key={tile.label}
                className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5"
              >
                <p className="text-lg font-bold text-teal-300">{tile.label}</p>
                <p className="text-xs text-slate-200 mt-1">{tile.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Shop With Us */}
      <section id="why-us" className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: "100% Soft Fabrics",
              desc: "Gentle cotton & breathable linings safe for kids.",
            },
            {
              title: "Age-Wise Sizing",
              desc: "Easy filtering across 0–2, 3–5, 6–8, and 9–12 yrs.",
            },
            {
              title: "Free Delivery",
              desc: "No shipping fee on orders above ₹999 across India.",
            },
            {
              title: "7-Day Exchange",
              desc: "Hassle-free size swaps if your kid grows fast.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white border border-slate-200 rounded-xl p-5"
            >
              <h3 className="font-semibold text-slate-900 text-sm">
                {item.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Header / Filter Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Kids Fashion Store
            </p>
            <h1 className="text-3xl font-bold tracking-tight mt-1">
              Shop by Age & Occasion
            </h1>
          </div>

          {/* Age Group Pill Filter */}
          <div className="flex flex-wrap gap-2">
            {AGE_GROUPS.map((age) => (
              <button
                key={age}
                onClick={() => setAgeGroup(age)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  ageGroup === age
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {age}
              </button>
            ))}
          </div>
        </div>

        {/* Secondary Category Bar */}
        <div className="max-w-7xl mx-auto px-6 pb-4 flex gap-3 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`text-sm pb-1.5 border-b-2 transition whitespace-nowrap ${
                category === cat
                  ? "border-teal-600 text-teal-700 font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {/* Product Grid */}
      <main id="collection" className="max-w-7xl mx-auto px-6 py-10">
        {loading ? (
          <p className="text-slate-500">Loading collection...</p>
        ) : products.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
            <p className="text-slate-600">No outfits found for this filter.</p>
            <button
              onClick={() => {
                setAgeGroup("All");
                setCategory("All");
              }}
              className="mt-4 text-sm font-medium text-teal-600 hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((p) => {
              const isInStock = p.inStock !== false;
              return (
                <Link
                  key={p._id}
                  to={`/products/${p._id}`}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition"
                >
                  <div className="relative aspect-[4/5] bg-slate-100 overflow-hidden">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition duration-300 ${
                        !isInStock ? "opacity-70 grayscale-[30%]" : ""
                      }`}
                    />
                    <span className="absolute top-3 left-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full text-xs font-semibold text-slate-800">
                      {p.ageGroup}
                    </span>

                    {!isInStock ? (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900/90 text-white">
                        Out of Stock
                      </span>
                    ) : (
                      p.badge &&
                      BADGE_LABELS[p.badge] && (
                        <span
                          className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${BADGE_LABELS[p.badge].cls}`}
                        >
                          {BADGE_LABELS[p.badge].text}
                        </span>
                      )
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-medium text-teal-600 uppercase tracking-wide">
                      {p.category}
                    </p>
                    <h3 className="font-semibold text-slate-900 mt-1 line-clamp-1">
                      {p.name}
                    </h3>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-lg font-bold text-slate-900">
                        ₹{p.price}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          isInStock ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {isInStock ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}