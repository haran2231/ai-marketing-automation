import "dotenv/config";
import mongoose from "mongoose";
import Product from "./models/Product.js";

const products = [
  {
    name: "Soft Organic Cotton Romper Set",
    slug: "soft-organic-cotton-romper-set",
    description:
      "Breathable 100% organic cotton romper with snap buttons for easy changing. Gentle on newborn and toddler skin.",
    price: 799,
    ageGroup: "0-2 yrs",
    category: "Casual",
    gender: "Unisex",
    imageUrl: "https://placehold.co/600x750/e0f2fe/0f172a?text=0-2+yrs%0ACotton+Romper",
    stock: 30,
  },
  {
    name: "Pastel Tulle Baby Party Frock",
    slug: "pastel-tulle-baby-party-frock",
    description:
      "Soft satin-lined tulle frock with a delicate bow belt, designed for first birthdays and family celebrations.",
    price: 1299,
    ageGroup: "0-2 yrs",
    category: "Party Wear",
    gender: "Girls",
    imageUrl: "https://placehold.co/600x750/fce7f3/831843?text=0-2+yrs%0AParty+Frock",
    stock: 18,
  },
  {
    name: "Floral Twirl Party Dress",
    slug: "floral-twirl-party-dress",
    description:
      "Lightweight floral printed fit-and-flare dress with cotton lining for comfortable all-day party wear.",
    price: 1499,
    ageGroup: "3-5 yrs",
    category: "Party Wear",
    gender: "Girls",
    imageUrl: "https://placehold.co/600x750/f3e8ff/581c87?text=3-5+yrs%0AFloral+Dress",
    stock: 22,
  },
  {
    name: "Printed Cotton Night Suit",
    slug: "printed-cotton-night-suit",
    description:
      "Two-piece soft jersey pajama set with playful star prints and an elastic waistband for cosy sleep.",
    price: 699,
    ageGroup: "3-5 yrs",
    category: "Sleepwear",
    gender: "Unisex",
    imageUrl: "https://placehold.co/600x750/e2e8f0/1e293b?text=3-5+yrs%0ANight+Suit",
    stock: 35,
  },
  {
    name: "Embroidered Kurta Pyjama Set",
    slug: "embroidered-kurta-pyjama-set",
    description:
      "Classic cotton-silk blend kurta with subtle collar embroidery paired with comfortable tapered pyjamas.",
    price: 1699,
    ageGroup: "6-8 yrs",
    category: "Ethnic",
    gender: "Boys",
    imageUrl: "https://placehold.co/600x750/fef3c7/78350f?text=6-8+yrs%0AKurta+Set",
    stock: 20,
  },
  {
    name: "Denim Pinafore & Tee Combo",
    slug: "denim-pinafore-tee-combo",
    description:
      "Durable soft-wash denim pinafore layered over a striped cotton t-shirt. Ideal for weekend outings.",
    price: 1399,
    ageGroup: "6-8 yrs",
    category: "Casual",
    gender: "Girls",
    imageUrl: "https://placehold.co/600x750/dbeafe/1e3a8a?text=6-8+yrs%0ADenim+Combo",
    stock: 16,
  },
  {
    name: "Festive Silk Blend Lehenga Choli",
    slug: "festive-silk-blend-lehenga-choli",
    description:
      "Bright festive lehenga choli with lightweight zari border and breathable lining for Diwali and weddings.",
    price: 2499,
    ageGroup: "9-12 yrs",
    category: "Festive",
    gender: "Girls",
    imageUrl: "https://placehold.co/600x750/ccfbf1/134e4a?text=9-12+yrs%0AFestive+Lehenga",
    stock: 12,
  },
  {
    name: "Nehru Jacket & Kurta Festive Set",
    slug: "nehru-jacket-kurta-festive-set",
    description:
      "Three-piece festive outfit featuring a textured Nehru jacket, crisp cotton kurta, and matching churidar.",
    price: 2299,
    ageGroup: "9-12 yrs",
    category: "Festive",
    gender: "Boys",
    imageUrl: "https://placehold.co/600x750/fee2e2/7f1d1d?text=9-12+yrs%0ANehru+Jacket",
    stock: 14,
  },
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Product.deleteMany({});
    const inserted = await Product.insertMany(products);
    console.log(`Seeded ${inserted.length} kids products successfully!`);
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err.message);
    process.exit(1);
  }
};

// // Example entries inside server/src/seed.js
// imageUrl: "/images/romper.jpg",
// imageUrl: "/images/baby-frock.jpg",
// imageUrl: "/images/floral-dress.jpg",
// imageUrl: "/images/night-suit.jpg",
// imageUrl: "/images/kurta-set.jpg",
// imageUrl: "/images/denim-combo.jpg",
// imageUrl: "/images/lehenga.jpg",
// imageUrl: "/images/nehru-jacket.jpg",

seedDB();