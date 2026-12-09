const express = require("express");
const router = express.Router();

const pageController = require("../controllers/admin/pageController");
const productController = require("../controllers/admin/productController");
const authController = require("../controllers/admin/authController");
const orderController = require("../controllers/admin/orderController");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const upload = (folder) => multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            const uploadPath = path.join("public", "upload", folder);

            fs.mkdirSync(uploadPath, { recursive: true });
            cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
            cb(null, Date.now() + "-" + file.originalname);
        }
    })
});
router.get("/", (req, res) => {
    res.render("admin/login");
});


router.post("/admin-login-api", authController.login);

router.get("/page-list-api", pageController.pagelist);

router.get("/get-page-row-api/:id", pageController.editPageApi);
router.post("/update-page-data-api", upload("page").single("page_img"), pageController.updatePageApi);
router.delete("/page-delete-api/:pageId", pageController.deletePageApi);
router.post("/save-page-data-api", upload("page").single("page_img"), pageController.insertPageDataApi);

//PRODUCT
router.get("/get-category-list", productController.getCategoryList);
router.get("/product-list-api", productController.productlist);
router.post("/insert-product-data-api", upload("product").single("product_img"), productController.insertProductDataApi);
router.get("/get-product-row-api/:id", productController.editProductApi);
router.post("/update-product-data-api", upload("product").single("product_img"), productController.updateProductApi);
router.delete("/delete-product-size-api/:sizeId", productController.deleteProductsizeApi);
router.delete("/product-delete-api/:productId", productController.deleteProductApi);
// LABTEST

  router.post(
    "/insert-labtest-data-api",
    upload("labtest").fields([
        { name: "labtest_img", maxCount: 1 },
        { name: "pdf_report", maxCount: 1 }
    ]),
    productController.insertLabtestDataApi
);
  router.post(
    "/update-labtest-data-api",
    upload("labtest").fields([
        { name: "labtest_img", maxCount: 1 },
        { name: "pdf_report", maxCount: 1 }
    ]),
    productController.updateLabtestDataApi
);
router.get("/labtest-list-api", productController.getLabtestingList);
router.delete("/labtest-delete-api/:pageId", productController.deleteLabtestApi);
router.get("/get-labtest-row-api/:id", productController.editLabtestApi);
//router.post("/insert-labtest-data-api", upload("product").single("labtest_img"), productController.insertLabtestDataApi);

//ORDER
router.get("/order-list-api", orderController.orderlist);
router.get("/paid-order-list-api", orderController.paidorderlist);
router.get("/get-order-row/:orderId", orderController.getOrderRow);
router.get("/enquiry-list-api", orderController.enquirylist);
router.delete("/enquiry-delete-api/:id", orderController.deleteEnquiryApi);
router.post("/order-status-update-api", orderController.updateOrderStatusApi);
router.get("/pending-order-list-api", orderController.pendingOrderList);
router.delete("/order-delete-api/:orderId", orderController.deleteOrderApi);
// FAQ
router.get("/faq-list-api", pageController.faqlist);
router.post("/save-faq-data-api", pageController.insertFaqDataApi);
router.get("/get-faq-row-api/:id", pageController.editFaqApi);
router.post("/update-faq-data-api",pageController.updateFaqApi);
router.delete("/faq-delete-api/:id", pageController.deleteFaqApi);

// COUPON
router.get("/coupon-list-api", pageController.couponlist);
router.post("/save-coupon-data-api", pageController.addCouponData);
router.get("/get-coupon-row-api/:id", pageController.editCouponApi);
router.post("/update-coupon-data-api",pageController.updateCouponApi);
router.delete("/coupon-delete-api/:id", pageController.deleteCouponApi);

// WORK
/* router.get("/work-list-api", pageController.worklist);
router.post("/save-work-data-api", upload("work").single("work_img"), pageController.insertWorkDataApi);
router.get("/get-work-row-api/:id", pageController.editWorkApi);
router.post("/update-work-data-api", upload("work").single("work_img"), pageController.updateWorkDataApi);
router.delete("/work-delete-api/:id", pageController.deleteWorkApi); */

// BLOG
router.get("/blog-list-api", pageController.bloglist);
router.post("/save-blog-data-api", upload("blog").single("blog_img"), pageController.insertBlogDataApi);
router.get("/get-blog-row-api/:id", pageController.editBlogApi);
router.post("/update-blog-data-api", upload("blog").single("blog_img"), pageController.updateBlogDataApi);

router.get("/get-site-setting-api", pageController.getSiteSettings);
router.post("/save-site-setting-api", pageController.updateSiteSettings);
module.exports = router;
