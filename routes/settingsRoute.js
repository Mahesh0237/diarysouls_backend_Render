const express = require('express');
const router = express.Router();

const settingsController = require('../controllers/settingsController');

router.get('/getcompanyinfo', settingsController.getCompanyInfo);
router.post('/updatecompanyinfo', settingsController.updateCompanyInfo);
router.get('/getcompanylogos', settingsController.getCompanyLogos);
router.post('/updatelogos', settingsController.updateLogos);
router.post('/updatesocialmedialinks', settingsController.updateSocialMediaLinks);
router.get('/getsocialmedialinks', settingsController.getSocialMediaLinks);
router.get('/getallcompnayinfo', settingsController.getAllCompnayInfo);
router.post('/addcategory', settingsController.addCategory);
router.get('/getallcategories', settingsController.getAllCaregories);
router.get('/getsinglecategory', settingsController.getSingleCategory);
router.post('/editcategory', settingsController.editCategory);
router.post('/deletecategory', settingsController.deleteCategory)

module.exports = router;