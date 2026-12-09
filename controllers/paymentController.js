const paypalClient = require("../config/paypal");
const commonModel = require("../models/commonModel");
const db = require("../config/db");
const razorpay = require("../config/razorpay");
const { OrdersController } = require("@paypal/paypal-server-sdk");
const transporter = require("../config/mail");
const ejs = require("ejs");
const path = require("path");
const nodemailer = require("nodemailer");

exports.createPaypalOrder = async (req, res) => {
  /*   return res.status(200).json({
                formdata: req.body,
                }); */
    try {

       const { order_id } = req.body;
        if (!order_id) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required"
            });
        }

        const where2 = {id: 1 };
      const settingRow = await commonModel.getSingleData('settings',where2);


      const where = { order_id: order_id, status: 0 };
      const orderRow = await commonModel.getSingleData('order_checkout',where);
      const amount = Number(orderRow.sub_total)+Number(settingRow.shipping_crg);
      const currency = orderRow.currency;
        if (!amount || Number(amount) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid amount"
            });
        }

        if (!currency) {
            return res.status(400).json({
                success: false,
                message: "Currency is required"
            });
        }

        const ordersController = new OrdersController(paypalClient);
        const request = {
            body: {
                intent: "CAPTURE",
                purchaseUnits: [
                    {
                        referenceId: order_id,
                        amount: {
                            currencyCode: currency,
                            value: Number(amount).toFixed(2)
                        }
                    }
                ]
            }
        };

const response = await ordersController.createOrder(request);
if(response.result.id!="") {
let orderData = {};
orderData.payment_order_id = response.result.id;
 await commonModel.updateData("order_checkout", orderData, { order_id: order_id,status: 0 });
}
        return res.status(200).json({
            success: true,
            id: response.result.id
        });

    } catch (error) {

        console.error(
            "PayPal Create Order Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to create PayPal order"
        });
    }
};


exports.capturePaypalOrder = async (req, res) => {
  //return res.status(200).json({paypalOrderId: req.params.paypalOrderId,order_id: req.body});
    try {
        const session_id = req.sessionID;
        const { order_id, paypalOrderId } = req.body;

        if (!paypalOrderId) {
            return res.status(400).json({
                success: false,
                message: "PayPal Order ID is required"
            });
        }

        const ordersController = new OrdersController(paypalClient);
        const response =
            await ordersController.captureOrder({
                id: paypalOrderId
            });

        const paypalOrder = response.result;
 //return res.status(200).json({COMPLETED:response.result})

       /*  console.log(
            "PayPal Capture Response:",
            paypalOrder
        ); */


if(response.result.status === "COMPLETED") {

   /*  const transaction_id =
        response.result.purchase_units?.[0]
            ?.payments?.captures?.[0]?.id; */

    const paymentData = {
         session_id: session_id,
        payment_status: "Paid",
        payment_log: JSON.stringify(response.result),
        payment_date: new Date(),
        payment_method: "Paypal",
        status: 1
    };

    const updated = await commonModel.updateData(
        "order_checkout",
        paymentData,
        {
            order_id: order_id,
            payment_order_id: response.result.id,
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
   // console.log("Updated Rows:", updated);
 await sendOrderEmail(order_id);   // send mail


    return res.status(200).json({
        success: true,
    message: "Payment completed successfully"
    });
}

        return res.status(400).json({
            success: false,
            message: "Payment was not completed"
        });

    } catch (error) {

        console.error(
            "PayPal Capture Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Payment verification failed"
        });
    }
};

/************************************ RAZORPAY ***********************************************/


exports.createRazorpayOrder = async (req, res) => {
    try {
        const { amount, currency, order_id } = req.body;

        if (!amount || Number(amount) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid amount",
            });
        }

        if (!currency) {
            return res.status(400).json({
                success: false,
                message: "Currency is required",
            });
        }

        const options = {
            amount: Math.round(Number(amount)),
            currency: String(currency).toUpperCase(),
            receipt: `receipt_${Date.now()}`,
        };

const order = await razorpay.orders.create(options);
if(order.id!="") {
    let orderData = {};
    orderData.payment_order_id = order.id;
    await commonModel.updateData("order_checkout", orderData, { order_id: order_id,status: 0 });
}
return res.status(200).json({
        success: true,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
    });

    } catch (error) {
        console.error("Razorpay Create Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create Razorpay order",
        });
    }
};


const crypto = require("crypto");


exports.verifyRazorpayPayment = async (req, res) => {
  try {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      order_id,
      paymentLog,
    } = req.body;

    // Validate required fields
    if (
      !razorpay_payment_id ||
      !razorpay_order_id ||
      !razorpay_signature ||
      !order_id
    ) {
      return res.status(400).json({
        status: "FAILED",
        message: "Payment verification data is missing",
      });
    }

    // Find pending checkout order
    const where = {
      order_id: order_id,
      payment_order_id: razorpay_order_id,
      status: 0,
    };

    const orderRow = await commonModel.getSingleData("order_checkout", where);

    if (!orderRow) {
      return res.status(400).json({
        status: "FAILED",
        message: "Order not found or payment already processed",
      });
    }

    // Create Razorpay signature
    const generatedSignature = crypto
      .createHmac(
        "sha256",
        process.env.RAZORPAY_KEY_SECRET
      )
      .update(
        razorpay_order_id + "|" + razorpay_payment_id
      )
      .digest("hex");

    // Compare signatures
    const isValidSignature = crypto.timingSafeEqual(
      Buffer.from(generatedSignature),
      Buffer.from(razorpay_signature)
    );

    if (!isValidSignature) {
      return res.status(400).json({
        status: "FAILED",
        message: "Invalid payment signature",
      });
    }

    // Payment verified successfully
    const paymentData = {
      payment_status: "Paid",
      payment_log: paymentLog || JSON.stringify(req.body),
      payment_date: new Date(),
      payment_method: "Razorpay",
      transaction_id: razorpay_payment_id,
      status: 1,
    };

    const updated = await commonModel.updateData(
      "order_checkout",
      paymentData,
      {
        order_id: order_id,
        payment_order_id: razorpay_order_id,
        status: 0,
      }
    );
if (updated) {
  await sendOrderEmail({order_id: order_id});
}
    return res.status(200).json({
      status: "COMPLETED",
      message: "Payment verified successfully",
      order_id: order_id,
      razorpay_payment_id: razorpay_payment_id,
      razorpay_order_id: razorpay_order_id,
    });

  } catch (error) {
    console.error(
      "Razorpay Payment Verification Error:",
      error
    );

    return res.status(500).json({
      status: "FAILED",
      message: "Payment verification failed",
    });
  }

};



exports.testOrderEmail = async (req, res) => {
  try {
    const { order_id } = req.params;
    const orderRow = await commonModel.getSingleData(
      "order_checkout",
      {
        order_id: order_id,
        status: 1,
      }
    );

  const cartList = await commonModel.getAllData("cart",{order_id: order_id,status: 1,});

    const settingRow = await commonModel.getSingleData('settings',{ id: 1 });
    // EJS file call
    const html = await ejs.renderFile(
      path.join(__dirname, "../views/emails/pending-order-confirmation.ejs"),
      {
        orderRow: orderRow,
        cartList: cartList,
        settingRow: settingRow,
        UPLOAD_URL: process.env.UPLOAD_URL,
        FRONT_URL: process.env.FRONTEND_URL
      }
    );
    return res.send(html);

  } catch (error) {
    console.error("Email Preview Error:", error);

    return res.status(500).send(
      "Unable to generate email preview"
    );
  }
};


// ==========================================
// SEND ORDER CONFIRMATION EMAIL
// ==========================================
const sendOrderEmail = async (order_id) => {
    try {

        // Get order data
        const orderRow = await commonModel.getSingleData(
            "order_checkout",
            {
                order_id: order_id,
                status: 1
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

        // Render EJS template
        const html = await ejs.renderFile(
            path.join(
                __dirname,
                "../views/emails/order-confirmation.ejs"
            ),
            {
                orderRow: orderRow,
                cartList: cartList,
                UPLOAD_URL: process.env.UPLOAD_URL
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
            subject: `Order Confirmation - ${orderRow.order_id}`,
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


exports.sendTestOrderEmail = async (req, res) => {
  try {

const order_id = req.params.order_id;
    // Get order data
const orderRow = await commonModel.getSingleData("order_checkout",{order_id: order_id,status: 1,});
const cartList = await commonModel.getAllData("cart",{order_id: order_id,status: 1,});

    // Render EJS template into HTML
    const html = await ejs.renderFile(
      path.join(
        __dirname,
        "../views/emails/order-confirmation.ejs"
      ),
      {
        orderRow: orderRow,
         cartList: cartList,
         UPLOAD_URL: process.env.UPLOAD_URL
      }
    );

    // Configure email transporter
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
      subject: `Order Confirmation - ${orderRow.order_id}`,
      html: html,
    });

    return res.status(200).json({
      success: true,
      message: "Order email sent successfully",
      messageId: info.messageId,
    });

  } catch (error) {
    console.error("Order Email Error:", error);
    return res.status(500).send("Unable to send order email");
  }
};