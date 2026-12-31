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
export const createProduct = async (req, res, next) => {
  try {
    const { name, slug, description, price, category, imageUrl, stock } = req.body;
    const product = await Product.create({
      name,
      slug,
      description,
      price,
      category,
      imageUrl,
      stock,
    });
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
};
