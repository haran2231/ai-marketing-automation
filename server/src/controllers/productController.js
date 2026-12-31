import Product from "../models/Product.js";

// // GET /api/products (public)
// export const getProducts = async (req, res, next) => {
//   try {
//     const products = await Product.find().sort({ createdAt: -1 });
//     res.json(products);
//   } catch (err) {
//     next(err);
//   }
// };


// GET /api/products?ageGroup=3-5%20yrs&category=Party%20Wear
export const getProducts = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.ageGroup && req.query.ageGroup !== "All") {
      filter.ageGroup = req.query.ageGroup;
    }
    if (req.query.category && req.query.category !== "All") {
      filter.category = req.query.category;
    }
    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: "i" };
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:id (public)
export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }
    res.json(product);
  } catch (err) {
    next(err);
  }
};

// POST /api/products (admin only)
// export const createProduct = async (req, res, next) => {
//   try {
//     const { name, slug, description, price, category, imageUrl, stock } = req.body;
//     const product = await Product.create({
//       name,
//       slug,
//       description,
//       price,
//       category,
//       imageUrl,
//       stock,
//     });
//     res.status(201).json(product);
//   } catch (err) {
//     next(err);
//   }
// };

// Helper to turn "Blue Cotton Frock" -> "blue-cotton-frock"
const makeSlug = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

// POST /api/products  (Admin only)
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      slug,
      price,
      ageGroup,
      category,
      description,
      imageUrl,
      sizes,
    } = req.body;

    if (!name || !price || !ageGroup || !category || !imageUrl) {
      res.status(400);
      throw new Error(
        "Name, price, age group, category, and image URL are required"
      );
    }

    const baseSlug = makeSlug(slug || name);
    const existing = await Product.findOne({ slug: baseSlug });
    const finalSlug = existing ? `${baseSlug}-${Date.now()}` : baseSlug;

    const product = await Product.create({
      name,
      slug: finalSlug,
      price: Number(price),
      ageGroup,
      category,
      description: description || "",
      imageUrl,
      sizes: Array.isArray(sizes)
        ? sizes
        : String(sizes || "S,M,L")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
    });

    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
};

// PUT /api/products/:id  (Admin only)
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    const { name, slug, price, ageGroup, category, description, imageUrl, sizes } = req.body;

    if (name !== undefined) product.name = name;
    if (price !== undefined) product.price = Number(price);
    if (ageGroup !== undefined) product.ageGroup = ageGroup;
    if (category !== undefined) product.category = category;
    if (description !== undefined) product.description = description;
    if (imageUrl !== undefined) product.imageUrl = imageUrl;

    if (sizes !== undefined) {
      product.sizes = Array.isArray(sizes)
        ? sizes
        : String(sizes)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }

    if (slug !== undefined || name !== undefined) {
      const baseSlug = makeSlug(slug || product.name);
      if (baseSlug && baseSlug !== product.slug) {
        const existing = await Product.findOne({ slug: baseSlug, _id: { $ne: product._id } });
        product.slug = existing ? `${baseSlug}-${Date.now()}` : baseSlug;
      }
    }

    await product.save();
    res.json(product);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/products/:id  (Admin only)
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }
    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    next(err);
  }
};
