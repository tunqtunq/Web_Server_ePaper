import AddProduct from "@/components/AddProduct";
import DateTimeFilter from "@/components/DateTimeFilter";
import Footer from "@/components/Footer";
import { Header } from "@/components/Header";
import StatsAndFilters from "@/components/StatsAndFilters";
import ProductList from "@/components/ProductList";
import ProductListPagination from "@/components/ProductListPagination";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import api from "@/lib/axios";
import { visibleProductLimit } from "@/lib/data";

const HomePage = () => {
  const [productBuffer, setProductBuffer] = useState([]);
  const [filter, setFilter] = useState("all");
  const [dateQuery, setDateQuery] = useState("today");
  const [page, setPage] = useState(1);

  // Fetch products khi dateQuery thay đổi
  useEffect(() => {
    fetchProducts();
  }, [dateQuery]);

  // Reset về trang 1 khi filter hoặc dateQuery thay đổi
  useEffect(() => {
    setPage(1);
  }, [filter, dateQuery]);

  // Logic fetch products từ API
  const fetchProducts = async () => {
    try {
      const res = await api.get(`/products?filter=${dateQuery}`);
      setProductBuffer(res.data.products || []);
    } catch (error) {
      console.error("Lỗi xảy ra khi truy xuất products:", error);
      toast.error("Lỗi xảy ra khi truy xuất sản phẩm.");
    }
  };

  const handleProductChanged = () => {
    fetchProducts();
  };

  const handleNext = () => {
    if (page < totalPages) {
      setPage((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (page > 1) {
      setPage((prev) => prev - 1);
    }
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  // Logic lọc và sắp xếp sản phẩm
  const filteredProducts = (() => {
    let products = [...productBuffer];

    // Áp dụng sắp xếp dựa trên filter
    switch (filter) {
      case "newest":
        // Sắp xếp theo ngày tạo mới nhất
        products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      
      case "price_high":
        // Sắp xếp theo giá cao đến thấp
        products.sort((a, b) => {
          const priceA = Number(a.price) || 0;
          const priceB = Number(b.price) || 0;
          return priceB - priceA;
        });
        break;
      
      case "price_low":
        // Sắp xếp theo giá thấp đến cao
        products.sort((a, b) => {
          const priceA = Number(a.price) || 0;
          const priceB = Number(b.price) || 0;
          return priceA - priceB;
        });
        break;
      
      case "all":
      default:
        // Hiển thị tất cả, mặc định sắp xếp theo mới nhất
        products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
    }

    return products;
  })();

  // Lấy sản phẩm hiển thị trên trang hiện tại
  const visibleProducts = filteredProducts.slice(
    (page - 1) * visibleProductLimit,
    page * visibleProductLimit
  );

  const totalPages = Math.ceil(filteredProducts.length / visibleProductLimit);

  // Tự động quay lại trang trước nếu trang hiện tại không có dữ liệu
  useEffect(() => {
    if (visibleProducts.length === 0 && page > 1) {
      handlePrev();
    }
  }, [visibleProducts.length, page]);

  return (
    <div className="min-h-screen w-full bg-[#fefcff] relative">
      {/* Dreamy Sky Pink Glow */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 30% 70%, rgba(173, 216, 230, 0.35), transparent 60%),
            radial-gradient(circle at 70% 30%, rgba(255, 182, 193, 0.4), transparent 60%)
          `,
        }}
      />

      {/* Content */}
      <div className="container relative z-10 pt-8 mx-auto">
        <div className="w-full max-w-2xl p-6 mx-auto space-y-6">
          {/* Header */}
          <Header />

          {/* Add Product */}
          <AddProduct handleNewProductAdded={handleProductChanged} />

          {/* Stats and Filters */}
          <StatsAndFilters
            filter={filter}
            setFilter={setFilter}
            totalProductsCount={filteredProducts.length}
          />

          {/* Date Filter - Góc phải, dưới bộ lọc */}
          <div className="flex justify-end">
            <DateTimeFilter
              dateQuery={dateQuery}
              setDateQuery={setDateQuery}
            />
          </div>

          {/* Product List */}
          <ProductList
            filteredProducts={visibleProducts}
            filter={filter}
            handleProductChanged={handleProductChanged}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <ProductListPagination
              handleNext={handleNext}
              handlePrev={handlePrev}
              handlePageChange={handlePageChange}
              page={page}
              totalPages={totalPages}
            />
          )}

          {/* Footer */}
          <Footer
            completedProductsCount={
              productBuffer.filter((p) => p.status === "complete").length
            }
            activeProductsCount={
              productBuffer.filter((p) => p.status === "active").length
            }
          />
        </div>
      </div>
    </div>
  );
};

export default HomePage;