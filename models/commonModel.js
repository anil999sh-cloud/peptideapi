const db = require("../config/db");

/*************** INSERT DATA **************************/
// GET ALL RECORD
exports.getAllData = async (table, where = {}) => {

    let sql = `SELECT * FROM ${table}`;
    let values = [];

    if (Object.keys(where).length > 0) {
        const conditions = Object.keys(where)
            .map(key => `${key} = ?`)
            .join(" AND ");

        sql += ` WHERE ${conditions}`;
        values = Object.values(where);
    }
/* console.log("SQL :", sql);
console.log("Values :", values); */
    const [rows] = await db.execute(sql, values);
    return rows;
};

exports.getSumColumnData = async (table, column, where = {}) => {

    let sql = `SELECT COALESCE(SUM(${column}), 0) AS total FROM ${table}`;
    let values = [];

    if (Object.keys(where).length > 0) {
        const conditions = Object.keys(where)
            .map(key => `${key} = ?`)
            .join(" AND ");

        sql += ` WHERE ${conditions}`;
        values = Object.values(where);
    }

    const [rows] = await db.execute(sql, values);

    return Number(rows[0].total);
};
exports.getCountTableRow = async (table, where = {}) => {

    let sql = `SELECT COUNT(*) AS total FROM ${table}`;
    let values = [];

    if (Object.keys(where).length > 0) {
        const conditions = Object.keys(where)
            .map(key => `${key} = ?`)
            .join(" AND ");

        sql += ` WHERE ${conditions}`;
        values = Object.values(where);
    }

    const [rows] = await db.execute(sql, values);

    return Number(rows[0].total);
};
  exports.getAllDataColumnby = async (
    table,
    where = {},
    orderBy = "id",
    order = "ASC",
    columns = ["*"]
) => {
    // SELECT columns
    const selectColumns = columns.join(", ");
    let sql = `SELECT ${selectColumns} FROM ${table}`;
    let values = [];
    // WHERE
    if (Object.keys(where).length > 0) {
        const conditions = Object.keys(where)
            .map(key => `${key} = ?`)
            .join(" AND ");

        sql += ` WHERE ${conditions}`;
        values = Object.values(where);
    }

    // ORDER BY
    const allowedOrderColumns = [];
    if (!allowedOrderColumns.includes(orderBy)) {
        orderBy = "id";
    }
    order = order.toUpperCase() === "DESC" ? "DESC" : "ASC";
    sql += ` ORDER BY ${orderBy} ${order}`;
    //console.log("SQL:", sql);
    const [rows] = await db.execute(sql, values);
    return rows;
};

// GET SINGLE COLUMN ROW
 exports.getSingleDataColumnby = async (
    table,
    where = {},
    columns = ["*"]
) => {
    const selectColumns = columns.join(", ");
    let sql = `SELECT ${selectColumns} FROM ${table}`;
    let values = [];
    // WHERE
    if (Object.keys(where).length > 0) {
        const conditions = Object.keys(where)
            .map(key => `${key} = ?`)
            .join(" AND ");

        sql += ` WHERE ${conditions}`;
        values = Object.values(where);
    }
    sql += ` LIMIT 1`;
    const [rows] = await db.execute(sql, values);
    return rows[0] || null;
};

exports.getAllDataOrderbyIN = async (
    table,
    where = {},
    orderBy = "id",
    order = "ASC",
    columns = ["*"]
) => {

    let sql = `SELECT ${columns.join(", ")} FROM ${table}`;
    let values = [];

    // WHERE conditions
    if (Object.keys(where).length > 0) {

        const conditions = Object.keys(where).map(key => {

            if (Array.isArray(where[key])) {
                values.push(...where[key]);

                return `${key} IN (${where[key].map(() => "?").join(", ")})`;
            }

            values.push(where[key]);

            return `${key} = ?`;

        }).join(" AND ");

        sql += ` WHERE ${conditions}`;
    }

    // Allowed columns
    const allowedOrderColumns = ["id", "insert_date"];

    if (!allowedOrderColumns.includes(orderBy)) {
        orderBy = "id";
    }

    // Allowed direction
    order = order.toUpperCase() === "DESC" ? "DESC" : "ASC";

    sql += ` ORDER BY ${orderBy} ${order}`;

    console.log("SQL:", sql);
    console.log("Values:", values);

    const [rows] = await db.execute(sql, values);

    return rows;
};
exports.getAllDataOrderby = async (table, where = {}, orderBy = "id", order = "ASC") => {

    let sql = `SELECT * FROM ${table}`;
    let values = [];
    // WHERE
    if (Object.keys(where).length > 0) {
        const conditions = Object.keys(where)
            .map(key => `${key} = ?`)
            .join(" AND ");

        sql += ` WHERE ${conditions}`;
        values = Object.values(where);
    }
    // Allowed columns
    const allowedOrderColumns = ["id", "insert_date"];
    if (!allowedOrderColumns.includes(orderBy)) {
        orderBy = "id";
    }
    // Allowed direction
    order = order.toUpperCase() === "DESC" ? "DESC" : "ASC";
    sql += ` ORDER BY ${orderBy} ${order}`;
      console.log("SQL :", sql);
    console.log("Values :", values);
    const [rows] = await db.execute(sql, values);
    return rows;
};

// ALL DATA WHERE IN
exports.AllRecordWithWhereIN = async (table, loadids, orderby) => {

    const ids = loadids
        .split(",")
        .map(id => id.trim())
        .filter(id => id !== "");

    const placeholders = ids.map(() => "?").join(", ");

    const sql = `
        SELECT *
        FROM ${table}
        WHERE status = ?
        AND page_type IN (${placeholders})
        ORDER BY ${orderby} ASC
    `;

    const values = ["Active", ...ids];

    /* console.log("SQL :", sql);
    console.log("Values :", values); */

    const [rows] = await db.execute(sql, values);

    return rows;
};

// Single data
exports.getSingleData = async (table, where = {}) => {

    let sql = `SELECT * FROM ${table}`;
    let values = [];

    if (Object.keys(where).length > 0) {
        const conditions = Object.keys(where)
            .map(key => `${key} = ?`)
            .join(" AND ");

        sql += ` WHERE ${conditions}`;
        values = Object.values(where);
    }

    sql += " LIMIT 1";
/* console.log("SQL :", sql);
console.log("Values :", values); */
    const [rows] = await db.execute(sql, values);
    return rows.length > 0 ? rows[0] : null;
};

// INSERT DATA
exports.insertData = async (table, data) => {
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => "?").join(",");
    const sql = `INSERT INTO ${table}(${columns.join(",")})VALUES (${placeholders})`;
    const [result] = await db.execute(sql, values);
    return result.insertId;
};

// UPDATE DATA
exports.updateData = async (table, data, where) => {
    const setColumns = Object.keys(data).map(key => `${key} = ?`).join(", ");
    const setValues = Object.values(data);
    const whereKey = Object.keys(where)[0];
    const whereValue = where[whereKey];
    const sql = `UPDATE ${table} SET ${setColumns} WHERE ${whereKey} = ?`;
    const [result] = await db.execute(sql, [...setValues, whereValue]);
    return result.affectedRows;
};
exports.updateallWhereData = async (table, data, where) => {

    const setColumns = Object.keys(data)
        .map(key => `${key} = ?`)
        .join(", ");

    const setValues = Object.values(data);

    const whereConditions = Object.keys(where)
        .map(key => `${key} = ?`)
        .join(" AND ");

    const whereValues = Object.values(where);

    const sql = `
        UPDATE ${table}
        SET ${setColumns}
        WHERE ${whereConditions}
    `;

    const params = [...setValues, ...whereValues];

    // Print SQL and values
 //   console.log("SQL QUERY:", sql);
   // console.log("SQL PARAMS:", params);

    const [result] = await db.execute(sql, params);

    return result.affectedRows;
};
exports.Del = async (table, where) => {

    const key = Object.keys(where)[0];
    const value = where[key];
    const sql = `DELETE FROM ${table} WHERE ${key} = ?`;
    const [result] = await db.execute(sql, [value]);
    return result.affectedRows;
};

exports.delMultipleWhere = async (table, where) => {
    const keys = Object.keys(where);

    const conditions = keys.map(key => `${key} = ?`).join(" AND ");
    const values = keys.map(key => where[key]);

    const sql = `DELETE FROM ${table} WHERE ${conditions}`;

    //console.log("SQL:", sql);
    //console.log("Values:", values);

    const [result] = await db.execute(sql, values);

    return result.affectedRows;
};


exports.getFooterMenuList = async () => {

    const sql = `
        SELECT name, url_part, footer_type
        FROM page
        WHERE status = ?
        AND footer_type IN (1, 2, 3)
        ORDER BY footer_position ASC
    `;
//console.log("SQL:", sql);
    const [rows] = await db.execute(sql, ['Active']);

    return rows;
};