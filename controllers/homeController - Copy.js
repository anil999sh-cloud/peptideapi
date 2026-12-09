
const commonModel = require("../models/commonModel");
const db = require("../config/db");
const { getIO } = require("../config/socket");



exports.bookOrderNow = async (req, res) => {

  //return res.status(200).json({formdata: req.body });

   if (req.body.amount>0) {
  //  return res.status(200).json({formdata: req.body });
  const order_id = "ORD" + Math.floor(1000 + Math.random() * 9000) + Date.now();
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
       // return res.status(200).json({orderData: orderData });
      // Insert into database
         const id = await commonModel.insertData("order_checkout", orderData);
               if (id) {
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
            }else{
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
