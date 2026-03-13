const express = require("express");
const router = express.Router();

const adminDashboardController = require('../controllers/adminDashboardController')

router.get('/getalluserscount', adminDashboardController.getAllUserscount)
router.get('/getlatestdiarycomments', adminDashboardController.getLatestDiaryComments)
router.get('/getlatestenquires', adminDashboardController.getLatestEnquires)
router.get('/getlatestdiaries', adminDashboardController.getLatestDiarys)

module.exports = router;