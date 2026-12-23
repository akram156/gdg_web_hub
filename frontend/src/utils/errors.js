// Turns any thrown value into a message that can be shown to a person.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response) {
    const apiError = error.response.data?.error;
    if (apiError?.details?.length) return apiError.details.map((d) => d.message).join('. ');
    if (apiError?.message) return apiError.message;
    if (error.response.status === 429) return 'Too many attempts. Wait a few minutes and try again.';
    return fallback;
  }
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (error?.request) return 'Cannot reach the server. Check your connection and try again.';
  return error?.message || fallback;
}

export const getErrorCode = (error) => error?.response?.data?.error?.code;
