const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');

// Departments
router.get('/departments', doctorController.getDepartments);
router.post('/departments', doctorController.createDepartment);
router.put('/departments/:id', doctorController.updateDepartment);
router.delete('/departments/:id', doctorController.deleteDepartment);

// Doctors
router.get('/doctors', doctorController.getDoctors);
router.get('/doctors/:id', doctorController.getDoctorById);
router.get('/doctors/:id/slots', doctorController.getDoctorSlots);
router.post('/doctors', doctorController.createDoctor);
router.put('/doctors/:id', doctorController.updateDoctor);
router.delete('/doctors/:id', doctorController.deleteDoctor);

module.exports = router;
