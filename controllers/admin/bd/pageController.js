 
const commonModel = require("../../models/commonModel");
const db = require("../../config/db");

exports.list = async (req, res) => {
    try {
      const where = {
    isdelete: "0"
    };
    const pages = await commonModel.getAllData('page', where);
   // console.log(pages);
    //const pages = await commonModel.getAllData("page", { status: 1 });
        res.render("admin/page/list", {
            pages:pages,
            success: req.flash("success"),
            error: req.flash("error")
        });
    } catch (err) {
        console.log(err);
        res.send("Database Error");
    }
};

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
exports.insertPageData = async (req, res) => {
    try {
        let pageData = {};
        pageData.name = req.body.page_name;
        pageData.url_part = req.body.page_url;
        pageData.content = req.body.content;
        pageData.status = req.body.status;
let image = "";
        if (req.file) {
            pageData.image = req.file.filename;
        }
        const id = await commonModel.insertData("page", pageData);
        if (id) {
            return res.status(200).json({
                success: true,
                message: "Page added successfully.",
            });
        }
        return res.status(400).json({
            success: false,
            message: "Page Insert Failed.",
        });
 
    } catch (err) {
        req.flash("error", err.message);
        return res.redirect("/admin/page/add");
    }
};

exports.softDeletePage = async (req, res) => {
    try {
        const id = req.params.id;
        // mark as deleted
        const affected = await commonModel.updateData('page', { isdelete: '1' }, { id: id });
        req.flash('success', 'Page deleted successfully');
        return res.redirect('/admin/page/list');
    } catch (err) {
        console.error('Delete Page Error:', err);
        req.flash('error', 'Unable to delete page');
        return res.redirect('/admin/page/list');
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

exports.updatePageWeb = async (req, res) => {
    try {
        const id = req.body.id;
        let pageData = {};
        pageData.name = req.body.page_name;
        pageData.url_part = req.body.page_url;
        pageData.content = req.body.content;
        pageData.status = req.body.status;
        if (req.file) {
            pageData.image = req.file.filename;
        }

        const affected = await commonModel.updateData('page', pageData, { id: id });
        req.flash('success', 'Page updated successfully');
        return res.redirect('/admin/page/list');
    } catch (err) {
        console.error('Update Page Error:', err);
        req.flash('error', err.message);
        return res.redirect('/admin/page/edit/' + (req.body.id || ''));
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
    try {
        const id = req.body.id;
        let pageData = {};
        pageData.name = req.body.page_name;
        pageData.url_part = req.body.page_url;
        pageData.content = req.body.content;
        pageData.status = req.body.status;
        pageData.seo_title = req.body.seo_title;
        pageData.seo_meta = req.body.seo_meta;
        pageData.seo_keyword = req.body.seo_keyword;
        if (req.file) {
            pageData.image = req.file.filename;
        }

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

exports.hardDeletePage = async (req, res) => {

    const id = req.params.id;
    await commonModel.Del("page", { id: id });
    req.flash("success", "Page deleted successfully.");
    res.redirect("/admin/page/list");
};
exports.faqlist = async (req, res) => {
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
//CREATE BELOW COMMON FUNCTION

/* await commonModel.add(table, data);
await commonModel.update(table, data, where);
await commonModel.delete(table, where);
await commonModel.getRow(table, where);
await commonModel.getAll(table);
await commonModel.exists(table, where);
await commonModel.count(table, where); */