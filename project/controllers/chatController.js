import Chat from '../models/Chat.js';
import { sendWhatsAppMessage } from '../services/whatsappService.js';
import { handleError } from '../utils/errorUtils.js';

/**
 * Extrae número de teléfono del sessionId
 * Ajusta esta función según tu formato de sessionId
 */
const extractPhoneFromSession = (sessionId) => {
  // Ejemplo: si sessionId es "573127142928" (número directo)
  // o "whatsapp_573127142928" o cualquier otro formato
  const phoneMatch = sessionId.match(/(\d{10,15})/);
  return phoneMatch ? phoneMatch[1] : null;
};

/**
 * GET /api/chats
 * Retorna array de chats con formato: { _id, sessionId, lastMessage, messageCount, timestamp }
 */
export const getChats = async (req, res) => {
  try {
    const { page = 1, limit = 20, sessionId } = req.query;

    const filter = {};
    if (sessionId) {
      filter.sessionId = sessionId;
    }

    const chats = await Chat.find(filter)
      .select('_id sessionId messages createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    // Transformar al formato requerido
    const transformedChats = chats.map(chat => {
      const lastMessage = chat.messages && chat.messages.length > 0
        ? chat.messages[chat.messages.length - 1].data.content
        : '';

      return {
        _id: chat._id,
        sessionId: chat.sessionId,
        lastMessage: lastMessage,
        messageCount: chat.messages ? chat.messages.length : 0,
        timestamp: chat.updatedAt
      };
    });

    const total = await Chat.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: transformedChats,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalChats: total,
        hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    handleError(res, error, 'Failed to fetch chats');
  }
};

/**
 * GET /api/chats/:chatId/messages
 * Retorna array de mensajes del chat específico
 */
export const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const chat = await Chat.findById(chatId).lean();

    if (!chat) {
      return res.status(404).json({
        success: false,
        error: 'Chat not found'
      });
    }

    const messages = chat.messages || [];
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedMessages = messages.slice(startIndex, endIndex);

    // Transformar mensajes al formato esperado
    const transformedMessages = paginatedMessages.map(msg => ({
      _id: msg._id,
      type: msg.type,
      content: msg.data.content,
      sender: msg.type === 'human' ? 'user' : 'bot', // Compatibilidad
      messageType: 'text',
      createdAt: chat.createdAt, // n8n no tiene timestamp por mensaje
      metadata: {
        additional_kwargs: msg.data.additional_kwargs,
        response_metadata: msg.data.response_metadata,
        tool_calls: msg.data.tool_calls
      }
    }));

    const totalMessages = messages.length;

    res.status(200).json({
      success: true,
      data: transformedMessages,
      chatInfo: {
        _id: chat._id,
        sessionId: chat.sessionId,
        messageCount: totalMessages
      },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalMessages / parseInt(limit)),
        totalMessages: totalMessages,
        hasNextPage: parseInt(page) < Math.ceil(totalMessages / parseInt(limit))
      }
    });

  } catch (error) {
    handleError(res, error, 'Failed to fetch chat messages');
  }
};

/**
 * POST /api/chats/:chatId/messages
 * Crea un nuevo mensaje y lo envía por WhatsApp
 * Body: { content: string, sessionId: string }
 */
export const createMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { content, sessionId } = req.body;

    // Buscar el chat
    let chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({
        success: false,
        error: 'Chat not found'
      });
    }

    // Verificar que el sessionId coincida
    if (chat.sessionId !== sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID does not match chat session'
      });
    }

    // Crear nuevo mensaje con estructura n8n
    const newMessage = {
      type: 'ai',
      data: {
        content: content,
        additional_kwargs: {},
        response_metadata: {}
      }
    };

    // Agregar mensaje al array
    chat.messages.push(newMessage);

    // Guardar el chat actualizado
    const savedChat = await chat.save();

    // Obtener el mensaje recién creado (último en el array)
    const createdMessage = savedChat.messages[savedChat.messages.length - 1];

    // Intentar enviar por WhatsApp
    let whatsappStatus = 'failed';
    let whatsappMessageId = null;

    try {
      const phoneNumber = extractPhoneFromSession(sessionId);

      if (phoneNumber) {
        const whatsappResponse = await sendWhatsAppMessage(content, phoneNumber);

        if (whatsappResponse.success) {
          whatsappStatus = 'sent';
          whatsappMessageId = whatsappResponse.messageId;
        }
      } else {
        console.warn(`Could not extract phone number from sessionId: ${sessionId}`);
      }
    } catch (whatsappError) {
      console.error('WhatsApp sending failed:', whatsappError);
    }

    // Respuesta con el mensaje creado
    res.status(201).json({
      success: true,
      data: {
        _id: createdMessage._id,
        type: createdMessage.type,
        content: createdMessage.data.content,
        sender: 'user', // Compatibilidad
        messageType: 'text',
        status: whatsappStatus,
        createdAt: savedChat.updatedAt,
        whatsappMessageId: whatsappMessageId,
        metadata: {
          additional_kwargs: createdMessage.data.additional_kwargs,
          response_metadata: createdMessage.data.response_metadata
        }
      },
      message: 'Message created successfully'
    });

  } catch (error) {
    handleError(res, error, 'Failed to create message');
  }
};

/**
 * POST /api/chats
 * Crear un nuevo chat si no existe
 * Body: { sessionId: string }
 */
export const createChat = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'sessionId is required'
      });
    }

    // Verificar si ya existe
    const existingChat = await Chat.findOne({ sessionId });

    if (existingChat) {
      return res.status(200).json({
        success: true,
        data: {
          _id: existingChat._id,
          sessionId: existingChat.sessionId,
          messageCount: existingChat.messages.length,
          createdAt: existingChat.createdAt
        },
        message: 'Chat already exists'
      });
    }

    // Crear nuevo chat
    const newChat = new Chat({
      sessionId: sessionId,
      messages: []
    });

    const savedChat = await newChat.save();

    res.status(201).json({
      success: true,
      data: {
        _id: savedChat._id,
        sessionId: savedChat.sessionId,
        messageCount: 0,
        createdAt: savedChat.createdAt
      },
      message: 'Chat created successfully'
    });

  } catch (error) {
    handleError(res, error, 'Failed to create chat');
  }
};