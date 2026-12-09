const express = require("express");
const router = express.Router();


const pageController = require("../controllers/pageController");
const homeController = require("../controllers/homeController");
const paymentController = require("../controllers/paymentController");

const multer = require("multer");
const fs = require("fs");
const path = require("path");

// IMAE UPLOAD FOLDER SETTING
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


// PAGES ROUTE
router.get("/page-list-api", pageController.pagelist);
router.get("/pages/:slug", pageController.getPages);
router.get("/get-headermenu-list/:id", pageController.getHeadermenuList);
router.get("/get-our-work", pageController.worklist);
router.get("/blog-list", pageController.bloglist);
router.get("/blog-details/:slug", pageController.blogDetails);
router.post("/send-contact-form", pageController.submitContactForm);
router.get("/get-faq-list", pageController.faqlist);
router.get("/lab-testing-data", pageController.getLabTestingdata);
router.get("/get-footer-menu-api", pageController.getFooterMenuList);

// HOME ROUTE
router.get("/get-settings", homeController.getSettingRow);
router.get("/get-settings-data", homeController.getSettingDataRow);
router.get("/get-booking-data/:order_id", homeController.getOrderRow);
router.get("/get-payment-info", homeController.getPaymentInfo);
// PRODUCT
router.get("/category-list", homeController.categoryList);
router.get("/home-product-list", homeController.homeProductlist);
router.get("/compound-details/:slug", homeController.productDetails);
router.get("/product-list", homeController.productlist);
router.get("/product-size/:slug", homeController.productSizeList);
router.post("/add-to-cart", homeController.addToCart);
router.get("/cart-list", homeController.getcartlist);
router.get("/quantity-offers", homeController.quantityOffers);
router.post("/remove-cart", homeController.removeCart);
router.get("/cart/count", homeController.getCartCount);
router.get("/recommended-products", homeController.getRecommendedProducts);
router.post("/checkout-to-submit", homeController.cartToCheckoutSubmit);
router.post("/send-checkout-form", homeController.saveCheckoutData);
router.get("/get-order-details/:order_id", homeController.getOrderRow);
router.get("/cart-total-amount", homeController.getCartTotal);
router.post("/bank-transfer", homeController.bankTransferSubmit);

router.post("/apply-coupon", homeController.applyCoupon);


router.get("/get-single-order/:order_id", homeController.getSingleOrderRow);
// PAYMENT ROUTE
router.post("/create-paypal-order", paymentController.createPaypalOrder);
router.post("/capture-paypal-order", paymentController.capturePaypalOrder);

router.post("/create-razorpay-order", paymentController.createRazorpayOrder);
router.post("/verify-payment-success", paymentController.verifyRazorpayPayment);

router.get("/test-order-email/:order_id",paymentController.testOrderEmail);
 router.get("/send-order-email/:order_id", paymentController.sendTestOrderEmail);

 router.get(
    "/preview-enquiry-email/:id",
    pageController.previewEnquiryEmail
);

module.exports = router;
