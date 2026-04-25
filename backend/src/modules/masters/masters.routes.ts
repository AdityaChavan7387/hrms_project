import { Router } from 'express';
import { authenticate, authorize } from '../../common/middleware/auth';
import {
  // Departments
  getDepartments, createDepartment, updateDepartment,
  // Designations
  getDesignations, createDesignation, updateDesignation,
  // Locations
  getLocations, createLocation, updateLocation,
  // Shifts
  getShifts, createShift, updateShift,
  // Holidays
  getHolidays, createHoliday, deleteHoliday,
  // Leave Types
  getLeaveTypes, createLeaveType, updateLeaveType,
  // Salary Structures
  getSalaryStructures, createSalaryStructure,
} from './masters.controller';

const router = Router();
router.use(authenticate);

// Departments
router.get('/departments', getDepartments);
router.post('/departments', authorize('HR', 'ADMIN'), createDepartment);
router.put('/departments/:id', authorize('HR', 'ADMIN'), updateDepartment);

// Designations
router.get('/designations', getDesignations);
router.post('/designations', authorize('HR', 'ADMIN'), createDesignation);
router.put('/designations/:id', authorize('HR', 'ADMIN'), updateDesignation);

// Locations
router.get('/locations', getLocations);
router.post('/locations', authorize('HR', 'ADMIN'), createLocation);
router.put('/locations/:id', authorize('HR', 'ADMIN'), updateLocation);

// Shifts
router.get('/shifts', getShifts);
router.post('/shifts', authorize('HR', 'ADMIN'), createShift);
router.put('/shifts/:id', authorize('HR', 'ADMIN'), updateShift);

// Holidays
router.get('/holidays', getHolidays);
router.post('/holidays', authorize('HR', 'ADMIN'), createHoliday);
router.delete('/holidays/:id', authorize('HR', 'ADMIN'), deleteHoliday);

// Leave Types
router.get('/leave-types', getLeaveTypes);
router.post('/leave-types', authorize('HR', 'ADMIN'), createLeaveType);
router.put('/leave-types/:id', authorize('HR', 'ADMIN'), updateLeaveType);

// Salary Structures
router.get('/salary-structures', authorize('HR', 'ADMIN'), getSalaryStructures);
router.post('/salary-structures', authorize('HR', 'ADMIN'), createSalaryStructure);

export default router;