import { SumshiiySawer } from "saweria-createqr";

async function createQr() {
  const saweria = new SumshiiySawer({
    username: "yahyaaprfzaa"
  });

  const result = await saweria.createPaymentQr(
    250000, // nominal (IDR)
    30     // expired (menit)
  );

  // OUTPUT DEFAULT DARI LIBRARY
  console.log(result);
}

createQr();
