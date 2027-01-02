import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { cartCount } = useCart();

  const isAdmin = user?.role === "admin";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to={isAdmin ? "/admin" : "/"} className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-teal-600 text-white font-bold flex items-center justify-center text-sm">
            LK
          </span>
          <span className="font-bold text-lg tracking-tight text-slate-900">
            LittleKite{" "}
            <span className="text-teal-600 font-medium text-sm">
              {isAdmin ? "Admin" : "Kids"}
            </span>
          </span>
        </Link>

        {/* Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {isAdmin ? (
            <>
              <Link to="/admin" className="hover:text-teal-600 transition">
                Dashboard
              </Link>
              <Link
                to="/admin/products"
                className="hover:text-teal-600 transition"
              >
                Products
              </Link>
              <Link
                to="/admin/orders"
                className="hover:text-teal-600 transition"
              >
                Orders
              </Link>
              <Link
                to="/admin/customers"
                className="hover:text-teal-600 transition"
              >
                Customers
              </Link>
              <Link
                to="/admin/journeys"
                className="hover:text-teal-600 transition"
              >
                Journeys
              </Link>

              <Link
                to="/admin/drafts"
                className="text-sm font-medium text-gray-700 hover:text-teal-600 transition-colors"
              >
                Drafts
              </Link>
            </>
          ) : (
            <>
              <Link to="/" className="hover:text-teal-600 transition">
                Shop
              </Link>
              <a href="/#why-us" className="hover:text-teal-600 transition">
                Why Us
              </a>
              <Link
                to="/cart"
                className="relative hover:text-teal-600 transition inline-flex items-center gap-1"
              >
                <span>Cart</span>
                {cartCount > 0 && (
                  <span className="absolute -top-2.5 -right-4 min-w-[18px] h-[18px] px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
              {user && (
                <>
                  <Link to="/orders" className="hover:text-teal-600 transition">
                    Orders
                  </Link>
                  <Link
                    to="/profile"
                    className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition"
                  >
                    Profile
                  </Link>
                </>
              )}
            </>
          )}
        </nav>

        {/* Auth Actions */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden sm:inline text-sm text-slate-600">
                Hi, <strong className="text-slate-900">{user.name}</strong>
              </span>
              <button
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-lg text-slate-700 text-sm font-medium hover:text-slate-900 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
