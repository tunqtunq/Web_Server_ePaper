import React from "react";
import { Badge } from "./ui/badge";
import { Filter } from "lucide-react";
import { Button } from "./ui/button";

const StatsAndFilters = ({
  totalProductsCount = 0,
  filter = "all",
  setFilter,
}) => {
  const filterOptions = [
    { value: "all", label: "Tất cả" },
    { value: "newest", label: "Mới nhất" },
    { value: "price_high", label: "Giá cao → thấp" },
    { value: "price_low", label: "Giá thấp → cao" },
  ];

  return (
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      
      {/* thống kê tổng sản phẩm */}
      <div className="flex gap-3">
        <Badge
          variant="secondary"
          className="bg-white/50 text-accent-foreground border-info/20"
        >
          {totalProductsCount} sản phẩm
        </Badge>
      </div>

      {/* nút lọc */}
      <div className="flex flex-wrap gap-2">
        {filterOptions.map((option) => (
          <Button
            key={option.value}
            variant={filter === option.value ? "gradient" : "ghost"}
            size="sm"
            className="capitalize"
            onClick={() => setFilter(option.value)}
          >
            <Filter className="size-4" />
            {option.label}
          </Button>
        ))}
      </div>

    </div>
  );
};

export default StatsAndFilters;