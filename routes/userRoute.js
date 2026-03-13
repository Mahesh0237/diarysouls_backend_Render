const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

router.post('/adduser', userController.AddUser);
router.get('/getusers', userController.GetUsers);
router.post('/updateusers', userController.UpdateUser);
router.get('/getsingleuserdata', userController.GetSingleUserData);
router.post('/updateuserpassword', userController.UpdateUserPassword);
router.post('/deleteuser', userController.DeleteUser);
router.post('/updateprofile', userController.updateProfile);
router.get('/searchusers', userController.searchUsers);

router.post('/adduserbankdetails', userController.addUserBankDetails)
router.get('/getalluserbankaccounts', userController.getAllUserBankAccounts)
router.get('/getsinglebankaccountdetails', userController.getSingleBankAccountDetails)
router.post('/edituserbankdetails', userController.editUserBankDetails)

router.get('/getuseramount', userController.getUserAmount)
router.get('/getuserbankaccount', userController.getUserBankAccount)
router.post('/withdrawalrequest', userController.withDrawalRequest)
router.get('/getwithdrawalhistory', userController.getWithdrawalHistory)

module.exports = router;
