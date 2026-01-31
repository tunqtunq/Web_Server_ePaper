import React, { useState, useRef } from "react";
import { Card } from "./ui/card";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Wifi, Loader2 } from "lucide-react";
import { Input } from "./ui/input";
import api from "@/lib/axios";
import { toast } from "sonner";

const ProductCard = ({ product, index, handleProductChanged }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedEink, setSelectedEink] = useState("1");
  const processingRef = useRef(false);
  
  const [updateName, setUpdateName] = useState(product.name || "");
  const [updatePrice, setUpdatePrice] = useState(String(product.price || ""));
  const [updateSalePrice, setUpdateSalePrice] = useState(product.salePrice ? String(product.salePrice) : "");

  const einkDevices = [
    { id: "1", name: "Màn 1" },
    { id: "2", name: "Màn 2" },
    { id: "3", name: "Màn 3" },
  ];

  const handleAction = async (apiCall, successMsg) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setLoading(true);

    try {
      await apiCall();
      await handleProductChanged();
      toast.success(successMsg);
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.error || "Có lỗi xảy ra.";
      toast.error(errorMsg);
    } finally {
      processingRef.current = false;
      setLoading(false);
    }
  };

  const deleteProduct = () => handleAction(
    () => api.delete(`/products/${product._id}`),
    "Sản phẩm đã được xoá."
  );

  const updateProduct = async () => {
    if (!updateName.trim() || updatePrice === "") {
      return toast.error("Tên và giá không được để trống.");
    }
    const numericPrice = Number(updatePrice);
    if (isNaN(numericPrice) || numericPrice < 0) {
      return toast.error("Giá sản phẩm phải là số hợp lệ.");
    }
    if (updateSalePrice && Number(updateSalePrice) >= numericPrice) {
      return toast.error("Giá sale phải nhỏ hơn giá gốc!");
    }

    setIsEditing(false);
    await handleAction(
      () => api.put(`/products/${product._id}`, { 
        name: updateName, 
        price: numericPrice,
        salePrice: updateSalePrice ? Number(updateSalePrice) : null
      }),
      "Cập nhật thành công!"
    );
  };

  const sendToEink = () => {
    if (!selectedEink) return toast.error("Vui lòng chọn E-ink!");
    
    handleAction(
      () => api.post(`/products/send-to-eink/${product._id}`, { einkId: selectedEink }),
      `Đã gửi "${product.name}" đến E-ink Màn ${selectedEink}!`
    );
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setUpdateName(product.name);
    setUpdatePrice(String(product.price));
    setUpdateSalePrice(product.salePrice ? String(product.salePrice) : "");
  };

  const hasValidSale = product.salePrice && product.salePrice < product.price;
  const displayPrice = hasValidSale ? product.salePrice : product.price;
  const isCurrentEinkActive = product.currentEinkId === selectedEink;

  return (
    <Card
      className="p-4 bg-gradient-card border-0 shadow-custom-md hover:shadow-custom-lg transition-all duration-200 animate-fade-in"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-center gap-4">
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="flex flex-col gap-2">
              <Input
                placeholder="Tên sản phẩm"
                value={updateName}
                onChange={(e) => setUpdateName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && updateProduct()}
                disabled={loading}
              />
              <Input
                placeholder="Giá gốc"
                type="number"
                value={updatePrice}
                onChange={(e) => setUpdatePrice(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && updateProduct()}
                disabled={loading}
              />
              <Input
                placeholder="Giá sale (tùy chọn)"
                type="number"
                value={updateSalePrice}
                onChange={(e) => setUpdateSalePrice(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && updateProduct()}
                disabled={loading}
              />
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  className="flex-1 bg-green-600 hover:bg-green-700" 
                  onClick={updateProduct} 
                  disabled={loading}
                >
                  {loading ? <Loader2 className="size-4 animate-spin" /> : "Lưu"}
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="flex-1" 
                  onClick={cancelEdit} 
                  disabled={loading}
                >
                  Hủy
                </Button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-lg font-semibold">{product.name}</p>
              <div className="flex items-center gap-2">
                <p className={cn("text-base", hasValidSale && "text-orange-600 font-semibold")}>
                  {displayPrice != null ? Number(displayPrice).toLocaleString() : 0}₫
                </p>
                {hasValidSale && (
                  <span className="text-sm text-muted-foreground line-through">
                    {Number(product.price).toLocaleString()}₫
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground mt-1 block">
                {new Date(product.createdAt).toLocaleString('vi-VN')}
              </span>
            </>
          )}
        </div>

        {!isEditing && (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-info hover:bg-info/10"
              onClick={() => setIsEditing(true)}
              disabled={loading}
            >
              Sửa
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              onClick={deleteProduct}
              disabled={loading}
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : "Xóa"}
            </Button>
          </div>
        )}
      </div>

      {!isEditing && (
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
          <select
            value={selectedEink}
            onChange={(e) => setSelectedEink(e.target.value)}
            className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 bg-white disabled:bg-gray-100"
            disabled={loading}
          >
            {einkDevices.map((device) => (
              <option key={device.id} value={device.id}>
                E-ink {device.name}
              </option>
            ))}
          </select>

          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "transition-all duration-300",
              loading ? "cursor-not-allowed" :
              isCurrentEinkActive 
                ? "text-white bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/50 scale-110" 
                : "text-muted-foreground hover:text-green-600 hover:bg-green-50"
            )}
            onClick={sendToEink}
            disabled={loading}
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Wifi className="size-4" />}
          </Button>
        </div>
      )}
    </Card>
  );
};

export default ProductCard;