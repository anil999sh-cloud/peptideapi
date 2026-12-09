const { getIO } = require("../config/socket");
const commonModel = require("../models/commonModel");
const db = require("../config/db");

const transporter = require("../config/mail");
const ejs = require("ejs");
const path = require("path");
const nodemailer = require("nodemailer");


// product FUNCTION
 exports.getSettingRow = async (req, res) => {

    const where = { id: 1 };
    const settingRow = await commonModel.getSingleData('settings',where);
  //  console.log(settingRow);
     return res.status(200).json(settingRow);  // return all data
 };
 exports.getSettingDataRow = async (req, res) => {

    const where = { id: 1 };
    const settingRow = await commonModel.getSingleData('settings',where);
     return res.status(200).json({

        pay_id: settingRow?.pay_id,
        bsb: settingRow?.bsb,
        account_number: settingRow?.account_number,
        account_name: settingRow?.account_name,
        shiping_chrg: settingRow?.shipping_crg,
    });
 };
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
                WHERE p.add_on = 0
                 AND p.status=1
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
            sql += ` WHERE p.add_on = 0 AND p.status=1 AND p.product_cat = ?`;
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
        p.add_bac_water,
        p.product_description,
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
        let bacWaterProduct = [];
        if (productList[0].add_bac_water != null && productList[0].add_bac_water !== "") {
            product_id = productList[0].add_bac_water;
              bacWaterProduct = await getBacWaterProduct(product_id);
        }
        return res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            data: productList[0],
            bacWaterProduct: bacWaterProduct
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
const getBacWaterProduct = async (product_id) => {
    const sql = `
        SELECT
            p.product_id,
            p.product_name,
            p.product_url,
            p.product_img,
            ps.id,
            ps.pro_amount,
            ps.pro_size
        FROM product p
        INNER JOIN product_size ps
            ON p.product_id = ps.product_id
        WHERE p.product_id = ?
    `;
    const [rows] = await db.query(sql, [product_id]);
    return rows;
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

exports.quantityOffers = async (req, res) => {
    try {

        // Get global offer setting
        const setting = await commonModel.getSingleData(
            "quantity_offer_settings",
            { id: 1 }
        );

        // Get active quantity offers
        const offers = await commonModel.getAllData("quantity_offer_tiers",{ status: 1 });
        // Sort offers by quantity
        offers.sort((a, b) => a.sort_order - b.sort_order);

        return res.status(200).json({
            success: true,
            is_active: Number(setting?.is_active),
            offers: offers.map(item => ({
                id: item.id,
                min_quantity: Number(item.min_quantity),
                max_quantity: item.max_quantity === null
                    ? null
                    : Number(item.max_quantity),
                discount_percent: Number(item.discount_percent),
                offer_type: item.offer_type
            }))
        });

    } catch (error) {

        console.error("Quantity Offers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};

 exports.addToCart = async (req, res) => {
    try {
 /*   return res.status(200).json({
                formdata: req.body,
                }); */
        let {
            product_id,
             product_size_id,
            pro_size,
            offer,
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

let total_price;
let discountAmount = 0;
const cartwhere = { session_id:session_id,product_id:product_id,pro_size:pro_size,status:0 };
await commonModel.delMultipleWhere("cart", cartwhere);

        if (Number(offer) > 0) {
         discountAmount = (Number(productSize.pro_amount) * quantity) * (Number(offer) / 100);
        total_price = (Number(productSize.pro_amount) * quantity) - discountAmount;
        } else {
        total_price = Number(productSize.pro_amount) * quantity;
        }
        total_price = Number(total_price.toFixed(2));
                const cartData = {
                session_id,
                product_id,
                product_name:productRow.product_name,
                product_url:productRow.product_url,
                product_img:productRow.product_img,
                quantity,
                 pro_size,
                  product_size_id,
                  size_label:productSize.size_label,
                amount:productSize.pro_amount,
                off_amount: Number(discountAmount.toFixed(2)),
                discount: Number(offer.toFixed(2)),
                total_price
            };
  await commonModel.insertData("cart", cartData);
               if(addBacWater>0){
                     bacWaterProductRow = await getBacWaterProduct(productRow.add_bac_water);
                   //   return res.status(200).json({ addBacWater: bacWaterProduct});
                    const bacWaterProduct = bacWaterProductRow[0];
                     if (bacWaterProductRow.length > 0) {
                        const addOnedata = {
                            session_id,
                            product_id:bacWaterProduct.product_id,
                            product_name:bacWaterProduct.product_name,
                            product_url:bacWaterProduct.product_url,
                            product_img:bacWaterProduct.product_img,
                            quantity,
                            pro_size:bacWaterProduct.pro_size,
                            product_size_id:bacWaterProduct.id,
                            amount:bacWaterProduct.pro_amount,
                            total_price:bacWaterProduct.pro_amount,
                        };
                    //   return res.status(200).json({ addBacWater: addOnedata});
                    await commonModel.insertData("cart", addOnedata);
                     }


                }
                let msg = "Cart added successfully";
                return res.status(200).json({
                success: true,
                message: msg
                });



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


/* const session_id = req.sessionID;
const cartwhere = { session_id: session_id,status: 0 };
const columns = ["id", "product_id","product_name","product_url","product_img","addBacWater", "pro_size", "quantity", "amount", "total_price", "discount", "off_amount"];
const cartList = await commonModel.getAllDataColumnby("cart", cartwhere,'id','DESC',columns);
return res.status(200).json(cartList);  // return all data */


const session_id = req.sessionID;

const sql = `
    SELECT
        c.id,
        c.product_id,
        c.product_size_id,
        c.product_name,
        c.product_url,
        c.product_img,
        c.addBacWater,
        c.pro_size,
        c.size_label,
        c.quantity,
        c.amount,
        c.total_price,
        c.discount,
        c.off_amount,
        ps.pro_quantity
    FROM cart AS c
    LEFT JOIN product_size AS ps
        ON c.product_size_id = ps.id
    WHERE c.session_id = ?
    AND c.status = 0
    ORDER BY c.id DESC
`;

const [cartList] = await db.execute(sql, [session_id]);
return res.status(200).json({
            success: true,
            message: "Product fetched successfully",
            data: cartList
        });

//return res.status(200).json({cartList[0]});
};

// REMOVE CART DATA
exports.removeCart = async (req, res) => {

    try {
        const { cart_id } = req.body;
        if (!cart_id) {
            return res.status(400).json({
                success: false,
                message: "Cart ID is required"
            });
        }

         const result = await commonModel.Del("cart", {
            id: cart_id
        });


        return res.status(200).json({
            success: true,
            message: "Cart item removed successfully",
            cart_id
        });

    } catch (error) {
        console.error("Remove cart error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to remove cart item"
        });
    }
};

exports.getCartCount = async (req, res) => {
    try {
        const count = await commonModel.getCountTableRow(
        "cart",
        {
            session_id: req.sessionID,
            status: 0
        }
);

        return res.status(200).json({
            success: true,
            count
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            count: 0,
            message: "Unable to load cart count"
        });
    }
};

exports.getCartTotal = async (req, res) => {
    try {

const total = await commonModel.getSumColumnData(
        "cart",'total_price',
        {
            session_id: req.sessionID,
            status: 0
        }
    );
        return res.status(200).json({
            success: true,
            total
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            count: 0,
            message: "Unable to load cart count"
        });
    }
};
exports.getRecommendedProducts = async (req, res) => {
    try {
        const session_id = req.sessionID;

  const [products] = await db.execute(
    `SELECT
        p.product_name,
        p.product_url,
        p.product_img,
        MIN(ps.pro_amount) AS pro_amount
    FROM product AS p
    LEFT JOIN product_size AS ps
        ON ps.product_id = p.product_id
    WHERE p.status = 1
    AND NOT EXISTS (
        SELECT 1
        FROM cart AS c
        WHERE c.product_id = p.product_id
        AND c.session_id = ?
        AND c.status = 0
    )
    GROUP BY
        p.product_id,
        p.product_name,
        p.product_url,
        p.product_img
    ORDER BY p.id DESC
    LIMIT 4`,
    [session_id]
);
        return res.status(200).json({
            success: true,
            data: products
        });

    } catch (error) {
        console.error("Recommended products error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load recommended products"
        });
    }
};




const calculateCartOffer = async (item, sessionId) => {

    const {
        cart_id,
        product_id,
        quantity
    } = item;

    // 1. Get product size price from cart
    const sizeSql = `
        SELECT
            ps.pro_amount
        FROM cart c
        INNER JOIN product_size ps
            ON ps.id = c.product_size_id
            AND ps.product_id = c.product_id
        WHERE c.id = ?
        AND c.session_id = ?
        AND c.product_id = ?
    `;
//console.log("SQL QUERY:", sizeSql);
    const [sizeRows] = await db.query(sizeSql, [
        cart_id,
        sessionId,
        product_id
    ]);

    if (!sizeRows.length) {  throw new Error("Invalid cart item"); }

    const {
        pro_amount
    } = sizeRows[0];

//console.log("pro_amount",pro_amount);
    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty <= 0) {
        throw new Error("Invalid quantity");
    }
    const unitPrice = Number(pro_amount);


 let offerSql = "";
let offerParams = [];
if (item.offer_type === "flat") {
    // Flat offer - without quantity condition
    offerSql = `
        SELECT id, discount_percent, offer_type
        FROM quantity_offer_tiers
        WHERE status = 1
        AND offer_type = 'flat'
        ORDER BY sort_order ASC
        LIMIT 1`;

} else {

    // Quantity offer - with min/max quantity
    offerSql = `
        SELECT id, discount_percent, offer_type
        FROM quantity_offer_tiers
        WHERE status = 1
        AND offer_type = 'quantity'
        AND min_quantity <= ?
        AND (max_quantity IS NULL OR max_quantity >= ?)
        ORDER BY sort_order ASC
        LIMIT 1`;
    offerParams = [qty, qty];
}

const [offerRows] = await db.query(offerSql, offerParams);
    const discountPercent = offerRows.length
        ? Number(offerRows[0].discount_percent)
        : 0;


    // 3. Calculate amount
const subtotal = unitPrice * qty;
let discountAmount = 0;
let discountedAmount = subtotal;

// Apply discount only if discountPercent > 0
if (discountPercent > 0) {
    discountAmount = subtotal * discountPercent / 100;
    discountedAmount = subtotal - discountAmount;
}
const finalAmount = discountedAmount;
    return {
        quantity: qty,
        unit_price: unitPrice,
        subtotal,
        discount_percent: discountPercent,
        discount_amount: discountAmount,
        final_amount: finalAmount
    };
};

  exports.cartToCheckoutSubmit = async (req, res) => {
 //return res.status(200).json(req.body);
    try {

        const { items } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                status: false,
                message: "Checkout items are required"
            });
        }
let msg = 0;
let totalAmount = 0;
      // const checkoutItems = [];
        for (const item of items) {
            const result = await calculateCartOffer(item,req.sessionID);
           // checkoutItems.push(result);
          //  totalAmount += Number(result.final_amount) || 0;
            totalAmount = Number((totalAmount + (Number(result.final_amount) || 0)).toFixed(2));
            const cartData = {
                amount: result.unit_price,
                quantity: item.quantity,
                off_amount: result.discount_amount,
                discount: result.discount_percent,
                total_price: result.final_amount,

            };
          //console.log("CART DATA:", cartData);
            const updateResult = await commonModel.updateData("cart", cartData, { id: item.cart_id} );
                if (updateResult > 0) {
                         msg=1;
                    } else {
                         msg=0;
                    }
        }

       // console.log("CHECKOUT ITEMS:", checkoutItems);
        return res.json({
            status: true,
            data: msg,
            totalAmount: totalAmount
        });

    } catch (error) {

        console.error(error);
        return res.status(500).json({
            status: false,
            message: error.message
        });

    }
};



exports.saveCheckoutData = async (req, res) => {
 //return res.status(200).json({ cartRow: req.body});
const where2 = { id: 1 };
const settingRow = await commonModel.getSingleData('settings',where2);



const shipping_crg = settingRow.shipping_crg;

const session_id = req.sessionID;
const where = { session_id: session_id,status: 0 };
let cartAmount = await commonModel.getSumColumnData('cart','total_price',where);
const subtotal = cartAmount;
//return res.status(200).json({ cartRow: cartRow});
    let couponDiscount = 0;
if(req.body.coupon_code!=''){

  const whereCPN = {
            coupon_code: req.body.coupon_code,
            status: 1
        };
const couponRow = await commonModel.getSingleData("coupon", whereCPN);

let offer = 0; let coupon_type = '';
if(couponRow) {
     offer = couponRow.offer;
      coupon_type = couponRow.coupon_type;
}

      if (coupon_type === '1') {
         couponDiscount =
            (cartAmount * Number(offer)) / 100;

    } else if (coupon_type === '2') {
          couponDiscount = Number(offer);
    }
    cartAmount = Number((cartAmount - couponDiscount).toFixed(2));
}
const amount = Number(cartAmount)+Number(shipping_crg);

    if (amount > 0) {

        const order_id = "ORD" + Math.floor(1000000 + Math.random() * 90000000);

        let orderData = {};
        orderData.order_id = order_id;
        orderData.shiping_chrg = shipping_crg;
        orderData.sub_total = subtotal;
        orderData.amount = amount;
        orderData.name = req.body.name;
        orderData.email = req.body.email;
        orderData.institution = req.body.institution;
        orderData.role = req.body.role;
        orderData.phone = req.body.phone;
        orderData.address = req.body.address;
        orderData.apartment = req.body.apartment;
        orderData.suburb = req.body.suburb;
        orderData.state = req.body.state;
        orderData.postcode = req.body.postcode;
        orderData.coupon_code = req.body.coupon_code;
        orderData.off_amount = couponDiscount;
//return res.status(200).json({ orderData: orderData});
        // Insert into database
        const id = await commonModel.insertData("order_checkout",orderData);

if (id) {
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
    try {
        const { order_id } = req.params;

        const where = {
            order_id: order_id,
            status: 0,
            payment_status: 'Pending'
        };

        const orderRow = await commonModel.getSingleData(
            'order_checkout',
            where
        );


        if (!orderRow || typeof orderRow !== 'object') {
            return res.status(404).json({
                status: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            status: true,
            order_id: orderRow.order_id,
            sub_total: orderRow.sub_total,
            off_amount: orderRow.off_amount,
            amount: orderRow.amount,
            name: orderRow.name,
            email: orderRow.email,
            phone: orderRow.phone,
            institution: orderRow.institution,
            address: orderRow.address,
            postcode: orderRow.postcode,
            role: orderRow.role,
            apartment: orderRow.apartment,
            suburb: orderRow.suburb,
            state: orderRow.state,
            currency: orderRow.currency,
            shiping_chrg: orderRow.shiping_chrg,
            payment_status: orderRow.payment_status,
            insert_date: orderRow.insert_date
        });

    } catch (error) {
        console.error("Get Order Error:", error);

        return res.status(500).json({
            status: false,
            message: error.message
        });
    }
};

exports.getSingleOrderRow = async (req, res) => {
//return res.status(200).json({ orderData: req.params });
    const order_id = req.params.order_id;
    const where = {
    order_id: order_id,

    };
   const orderRow = await commonModel.getSingleData('order_checkout',where);
   const where2 = {
    order_id: order_id,
    status: 1
    };
    const cartList = await commonModel.getAllData("cart", where2);
   // console.log(orderRow);
            return res.status(200).json({
            success: true,
            message: "Order Row fetched successfully",
            data: {
                order: orderRow,
                cart: cartList
            }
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
exports.applyCoupon = async (req, res) => {
    try {
        const coupon_code = String(req.body.coupon_code || "")
            .trim()
            .toUpperCase();

        if (!coupon_code) {
            return res.status(200).json({
                status: 0,
                msg: "Please enter coupon code",
                offer: 0
            });
        }
const where = {
coupon_code: coupon_code,
status: 1
};

 const couponRow = await commonModel.getSingleData("coupon", where);
 // Check coupon usage limit
        if (
            couponRow.used_count !== null &&
            Number(couponRow.used_count) == Number(couponRow.usage_limit)
        ) {
            return res.status(200).json({
                status: 0,
                msg: "This coupon code has expired.",
                offer: 0
            });
        }


        if (couponRow) {
            return res.status(200).json({
                status: 1,
                msg: "Coupon Applied successfully",
                offer: couponRow.offer,
                coupon_type: couponRow.coupon_type
            });
        } else {
            return res.status(200).json({
                status: 0,
                msg: "Invalid coupon code",
                offer: 0
            });
        }

    } catch (error) {
        console.error("Apply Coupon Error:", error);

        return res.status(500).json({
            status: 0,
            msg: "Something went wrong. Please try again.",
            offer: 0
        });
    }
};



  exports.bankTransferSubmit = async (req, res) => {
 // return res.status(200).json({ orderData: req.body });


 if(req.body.transfer_type === "payid" || req.body.transfer_type === "bsb"){

const settingRow = await commonModel.getSingleData('settings',{id: 1 });

 let order_id = req.body.order_id;
const session_id = req.sessionID;

 const where = { order_id: order_id, status: 0 };
const orderRow = await commonModel.getSingleData('order_checkout',where);
     const paymentData = {
        amount:
        Number(orderRow.sub_total || 0) -
        Number(orderRow.off_amount || 0) +
        Number(settingRow.shipping_crg || 0),
        shiping_chrg: settingRow.shipping_crg,
          session_id: session_id,
         payment_status: "Pending",
         payment_method: req.body.transfer_type,
     };

     const updated = await commonModel.updateData(
         "order_checkout",
         paymentData,
         {
             order_id: order_id,
             status: 0
         }
     );
 // UPDATE CART TABLE
         const cartData = {
         order_id: order_id,
         status: 1
     };

  await commonModel.updateallWhereData("cart", cartData,
         {
             session_id: session_id,
             status: 0
         }
     );

   await sendPendingOrderEmail(order_id);   // send mail
return res.status(200).json({
      success: true,
      message: "Order Saved successfully",
    });
 }


     };

// SEND PENDING ORDER EMAIL
     const sendPendingOrderEmail = async (order_id) => {
         try {

             // Get order data
             const orderRow = await commonModel.getSingleData(
                 "order_checkout",
                 {
                     order_id: order_id,

                 }
             );

             const cartList = await commonModel.getAllData(
                 "cart",
                 {
                     order_id: order_id,
                     status: 1
                 }
             );

             if (!orderRow) {
                 throw new Error("Order not found");
             }
 const settingRow = await commonModel.getSingleData('settings',{ id: 1 });
             // Render EJS template
             const html = await ejs.renderFile(
                 path.join(
                     __dirname,
                     "../views/emails/pending-order-confirmation.ejs"
                 ),
                 {
                     orderRow: orderRow,
                     cartList: cartList,
                     settingRow: settingRow,
                    UPLOAD_URL: process.env.UPLOAD_URL,
                    FRONT_URL: process.env.FRONTEND_URL
                 }
             );

             // Configure transporter
             const transporter = nodemailer.createTransport({
                 host: process.env.SMTP_HOST,
                 port: Number(process.env.SMTP_PORT),
                 secure: Number(process.env.SMTP_PORT) === 465,
                 auth: {
                     user: process.env.SMTP_USER,
                     pass: process.env.SMTP_PASS,
                 },
             });

             // Send email
             const info = await transporter.sendMail({
                 from: process.env.SMTP_FROM,
                 to: orderRow.email,
                 subject: `payment pending - Australian Peptide Science. - ${orderRow.order_id}`,
                 html: html,
             });

             console.log("Order Email Sent:", info.messageId);

             return {
                 success: true,
                 messageId: info.messageId
             };

         } catch (error) {

             console.error("Order Email Error:", error);

             throw error;
         }
     };