const express = require('express');
const router = express.Router();

const adminWalletController = require("../controllers/adminWalletController")

router.get("/getadminwallettransactions", adminWalletController.GetAdminWalletTransactions)
router.get("/getallpaymenthistory", adminWalletController.getAllPaymentHistory)

module.exports = router;