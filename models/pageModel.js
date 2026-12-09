 
const db = require("../config/db");

async function getAllPages() {
    const [rows] = await db.query("SELECT * FROM page ORDER BY id DESC");
    return rows;
}

module.exports = {
    getAllPages
};

exports.insertPage = (data) => {

    return new Promise((resolve, reject) => {

        const sql = `
            INSERT INTO pages
            (page_name,page_url,description)
            VALUES (?,?,?)
        `;

        db.query(sql,
        [
            data.page_name,
            data.page_url,
            data.description
        ],
        (err, result) => {

            if(err)
                reject(err);

            resolve(result);

        });

    });

};