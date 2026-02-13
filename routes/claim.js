import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// lokasi file JSON
const DATA_PATH = path.join(__dirname, "../data/canva-claims.json");

// pastikan folder & file ada
if (!fs.existsSync(path.join(__dirname, "../data"))) {
  fs.mkdirSync(path.join(__dirname, "../data"));
}

if (!fs.existsSync(DATA_PATH)) {
  fs.writeFileSync(DATA_PATH, JSON.stringify([], null, 2));
}

// helper: baca JSON
function readClaims() {
  return JSON.parse(fs.readFileSync(DATA_PATH, "utf-8"));
}

// helper: simpan JSON
function saveClaims(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

// helper: sensor nama (tampil depan & belakang saja)
function censorName(name) {
  if (name.length <= 2) return name; // kalau sangat pendek, tampil apa adanya
  const first = name[0];
  const last = name[name.length - 1];
  const middle = "*".repeat(name.length - 2);
  return `${first}${middle}${last}`;
}

// halaman klaim
router.get("/canva", (req, res) => {
  const claims = readClaims();

  // buat versi tersensor untuk ditampilkan
  const censoredClaims = claims.map(c => ({
    ...c,
    censoredName: censorName(c.name)
  }));

  res.render("canva-claim", { claimedCanva: censoredClaims });
});

router.post("/canva/claim", (req, res) => {
  let { nickname } = req.body;

  if (!nickname) return res.redirect("/canva");

  nickname = nickname.trim();

  // 🔐 VALIDASI: minimal 3 huruf & hanya huruf
  const nameRegex = /^[A-Za-z]+$/; // hanya huruf, tanpa spasi
  // kalau kamu mau IZINKAN SPASI (mis: "Adit Keren"), pakai ini:
  // const nameRegex = /^[A-Za-z ]+$/;

  if (nickname.length < 3 || !nameRegex.test(nickname)) {
    return res.redirect("/canva");
  }

  const claims = readClaims();

  const exists = claims.some(
    c => c.name.toLowerCase() === nickname.toLowerCase()
  );

  if (!exists) {
    const wibTime = new Date().toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "short",
      timeStyle: "medium"
    });

    claims.push({
      name: nickname,
      time: wibTime
    });

    saveClaims(claims);
  }

  return res.redirect(
    "https://www.canva.com/brand/join?token=XNVue_X6JS3Fxbw-jIJJ8g&brandingVariant=edu&referrer=team-invite"
  );
});

export default router;