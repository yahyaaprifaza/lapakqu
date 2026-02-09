import { SumshiiySawer } from "saweria-createqr";

async function checkPayment() {
  const saweria = new SumshiiySawer({
    username: "yahyaaprfzaa"
  });

  const result = await saweria.cekPaymentv2(
    "TRX_ID DARI CREATE" // trx_id dari createPaymentQr
  );

  // OUTPUT DEFAULT DARI LIBRARY
  console.log(result);
}

checkPayment();
