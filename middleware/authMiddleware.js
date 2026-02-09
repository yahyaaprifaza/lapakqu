export const isLogin = (req, res, next) => {
  if (!req.session.user) {
    return res.redirect("/login");
  }
  next();
};

export const login = async (req, res) => {
  const { phone, password } = req.body;

  // contoh login (nanti diganti DB)
  if (phone === "08123456789" && password === "123") {
    req.session.user = { phone };
    return res.redirect("/imei");
  }

  res.send("Login gagal");
};
