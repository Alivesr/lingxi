/**
 * This module provides utility functions for parsing data.
 * It is intended for demonstration purposes to highlight security analysis capabilities.
 */

/**
 * A simple logger for demonstration.
 */
function log(message) {
  console.log(`[Parser] ${new Date().toISOString()}: ${message}`);
}

/**
 * Dynamically evaluates a mathematical expression from a string.
 * 
 * WARNING: This function uses eval(), which is a significant security risk
 * if the input string can be controlled by an external source. 
 * It is used here to demonstrate security vulnerability detection.
 *
 * @param {string} expressionString - The mathematical expression to evaluate.
 * @returns {any} The result of the expression.
 */
function evaluateExpression(expressionString) {
  log(`Evaluating expression: ${expressionString}`);
  // The following line (23) contains the insecure eval() call.
  const result = eval(expressionString);
  log(`Result: ${result}`);
  return result;
}

/**
 * A safer way to parse JSON data.
 * @param {string} jsonString - The JSON string to parse.
 * @returns {object | null} The parsed object or null if parsing fails.
 */
function safeJsonParse(jsonString) {
    try {
        return JSON.parse(jsonString);
    } catch (e) {
        console.error('Failed to parse JSON string:', e);
        return null;
    }
}

export {
    evaluateExpression,
    safeJsonParse
};
