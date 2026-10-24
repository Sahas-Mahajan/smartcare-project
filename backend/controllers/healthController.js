/**
 * @desc    Get API health status
 * @route   GET /api/health
 * @access  Public
 */
const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: "SmartCare API is running"
  });
};

module.exports = {
  getHealth
};
