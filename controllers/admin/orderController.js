
const commonModel = require("../../models/commonModel");
const db = require("../../config/db");
const transporter = require("../../config/mail");
const ejs = require("ejs");
const path = require("path");
const nodemailer = require("nodemailer");


exports.orderlist = async (req, res) => {
    const start = performance.now();

    try {
  const [pages] = await db.execute(
            `SELECT order_id, amount, name, email, phone, insert_date,payment_status
             FROM order_checkout
             WHERE payment_method IS NOT NULL
               AND payment_status IN (?, ?)

               AND payment_method <> ''
             ORDER BY id DESC`,
            ["Pending", "Paid"]
        );

const dbEnd = performance.now();

const response = {
    success: true,
    message: "Order fetched successfully",
    data: pages
};

return res.status(200).json(response);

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


 exports.paidorderlist = async (req, res) => {
     const start = performance.now();

     try {
         const where = { status: "1" };

         const columns = [
             "id",
             "name",
              "order_id",
             "insert_date"
         ];

         const dbStart = performance.now();

         const orderList = await commonModel.getAllDataOrderby(
             "order_checkout",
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
             message: "Order fetched successfully",
             data: orderList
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
exports.pendingOrderList = async (req, res) => {
    const start = performance.now();

    try {
  const [pages] = await db.execute(
            `SELECT order_id, amount, name, email, phone, insert_date,payment_status
             FROM order_checkout
             WHERE payment_method IS NULL
                  AND (
            payment_status = ?
            OR payment_status IS NULL
            OR payment_status = ''
       )
       AND status = 0
     ORDER BY id DESC`,
    ["Pending"]
);

const dbEnd = performance.now();
console.log("ORDER PAGES:", pages);
const response = {
    success: true,
    message: "Order fetched successfully",
    data: pages
};

return res.status(200).json(response);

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



exports.getOrderRow = async (req, res) => {

    const orderId = req.params.orderId;
    const where = {
    order_id: orderId
    };
   const orderRow = await commonModel.getSingleData('order_checkout',where);
    const cartList = await commonModel.getAllData("cart", where);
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



exports.deleteOrderApi = async (req, res) => {
    const order_id = req.params.orderId;
     const result = await commonModel.Del("order_checkout ", { order_id: order_id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Order Deleted successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Order Deleted Failed",
                });
            }
};

exports.enquirylist = async (req, res) => {
    try {
        const where = {
            status: "1"
        };
        const pages = await commonModel.getAllDataOrderby("contact_us", where, "id","DESC");
        //const pages = await commonModel.getAllData("faq", where);
        // console.log(pages);
    return res.status(200).json({
            success: true,
            message: "Enquiry fetched successfully",
            data: pages
        });

    } catch (err) {
          console.error("Enquiry List Error:", err);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};

exports.deleteEnquiryApi = async (req, res) => {
    const id = req.params.id;



   /*  return res.status(200).json({
        success: true,
        pageid: id
    }); */

     const result = await commonModel.Del("contact_us", { id: id });
       if (result) {
                return res.status(200).json({
                success: true,
                message: "Enquiry Deleted successfully",
                });

            } else {
            return res.status(200).json({
                success: false,
                message: "Enquiry Deleted Failed",
                });
            }
};



exports.updateOrderStatusApi = async (req, res) => {
     /* return res.status(200).json({
                DATA: req.body

            }); */
    const { order_id, payment_status } = req.body;
    try {

const orderRow = await commonModel.getSingleData('order_checkout',{order_id: order_id});

         const orderData = {
                status: 1,
                payment_status: "Paid",
            };

const result = await commonModel.updateData('order_checkout', orderData, { order_id: order_id} );

if (result) {
    // UPDATE COUPON COUNT
if(Number(orderRow.off_amount)>0){
    let coupon_code = orderRow.coupon_code;
    const couponRow = await commonModel.getSingleData('coupon',{coupon_code: coupon_code});

let pageData = {};
pageData.used_count = Number(couponRow.used_count)+Number(1);
const result = await commonModel.updateData("coupon", pageData, { coupon_code: coupon_code });
        }

             await sendPaidOrderEmail(order_id);   // send mail
            return res.status(200).json({
                success: true,
                message: "Order status updated successfully"
            });
        } else {
            return res.status(400).json({
                success: false,
                message: "Failed to update order status"
            });
        }
    } catch (err) {
        console.error("ORDER STATUS UPDATE ERROR:", err);
        return res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};



// SEND PAID ORDER EMAIL
     const sendPaidOrderEmail = async (order_id) => {
         try {

             // Get order data
             const orderRow = await commonModel.getSingleData(
                 "order_checkout", { order_id: order_id});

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
                     "../../views/emails/paid-order-confirmation.ejs"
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
                 subject: `Paid Order Confirmed - Australian Peptide Science. - ${orderRow.order_id}`,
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