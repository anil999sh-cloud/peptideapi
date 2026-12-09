
const commonModel = require("../models/commonModel");
const db = require("../config/db");
const transporter = require("../config/mail");
const ejs = require("ejs");
const path = require("path");
const nodemailer = require("nodemailer");


exports.pagelist = async (req, res) => {
    try {
        const where = {
            isdelete: "0"
        };

        const pages = await commonModel.getAllData("page", where);

         console.log(pages);
    return res.status(200).json({
            success: true,
            message: "Pages fetched successfully",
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

 exports.getPages = async (req, res) => {
    const url_part = req.params.slug;
   // return res.status(200).json(url_part);
    const where = { url_part: url_part };
    const pageRow = await commonModel.getSingleData('page',where);

     return res.status(200).json({
        name: pageRow?.name,
        description: pageRow?.content,
         four_step_testing_process: pageRow?.four_step_testing_process,
          bottom_content: pageRow?.bottom_content,
        url_part: pageRow?.url_part
    });
    // console.log(pageRow);
    //return res.status(200).json(pageRow);  // return all data
 };

  exports.getHeadermenuList = async (req, res) => {
//return res.status(200).json(req.params);
const type = req.params.id;
        let loadids;
        let orderby;
        if (type == 0) {
            loadids = "0,2";
            orderby = "header_position";
        } else {
            loadids = "1,2";
            orderby = "footer_position";
        }

     const where = { status: 'Active' };
    const pageRow = await commonModel.AllRecordWithWhereIN('page', loadids,orderby);
   // console.log(pageRow);
   const pagedata = pageRow.map(row => ({
    name: row.name,
    url_part: row.url_part
}));
return res.status(200).json(pagedata);

 };

 exports.worklist = async (req, res) => {
    try {
       const where = { status: "1"};
        const workList = await commonModel.getAllData("our_works", where);
        let response = [];
        if (workList && workList.length > 0) {
            workList.forEach((res) => {
                response.push({
                    id: res.id,
                    work_url: res.work_url,
                    work_img: res.work_img
                });
            });
        } else {
            response = [{
                id: "",
                work_url: "",
                work_img: ""
            }];
        }

res.json(response);

    } catch (err) {
          console.error("Work List Error:", err);
        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};

 exports.bloglist = async (req, res) => {
    try {
        const where = { status: "1"};
        const blogList = await commonModel.getAllData("blogs", where);
        let response = [];
        if (blogList && blogList.length > 0) {
            blogList.forEach((res) => {
                response.push({
                    id: res.id,
                    title: res.title,
                    short_content: res.short_content,
                    blog_img: res.blog_img,
                     blog_url: res.blog_url
                });
            });
        } else {
            response = [{
                id: "",
                short_content: "",
                blog_img: "",
                blog_url: ""
            }];
        }

res.json(response);

    } catch (err) {
          console.error("Blog List Error:", err);
        return res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: err.message
        });
    }
};


 exports.blogDetails = async (req, res) => {
    const blog_url = req.params.slug;
    const where = { blog_url: blog_url };
    const blogRow = await commonModel.getSingleData('blogs',where);

     return res.status(200).json({
        id: blogRow?.id,
        title: blogRow?.title,
        blog_url: blogRow?.blog_url,
        content: blogRow?.content,
        blog_img: blogRow?.blog_img

    });

    // console.log(pageRow);
    //return res.status(200).json(pageRow);  // return all data
 };

 exports.submitContactForm = async (req, res) => {

  // return res.status(200).json({formdata: req.body });

    if (req.body.email && req.body.email.trim() !== "") {

         let contactData = {};

             contactData.enquiry_id = "ENQ" +
            Math.floor(1000 + Math.random() * 9000) +
            Date.now();
         contactData.name = req.body.name;
         contactData.email = req.body.email;
         contactData.message = req.body.message;
         contactData.phone = req.body.phone;
         contactData.subject = req.body.subject;

       // Insert into database
          const id = await commonModel.insertData("contact_us", contactData);
                if (id) {
                     await sendEnquiryEmail(id);   // send mail
                    return res.status(200).json({
                        status: 1,
                        msg: "Contact form submitted successfully.",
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
                     msg: "Enter Your Valid Email id",
                     order_id: '',
                     });

             }

 };

 const sendEnquiryEmail = async (id) => {
     try {
         const enquiryRow = await commonModel.getSingleData(
             "contact_us",
             {
                 id: id
             }
         );
         // Render EJS template
         const html = await ejs.renderFile(
             path.join(
                 __dirname,
                 "../views/emails/enquiry-confirmation.ejs"
             ),
             {
                 enquiryRow: enquiryRow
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
             to: enquiryRow.email,
             subject: `Enquiry Confirmation`,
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


 exports.previewEnquiryEmail = async (req, res) => {
    try {
        const id = req.params.id;
await sendEnquiryEmail(id);
        const enquiryRow = await commonModel.getSingleData(
            "contact_us",
            { id: id }
        );

        if (!enquiryRow) {
            return res.status(404).send("Enquiry not found");
        }

        const html = await ejs.renderFile(
            path.join(
                __dirname,
                "../views/emails/enquiry-confirmation.ejs"
            ),
            {
                enquiryRow: enquiryRow
            }
        );

        res.setHeader("Content-Type", "text/html");
        return res.send(html);

    } catch (error) {
        console.error(error);
        return res.status(500).send("Email preview error");
    }
};


exports.faqlist = async (req, res) => {
    try {
        const where = {
            isdelete: "0"
        };

        const pages = await commonModel.getAllData("faq", where);


    return res.status(200).json({
            success: true,
            message: "faq fetched successfully",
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


exports.getLabTestingdata = async (req, res) => {
    try {
        const where = { status: "1" };
        const testingList = await commonModel.getAllData("labtesting", where);
    return res.status(200).json({
            success: true,
            data: testingList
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


exports.getFooterMenuList = async (req, res) => {
    try {

        const pageRow = await commonModel.getFooterMenuList();
//console.log("FOOTER MENU ROW:", pageRow);
        const footerMenu = {
            quickLinks: pageRow.filter(row => row.footer_type == 1),
            categories: pageRow.filter(row => row.footer_type == 2),
            legal: pageRow.filter(row => row.footer_type == 3)
        };

        return res.status(200).json({
            status: true,
            data: footerMenu
        });

    } catch (error) {
        console.log("Footer Menu Error:", error);

        return res.status(500).json({
            status: false,
            message: "Something went wrong"
        });
    }
};