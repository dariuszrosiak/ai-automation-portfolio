# 02 — Prototypy Workflow w n8n (Środowisko Lokalne)

Oba poniższe workflowy zostały zbudowane i przetestowane w lokalnej instancji **n8n**. Wszystkie klucze API, identyfikatory kont i nazwy marek zostały zastąpione zmiennymi/placeholderami.

---

## 1. `aftersales-triage-gemini.json` — Triage zgłoszeń klientów z Gemini API (Structured JSON)
**Przepływ:** `Webhook (Nowe zgłoszenie)` -> `Gemini API (responseMimeType: application/json)` -> `Parser JSON + Walidacja` -> `Switch (Routing działowy)`

### Kluczowe elementy:
* Wymuszenie ustrukturyzowanego wyjścia JSON (`category`, `language`, `missing_info`, `priority`, `draft_reply`).
* Bezpieczny fallback w węźle JS (`try/catch`), gdy model zwróci niepoprawny JSON — zgłoszenie zawsze trafia do ręcznej weryfikacji.
* **Bezpieczeństwo i RODO:** Prototyp został celowo uruchomiony lokalnie i **nie został podpięty pod firmową skrzynkę Outlook** ze względu na ochronę danych osobowych klientów (RODO). Każdy szkic otrzymuje status `DO_AKCEPTACJI_CZLOWIEKA`.

---

## 2. `weekly-social-kpi-report.json` — Cotygodniowy raport KPI (Meta Graph API + Gemini)
**Przepływ:** `Schedule (Poniedziałek 08:30)` -> `Meta API: Instagram (7 dni)` -> `Meta API: Facebook (7 dni)` -> `Code: Deterministyczne wyliczenie KPI` -> `Gemini API: Wnioski zarządcze (JSON)` -> `Gotowy raport`

### Kluczowe elementy:
* **Rozdzielenie matematyki od LLM:** wszystkie sumy, średnie, najlepszy dzień i wskaźnik zaangażowania (`ER%`) liczy deterministyczny kod JavaScript — model AI dostaje wyłącznie gotowe liczby z twardym zakazem wymyślania danych spoza wejścia.
* Konfiguracja wymaga podstawienia własnych zmiennych: `YOUR_IG_BUSINESS_ID`, `YOUR_FB_PAGE_ID`, `YOUR_META_ACCESS_TOKEN`, `YOUR_GEMINI_API_KEY`.
