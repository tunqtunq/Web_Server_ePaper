import express from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  sendProductToESP32,
  sendProductToEink,  
  migrateProducts, 
} from "../controllers/productController.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/", getAllProducts);
router.get("/:id", getProductById);
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

router.post("/send-to-esp32/:id", sendProductToESP32);
router.post("/send-to-eink/:id", sendProductToEink);  
router.post("/migrate", migrateProducts);

export default router;