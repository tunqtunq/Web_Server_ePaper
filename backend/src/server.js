import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { connectDB } from "./config/db.js";             
import { connectMQTT } from "./config/mqttClient.js";    
import authRoutes from "./routes/authRoutes.js";         
import productsRoutes from "./routes/productsRouters.js"; 

dotenv.config();
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Database & MQTT
connectDB();
connectMQTT();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productsRoutes);

// Test route
app.get("/api/test", (req, res) => {
  res.json({ message: "API hoạt động!" });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
  console.log(` API: http://localhost:${PORT}/api`);
});