const { getIO } = require("../config/socket");
const commonModel = require("../models/commonModel");
const db = require("../config/db");




// product FUNCTION


exports.homeProductlist = async (req, res) => {
    try {

        const sql = `
            SELECT
                p.product_id,
                p.product_name,
                p.product_url,
                p.product_img,
                p.product_title,
                MIN(ps.pro_amount) AS product_price
            FROM product p
            INNER JOIN product_size ps
                ON ps.product_id = p.product_id
                AND ps.pro_amount > 0
            GROUP BY
                p.product_id,
                p.product_name,
                p.product_url,
                p.product_img,
                p.product_title`;

        const [productList] = await db.query(sql);

        return res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            data: productList
        });

    } catch (err) {
        console.error("Product List Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};

exports.productTypelist = async (req, res) => {
    try {
        const sql = `
            SELECT DISTINCT product_type
            FROM product
            WHERE product_type IS NOT NULL
            AND product_type != ''
            ORDER BY product_type ASC `;
        const [productTypes] = await db.query(sql);
        res.status(200).json({
            success: true,
            data: productTypes.map(item => item.product_type)
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};

exports.productlist = async (req, res) => {
    try {

        const { category } = req.query;

        let sql = `
            SELECT
                p.product_id,
                p.product_cat,
                p.product_type,
                p.product_name,
                p.product_title,
                p.product_url,
                p.product_img,
                p.product_offer,
                ps.product_price
            FROM product p

            INNER JOIN (
                SELECT
                    product_id,
                    MIN(pro_amount) AS product_price
                FROM product_size
                WHERE pro_amount > 0
                GROUP BY product_id
            ) ps ON ps.product_id = p.product_id
        `;

        let params = [];

        // Category condition
        if (category) {
            sql += ` WHERE p.product_cat = ?`;
            params.push(category);
        }

        sql += ` ORDER BY p.product_type ASC`;

        const [products] = await db.query(sql, params);

        // Group products by product_type
        const groupedProducts = {};

        products.forEach((product) => {

            const type = product.product_type;

            if (!groupedProducts[type]) {
                groupedProducts[type] = {
                    product_type: type,
                    total: 0,
                    products: []
                };
            }

            groupedProducts[type].products.push(product);
            groupedProducts[type].total++;

        });

        res.status(200).json({
            success: true,
            data: Object.values(groupedProducts)
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};

/* exports.productlist = async (req, res) => {
    try {

        const sql = `
            SELECT
                p.product_id,
                p.product_name,
                p.product_url,
                p.product_img,
                p.product_title,
                MIN(ps.pro_amount) AS product_price
            FROM product p
            INNER JOIN product_size ps
                ON ps.product_id = p.product_id
                AND ps.pro_amount > 0
            GROUP BY
                p.product_id,
                p.product_name,
                p.product_url,
                p.product_img,
                p.product_title`;

        const [productList] = await db.query(sql);

        return res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            data: productList
        });

    } catch (err) {
        console.error("Product List Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
}; */
exports.productDetails = async (req, res) => {
    try {

        const product_url = req.params.slug;
       const sql = `
    SELECT
        p.product_id,
        p.product_name,
        p.product_url,
        p.product_offer,
        p.product_img,
        p.product_title,

        (
            SELECT MIN(ps.pro_amount)
            FROM product_size ps
            WHERE ps.product_id = p.product_id
            AND ps.status = '1'
        ) AS product_price,

        (
            SELECT ps.pro_quantity
            FROM product_size ps
            WHERE ps.product_id = p.product_id
            AND ps.status = '1'
            ORDER BY ps.pro_amount ASC
            LIMIT 1
        ) AS product_quantity

    FROM product p
    WHERE p.status = '1'
    AND p.product_url = ?
    LIMIT 1
`;

        const [productList] = await db.query(sql, [product_url]);
        if (productList.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }
        return res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            data: productList[0]
        });

    } catch (err) {
        console.error("Product Details Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};

 exports.productSizeList = async (req, res) => {
    const product_id = req.params.slug;
    const where = { product_id: product_id };
    const sizeList = await commonModel.getAllData('product_size',where);
    // console.log(pageRow);
     return res.status(200).json(sizeList);  // return all data
 };

 exports.categoryList = async (req, res) => {

    const where = { status: 1 };
    const categoryList = await commonModel.getAllData('category',where);
     return res.status(200).json(categoryList);  // return all data
 };

 exports.addToCart = async (req, res) => {
    try {
 /*  return res.status(200).json({
                formdata: req.body,
                }); */
        let {
            product_id,
             product_size_id,
            pro_size,
            quantity = 1,
            addBacWater = 0
        } = req.body;

        if (
            !product_id ||
            !Number.isInteger(Number(pro_size)) ||
            Number(pro_size) < 1 ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !Number.isFinite(Number(addBacWater)) ||
            Number(addBacWater) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid product details"
            });
        }

        // Create and save session
        req.session.cartInitialized = true;

        req.session.save(async (err) => {

            if (err) {
                console.log(err);

                return res.status(500).json({
                    success: false,
                    message: "Session save failed"
                });
            }

            const session_id = req.sessionID;

            // Check product size
            try {


                const where = { product_id: product_id };
                const productRow = await commonModel.getSingleData('product',where);
                const where2 = { id:  product_size_id };
                const productSize = await commonModel.getSingleData('product_size',where2);

            let total_price = Number(productSize.pro_amount) * quantity+Number(addBacWater);

            // Add to cart
 const cartwhere = { session_id:session_id,product_id:product_id,pro_size:pro_size,status:0 };
//const cartRow = await commonModel.getSingleData('cart',cartwhere);

        const columns = ["id","quantity"];
        const cartRow = await commonModel.getSingleDataColumnby("cart",cartwhere,columns);

              //return res.status(200).json({ formdata: cartRow});
if (cartRow && cartRow.id) {

    quantity = Number(cartRow.quantity) + quantity;
    total_price = Number(productSize.pro_amount) * quantity + Number(addBacWater);
  //return res.status(200).json({ quantity: quantity,total_price: total_price});

let cartData = {};
 cartData.quantity = quantity;
  cartData.total_price = total_price;
//return res.status(200).json({ formdata: cartData});
    await commonModel.updateData("cart", cartData, { id: cartRow.id } );

    let msg = "Cart Updated successfully";
    return res.status(200).json({
        success: true,
        message: msg
    });
} else {
                const cartData = {
                session_id,
                product_id,
                product_name:productRow.product_name,
                product_url:productRow.product_url,
                product_img:productRow.product_img,
                quantity,
                 pro_size,
                addBacWater: Number(addBacWater),
                amount:productSize.pro_amount,
                total_price
            };
                await commonModel.insertData("cart", cartData);
                let msg = "Cart added successfully";
                  return res.status(200).json({
                success: true,
                message: msg

            });
            }


            } catch (error) {
                console.error("Add to Cart Error:", error);
                return res.status(500).json({
                    success: false,
                    message: "Something went wrong"
                });
            }

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });

    }
};

exports.getcartlist = async (req, res) => {


       const session_id = req.sessionID;
         const cartwhere = { session_id: session_id,status: 0 };
        const columns = ["id", "product_id","product_name","product_url","product_img","addBacWater", "pro_size", "quantity", "amount", "total_price"];
        const cartList = await commonModel.getAllDataColumnby("cart", cartwhere,'id','DESC',columns);

     return res.status(200).json(cartList);  // return all data
};

exports.bookOrderNow = async (req, res) => {

    if (req.body.amount > 0) {

        const order_id = "ORD" +
            Math.floor(1000 + Math.random() * 9000) +
            Date.now();

        let orderData = {};

        orderData.order_id = order_id;
        orderData.fname = req.body.fname;
        orderData.lname = req.body.lname;
        orderData.email = req.body.email;
        orderData.phone = req.body.phone;
        orderData.package = req.body.package;
        orderData.postcode = req.body.postcode;
        orderData.address = req.body.address;
        orderData.city = req.body.city;
        orderData.state = req.body.state;
        orderData.country = req.body.country;
        orderData.currency = req.body.currency;
        orderData.amount = req.body.amount;
        orderData.status = 1;
        // Insert into database
        const id = await commonModel.insertData(
            "order_checkout",
            orderData
        );

if (id) {

    // Socket notification
    try {

        const io = getIO();
        io.to("admins").emit("order_checkout", {
            id: id,
            order_id: order_id,
            fname: orderData.fname,
            lname: orderData.lname,
            email: orderData.email,
            phone: orderData.phone,
            package: orderData.package,
            amount: orderData.amount,
            currency: orderData.currency,
            status: "new"
        });



    } catch (socketError) {

        console.error("Socket Notification Error:", socketError.message);

    }

    // API success response
    return res.status(200).json({
        status: 1,
        msg: "Order data successfully.",
        order_id: order_id,
    });
}

        return res.status(400).json({
            status: 0,
            msg: "Order Insert Failed.",
            order_id: '',
        });

    } else {

        return res.status(400).json({
            status: 0,
            msg: "Enter Your Valid Amount",
            order_id: '',
        });
    }
};


 exports.getOrderRow = async (req, res) => {
    const order_id = req.params.order_id;
    const where = { order_id: order_id,status: 0 };
    const orderRow = await commonModel.getSingleData('order_checkout',where);

return res.status(200).json({

        order_id: orderRow?.order_id,
        fname: orderRow?.fname,
        lname: orderRow?.lname,
        email: orderRow?.email,
        phone: orderRow?.phone,
        package: orderRow?.package,
        address: orderRow?.address,
        postcode: orderRow?.postcode,
        city: orderRow?.city,
        country: orderRow?.country,
        currency: orderRow?.currency,
        amount: orderRow?.amount,
    });

 };


 exports.getPaymentInfo = async (req, res) => {

    const where = { id: 1 };
    const settingRow = await commonModel.getSingleData('settings',where);

    return res.status(200).json({

        paypal_sitekey: settingRow?.paypal_sitekey,
        razorpay_keyid: settingRow?.razorpay_keyid,

    });

 };
