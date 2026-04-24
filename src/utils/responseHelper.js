function sendSuccess(res, data = {}, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}

function sendError(res, message = "Something went wrong", statusCode = 500, data) {
  const response = {
    success: false,
    message,
  };

  if (data !== undefined) {
    response.data = data;
  }
  return res.status(statusCode).json(response);
}

module.exports = {
  sendSuccess,
  sendError,
};
