const express = require('express');
const router = express.Router();

const dbbackupFileController = require('../controllers/dbbackupFileController');
router.post('/chats', dbbackupFileController.chats)
router.post('/commentlikes', dbbackupFileController.commentlikes)
router.post('/companyinfo', dbbackupFileController.companyinfo)
router.post('/diaries', dbbackupFileController.diaries)
router.post('/diarycategories', dbbackupFileController.diarycategories)
router.post('/diarycomments', dbbackupFileController.diarycomments)
router.post('/diaryinvitations', dbbackupFileController.diaryinvitations)
router.post('/diarylikes', dbbackupFileController.diarylikes)
router.post('/diarypageviews', dbbackupFileController.diarypageviews)
router.post('/diarypages', dbbackupFileController.diarypages)
router.post('/enquires', dbbackupFileController.enquires)
router.post('/followeddiaries', dbbackupFileController.followeddiaries)
router.post('/rolepermissions', dbbackupFileController.rolepermissions)
router.post('/roles', dbbackupFileController.roles)
router.post('/singlediarypagelikes', dbbackupFileController.singlediarypagelikes)
router.post('/subscriptiondiaries', dbbackupFileController.subscriptiondiaries)
router.post('/team', dbbackupFileController.team)
router.post('/usernotification', dbbackupFileController.usernotifications)
router.post('/users', dbbackupFileController.users)
module.exports = router;