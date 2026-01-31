import React from "react";

const Footer = ({ completedProductsCount = 0, activeProductsCount = 0 }) => {
  return (
    <>
      {completedProductsCount + activeProductsCount > 0 && (
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            {completedProductsCount > 0 && (
              <>
                🎉 Tuyệt vời! Bạn đã hoàn thành {completedProductsCount} sản phẩm
                {activeProductsCount > 0 && `, còn ${activeProductsCount} sản phẩm cần xử lý.`}
              </>
            )}

            {completedProductsCount === 0 && activeProductsCount > 0 && (
              <>Hãy bắt đầu xử lý {activeProductsCount} sản phẩm nào!</>
            )}
          </p>
        </div>
      )}
    </>
  );
};

export default Footer;