import React from "react";
import { Card } from "./ui/card";
import { Circle } from "lucide-react";

const ProductEmptyState = ({ title = "Chưa có sản phẩm nào.", message = "Hãy thêm sản phẩm!" }) => {
  return (
    <Card className="p-8 text-center border-0 bg-gradient-card shadow-custom-md">
      <div className="space-y-3">
        <Circle className="mx-auto size-12 text-muted-foreground" />
        <div>
          <h3 className="font-medium text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
    </Card>
  );
};

export default ProductEmptyState;
