import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true,
    index: true,
    trim: true
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxLength: 4096
  },
  sender: {
    type: String,
    enum: ['user', 'bot'],
    default: 'user',
    required: true
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'document', 'audio', 'video'],
    default: 'text'
  },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'failed'],
    default: 'sent'
  },
  whatsappMessageId: {
    type: String,
    sparse: true // Allows multiple null values
  },
  metadata: {
    phoneNumber: String,
    mediaUrl: String,
    fileName: String,
    fileSize: Number
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted timestamp
messageSchema.virtual('formattedTimestamp').get(function() {
  return this.createdAt.toISOString();
});

// Indexes for better query performance
messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ sessionId: 1, createdAt: -1 });
messageSchema.index({ whatsappMessageId: 1 });

// Puedes cambiar el nombre de la colección aquí
export default mongoose.model('Message', messageSchema, 'messages'); // 'messages' es el nombre de la colección