const mysql = require("mysql2");

const connection = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "@Karmuj1",
  database: "notes_app"
});

module.exports = connection;
