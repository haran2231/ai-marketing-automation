import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h3 className="text-white font-bold text-lg">LittleKite Kids</h3>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            Soft, breathable, and playful outfits curated for kids aged 0 to 12 years.
            Designed for everyday comfort and festive moments.
          </p>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider">
            Quick Links
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/" className="hover:text-teal-400 transition">
                All Collections
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-teal-400 transition">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-teal-400 transition">
                Customer Login
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider">
            Customer Promise
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li>Free delivery on orders above ₹999</li>
            <li>7-day easy size exchange</li>
            <li>100% skin-friendly fabrics</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} LittleKite Kids · MERN E-commerce Automation Demo
      </div>
    </footer>
  );
}
