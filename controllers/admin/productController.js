
const commonModel = require("../../models/commonModel");
const db = require("../../config/db");



exports.productlist = async (req, res) => {
    const start = performance.now();
    try {
        const where = { isdelete: "0" };
        const columns = [
            "id",
            "product_id",
            "product_cat",
            "product_type",
            "product_name",
            "product_img",
            "status"
        ];
        const dbStart = performance.now();
        const pages = await commonModel.getAllDataColumnby(
            "product",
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
            message: "Product fetched successfully",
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

exports.addProduct = async (req, res) => {
    const where = {
    status: 1,
   // page_type: "blog"
    };
    const pages = await commonModel.getAllData('page', where);
            res.render("admin/product/add", {
            title: "Add Product",
            pages: pages,
            success: req.flash("success"),
            error: req.flash("error")
        });
};
exports.insertProductDataApi = async (req, res) => {

/*  return res.status(200).json({
                formdata: req.body,
                image: req.file,
                }); */
try {
let imageName = null;
let imagePath = null;
    if (req.file) {
    imageName = req.file.filename;
    imagePath = `public/upload/product/${req.file.filename}`;
    }

    let productData = {};
    productData.product_id = 'PRO' + Date.now();
    productData.product_cat = req.body.product_cat;
    productData.product_type = req.body.product_type;
    productData.product_name = req.body.product_name;

    productData.product_url = req.body.product_url;
     productData.product_title = req.body.product_title;
    productData.product_description = req.body.content;
      productData.purity = req.body.purity;
    productData.status = req.body.status;
    productData.product_img = imageName;

    // Check duplicate URL
    const pageRow = await commonModel.getSingleData("product", {
        product_url: req.body.product_url
    });

    if (pageRow) {
        return res.status(400).json({
            success: false,
            message: "Product already exists."
        });
    }
    // Insert new product
    const id = await commonModel.insertData("product", productData);

    if (id) {
          // Get Product ID
        const productId = productData.product_id;
        // Convert values into arrays
        const toArray = (value) => {
            if (value === undefined || value === null) return [];
            return Array.isArray(value) ? value : [value];
        };

        const sizes = toArray(req.body.pro_size);
        const amounts = toArray(req.body.pro_amount);
        const quantities = toArray(req.body.pro_quantity);
        const details = toArray(req.body.size_details);

        // Insert Product Size Rows
        for (let i = 0; i < sizes.length; i++) {

            const [pro_size, size_label] = String(sizes[i] || '').split(",");
          //  const pro_size = (sizes[i] || '').trim();
            const pro_amount = (amounts[i] || '').trim();
            const pro_quantity = (quantities[i] || '').trim();
            const size_details = (details[i] || '').trim();

            // Skip completely empty rows
            if (
                !pro_size &&
                !pro_amount &&
                !pro_quantity &&
                !size_details
            ) {
                continue;
            }

            // Required field validation
            if (!pro_size || !pro_amount || !pro_quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Product size row ${i + 1} is incomplete.`
                });
            }

            const sizeData = {
                product_id: productId,
                pro_size: pro_size.trim(),
                size_label: size_label.trim(),
                pro_amount: pro_amount,
                pro_quantity: pro_quantity,
                size_details: size_details
            };

            await commonModel.insertData("product_size", sizeData);
        }

        return res.status(200).json({
            success: true,
            message: "Product added successfully."
        });
    }
    return res.status(400).json({
        success: false,
        message: "Product Insert Failed."
    });

} catch (error) {
    console.error("Product Insert Error:", error);
    return res.status(500).json({
        success: false,
        message: "Internal Server Error.",
        error: error.message
    });
}

};



exports.editProductApi = async (req, res) => {
    try {
        const id = req.params.id;
        const product = await commonModel.getSingleData('product', { id: id });
        if (!product) {
            req.flash('error', 'Product not found');
            return res.redirect('/admin/product/list');
        }
        res.render('admin/product/edit', {
            title: 'Edit Product',
            product: product,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (err) {
        console.error('Edit Product Error:', err);
        req.flash('error', 'Unable to load product');
        return res.redirect('/admin/product/list');
    }
};



exports.editProductApi = async (req, res) => {

    const id = req.params.id;
    const where = { id: id };
   const productRow = await commonModel.getSingleData('product',where);
    const where2 = { product_id: productRow.product_id };
            const sizeList = await commonModel.getAllDataOrderby("product_size", where2, "id","DESC");
             return res.status(200).json({
            success: true,
            message: "Product Row fetched successfully",
             data: {
                ...productRow,
                sizeList: sizeList
            }
        });
};

exports.updateProductApi = async (req, res) => {



/*    return res.status(200).json({
                formdata: req.body,
                image: req.file,
                }); */
    try {
let imageName = null;
let imagePath = null;
if (req.file) {
imageName = req.file.filename;
imagePath = `public/upload/product/${req.file.filename}`;

}

    const id = req.body.id;
    let productData = {};

    productData.product_cat = req.body.product_cat;
    productData.product_type = req.body.product_type;
    productData.product_name = req.body.product_name;

    productData.product_url = req.body.product_url;
    productData.product_title = req.body.product_title;
    productData.product_description = req.body.content;
      productData.purity = req.body.purity;
    productData.status = req.body.status;
    if(imageName!=null){ productData.product_img = imageName; }
/*  return res.status(200).json({
                formdata: productData

                }); */
        const result = await commonModel.updateData("product", productData, { id: id });
       if (result) {

          // Get Product ID
        const productId = req.body.product_id;
        // Convert values into arrays
        const toArray = (value) => {
            if (value === undefined || value === null) return [];
            return Array.isArray(value) ? value : [value];
        };

        const sizes = toArray(req.body.pro_size);
        const amounts = toArray(req.body.pro_amount);
        const quantities = toArray(req.body.pro_quantity);
        const details = toArray(req.body.size_details);

        // Insert Product Size Rows
        for (let i = 0; i < sizes.length; i++) {

             const [pro_size, size_label] = String(sizes[i] || '').split(",");
           // const pro_size = (sizes[i] || '').trim();
            const pro_amount = (amounts[i] || '').trim();
            const pro_quantity = (quantities[i] || '').trim();
            const size_details = (details[i] || '').trim();

            // Skip completely empty rows
            if (
                !pro_size &&
                !pro_amount &&
                !pro_quantity &&
                !size_details
            ) {
                continue;
            }

            // Required field validation
            if (!pro_size || !pro_amount || !pro_quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Product size row ${i + 1} is incomplete.`
                });
            }

            const sizeData = {
                product_id: productId,
                 pro_size: pro_size.trim(),
        size_label: size_label.trim(),
                pro_amount: pro_amount,
                pro_quantity: pro_quantity,
                size_details: size_details
            };

            await commonModel.insertData("product_size", sizeData);
        }

                return res.status(200).json({
                success: true,
                message: "Product Updated successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Product Updated Failed",
                });
            }


    } catch (err) {
         return res.status(200).json({
                success: false,
                error: err.message,
                });

    }
};

exports.deleteProductApi = async (req, res) => {
    const id = req.params.productId;



   /*  return res.status(200).json({
        success: true,
        productid: id
    }); */

     const result = await commonModel.Del("product", { id: id });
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


exports.deleteProductsizeApi = async (req, res) => {
    const id = req.params.sizeId;
   /*  return res.status(200).json({
        success: true,
        pageid: id
    }); */

     const result = await commonModel.Del("product_size", { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Product Size Deleted successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Size Deleted Failed",
                });
            }
};


exports.insertLabtestDataApi = async (req, res) => {

   /*  return res.status(200).json({
                formdata: req.body,
                image: req.files,   //files for multiple
                }); */
try {
let imageName = null;
let imagePath = null;
let pdfName = null;
if (req.files?.labtest_img?.length > 0) {
    imageName = req.files.labtest_img[0].filename;
    imagePath = `public/upload/labtest/${imageName}`;
}
if (req.files?.pdf_report?.length > 0) {
    pdfName = req.files.pdf_report[0].filename;
    imagePath = `public/upload/labtest/${pdfName}`;
}
    let productData = {};
    productData.product_cat = req.body.product_cat;
    productData.test_name = req.body.test_name;
    productData.page_url = req.body.page_url;
    productData.vial = req.body.vial;
    productData.description = req.body.description;
    productData.test_title = req.body.test_title;
     productData.purity_result = req.body.purity_result;
    productData.lab_name = req.body.lab_name;
    productData.status = req.body.status;
    productData.test_image = imageName;
     productData.pdf_report = pdfName;


    // Check duplicate URL
    const pageRow = await commonModel.getSingleData("labtesting", {
        page_url: req.body.page_url
    });

    if (pageRow) {
        return res.status(400).json({
            success: false,
            message: "Labtest already exists."
        });
    }
    // Insert new labtesting
    const id = await commonModel.insertData("labtesting", productData);

    if (id) {

        return res.status(200).json({
            success: true,
            message: "Labtest added successfully."
        });
    }
    return res.status(400).json({
        success: false,
        message: "Labtest Insert Failed."
    });

} catch (error) {
    console.error("Labtest Insert Error:", error);
    return res.status(500).json({
        success: false,
        message: "Internal Server Error.",
        error: error.message
    });
}

};

 exports.getCategoryList = async (req, res) => {

    const where = { status: 1 };
    const categoryList = await commonModel.getAllData('category',where);
     const subcategoryList = await commonModel.getAllData('sub_category',where);

     const compoundSizeList = await commonModel.getAllData('compound_size',where);
      return res.status(200).json({
            status: true,
            message: "Category list fetched successfully",
            data: {
                categoryList: categoryList,
                subcategoryList: subcategoryList,
                compoundSizeList: compoundSizeList
            }
        });
 };


 exports.getLabtestingList = async (req, res) => {

    const where = { isdelete: 0 };
    const labtestingList = await commonModel.getAllData('labtesting',where);
     return res.status(200).json(labtestingList);  // return all data
 };


exports.deleteLabtestApi = async (req, res) => {
    const id = req.params.pageId;
  /*   return res.status(200).json({
        pageid: req.params
    }); */

     const result = await commonModel.Del("labtesting", { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Labtest Deleted successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Labtest Deleted Failed",
                });
            }
};



exports.editLabtestApi = async (req, res) => {

    const id = req.params.id;
    const where = {
    id: id
    };
   const pageRow = await commonModel.getSingleData('labtesting',where);
  // console.log(pageRow);
             return res.status(200).json({
            success: true,
            data: pageRow
        });
};



exports.updateLabtestDataApi = async (req, res) => {

   /*  return res.status(200).json({
                formdata: req.body,
                image: req.files,   //files for multiple
                }); */
try {
     let id = req.body.id;
/* let imageName = null;
let imagePath = null;
let pdfName = null;
if (req.files?.labtest_img?.length > 0) {
    imageName = req.files.labtest_img[0].filename;

    imagePath = `public/upload/labtest/${imageName}`;
}
if (req.files?.pdf_report?.length > 0) {
    pdfName = req.files.pdf_report[0].filename;

    imagePath = `public/upload/labtest/${pdfName}`;
} */

    let imageName = null;
let imagePath = null;
let pdfName = null;
let pdfPath = null;

// Image Upload
if (req.files?.labtest_img?.length > 0) {
    const imageFile = req.files.labtest_img[0];
    imageName = imageFile.filename;
    imagePath = `public/upload/labtest/${imageName}`;
}

// PDF Upload
if (req.files?.pdf_report?.length > 0) {
    const pdfFile = req.files.pdf_report[0];
    pdfName = pdfFile.filename;
    pdfPath = `public/upload/labtest/${pdfName}`;
}
    let productData = {};

    productData.product_cat = req.body.product_cat;
    productData.test_name = req.body.test_name;
    productData.page_url = req.body.page_url;
    productData.vial = req.body.vial;
    productData.description = req.body.description;
    productData.test_title = req.body.test_title;
     productData.purity_result = req.body.purity_result;
    productData.lab_name = req.body.lab_name;
    productData.status = req.body.status;
    productData.test_image = imageName;
     productData.pdf_report = pdfName;



    const result = await commonModel.updateData("labtesting", productData, { id: id });


    if (result) {

        return res.status(200).json({
            success: true,
            message: "Labtest Updated successfully."
        });
    }
    return res.status(400).json({
        success: false,
        message: "Labtest Update Failed."
    });

} catch (error) {
    console.error("Labtest Update Error:", error);
    return res.status(500).json({
        success: false,
        message: "Internal Server Error.",
        error: error.message
    });
}

};
