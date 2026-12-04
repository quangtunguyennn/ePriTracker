import i18n from "../i18n";

/**
 * Target price entered in the "Set Target Price" popup (Products, EventDetail pages).
 * Optional: left empty → tracked normally, just without price alerts (the BE receives targetPrice = null).
 */

/** For SweetAlert's inputValidator: returns the error message, or undefined when valid. */
export const validateTargetPrice = (value) => {
  const text = (value ?? "").trim();
  if (text === "") return undefined;
  const price = Number(text);
  if (!Number.isFinite(price) || price <= 0) {
    return i18n.t("Please enter a valid price, or leave it blank.");
  }
  return undefined;
};

/** String already validated by validateTargetPrice → number, or null when empty. */
export const parseTargetPrice = (value) => {
  const text = (value ?? "").trim();
  return text === "" ? null : Number(text);
};
