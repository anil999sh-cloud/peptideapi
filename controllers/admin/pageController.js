
const commonModel = require("../../models/commonModel");
const db = require("../../config/db");



exports.pagelist = async (req, res) => {
    const start = performance.now();

    try {
        const where = { isdelete: "0" };

        const columns = [
            "id",
            "name",
            "url_part",
            "content",
            "image",
            "status"
        ];

        const dbStart = performance.now();

        const pages = await commonModel.getAllDataOrderby(
            "page",
            where,
            "id",
            "DESC",
            columns
        );

        const dbEnd = performance.now();

        console.log(
            "DB Time:",
            (dbEnd - dbStart).toFixed(2), "ms"
        );

        const response = {
            success: true,
            message: "Pages fetched successfully",
            data: pages
        };

        console.log(
            "Response Preparation:",
            (performance.now() - dbEnd).toFixed(2), "ms"
        );

        res.status(200).json(response);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    } finally {
        console.log(
            "Controller Total:",
            (performance.now() - start).toFixed(2), "ms"
        );
    }
};

exports.addPage = async (req, res) => {
    const where = {
    status: 1,
   // page_type: "blog"
    };
    const pages = await commonModel.getAllData('page', where);
            res.render("admin/page/add", {
            title: "Add Page",
            pages: pages,
            success: req.flash("success"),
            error: req.flash("error")
        });
};
exports.insertPageDataApi = async (req, res) => {


/*   return res.status(200).json({
                formdata: req.body,
                image: req.file,
                }); */
    try {
        let imageName = null;
let imagePath = null;
if (req.file) {
        imageName = req.file.filename;
        imagePath = `public/upload/${req.file.filename}`;
     //   console.log("Image Name:", imageName);
      //  console.log("Image Path:", imagePath);
}

    let pageData = {};
    pageData.name = req.body.page_name;
    pageData.url_part = req.body.page_url;
    pageData.content = req.body.content;
    pageData.status = req.body.status;
    pageData.seo_title = req.body.seo_title;
    pageData.seo_meta = req.body.seo_meta;
    pageData.seo_keyword = req.body.seo_keyword;
    pageData.image = imageName;

    // Check duplicate URL
    const pageRow = await commonModel.getSingleData("page", {
        url_part: req.body.page_url
    });

    if (pageRow) {
        return res.status(400).json({
            success: false,
            message: "Page already exists."
        });
    }
    // Insert new page
    const id = await commonModel.insertData("page", pageData);

    if (id) {
        return res.status(200).json({
            success: true,
            message: "Page added successfully."
        });
    }
    return res.status(400).json({
        success: false,
        message: "Page Insert Failed."
    });

} catch (error) {
    console.error("Page Insert Error:", error);
    return res.status(500).json({
        success: false,
        message: "Internal Server Error.",
        error: error.message
    });
}

};



exports.editPage = async (req, res) => {
    try {
        const id = req.params.id;
        const page = await commonModel.getSingleData('page', { id: id });
        if (!page) {
            req.flash('error', 'Page not found');
            return res.redirect('/admin/page/list');
        }
        res.render('admin/page/edit', {
            title: 'Edit Page',
            page: page,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (err) {
        console.error('Edit Page Error:', err);
        req.flash('error', 'Unable to load page');
        return res.redirect('/admin/page/list');
    }
};



exports.editPageApi = async (req, res) => {

    const id = req.params.id;
    const where = {
    id: id
    };
   const pageRow = await commonModel.getSingleData('page',where);
   console.log(pageRow);
             return res.status(200).json({
            success: true,
            message: "Page Row fetched successfully",
            data: pageRow
        });
};

exports.updatePageApi = async (req, res) => {



/*   return res.status(200).json({
                formdata: req.body,
              //  image: req.file,
                }); */
    try {
        let imageName = null;
let imagePath = null;
if (req.file) {
        imageName = req.file.filename;
        imagePath = `public/upload/${req.file.filename}`;
     //   console.log("Image Name:", imageName);
      //  console.log("Image Path:", imagePath);
}

        const id = req.body.id;
        let pageData = {};
        pageData.name = req.body.page_name;
        pageData.url_part = req.body.page_url;
        pageData.content = req.body.content;
        if(pageData.url_part == "home") {
        pageData.four_step_testing_process = req.body.four_step_testing_process;
         pageData.bottom_content = req.body.bottom_content;
}
        pageData.status = req.body.status;
        pageData.seo_title = req.body.seo_title;
        pageData.seo_meta = req.body.seo_meta;
        pageData.seo_keyword = req.body.seo_keyword;
        pageData.image = imageName;




        const result = await commonModel.updateData("page", pageData, { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Page Updated successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Page Updated Failed",
                });
            }


    } catch (err) {
         return res.status(200).json({
                success: false,
                error: err.message,
                });

    }
};

exports.deletePageApi = async (req, res) => {
    const id = req.params.pageId;



   /*  return res.status(200).json({
        success: true,
        pageid: id
    }); */

     const result = await commonModel.Del("page", { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Page Deleted successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Page Deleted Failed",
                });
            }
};

exports.getSiteSettings = async (req, res) => {
    try {
        const where = {
            id: "1"
        };

        const pages = await commonModel.getSingleData("settings", where);

         console.log(pages);
    return res.status(200).json({
            success: true,
            data: pages
        });

    } catch (err) {
          console.error("Page List Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};


exports.updateSiteSettings = async (req, res) => {
  /*    return res.status(200).json({
                formdata: req.body,

                });  */

    const id = 1;
        let pageData = {};
        pageData.email = req.body.email;
        pageData.order_receive_email = req.body.order_receive_email;
        pageData.order_phn_no = req.body.order_phn_no;
        pageData.phone_no = req.body.phone_no;
        pageData.our_address = req.body.our_address;
        pageData.working_hours = req.body.working_hours;
        pageData.offer_title = req.body.offer_title;
        pageData.offer_amount = req.body.offer_amount;
        pageData.shipping_crg = req.body.shipping_crg;

        pageData.pay_id = req.body.pay_id;
        pageData.bsb = req.body.bsb;
        pageData.account_number = req.body.account_number;
        pageData.account_name = req.body.account_name;


        const result = await commonModel.updateData("settings", pageData, { id: id });
       if (result) {

                return res.status(200).json({
                success: true,
                message: "Site Setting Updated successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Page Updated Failed",
                });
            }



};
// FAQ FUNCTION
exports.faqlist = async (req, res) => {
    try {
        const where = { isdelete: "0" };
        const pages = await commonModel.getAllDataOrderby("faq", where, "id","DESC");
        //const pages = await commonModel.getAllData("faq", where);
        // console.log(pages);
    return res.status(200).json({
            success: true,
            message: "FAQ fetched successfully",
            data: pages
        });

    } catch (err) {
          console.error("FAQ List Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};

exports.insertFaqDataApi = async (req, res) => {

/*  return res.status(200).json({
                formdata: req.body,

                });    */


        let faqData = {};
        faqData.question = req.body.question;
        faqData.answer = req.body.answer;
        faqData.status = req.body.status;
        const id = await commonModel.insertData("faq", faqData);
        if (id) {
            return res.status(200).json({
                success: true,
                message: "Faq added successfully.",
            });
        }
        return res.status(400).json({
            success: false,
            message: "Faq Insert Failed.",
        });

};
exports.editFaqApi = async (req, res) => {

    const id = req.params.id;
    const where = {
    id: id
    };
   const pageRow = await commonModel.getSingleData('faq',where);
   console.log(pageRow);
             return res.status(200).json({
            success: true,
            message: "Faq Row fetched successfully",
            data: pageRow
        });
};

exports.updateFaqApi = async (req, res) => {

/*     console.log(req.body);
console.log(req.file);
 return res.status(200).json({
                formdata: req.body,
                image: req.file,
                }); */
    try {
        const id = req.body.id;
        let faqData = {};
        faqData.question = req.body.question;
        faqData.answer = req.body.answer;
        faqData.status = req.body.status;

        const result = await commonModel.updateData("faq", faqData, { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Faq Updated successfully",
                });
            } else {
            return res.status(200).json({
                success: false,
                message: "Faq Updated Failed",
                });
            }
    } catch (err) {
         return res.status(200).json({
                success: false,
                error: err.message,
                });
    }
};


exports.deleteFaqApi = async (req, res) => {
    const id = req.params.id;
   /*  return res.status(200).json({
        success: true,
        pageid: id
    }); */

     const result = await commonModel.Del("faq", { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "FAQ Deleted successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "FAQ Deleted Failed",
                });
            }
};

// BLOG FUNCTION
exports.bloglist = async (req, res) => {
    try {
        const where = { isdelete: "0" };
        const pages = await commonModel.getAllDataOrderby("blogs", where, "id","DESC");
        //const pages = await commonModel.getAllData("faq", where);
        // console.log(pages);
    return res.status(200).json({
            success: true,
            message: "Blog fetched successfully",
            data: pages
        });

    } catch (err) {
          console.error("Blog List Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};

exports.insertBlogDataApi = async (req, res) => {

/*     return res.status(200).json({
                formdata: req.body,
                image: req.file,
                });   */
let imageName = null;
let imagePath = null;
if (req.file) {
        imageName = req.file.filename;
        imagePath = `public/upload/blog/${req.file.filename}`;
}
        let pageData = {};
        pageData.title = req.body.title;
        pageData.blog_url = req.body.blog_url;
        pageData.short_content = req.body.short_content;
        pageData.content = req.body.content;
        pageData.status = req.body.status;
        pageData.meta_title = req.body.seo_title;
        pageData.meta_description = req.body.seo_meta;
        pageData.meta_keywords = req.body.seo_keyword;
        pageData.blog_img = imageName;


        const id = await commonModel.insertData("blogs", pageData);
        if (id) {
            return res.status(200).json({
                success: true,
                message: "Blog added successfully.",
            });
        }
        return res.status(400).json({
            success: false,
            message: "Blog Insert Failed.",
        });

};


exports.editBlogApi = async (req, res) => {

    const id = req.params.id;
    const where = {
    id: id
    };
   const pageRow = await commonModel.getSingleData('blogs',where);
   //console.log(pageRow);
             return res.status(200).json({
            success: true,
            message: "Blog Row fetched successfully",
            data: pageRow
        });
};


exports.updateBlogDataApi = async (req, res) => {

/*     console.log(req.body);
console.log(req.file);
 return res.status(200).json({
                formdata: req.body,
                image: req.file,
                }); */
    try {
let imageName = null;
let imagePath = null;
if (req.file) {
        imageName = req.file.filename;
        imagePath = `public/upload/${req.file.filename}`;
     //   console.log("Image Name:", imageName);
      //  console.log("Image Path:", imagePath);
}
        const id = req.body.id;
        let pageData = {};
         pageData.title = req.body.title;
        pageData.blog_url = req.body.blog_url;
        pageData.short_content = req.body.short_content;
        pageData.content = req.body.content;
        pageData.status = req.body.status;
        pageData.meta_title = req.body.seo_title;
        pageData.meta_description = req.body.seo_meta;
        pageData.meta_keywords = req.body.seo_keyword;
        pageData.blog_img = imageName;

        const result = await commonModel.updateData("blogs", pageData, { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Blog Updated successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Page Updated Failed",
                });
            }


    } catch (err) {
         return res.status(200).json({
                success: false,
                error: err.message,
                });

    }
};


// COUPON FUNCTION
exports.couponlist = async (req, res) => {
    try {
        const where = { isdelete: "0" };
        const pages = await commonModel.getAllDataOrderby("coupon", where, "id","DESC");

    return res.status(200).json({
            success: true,
            message: "Coupon fetched successfully",
            data: pages
        });

    } catch (err) {
          console.error("Coupon List Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};


exports.addCouponData = async (req, res) => {
        let pageData = {};
        pageData.coupon_type = req.body.coupon_type;
        pageData.coupon_code = req.body.coupon_code;
        pageData.offer = req.body.offer;
        pageData.usage_limit = req.body.usage_limit;
        pageData.status = req.body.status;
          // Check duplicate coupon code
        const existingCoupon = await commonModel.getSingleData(
            "coupon",
            { coupon_code: pageData.coupon_code }
        );

        if (existingCoupon) {
            return res.status(200).json({
                success: false,
                message: "Coupon code already exists."
            });
        }

        const id = await commonModel.insertData("coupon", pageData);
        if (id) {
            return res.status(200).json({
                success: true,
                message: "Coupon added successfully.",
            });
        }
        return res.status(400).json({
            success: false,
            message: "Coupon Insert Failed.",
        });
};

exports.editCouponApi = async (req, res) => {

    const id = req.params.id;
    const where = {
    id: id
    };
   const pageRow = await commonModel.getSingleData('coupon',where);
   //console.log(pageRow);
             return res.status(200).json({
            success: true,
            message: "coupon Row fetched successfully",
            data: pageRow
        });
};

exports.updateCouponApi = async (req, res) => {

/*     console.log(req.body);
console.log(req.file);
 return res.status(200).json({
                formdata: req.body,
                image: req.file,
                }); */
    try {

        const id = req.body.id;
        let pageData = {};
          pageData.coupon_type = req.body.coupon_type;
        pageData.coupon_code = req.body.coupon_code;
        pageData.offer = req.body.offer;
        pageData.usage_limit = req.body.usage_limit;
        pageData.status = req.body.status;

        const result = await commonModel.updateData("coupon", pageData, { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Coupon Updated successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Coupon Updated Failed",
                });
            }


    } catch (err) {
         return res.status(200).json({
                success: false,
                error: err.message,
                });

    }
};



exports.deleteCouponApi = async (req, res) => {
    const id = req.params.id;
     const result = await commonModel.Del("coupon", { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Coupon Deleted successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Coupon Deleted Failed",
                });
            }
};