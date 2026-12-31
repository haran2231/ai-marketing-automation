import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import { startJourneyScheduler } from "./services/journeyEngine.js";


const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  startJourneyScheduler();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

app.use("/api/products", productRoutes);

startServer();