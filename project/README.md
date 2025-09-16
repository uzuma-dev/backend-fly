# MongoDB WhatsApp Backend

A Node.js backend application for managing n8n chat histories with MongoDB Atlas integration and WhatsApp API support.

## Features

- 🗄️ MongoDB Atlas integration with existing n8n_chat_histories collection
- 💬 Chat and message management compatible with n8n structure
- 📱 WhatsApp Business API integration
- 🛡️ Security middleware (Helmet, CORS, Rate Limiting)
- ✅ Input validation and sanitization
- 📝 Comprehensive error handling
- 🔍 Pagination support
- 📊 Health check endpoint

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   - Copy `.env.example` to `.env`
   - Update the MongoDB connection string and WhatsApp API credentials

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Health check:**
   Visit `http://localhost:3000/health` to verify the server is running

## API Endpoints

### Chats

- `GET /api/chats` - Get all chats
  - Query parameters: `page`, `limit`, `sessionId`
  - Returns: Array of chat objects with pagination

- `GET /api/chats/:chatId/messages` - Get messages for a specific chat  
  - Query parameters: `page`, `limit`
  - Returns: Array of messages with chat info and pagination

- `POST /api/chats/:chatId/messages` - Create a new message
  - Body: `{ content: string, sessionId: string }`
  - Returns: Created message object
  - Automatically sends message via WhatsApp API

## Environment Variables

```env
# MongoDB Configuration
MONGODB_CONNECTION_STRING=mongodb+srv://username:password@cluster.mongodb.net/test

# Server Configuration
PORT=3000
NODE_ENV=development

# WhatsApp API Configuration
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
WHATSAPP_ACCESS_TOKEN=your-whatsapp-access-token
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
```

## Database Schema

### n8n_chat_histories Collection Structure
```javascript
{
  _id: ObjectId,
  sessionId: String (required, indexed), // e.g., "573127142928"
  __v: Number, // Mongoose version key
  messages: [
    {
      _id: ObjectId,
      type: 'human' | 'ai',
      data: {
        content: String,
        additional_kwargs: Object,
        response_metadata: Object,
        tool_calls: Object (optional)
      }
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```

**Note**: This backend works with the existing n8n chat histories structure. Messages are stored as embedded documents within each chat document, following the n8n format exactly.

## WhatsApp Integration

The backend automatically sends messages through the WhatsApp Business API when new messages are created. Make sure to:

1. Set up a WhatsApp Business Account
2. Get your Phone Number ID and Access Token
3. Configure the environment variables

## Error Handling

The application includes comprehensive error handling:
- Validation errors (400)
- Not found errors (404) 
- Database errors (handled appropriately)
- WhatsApp API errors (logged but don't fail message creation)

## Security Features

- Helmet.js for security headers
- CORS configuration
- Rate limiting (100 requests per 15 minutes)
- Input validation and sanitization
- Environment-based CORS origins

## Development

```bash
# Development with auto-reload
npm run dev

# Production
npm start
```

## Frontend Integration

Set this environment variable in your frontend:
```env
VITE_API_BASE_URL=http://localhost:3000
```

Then use the API endpoints from your frontend application.