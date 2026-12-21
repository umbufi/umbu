# Try Umbu on Stellar Testnet

Use three separate browser profiles. Open Atlas Trading and Lumen Studio in [TroqPay](https://troqpay-app-testnet.up.railway.app/) and Northwind Supply in [Demo Neobank](https://reference-client-testnet.up.railway.app/). Set a unique Umbu tag for each company. New accounts receive test USDC.

1. In Atlas's TroqPay, select **Add** in **Add your balance to Umbu** and confirm with **Add to Umbu**.
2. In Northwind's app, select **Request**. Leave **Who pays** blank, enter 250 USDC and `INV-2031`, and choose an expiry. Select **Create link** and copy it.
3. In Atlas's app, select **Pay**, paste the link in **Have a payment link?**, and select **Open**. Check the amount and fee, then select **Pay with Umbu**.
4. Open **View receipt** in Atlas's activity and select **Share proof of payment**. In Northwind's activity, select **Share receipt** for `INV-2031`. Compare the links in a browser profile without an Umbu account. Both show Umbu's confirmation and the same clickable Stellar Testnet transaction hash. Northwind's link also includes its proof of receipt.
5. In Lumen's TroqPay, select **Charge**, enter Northwind's tag in **Who pays**, and request 100 USDC with reference `INV-77`. Northwind opens the charge under **Requests to pay** and pays from its received balance. It can select **View receipt**, then **Share receipt**, to share its outgoing payment. Lumen can share proof of receipt from its own activity.

To send a payment directly, open **Pay a tag** and enter the recipient's Umbu tag, amount, and reference. Each party can share its receipt once the payment is confirmed.
