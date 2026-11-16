// Generic Zod Schema Validation Middleware
const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    // Replace with sanitized/parsed data if body was validated
    if (parsed.body) req.body = parsed.body;
    next();
  } catch (error) {
    next(error); // Caught by centralized errorHandler
  }
};

module.exports = validate;
