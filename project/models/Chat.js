import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['human', 'ai'],
    required: true
  },
  data: {
    content: {
      type: String,
      required: true
    },
    additional_kwargs: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    response_metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    tool_calls: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    }
  }
}, {
  _id: true, // Mantener _id automático para cada mensaje
  timestamps: false
});

const chatSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true,
    trim: true
  },
  messages: [messageSchema],
  __v: {
    type: Number,
    default: 0
  }
}, {
  timestamps: { 
    createdAt: 'createdAt', 
    updatedAt: 'updatedAt' 
  },
  versionKey: '__v',
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual para obtener el último mensaje
chatSchema.virtual('lastMessage').get(function() {
  if (this.messages && this.messages.length > 0) {
    const lastMsg = this.messages[this.messages.length - 1];
    return lastMsg.data.content;
  }
  return '';
});

// Virtual para contar mensajes
chatSchema.virtual('messageCount').get(function() {
  return this.messages ? this.messages.length : 0;
});

// Índices para mejor rendimiento
chatSchema.index({ sessionId: 1, updatedAt: -1 });
chatSchema.index({ 'messages.type': 1 });

// Usar la colección exacta n8n_chat_histories
export default mongoose.model('Chat', chatSchema, 'n8n_chat_histories');