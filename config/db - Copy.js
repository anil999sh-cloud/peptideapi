const mysql = require("mysql2");

const connection = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "",
    database: "aftech",
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = connection.promise();