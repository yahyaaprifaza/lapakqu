import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import session from "express-session";
import FileStore from "session-file-store";
import bcrypt from "bcrypt";
import claimRoutes from "./routes/claim.js";

import authRoutes from "./routes/auth.js";
import imeiRoutes from "./routes/imei.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FileStoreSession = FileStore(session);
const app = express();
const claimedCanva = [];

// middleware penting
app.use(express.urlencoded({ extended: true }));
app.use(express.json());


app.use(
  session({
    store: new FileStoreSession({
      path: "./sessions",
      ttl: 60 * 60 * 24 * 30, // 30 hari (detik)
      retries: 0
    }),
    secret: "rahasia-ini-bebas",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 30 // 30 hari
    }
  })
);

// view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// static
app.use(express.static(path.join(__dirname, "public")));

// routes
app.use("/", authRoutes);
app.use("/imei", imeiRoutes);
app.use("/", claimRoutes);

// home
app.get("/", (req, res) => {
  res.render("home");
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
