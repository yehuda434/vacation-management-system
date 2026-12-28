import { Router } from 'express';
import { likeVacation, unlikeVacation } from '../controllers/likes.controller.js';
import {
  createVacation,
  deleteVacation,
  getVacationById,
  getVacationImage,
  getVacations,
  updateVacation,
} from '../controllers/vacations.controller.js';
import {
  verifyAdmin,
  verifyLoggedIn,
  verifyRegularUser,
} from '../middlewares/auth.middleware.js';
import { uploadVacationImage } from '../middlewares/upload.middleware.js';

export const vacationsRouter = Router();

// Public endpoint to serve cover images stored on the server
vacationsRouter.get('/images/:imageName', getVacationImage);

// Authenticated routes
vacationsRouter.get('/', verifyLoggedIn, getVacations);
vacationsRouter.get('/:id', verifyLoggedIn, verifyAdmin, getVacationById);

// Admin CRUD routes
vacationsRouter.post(
  '/',
  verifyLoggedIn,
  verifyAdmin,
  uploadVacationImage.single('image'),
  createVacation
);
vacationsRouter.put(
  '/:id',
  verifyLoggedIn,
  verifyAdmin,
  uploadVacationImage.single('image'),
  updateVacation
);
vacationsRouter.delete('/:id', verifyLoggedIn, verifyAdmin, deleteVacation);

// Regular user Like / Unlike routes (strictly blocked for Admins)
vacationsRouter.post('/:id/like', verifyLoggedIn, verifyRegularUser, likeVacation);
vacationsRouter.delete('/:id/like', verifyLoggedIn, verifyRegularUser, unlikeVacation);
