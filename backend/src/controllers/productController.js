import Product from "../models/Product.js";
import { publishProductToESP32, publishProductToEink } from "../config/mqttClient.js";

const error = (res, code, msg) => res.status(code).json({ message: msg, success: false });
const success = (res, data) => res.json({ success: true, ...data });

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error("Controller Error:", err.message);
    error(res, err.kind === "ObjectId" ? 400 : 500, err.kind === "ObjectId" ? "ID không hợp lệ" : "Lỗi hệ thống");
  }
};

const getStartDate = (filter, now = new Date()) => ({
  today: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
  week: new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() || 7) + 1),
  month: new Date(now.getFullYear(), now.getMonth(), 1),
})[filter] || null;

const generateUniqueBarcode = async () => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const base = Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join('');
    const checkDigit = (10 - (base.split('').reduce((sum, digit, i) => 
      sum + parseInt(digit) * (i % 2 === 0 ? 3 : 1), 0) % 10)) % 10;
    const barcode = base + checkDigit;
    if (!await Product.findOne({ barcode })) return barcode;
  }
  throw new Error("Không thể tạo barcode duy nhất sau 100 lần thử");
};

export const getAllProducts = wrap(async (req, res) => {
  const startDate = getStartDate(req.query.filter);
  const [result] = await Product.aggregate([
    { $match: startDate ? { createdAt: { $gte: startDate } } : {} },
    {
      $facet: {
        products: [{ $sort: { createdAt: -1 } }],
        activeCount: [{ $match: { status: "active" } }, { $count: "count" }],
        inactiveCount: [{ $match: { status: "inactive" } }, { $count: "count" }],
      },
    },
  ]);

  success(res, {
    products: result.products,
    activeCount: result.activeCount[0]?.count || 0,
    inactiveCount: result.inactiveCount[0]?.count || 0,
  });
});

export const getProductById = wrap(async (req, res) => {
  const product = await Product.findById(req.params.id);
  product ? res.json(product) : error(res, 404, "Không tồn tại");
});

export const createProduct = wrap(async (req, res) => {
  const { name, price, salePrice } = req.body;
  if (!name || price === undefined) return error(res, 400, "Thiếu tên hoặc giá");
  
  const barcode = await generateUniqueBarcode();
  const newProduct = await Product.create({ 
    name, 
    price, 
    salePrice: salePrice || null,
    barcode 
  });
  
  console.log(`Tạo SP: ${name} - Barcode: ${barcode}${salePrice ? ` - Sale: ${salePrice}` : ''}`);
  res.status(201).json(newProduct);
});

export const updateProduct = wrap(async (req, res) => {
  const updateData = {
    ...req.body,
    isDisplayingOnESP32: false,
    createdAt: new Date()
  };
  
  if (req.body.salePrice === undefined || req.body.salePrice === '' || req.body.salePrice === 0) {
    updateData.salePrice = null;
  }
  
  const product = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
  product ? res.json(product) : error(res, 404, "Không tồn tại");
});

export const deleteProduct = wrap(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  product ? res.json(product) : error(res, 404, "Không tồn tại");
});

export const sendProductToESP32 = wrap(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return error(res, 404, "Không tồn tại");

  await Product.updateMany({ isDisplayingOnESP32: true }, { isDisplayingOnESP32: false });
  product.isDisplayingOnESP32 = true;
  await product.save();

  publishProductToESP32({ 
    _id: product._id, 
    name: product.name, 
    price: product.price,
    salePrice: product.salePrice,
    barcode: product.barcode
  });

  success(res, {
    message: `Đã gửi "${product.name}" đến ESP32`,
    product: { 
      id: product._id, 
      name: product.name, 
      price: product.price,
      salePrice: product.salePrice,
      barcode: product.barcode,
      isDisplayingOnESP32: true 
    },
  });
});

export const sendProductToEink = wrap(async (req, res) => {
  const { einkId } = req.body;
  
  if (!einkId) return error(res, 400, "Vui lòng chọn E-ink");
  
  const product = await Product.findById(req.params.id);
  if (!product) return error(res, 404, "Không tồn tại");

  const sent = publishProductToEink(einkId, { 
    _id: product._id, 
    name: product.name, 
    price: product.price,
    salePrice: product.salePrice,
    barcode: product.barcode
  });
  
  if (!sent) return error(res, 500, "MQTT chưa kết nối");

  // XÓA currentEinkId của tất cả sản phẩm đang hiển thị ở E-ink này
  await Product.updateMany(
    { currentEinkId: einkId },
    { $set: { currentEinkId: null } }
  );

  //  SAU ĐÓ MỚI SET currentEinkId cho sản phẩm hiện tại
  product.currentEinkId = einkId;
  await product.save();

  success(res, {
    message: `Đã gửi "${product.name}" đến E-ink ${einkId}`,
    data: {
      einkId,
      product: { 
        id: product._id, 
        name: product.name, 
        price: product.price,
        salePrice: product.salePrice,
        barcode: product.barcode,
        currentEinkId: einkId
      }
    }
  });
});

export const migrateProducts = wrap(async (req, res) => {
  const { modifiedCount: displayCount } = await Product.updateMany(
    { isDisplayingOnESP32: { $exists: false } },
    { $set: { isDisplayingOnESP32: false } }
  );
  
  const productsWithoutBarcode = await Product.find({ 
    $or: [{ barcode: { $exists: false } }, { barcode: null }, { barcode: "" }]
  });
  
  for (const product of productsWithoutBarcode) {
    product.barcode = await generateUniqueBarcode();
    await product.save();
  }
  
  const { modifiedCount: salePriceCount } = await Product.updateMany(
    { salePrice: { $exists: false } },
    { $set: { salePrice: null } }
  );
  
  const { modifiedCount: einkIdCount } = await Product.updateMany(
    { currentEinkId: { $exists: false } },
    { $set: { currentEinkId: null } }
  );
  
  console.log(`Migration: ${displayCount} display, ${productsWithoutBarcode.length} barcodes, ${salePriceCount} salePrice, ${einkIdCount} einkId`);
  
  success(res, { 
    message: "Migration complete", 
    isDisplayingUpdated: displayCount,
    barcodesCreated: productsWithoutBarcode.length,
    salePriceAdded: salePriceCount,
    einkIdAdded: einkIdCount
  });
});
