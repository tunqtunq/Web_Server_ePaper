import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    salePrice: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: function(value) {
          // Nếu có salePrice thì phải nhỏ hơn price gốc
          if (value !== null && value !== undefined) {
            return value < this.price;
          }
          return true;
        },
        message: "Giá sale phải nhỏ hơn giá gốc"
      }
    },
    barcode: { 
      type: String,
      required: true,
      unique: true,
      length: 12,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    completedAt: {
      type: Date,
      default: null,
    },
    isDisplayingOnESP32: {
      type: Boolean,
      default: false,
    },
    //  THÊM FIELD MỚI
    currentEinkId: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual field để check xem có đang sale không
productSchema.virtual('onSale').get(function() {
  return this.salePrice !== null && this.salePrice !== undefined && this.salePrice > 0;
});

// Đảm bảo virtual fields được include khi convert sang JSON
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

const Product = mongoose.model("Product", productSchema);
export default Product;