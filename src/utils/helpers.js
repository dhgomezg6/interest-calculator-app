/**
 * Helper utilities for formatting and parsing financial numbers
 */

/**
 * Formats a number as a currency string (e.g. $1,500,000.00)
 * @param {number} value - The number to format
 * @param {boolean} includeDecimals - Whether to include decimal places
 * @returns {string} Formatted currency
 */
export const formatCurrency = (value, includeDecimals = true) => {
  if (value === null || value === undefined || isNaN(value)) {
    return '$0.00';
  }
  
  const options = {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  };
  
  // Clean formatting, replace standard USD currency symbol with $
  const formatted = new Intl.NumberFormat('en-US', options).format(value);
  return formatted;
};

/**
 * Formats a number as a percentage (e.g. 13.81%)
 * @param {number} value - The percentage value (e.g. 13.81)
 * @param {number} decimalPlaces - Number of decimals
 * @returns {string} Formatted percentage
 */
export const formatPercent = (value, decimalPlaces = 2) => {
  if (value === null || value === undefined || isNaN(value)) {
    return '0%';
  }
  return `${Number(value).toFixed(decimalPlaces)}%`;
};

/**
 * Parses a input string to a clean float number
 * @param {string} text - The input string (e.g. "$1,500,000")
 * @returns {number} Clean parsed number
 */
export const parseCleanNumber = (text) => {
  if (!text) return 0;
  // Remove currency signs, commas, spaces
  const clean = text.replace(/[^0-9.]/g, '');
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
};

/**
 * Capitalizes a string
 * @param {string} str 
 * @returns {string}
 */
export const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
};
