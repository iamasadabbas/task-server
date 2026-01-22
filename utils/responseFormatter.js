/**
 * Format API response consistently
 */
const formatResponse = (success, data = null, error = null, meta = null) => {
  const response = {
    success,
  };

  if (data !== null) {
    response.data = data;
  }

  if (error !== null) {
    response.error = error;
  }

  if (meta !== null) {
    response.meta = meta;
  }

  return response;
};

module.exports = formatResponse;

