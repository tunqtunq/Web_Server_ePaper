// Filter sản phẩm
export const FilterType = {
  all: "Tất cả",
  newest: "Mới nhất",
  priceHigh: "Giá cao → thấp",
  priceLow: "Giá thấp → cao",
};

// Options lọc theo thời gian thêm sản phẩm (có thể dùng cho filter ngày)
export const options = [
  {
    value: "today",
    label: "Hôm nay",
  },
  {
    value: "week",
    label: "Tuần này",
  },
  {
    value: "month",
    label: "Tháng này",
  },
  {
    value: "all",
    label: "Tất cả",
  },
];

// Giới hạn số sản phẩm hiển thị trên trang / component
export const visibleProductLimit = 4;
