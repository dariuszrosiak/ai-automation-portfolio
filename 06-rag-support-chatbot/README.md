# 06. Multimodal RAG Customer Support Chatbot (Web + Meta Messenger)

**Status:** Prototyp gotowy do wdrożenia na zewnętrznym serwerze (przetestowany lokalnie na realnych dokumentach technicznych, niepublikowany live na produkcji).

## Cel projektu
Zbudowanie samodzielnego serwera wsparcia technicznego i sprzedażowego opartego o **RAG (Retrieval-Augmented Generation)**, który:
- odpowiada na pytania techniczne wyłącznie na podstawie bazy wiedzy (instrukcje PDF, baza FAQ JSON oraz zanonimizowane archiwum zapytań),
- potrafi **re-kontekstualizować** kolejne pytania w rozmowie (np. „a w rozmiarze XS?” -> pełne zapytanie techniczne przed wyszukaniem wektorowym),
- obsługuje **załączniki graficzne (multimodalność)** — użytkownik może wysłać lub wkleić (`Ctrl+V`) zdjęcie części / usterki w oknie czatu,
- posiada gotowy **webhook pod Meta Messenger API** (`GET /webhook` + `POST /webhook`) oraz wbudowany **panel diagnostyczny z symulatorem webhooka**, dzięki czemu projekt jest przygotowany do uruchomienia na zewnętrznym serwerze (VPS / Render / Railway / Fly.io).

> **Anonimizacja:** Wersja w portfolio została oczyszczona z firmowych instrukcji PDF, logotypów, danych klientów i kluczy API. Zamiast nich dodano przykładowe dane demo fikcyjnej marki `VeloCraft Bikes` (`sample_data/faq_database.json`).

---

## Podgląd interfejsu (Demo)

| Web Chat UI (`/chat.html`) | Panel diagnostyczny i symulator webhooka (`/`) |
|---|---|
| ![Web Chat UI - RAG Demo](docs/demo-chat.png) | ![Panel diagnostyczny i symulator webhooka](docs/demo-diagnostics.png) |

---

## Architektura RAG

```mermaid
flowchart TD
    A["PDF Manuals & FAQ JSON"] --> B["ingest.js - Chunking 1500 chars"]
    B --> C["Gemini Embeddings - gemini-embedding-001"]
    C --> D["vector_store.json"]
    E["User Query - Web UI or Messenger + Image"] --> F["Query Re-contextualization"]
    F --> G["Cosine Similarity Top-5 Retrieval"]
    D --> G
    G --> H["Gemini Flash + Domain Guardrails"]
    H --> I["Response - Web UI or Meta Graph API"]
```

---

## Kluczowe elementy wdrożenia
- **Ingestion (`ingest.js`)**: parsowanie PDF (`pdf-parse`), dzielenie tekstu oknem przesuwnym (`size = 1500`, `overlap = 200`), wektoryzacja przez `gemini-embedding-001` z kontrolą tempa wywołań API.
- **Retrieval (`server.js`)**: wyszukiwanie semantyczne przez podobieństwo cosinusowe (`cosineSimilarity`) z przekazywaniem top-5 fragmentów i nazwą źródła (`[Źródło: ...]`).
- **Pamięć sesji + re-kontekstualizacja**: przed wyliczeniem embeddingu zapytania historia ostatnich tur rozmowy jest zamieniana w samodzielne zapytanie techniczne, co radykalnie poprawia trafność odpowiedzi w wieloturowym czacie.
- **Multimodalność (`public/script.js` + `server.js`)**: obsługa wgrywania zdjęć oraz wklejania ze schowka (`Ctrl+V`) i przekazywania ich jako `inlineData` do Gemini.
- **Gotowość pod produkcję serwerową**: konfiguracja w całości przez zmienne środowiskowe (`.env`), obsługa `GET/POST /webhook` dla Meta Messenger API, endpoint diagnostyczny `/test-fb` oraz symulator webhooka na `/`.

---

## Uruchomienie lokalne

```bash
npm install
cp .env.example .env
# Uzupełnij GEMINI_API_KEY w pliku .env

# 1. Wygeneruj lokalną bazę wektorową z sample_data/
npm run ingest

# 2. Uruchom serwer RAG (domyślnie http://localhost:3005)
npm start
```

- **Panel diagnostyczny + symulator webhooka:** `http://localhost:3005/`
- **Interfejs czatu (Web UI):** `http://localhost:3005/chat.html`

## Checklist wdrożenia na zewnętrzny serwer (VPS / PaaS)
1. Ustaw zmienne środowiskowe (`GEMINI_API_KEY`, `PORT`, `WEBHOOK_VERIFY_TOKEN`, `FACEBOOK_PAGE_ACCESS_TOKEN`).
2. Wystaw aplikację za HTTPS (reverse proxy Nginx / Caddy lub platforma z automatycznym TLS).
3. W panelu Meta for Developers (Messenger API Setup) podepnij Callback URL `https://<twoja-domena>/webhook` z tym samym `WEBHOOK_VERIFY_TOKEN`.
4. Przy większej bazie wiedzy (>10 tys. chunków) podmień płaski `vector_store.json` na bazę wektorową (np. PostgreSQL + `pgvector` lub Qdrant).
