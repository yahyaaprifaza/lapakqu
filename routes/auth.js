import express from "express";
import bcrypt from "bcrypt";
import db from "../config/db.js";

const router = express.Router();

// ================= LOGIN PAGE =================
router.get("/login", (req, res) => {
  if (req.session.user) return res.redirect("/imei");
  res.render("login");
});

// ================= REGISTER PAGE =================
router.get("/register", (req, res) => {
    if (req.session.user) return res.redirect("/imei");
  res.render("register");
});

// ================= REGISTER PROCESS =================
router.post("/register", async (req, res) => {
  const { name, phone, password } = req.body;

  if (!name || !phone || !password) {
    return res.send("Semua field wajib diisi");
  }

  await db.read();

  const exist = db.data.users.find(u => u.phone === phone);
  if (exist) return res.send("Nomor sudah terdaftar");

  const hash = await bcrypt.hash(password, 10);

  const user = {
    id: Date.now(),
    name,
    phone,
    password: hash
  };

  db.data.users.push(user);
  await db.write();

  // 🔥 AUTO LOGIN
  req.session.user = {
  id: user.id,
  name: user.name,
  phone: user.phone
};

req.session.save(() => {
  res.redirect("/imei");
});
});

// ================= LOGIN PROCESS =================
router.post("/login", async (req, res) => {
  const { phone, password } = req.body;

  await db.read();
  const user = db.data.users.find(u => u.phone === phone);

  if (!user) return res.send("Nomor tidak terdaftar");

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.send("Password salah");

  req.session.user = {
    id: user.id,
    name: user.name,
    phone: user.phone
  };

  // 🔥 WAJIB
  req.session.save(() => {
    res.redirect("/imei");
  });
});


// ================= LOGOUT =================
router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

export default router;
