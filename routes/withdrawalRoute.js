const express = require('express');
const router = express.Router();

const withdrawalController = require('../controllers/withdrawalController');

router.get('/getallwithdrawals', withdrawalController.getAllWithdrawals);
router.get('/getsinglewithdrawal', withdrawalController.getSingleWithdrawal);
router.post('/updatewithdrawalstatus', withdrawalController.updateWithdrawalStatus);
router.post('/cancelwithdrawalrequest', withdrawalController.cancelWithdrawalRequest);

module.exports = router;