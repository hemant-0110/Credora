const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA",
  "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
]);

const SUPPORTED_CURRENCIES = [
  "USD", "EUR", "GBP", "INR", "CAD", "AUD", "SGD", "AED", "JPY", "CHF",
];

const getCurrencyScale = (currency = "USD") => {
  const code = String(currency || "USD").toUpperCase();
  return ZERO_DECIMAL_CURRENCIES.has(code) ? 1 : 100;
};

const toMinorUnits = (amount, currency = "USD") => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  const scale = getCurrencyScale(currency);
  return Math.round((num + Number.EPSILON) * scale);
};

const fromMinorUnits = (minorUnits, currency = "USD") => {
  const num = Number(minorUnits);
  if (!Number.isFinite(num)) return 0;
  const scale = getCurrencyScale(currency);
  return Number((num / scale).toFixed(scale === 1 ? 0 : 2));
};

const roundCurrency = (amount, currency = "USD") => {
  return fromMinorUnits(toMinorUnits(amount, currency), currency);
};

/**
 * Computes line item totals, subtotal, discount, tax total, and grand total
 * using integer minor units to prevent floating-point rounding discrepancies.
 */
const calculateInvoiceFinancials = ({
  items = [],
  discountType = "none",
  discountValue = 0,
  currency = "USD",
  amountPaidMinor = 0,
}) => {
  const scale = getCurrencyScale(currency);

  let subtotalMinor = 0;
  const computedItems = items.map((item) => {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const unitPriceMinor = toMinorUnits(item.unitPrice || 0, currency);
    const taxPercent = Math.max(0, Math.min(100, Number(item.taxPercent) || 0));

    const lineSubtotalMinor = Math.round(unitPriceMinor * quantity);
    const lineTaxMinor = Math.round((lineSubtotalMinor * taxPercent) / 100);
    const lineTotalMinor = lineSubtotalMinor + lineTaxMinor;

    subtotalMinor += lineSubtotalMinor;

    return {
      name: String(item.name || "").trim(),
      description: String(item.description || "").trim(),
      quantity,
      unitPrice: fromMinorUnits(unitPriceMinor, currency),
      unitPriceMinor,
      taxPercent,
      taxMinor: lineTaxMinor,
      total: fromMinorUnits(lineTotalMinor, currency),
      totalMinor: lineTotalMinor,
    };
  });

  let discountMinor = 0;
  const numericDiscount = Math.max(0, Number(discountValue) || 0);
  if (discountType === "percentage") {
    const pct = Math.min(100, numericDiscount);
    discountMinor = Math.round((subtotalMinor * pct) / 100);
  } else if (discountType === "fixed") {
    discountMinor = Math.min(subtotalMinor, toMinorUnits(numericDiscount, currency));
  }

  // Apply discount proportionally across item tax when discount > 0
  const discountRatio =
    subtotalMinor > 0 ? Math.max(0, (subtotalMinor - discountMinor) / subtotalMinor) : 1;

  let taxTotalMinor = 0;
  computedItems.forEach((item) => {
    taxTotalMinor += Math.round(item.taxMinor * discountRatio);
  });

  const totalMinor = Math.max(0, subtotalMinor - discountMinor + taxTotalMinor);
  const safePaidMinor = Math.max(0, Math.min(totalMinor, Math.round(Number(amountPaidMinor) || 0)));
  const balanceDueMinor = Math.max(0, totalMinor - safePaidMinor);

  return {
    scale,
    items: computedItems.map(({ taxMinor, ...rest }) => rest),
    subtotalMinor,
    subtotal: fromMinorUnits(subtotalMinor, currency),
    discountType: ["none", "percentage", "fixed"].includes(discountType) ? discountType : "none",
    discountValue: numericDiscount,
    discountMinor,
    discountAmount: fromMinorUnits(discountMinor, currency),
    taxTotalMinor,
    taxTotal: fromMinorUnits(taxTotalMinor, currency),
    totalMinor,
    total: fromMinorUnits(totalMinor, currency),
    amountPaidMinor: safePaidMinor,
    amountPaid: fromMinorUnits(safePaidMinor, currency),
    balanceDueMinor,
    balanceDue: fromMinorUnits(balanceDueMinor, currency),
  };
};

module.exports = {
  SUPPORTED_CURRENCIES,
  getCurrencyScale,
  toMinorUnits,
  fromMinorUnits,
  roundCurrency,
  calculateInvoiceFinancials,
};
