import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useCart } from "../../context/CartContext";

export default function Cart() {
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { refreshCartCount } = useCart();

  const fetchCart = () => {
    setLoading(true);
    api
      .get("/cart")
      .then((res) => setCart(res.data))
      .catch(() => setCart({ items: [] }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleRemove = async (productId) => {
    const res = await api.delete(`/cart/${productId}`);
    setCart(res.data);
    await refreshCartCount();
  };

  const subtotal = cart.items.reduce(
    (sum, item) => sum + (item.product?.price || 0) * item.quantity,
    0
  );

  if (loading) return <p className="p-8 text-slate-500">Loading cart...</p>;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Your Shopping Cart</h1>
          <Link to="/" className="text-sm text-teal-600 hover:underline">
            ← Continue Shopping
          </Link>
        </div>

        {cart.items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-slate-600">Your cart is empty.</p>
            <Link
              to="/"
              className="inline-block mt-4 px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium"
            >
              Browse Kids Collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {cart.items.map((item) => (
                <div
                  key={`${item.product._id}-${item.size}`}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex gap-4 items-center"
                >
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="w-20 h-24 object-cover rounded-lg bg-slate-100"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900">
                      {item.product.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Size: {item.size} · Qty: {item.quantity}
                    </p>
                    <p className="font-bold text-slate-900 mt-2">
                      ₹{item.product.price * item.quantity}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRemove(item.product._id)}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 h-fit">
              <h2 className="font-bold text-slate-900 text-lg">Order Summary</h2>
              <div className="flex justify-between text-sm text-slate-600 mt-4">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600 mt-2">
                <span>Delivery</span>
                <span className="text-emerald-600 font-medium">Free</span>
              </div>
              <hr className="my-4 border-slate-200" />
              <div className="flex justify-between font-bold text-slate-900 text-lg">
                <span>Total</span>
                <span>₹{subtotal}</span>
              </div>
              <button
                onClick={() => navigate("/checkout")}
                className="w-full mt-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg transition cursor-pointer"
              >
                Proceed to Test Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}