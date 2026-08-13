const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const BLOGS_FILE = path.join(DATA_DIR, "blogs.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]");
if (!fs.existsSync(BLOGS_FILE)) fs.writeFileSync(BLOGS_FILE, "[]");

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return [];
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function makeToken() {
  return crypto.randomBytes(24).toString("hex");
}

// Simple in-memory token store for this beginner/intermediate module.
const sessions = new Map();

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "InkSpace API is running." });
});

// Register
app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "Name, email and password are required."
    });
  }

  const users = readJson(USERS_FILE);
  const normalizedEmail = email.trim().toLowerCase();

  if (users.some(user => user.email === normalizedEmail)) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists."
    });
  }

  const user = {
    id: Date.now().toString(),
    name: name.trim(),
    email: normalizedEmail,
    password: hashPassword(password),
    createdAt: new Date().toISOString()
  };

  users.push(user);
  writeJson(USERS_FILE, users);

  res.status(201).json({
    success: true,
    message: "Registration successful.",
    user: { id: user.id, name: user.name, email: user.email }
  });
});

// Login
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const users = readJson(USERS_FILE);
  const normalizedEmail = (email || "").trim().toLowerCase();

  const user = users.find(
    item => item.email === normalizedEmail && item.password === hashPassword(password || "")
  );

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password."
    });
  }

  const token = makeToken();
  sessions.set(token, user.id);

  res.json({
    success: true,
    message: "Login successful.",
    token,
    user: { id: user.id, name: user.name, email: user.email }
  });
});

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token || !sessions.has(token)) {
    return res.status(401).json({
      success: false,
      message: "Authentication required. Please log in."
    });
  }

  req.userId = sessions.get(token);
  next();
}

// Get blogs
app.get("/api/blogs", (req, res) => {
  const blogs = readJson(BLOGS_FILE).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  res.json({ success: true, blogs });
});

// Create blog
app.post("/api/blogs", auth, (req, res) => {
  const { title, category, content } = req.body;

  if (!title || !category || !content) {
    return res.status(400).json({
      success: false,
      message: "Title, category and content are required."
    });
  }

  const users = readJson(USERS_FILE);
  const user = users.find(item => item.id === req.userId);

  const blogs = readJson(BLOGS_FILE);
  const blog = {
    id: Date.now().toString(),
    title: title.trim(),
    category: category.trim(),
    content: content.trim(),
    author: user ? user.name : "InkSpace User",
    authorId: req.userId,
    createdAt: new Date().toISOString()
  };

  blogs.push(blog);
  writeJson(BLOGS_FILE, blogs);

  res.status(201).json({
    success: true,
    message: "Blog created successfully.",
    blog
  });
});

app.get("/api/blogs/:id", (req, res) => {
  const blogs = readJson(BLOGS_FILE);
  const blog = blogs.find(item => item.id === req.params.id);

  if (!blog) {
    return res.status(404).json({ success: false, message: "Blog not found." });
  }

  res.json({ success: true, blog });
});

app.use(express.static(__dirname));

app.listen(PORT, () => {
  console.log(`InkSpace server running at http://localhost:${PORT}`);
  console.log(`API health check: http://localhost:${PORT}/api/health`);
});
