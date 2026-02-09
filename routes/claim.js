import express from "express";

const router = express.Router();

// sementara pakai array (nanti bisa diganti DB)
const claimedCanva = [];

// halaman utama klaim canva
router.get("/canva", (req, res) => {
  res.render("canva-claim", { claimedCanva });
});

// proses klaim
router.post("/canva/claim", (req, res) => {
  const { nickname } = req.body;

  if (!nickname || nickname.trim() === "") {
    return res.redirect("/canva");
  }

  claimedCanva.push({
    name: nickname.trim(),
    time: new Date().toLocaleString("id-ID")
  });

  res.redirect("/canva");
});

export default router;
