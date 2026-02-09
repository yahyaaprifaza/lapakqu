import express from "express";
import { SumshiiySawer } from "saweria-createqr";
import db from "../config/db.js";
import axios from "axios";

const router = express.Router();

/* =========================
   GET /imei
========================= */
router.get("/", (req, res) => {
  if (!req.session.user) return res.render("imei-guest");

  res.render("imei", {
    user: req.session.user,
  });
});

/* =========================
   POST /imei/confirm
========================= */
router.post("/confirm", async (req, res) => {
  const baseAmount = 1000;

  await db.read();

  // 🔥 FILTER AMAN (biar ga error lagi)
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = db.data.orders.filter(
    o => typeof o.created_at === "string" && o.created_at.startsWith(today)
  );

  // 🔢 angka unik 1–99
  const { service_fee, total_paid } =
    generateUniqueAmount(baseAmount, todayOrders);

  const trxId = "LPQSVC" + Date.now();

  const STATIC_QRIS =
    "00020101021126670016COM.NOBUBANK.WWW01189360050300000879140214324385517261560303UMI51440014ID.CO.QRIS.WWW0215ID20254114129140303UMI5204541153033605802ID5920TATI STORE OK24863186006BEKASI61051711162070703A016304F68B";

  // 🧾 QRIS DINAMIS (ADA NOMINAL)
  const dynamicQris = createDynamicQris(STATIC_QRIS, total_paid);

  const order = {
    id: trxId,
    userId: req.session.user.id,
    name: req.session.user.name,
    phone: req.session.user.phone,
    imei: req.body.imei,
    firmware: req.body.firmware,
    amount: baseAmount,
    service_fee,
    total_paid,
    qr_string: dynamicQris,
    status: "waiting_payment",
    created_at: new Date().toISOString(),
    expired_at: Date.now() + 5 * 60 * 1000
  };

  db.data.orders.push(order);
  await db.write();

  res.redirect(`/imei/trx/${trxId}`);
});

/* =========================
   GET /imei/trx/:id
========================= */
router.get("/trx/:id", async (req, res) => {
  await db.read();

  const order = db.data.orders.find((o) => o.id === req.params.id);
  if (!order) return res.send("Transaksi tidak ditemukan");

  // pastikan number
  const amount = Number(order.amount);
  const totalPaid = Number(order.total_dibayar || order.total_paid);

  // hitung biaya layanan
  order.service_fee = totalPaid - amount;
  order.total_paid = totalPaid;

  res.render("imei-trx", { order });
});

/* =========================
   GET /imei/trx/:id/check
========================= */
router.get("/trx/:id/check", async (req, res) => {
  await db.read();
  const order = db.data.orders.find((o) => o.id === req.params.id);

  if (!order) return res.json({ status: "not_found" });

  // 🔥 PENTING: JANGAN EXPIRED KALO SUDAH BAYAR
  if (order.status !== "waiting_payment") {
    return res.json({
      status: order.status,
      payment_status: "Paid",
    });
  }

  // cek expired
  if (Date.now() > order.expired_at) {
    order.status = "expired";
    await db.write();
    return res.json({ status: "expired" });
  }

  try {
    const response = await axios.post(
      "https://app.orderkuota.com/api/v2/qris/mutasi/2486318",
      {
        app_reg_id:
          "dOOjj_s2SayYD7DieAPXtw:APA91bHElpAcwXyAstIZPJCmCi_1GKABva4UXsMfaH9Thl7M7VuwKRkVJvDkdjLPcLbCGX37ef18JzBYJp5jDFjQ_WCX1gSjERt5FFgiJxi1IrfrSrn5Oek",
        phone_uuid: "dOOjj_s2SayYD7DieAPXtw",
        phone_model: "XIG02",
        "requests[qris_history][keterangan]": "",
        "requests[qris_history][jumlah]": "",
        phone_android_version: "13",
        app_version_code: "250327",
        auth_username: "moonsp0511",
        "requests[qris_history][page]": "1",
        auth_token: "2486318:cXxbw4JoELn2GqUu7rjiOV8ktHylWIav",
        app_version_name: "25.03.27",
        ui_mode: "light",
        "requests[qris_history][dari_tanggal]": "",
        "requests[0]": "account",
        "requests[qris_history][ke_tanggal]": "",
      },
      {
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "user-agent": "okhttp/4.12.0",
        },
      }
    );

    const results = response.data?.qris_history?.results;
    if (!results || !results.length) {
      return res.json({ status: "waiting_payment" });
    }

    const latest = results[0];
    const kredit = parseInt(latest.kredit.replace(/\D/g, ""));

    if (kredit === order.total_paid) {
      order.status = "process";
      order.paid_at = new Date().toISOString();
      await db.write();

      return res.json({
        status: "process",
        payment_status: "Paid",
      });
    }

    res.json({ status: "waiting_payment" });
  } catch (e) {
    res.json({ status: "error" });
  }
});

/* =========================
   GET /imei/orders
========================= */
router.get("/orders", async (req, res) => {
  if (!req.session.user) return res.redirect("/imei");

  await db.read();

  const orders = db.data.orders
    .filter(o => o.userId === req.session.user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  res.render("imei-orders", {
    user: req.session.user,
    orders
  });
});


function generateUniqueAmount(baseAmount, ordersToday) {
  const used = ordersToday
    .map(o => o.service_fee)
    .filter(n => typeof n === "number");

  let unique = 1;
  while (used.includes(unique)) {
    unique++;
    if (unique > 354) throw new Error("Angka unik hari ini habis");
  }

  return {
    service_fee: unique,
    total_paid: baseAmount + unique
  };
}

function createDynamicQris(staticQris, amount) {
  // hapus CRC lama (6304XXXX)
  let payload = staticQris.replace(/6304.{4}$/, "");

  const amountStr = amount.toString();
  const amountTag = `54${amountStr.length
    .toString()
    .padStart(2, "0")}${amountStr}`;

  payload += amountTag;

  const crc = crc16(payload + "6304");
  return payload + "6304" + crc;
}

function crc16(payload) {
  let crc = 0xFFFF;
  for (let c of payload) {
    crc ^= c.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}


export default router;
