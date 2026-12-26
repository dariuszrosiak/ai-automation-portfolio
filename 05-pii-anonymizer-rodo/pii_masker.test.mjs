import assert from "node:assert/strict";
import { maskPii, unmaskPii, isValidPesel, isValidNip } from "./pii_masker.mjs";

// 1. Checksum validation tests
assert.equal(isValidPesel("44051401359"), true, "Valid PESEL should pass");
assert.equal(isValidPesel("12345678901"), false, "11-digit product serial should fail PESEL check");
assert.equal(isValidNip("526-000-12-46"), true, "Valid NIP should pass");
assert.equal(isValidNip("123-456-78-90"), false, "Invalid NIP should fail");

// 2. End-to-end Polish customer message test
const sample = `Dzień dobry,
Nazywam się Jan Kowalski, mój mail to jan.kowalski@example.pl, telefon +48 603 123 456.
Proszę o korektę faktury dla NIP 526-000-12-46. Mój PESEL to 44051401359.
Adres dostawy: ul. Świętojańska 12/4, 81-368 Gdynia.
Zwrot proszę na konto PL 61 1090 1014 0000 0712 1981 2874.
Numer seryjny produktu: 12345678901.`;

const res = maskPii(sample, { customTerms: ["Jan Kowalski"] });

assert.ok(res.maskedText.includes("[UKRYTE_1]"));
assert.ok(res.maskedText.includes("[EMAIL_1]"));
assert.ok(res.maskedText.includes("[TEL_1]"));
assert.ok(res.maskedText.includes("[NIP_1]"));
assert.ok(res.maskedText.includes("[PESEL_1]"));
assert.ok(res.maskedText.includes("[ADRES_1]"));
assert.ok(res.maskedText.includes("[KOD_MIASTO_1]"));
assert.ok(res.maskedText.includes("[IBAN_1]"));
assert.ok(res.maskedText.includes("12345678901"), "Non-PESEL serial number must remain intact");
assert.ok(!res.maskedText.includes("jan.kowalski@example.pl"));
assert.ok(!res.maskedText.includes("44051401359"));

// 3. Exact round-trip unmasking test
const restored = unmaskPii(res.maskedText, res.tokenMap);
assert.equal(restored, sample, "Unmasked text must match original verbatim");

console.log("ALL PII MASKER TESTS PASSED (masked items:", res.totalMasked, ")");
