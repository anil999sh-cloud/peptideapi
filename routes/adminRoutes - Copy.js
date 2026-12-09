const express = require("express");
const router = express.Router();

 const pageController = require("../controllers/admin/pageController");
  const authController = require("../controllers/admin/authController");
const multer = require("multer");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "public/upload/");
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

const upload = multer({ storage });


router.get("/", (req, res) => {
    res.render("admin/login");
});

 
router.post("/admin-login-api", authController.login);

router.get("/page-list-api", pageController.pagelist);
 
router.get("/get-page-row-api/:id", pageController.editPageApi);
router.post("/update-page-data-api", upload.single("page_img"), pageController.updatePageApi);
router.delete("/page-delete-api/:pageId", pageController.deletePageApi);
router.post("/save-page-data-api", upload.single("page_img"), pageController.insertPageDataApi);
// FAQ
router.get("/faq-list-api", pageController.faqlist);
router.post("/save-faq-data-api", pageController.insertFaqDataApi);
router.get("/get-faq-row-api/:id", pageController.editFaqApi);
router.post("/update-faq-data-api",pageController.updateFaqApi);
router.delete("/faq-delete-api/:id", pageController.deleteFaqApi);

// BLOG
router.get("/blog-list-api", pageController.bloglist);
router.post("/save-blog-data-api",  upload("blog").single("page_img"), pageController.insertBlogDataApi);

router.get("/get-site-setting-api", pageController.getSiteSettings);
router.post("/save-site-setting-api", pageController.updateSiteSettings);
module.exports = router;
