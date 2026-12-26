#!/usr/bin/env node
/**
 * Local, deterministic Polish PII Anonymizer / Masker (RODO / GDPR).
 * Zero external dependencies, zero network calls.
 * Supports reversible tokenization (mask -> send to LLM -> unmask locally)
 * and can be dropped directly into an n8n Code Node before calling any LLM API.
 */

export function isValidPesel(digits) {
  if (!/^\d{11}$/.test(digits)) return false;
  const weights = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * weights[i];
  const control = (10 - (sum % 10)) % 10;
  if (control !== Number(digits[10])) return false;
  const month = Number(digits.slice(2, 4)) % 20;
  const day = Number(digits.slice(4, 6));
  return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

export function isValidNip(raw) {
  const digits = raw.replace(/\D/g, "");
  if (!/^\d{10}$/.test(digits)) return false;
  const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * weights[i];
  const control = sum % 11;
  return control !== 10 && control === Number(digits[9]);
}

export function isValidLuhn(raw) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function maskPii(text, options = {}) {
  const {
    maskEmail = true,
    maskPhone = true,
    maskPesel = true,
    maskNip = true,
    maskIban = true,
    maskCard = true,
    maskAddress = true,
    customTerms = [],
  } = options;

  const counters = {};
  const valueToToken = new Map();
  const tokenToValue = {};

  function getToken(type, originalValue) {
    const key = `${type}::${originalValue}`;
    if (valueToToken.has(key)) return valueToToken.get(key);
    counters[type] = (counters[type] || 0) + 1;
    const token = `[${type}_${counters[type]}]`;
    valueToToken.set(key, token);
    tokenToValue[token] = originalValue;
    return token;
  }

  let out = String(text || "");

  // 0. Custom terms (company names, specific client names, serial numbers)
  const cleanedCustom = (customTerms || [])
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .sort((a, b) => b.length - a.length);
  for (const term of cleanedCustom) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "gi"), (m) => getToken("UKRYTE", m));
  }

  // 1. Email addresses
  if (maskEmail) {
    out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, (m) =>
      getToken("EMAIL", m)
    );
  }

  // 2. Polish IBAN / NRB (PL + 26 digits or bare 26 digits with optional spaces/dashes)
  if (maskIban) {
    out = out.replace(
      /\b(?:PL\s?)?\d{2}(?:[\s-]?\d{4}){6}\b/gi,
      (m) => {
        const digits = m.replace(/\D/g, "");
        return digits.length === 26 ? getToken("IBAN", m) : m;
      }
    );
  }

  // 3. Payment cards (16 digits with Luhn checksum)
  if (maskCard) {
    out = out.replace(/\b(?:\d{4}[\s-]?){3}\d{4}\b/g, (m) =>
      isValidLuhn(m) ? getToken("KARTA", m) : m
    );
  }

  // 4. PESEL (11 digits with official Polish checksum)
  if (maskPesel) {
    out = out.replace(/\b\d{11}\b/g, (m) =>
      isValidPesel(m) ? getToken("PESEL", m) : m
    );
  }

  // 5. Polish NIP (10 digits, optional PL prefix or dashes, with official checksum)
  if (maskNip) {
    out = out.replace(
      /\b(?:PL[\s-]?)?(?:\d{3}-\d{3}-\d{2}-\d{2}|\d{3}-\d{2}-\d{2}-\d{3}|\d{10})\b/gi,
      (m) => (isValidNip(m) ? getToken("NIP", m) : m)
    );
  }

  // 6. Polish phone numbers (+48 / 48 / 9-digit mobile & landline)
  if (maskPhone) {
    out = out.replace(
      /(?:\+48[\s-]?)?(?<!\d)(?:\d{3}[\s-]\d{3}[\s-]\d{3}|\d{2}[\s-]\d{3}[\s-]\d{2}[\s-]\d{2}|[4-8]\d{8})(?!\d)/g,
      (m) => {
        const digits = m.replace(/\D/g, "");
        if (digits.length === 9 || (digits.length === 11 && digits.startsWith("48"))) {
          return getToken("TEL", m);
        }
        return m;
      }
    );
  }

  // 7. Polish street addresses & postal codes (ul./al./os./pl. + 00-000 Miasto)
  if (maskAddress) {
    out = out.replace(
      /\b(?:ul\.|al\.|os\.|pl\.)\s*[A-ZĄĆĘŁŃÓŚŹŻ0-9][A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż0-9.\-\s]{1,40}\s\d+[A-Za-z]?(?:\/\d+[A-Za-z]?)?/gi,
      (m) => getToken("ADRES", m)
    );
    out = out.replace(
      /\b\d{2}-\d{3}\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:[\s-][A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)?\b/g,
      (m) => getToken("KOD_MIASTO", m)
    );
  }

  return {
    maskedText: out,
    tokenMap: tokenToValue,
    counts: counters,
    totalMasked: Object.keys(tokenToValue).length,
  };
}

export function unmaskPii(maskedText, tokenMap) {
  let out = String(maskedText || "");
  for (const [token, original] of Object.entries(tokenMap || {})) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "g"), original);
  }
  return out;
}
