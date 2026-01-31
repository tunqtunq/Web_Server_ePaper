import React, { useState, useRef } from "react";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Plus, Loader2, Tag } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/axios";

const AddProduct = ({ handleNewProductAdded }) => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [loading, setLoading] = useState(false);
  const processingRef = useRef(false);

  const addProduct = async () => {
    if (!name.trim() || !price) return toast.error("Nhập đầy đủ tên và giá.");
    
    // Validate giá sale
    if (salePrice && Number(salePrice) >= Number(price)) {
      return toast.error("Giá sale phải nhỏ hơn giá gốc!");
    }
    
    if (processingRef.current) return;

    processingRef.current = true;
    setLoading(true);

    try {
      const productData = { 
        name, 
        price: Number(price),
        salePrice: salePrice ? Number(salePrice) : null
      };
      
      await api.post("/products", productData);
      await handleNewProductAdded();
      
      const message = salePrice 
        ? `Đã thêm "${name}" (Giá sale: ${Number(salePrice).toLocaleString()}đ)`
        : `Đã thêm "${name}"`;
      toast.success(message);
      
      setName("");
      setPrice("");
      setSalePrice("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi khi thêm sản phẩm.");
    } finally {
      processingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <Card className="p-6 border-0 bg-gradient-card shadow-custom-lg">
      <div className="flex flex-col gap-3">
        {/* Row 1: Tên sản phẩm */}
        <Input
          placeholder="Tên sản phẩm"
          className="h-12 bg-slate-50 border-border/50"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && addProduct()}
          disabled={loading}
        />

        {/* Row 2: Giá gốc, Giá sale, Button */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1 flex gap-3">
            <Input
              type="number"
              placeholder="Giá gốc"
              className="h-12 bg-slate-50 border-border/50 flex-1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addProduct()}
              disabled={loading}
              min="0"
            />

            <div className="relative flex-1">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-orange-500" />
              <Input
                type="number"
                placeholder="Giá sale"
                className="h-12 bg-slate-50 border-border/50 pl-10"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addProduct()}
                disabled={loading}
                min="0"
              />
            </div>
          </div>

          <Button
            variant="gradient"
            size="xl"
            className="px-6 sm:w-auto w-full"
            onClick={addProduct}
            disabled={!name.trim() || !price || loading}
          >
            {loading ? <Loader2 className="size-5 animate-spin" /> : <Plus className="size-5" />}
            {loading ? "Đang thêm..." : "Thêm"}
          </Button>
        </div>
        
        {/* Hiển thị preview nếu có giá sale */}
        {price && salePrice && Number(salePrice) < Number(price) && (
          <div className="text-sm text-muted-foreground bg-orange-50 border border-orange-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <Tag className="size-4 text-orange-500" />
              <span>
                Giảm giá: <span className="line-through">{Number(price).toLocaleString()}đ</span>
                {' → '}
                <span className="font-semibold text-orange-600">{Number(salePrice).toLocaleString()}đ</span>
                <span className="ml-2 text-xs bg-orange-100 px-2 py-0.5 rounded">
                  -{Math.round((1 - Number(salePrice) / Number(price)) * 100)}%
                </span>
              </span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default AddProduct;