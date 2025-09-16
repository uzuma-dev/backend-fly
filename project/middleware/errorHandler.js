import { validationResult } from 'express-validator';

export const errorHandler = (err, req, res, next) => {
  console.error('🔴 Error Details:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Default error response
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = null;

  // Handle different types of errors
  switch (err.name) {
    case 'ValidationError':
      status = 400;
      message = 'Validation error';
      details = Object.values(err.errors).map(error => error.message);
      break;
      
    case 'CastError':
      status = 400;
      message = 'Invalid ID format';
      break;
      
    case 'MongoError':
    case 'MongoServerError':
      if (err.code === 11000) {
        status = 409;
        message = 'Duplicate entry detected';
        const field = Object.keys(err.keyValue)[0];
        details = `${field} already exists`;
      }
      break;
      
    case 'JsonWebTokenError':
      status = 401;
      message = 'Invalid token';
      break;
      
    case 'TokenExpiredError':
      status = 401;
      message = 'Token expired';
      break;
  }

  // Don't expose sensitive error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  res.status(status).json({
    success: false,
    error: message,
    ...(details && { details }),
    ...(isDevelopment && { stack: err.stack }),
    timestamp: new Date().toISOString()
  });
};

export const notFound = (req, res, next) => {
  const error = new Error(`Route not found - ${req.originalUrl}`);
  error.status = 404;
  next(error);
};