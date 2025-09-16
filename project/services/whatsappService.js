import axios from 'axios';

/**
 * Send a message via WhatsApp Business API
 * @param {string} content - Message content
 * @param {string} phoneNumber - Recipient phone number
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
export const sendWhatsAppMessage = async (content, phoneNumber) => {
  try {
    const { WHATSAPP_API_URL, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID } = process.env;

    // Validate environment variables
    if (!WHATSAPP_API_URL || !WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
      throw new Error('WhatsApp API configuration is incomplete');
    }

    if (!phoneNumber) {
      throw new Error('Recipient phone number is required');
    }

    // Format phone number (remove any non-digit characters)
    const formattedPhone = phoneNumber.replace(/\D/g, '');

    const url = `${WHATSAPP_API_URL}/${WHATSAPP_PHONE_NUMBER_ID}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedPhone,
      type: 'text',
      text: {
        preview_url: false,
        body: content
      }
    };

    const headers = {
      'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json'
    };

    const response = await axios.post(url, payload, { 
      headers,
      timeout: 10000 // 10 second timeout
    });

    if (response.status === 200 && response.data.messages) {
      return {
        success: true,
        messageId: response.data.messages[0]?.id,
        data: response.data
      };
    } else {
      return {
        success: false,
        error: 'Unexpected response from WhatsApp API',
        details: response.data
      };
    }

  } catch (error) {
    console.error('WhatsApp API Error:', error);

    // Handle different types of errors
    if (error.response) {
      // API responded with error status
      return {
        success: false,
        error: `WhatsApp API Error: ${error.response.status}`,
        details: error.response.data
      };
    } else if (error.request) {
      // Request was made but no response received
      return {
        success: false,
        error: 'WhatsApp API request timeout or network error'
      };
    } else {
      // Something else happened
      return {
        success: false,
        error: error.message || 'Unknown WhatsApp API error'
      };
    }
  }
};

/**
 * Validate WhatsApp phone number format
 * @param {string} phoneNumber - Phone number to validate
 * @returns {boolean}
 */
export const validatePhoneNumber = (phoneNumber) => {
  if (!phoneNumber) return false;
  
  // Remove all non-digit characters
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  // Check if it's a valid length (7-15 digits)
  return cleaned.length >= 7 && cleaned.length <= 15;
};

/**
 * Format phone number for WhatsApp (add country code if needed)
 * @param {string} phoneNumber - Raw phone number
 * @param {string} defaultCountryCode - Default country code (e.g., '52' for Mexico)
 * @returns {string}
 */
export const formatPhoneNumber = (phoneNumber, defaultCountryCode = '52') => {
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  // If number is shorter than 10 digits, might need country code
  if (cleaned.length === 10 && !cleaned.startsWith(defaultCountryCode)) {
    return `${defaultCountryCode}${cleaned}`;
  }
  
  return cleaned;
};