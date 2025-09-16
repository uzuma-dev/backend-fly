import express from 'express';
import { body, param, validationResult } from 'express-validator';
import { 
  getChats, 
  getChatMessages, 
  createMessage,
  createChat
} from '../controllers/chatController.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// GET /api/chats - Get all chats
router.get('/', getChats);

// POST /api/chats - Create new chat
router.post(
  '/',
  [
    body('sessionId')
      .notEmpty()
      .withMessage('Session ID is required')
      .trim()
      .escape()
  ],
  validate,
  createChat
);

// GET /api/chats/:chatId/messages - Get messages for a specific chat
router.get(
  '/:chatId/messages',
  [
    param('chatId').isMongoId().withMessage('Invalid chat ID format')
  ],
  validate,
  getChatMessages
);

// POST /api/chats/:chatId/messages - Create a new message
router.post(
  '/:chatId/messages',
  [
    param('chatId').isMongoId().withMessage('Invalid chat ID format'),
    body('content')
      .notEmpty()
      .withMessage('Content is required')
      .isLength({ min: 1, max: 4096 })
      .withMessage('Content must be between 1 and 4096 characters'),
    body('sessionId')
      .notEmpty()
      .withMessage('Session ID is required')
      .trim()
      .escape()
  ],
  validate,
  createMessage
);

export default router;