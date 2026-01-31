import React from "react";
import ProductEmptyState from "./ProductEmptyState";
import ProductCard from "./ProductCard";

const ProductList = ({ filteredProducts, filter, handleProductChanged }) => {
  if (!filteredProducts || filteredProducts.length === 0) {
    return <ProductEmptyState />;
  }

  return (
    <div className="space-y-3">
      {filteredProducts.map((product, index) => (
        <ProductCard
          key={product._id ?? index}
          product={product}
          index={index}
          handleProductChanged={handleProductChanged}
          onRefresh={handleProductChanged}  // ✨ THÊM DUY NHẤT DÒNG NÀY
        />
      ))}
    </div>
  );
};

export default ProductList;