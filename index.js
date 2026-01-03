const express = require("express");
const app = express();
const path = require("path");
const methodOverride = require("method-override");
const connection = require("./db");
const { v4: uuidv4 } = require("uuid");
const session = require("express-session");

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));

app.use(session({
  secret: "notes-secret",
  resave: false,
  saveUninitialized: false
}));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

const port = 8080;

/* ---------------- SIGNUP ---------------- */
app.post("/signup", (req, res) => {
  const { username, email, password } = req.body;
  const id = uuidv4();

  const q =
    "INSERT INTO users (id, username, email, password) VALUES (?, ?, ?, ?)";

  connection.query(q, [id, username, email, password], (err) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.render("signup", {
          message: "Username or Email already exists"
        });
      }
      return res.send("DB error");
    }
    res.redirect("/login");
  });
});

/* ---------------- LOGIN ---------------- */
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const q = "SELECT * FROM users WHERE email = ?";

  connection.query(q, [email], (err, results) => {
    if (err) return res.send("DB error");

    if (results.length === 0) {
      return res.render("login", { message: "User not found" });
    }

    const user = results[0];

    if (user.password !== password) {
      return res.render("login", { message: "Incorrect password" });
    }

    // 🔥 SESSION SET
    req.session.userId = user.id;
    req.session.username = user.username;

    res.redirect("/notes");
  });
});

/* ---------------- NOTES PAGE ---------------- */
app.get("/notes", (req, res) => {
  if (!req.session.userId) {
    return res.redirect("/login");
  }

  const q = "SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC";

  connection.query(q, [req.session.userId], (err, notes) => {
    if (err) return res.send("DB error");

    res.render("notes", {
      username: req.session.username,
      notes
    });
  });
});

/* ---------------- ADD NOTE ---------------- */
app.post("/notes", (req, res) => {
  if (!req.session.userId) {
    return res.redirect("/login");
  }

  const { content } = req.body;

  const q = "INSERT INTO notes (id, content, user_id) VALUES (?, ?, ?)";
  connection.query(q, [uuidv4(), content, req.session.userId], (err) => {
    if (err) return res.send("DB error");
    res.redirect("/notes");
  });
});

/* ---------------- UPDATE NOTE ---------------- */
app.patch("/notes/:id", (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  const q = "UPDATE notes SET content = ? WHERE id = ?";
  connection.query(q, [content, id], (err) => {
    if (err) return res.send("DB error");
    res.redirect("/notes");
  });
});

/* ---------------- DELETE NOTE ---------------- */
app.delete("/notes/:id", (req, res) => {
  const { id } = req.params;

  const q = "DELETE FROM notes WHERE id = ?";
  connection.query(q, [id], (err) => {
    if (err) return res.send("DB error");
    res.redirect("/notes");
  });
});

/* ---------------- LOGOUT ---------------- */
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

/* ---------------- PAGES ---------------- */
app.get("/", (req, res) => res.render("landing"));
app.get("/login", (req, res) => res.render("login", { message: "" }));
app.get("/signup", (req, res) => res.render("signup", { message: "" }));

app.listen(port, () => {
  console.log("Server started on port " + port);
});
