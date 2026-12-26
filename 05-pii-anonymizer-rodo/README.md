# 05 — Lokalny Anonimizator Danych Wrażliwych (PII Masker RODO)

**100% offline, deterministyczne narzędzie do maskowania danych osobowych (PII) przed wysłaniem tekstu do modeli LLM (ChatGPT, Claude, Gemini)** oraz bezpiecznego odtwarzania oryginalnych danych w odpowiedzi modelu.

Zero zewnętrznych bibliotek, zero zapytań sieciowych — dane klientów nigdy nie opuszczają urządzenia.

---

## Jak to działa (krok po kroku)

```mermaid
flowchart LR
    A["Oryginalny mail / dokument (dane klienta)"] --> B["Lokalny PII Masker (przeglądarka / Node.js / n8n)"]
    B --> C["Tokeny: [EMAIL_1], [PESEL_1], [NIP_1], [TEL_1]"]
    B -. "Mapa tokenów (tylko lokalny RAM)" .-> E
    C --> D["Zewnętrzny LLM (ChatGPT / Claude / Gemini)"]
    D --> E["Lokalne odtworzenie (Unmask)"]
    E --> F["Gotowa odpowiedź dla klienta"]
```

1. **Maskowanie z walidacją sum kontrolnych (mniej false-positives):**
   * **PESEL (11 cyfr):** walidacja oficjalnej polskiej sumy kontrolnej oraz zakresu miesiąca/dnia — zwykły 11-cyfrowy numer seryjny produktu lub zamówienia **nie zostaje błędnie zamaskowany**.
   * **NIP (10 cyfr, opcjonalnie `PL` i myślniki):** walidacja polskiej sumy kontrolnej NIP.
   * **Karty płatnicze (16 cyfr):** walidacja algorytmem **Luhna**.
   * **E-mail, telefony PL (`+48` / 9 cyfr), konta IBAN / NRB (26 cyfr), adresy (`ul./al./os./pl.` + kod pocztowy)** oraz dowolne własne frazy wpisane ręcznie (np. imię i nazwisko lub nazwa klienta).
2. **Odwracalna tokenizacja (Reversible Tokenization):**
   * Każda wykryta wartość otrzymuje deterministyczny token (`[EMAIL_1]`, `[PESEL_1]`, `[IBAN_1]` itd.). Jeśli ten sam adres pojawia się 3 razy, dostaje ten sam token, dzięki czemu LLM zachowuje pełny kontekst rozmowy.
   * Mapa mapowania istnieje **wyłącznie w pamięci RAM** podczas sesji i znika po zamknięciu karty lub wyczyszczeniu pamięci.
3. **Dwa tryby użycia:**
   * **Dla zespołu nietechnicznego (`PII_Masker_RODO.html`):** pojedynczy plik HTML uruchamiany lokalnie dwuklikiem w przeglądarce (działa nawet bez dostępu do sieci).
   * **Dla automatyzacji (`pii_masker.mjs`):** moduł JavaScript/Node.js bez zależności — gotowy do użycia w CLI lub bezpośrednio w węźle `Code` w **n8n** przed wysłaniem żądania do API modelu LLM.

---

## Uruchomienie testów automatycznych

```bash
node pii_masker.test.mjs
```

Testy weryfikują poprawność walidacji sum kontrolnych (PESEL, NIP), brak błędnego maskowania numerów seryjnych, brak wycieków danych osobowych oraz dokładny round-trip (`unmaskPii(maskPii(text)) === text`).
