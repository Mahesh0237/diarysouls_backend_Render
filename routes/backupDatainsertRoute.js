const express = require('express');
const router = express.Router();

const backupDatainsertConroller = require('../controllers/backupDatainsertConroller');
router.get('/chats', backupDatainsertConroller.chats)
router.get('/commentlikes', backupDatainsertConroller.commentlikes)
router.get('/companyinfo', backupDatainsertConroller.companyinfo)
router.get('/diaries', backupDatainsertConroller.diaries)
router.get('/diarycategories', backupDatainsertConroller.diarycategories)
router.get('/diarycomments', backupDatainsertConroller.diarycomments)
router.get('/diaryinvitations', backupDatainsertConroller.diaryinvitations)
router.get('/diarylikes', backupDatainsertConroller.diarylikes)
router.get('/diarypageviews', backupDatainsertConroller.diarypageviews)
router.get('/diarypages', backupDatainsertConroller.diarypages)
router.get('/enquires', backupDatainsertConroller.enquires)
router.get('/followeddiaries', backupDatainsertConroller.followeddiaries)
router.get('/rolepermissions', backupDatainsertConroller.rolepermissions)
router.get('/roles', backupDatainsertConroller.roles)
router.get('/singlediarypagelikes', backupDatainsertConroller.singlediarypagelikes)
router.get('/subscriptiondiaries', backupDatainsertConroller.subscriptiondiaries)
router.get('/team', backupDatainsertConroller.team)
router.get('/usernotification', backupDatainsertConroller.usernotifications)
router.get('/users', backupDatainsertConroller.users)
module.exports = router;