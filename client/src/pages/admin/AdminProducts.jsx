import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

const initialForm = {
  name: "",
  price: "",
  ageGroup: "3-5 yrs",
  category: "Casual",
  imageUrl: "",
  sizes: "2-3Y, 3-4Y, 4-5Y",
  description: "",
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadProducts = () => {
    setLoading(true);
    api
      .get("/products")
      .then((res) => setProducts(res.data.products || res.data || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const openAddForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      price: product.price || "",
      ageGroup: product.ageGroup || "3-5 yrs",
      category: product.category || "Casual",
      imageUrl: product.imageUrl || "",
      sizes: (product.sizes || []).join(", "),
      description: product.description || "",
    });
    setError("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      ...form,
      price: Number(form.price),
      sizes: form.sizes
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post("/products", payload);
      }
      handleCloseForm();
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(`Delete "${product.name}"?`);
    if (!confirmed) return;

    try {
      await api.delete(`/products/${product._id}`);
      if (editingId === product._id) handleCloseForm();
      loadProducts();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete product");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Products</h1>
            <p className="text-sm text-slate-500">{products.length} items in catalog</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={showForm ? handleCloseForm : openAddForm}
              className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              {showForm ? "Close Form" : "+ Add Product"}
            </button>
            <Link to="/admin" className="text-sm text-teal-600 hover:underline">
              ← Dashboard
            </Link>
          </div>
        </div>

        {/* Add / Edit Product Form */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <h2 className="md:col-span-2 text-lg font-semibold text-slate-900">
              {editingId ? "Edit Product" : "Add New Product"}
            </h2>

            {error && (
              <p className="md:col-span-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                {error}
              </p>
            )}

            <input
              required
              placeholder="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Price (₹)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
            />

            <select
              value={form.ageGroup}
              onChange={(e) => setForm({ ...form, ageGroup: e.target.value })}
              className="border border-slate-300 rounded-lg px-3.5 py-2 text-sm bg-white"
            >
              <option value="0-2 yrs">0-2 yrs</option>
              <option value="3-5 yrs">3-5 yrs</option>
              <option value="6-8 yrs">6-8 yrs</option>
              <option value="9-12 yrs">9-12 yrs</option>
            </select>

            <input
              required
              placeholder="Category (e.g., Casual, Party, Festive)"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
            />

            <input
              required
              placeholder="Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
            />

            <input
              placeholder="Sizes (comma separated: S, M, L)"
              value={form.sizes}
              onChange={(e) => setForm({ ...form, sizes: e.target.value })}
              className="border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
            />

            <textarea
              placeholder="Description"
              rows="2"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="md:col-span-2 border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
            />

            <div className="md:col-span-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseForm}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Product"
                  : "Save Product"}
              </button>
            </div>
          </form>
        )}

        {/* Products Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          {loading ? (
            <p className="p-6 text-slate-500">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="p-6 text-slate-500">No products found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Age Group</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Sizes</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 flex items-center gap-3">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-10 h-12 rounded-md object-cover bg-slate-100"
                      />
                      <span className="font-medium text-slate-900">{p.name}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{p.ageGroup}</td>
                    <td className="px-5 py-3 text-slate-600">{p.category}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">₹{p.price}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {(p.sizes || []).join(", ")}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => openEditForm(p)}
                        className="px-3 py-1 rounded-md border border-teal-500 text-teal-700 text-xs font-medium hover:bg-teal-50 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="px-3 py-1 rounded-md border border-red-400 text-red-600 text-xs font-medium hover:bg-red-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}