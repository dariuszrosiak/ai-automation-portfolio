# AI & Process Automation Portfolio — Dariusz Rosiak

Praktyczne wdrożenia **AI, agentów, automatyzacji procesów biznesowych i niezawodnych narzędzi operacyjnych**.
Wszystkie przykłady w tym repozytorium zostały **zanonimizowane** (bez danych firmowych, kluczy API ani materiałów objętych NDA) i odzwierciedlają wyłącznie realnie zbudowane rozwiązania — z jawnym podziałem na wdrożenia produkcyjne i prototypy lokalne.

---

## Przegląd projektów

| # | Projekt | Status | Zakres i technologie | Problem biznesowy -> Efekt |
|---|---|---|---|---|
| 01 | **[AI Agent & Skills Playbook](./01-ai-agent-skills-playbook/)** | Produkcyjny | `AGENTS.md`, modułowe `Skills`, `MCP`, Claude / Gemini | Ustandaryzowanie pracy zespołów z AI, reguły jakościowe i anty-halucynacyjne, checklisty Go/No-Go |
| 02 | **[n8n Workflows (Triage & KPI)](./02-n8n-workflows/)** | Prototypy lokalne | `n8n`, Gemini API (Structured JSON), Meta Graph API, RODO | Klasyfikacja zgłoszeń + szkice odpowiedzi z ludzką akceptacją (odizolowane od poczty ze względu na RODO) oraz cotygodniowy raport KPI |
| 03 | **[Power Automate & MS Teams Approvals Bridge](./03-power-automate-approvals-bridge/)** | Produkcyjny | Node.js, JSON Queue, Power Automate, SharePoint, MS Teams | Automatyczne tworzenie pozycji na liście SharePoint i uruchamianie obiegu akceptacji w MS Teams + normalizacja strefy czasowej |
| 04 | **[Ops Automation & Reliability](./04-ops-automation-and-reliability/)** | Produkcyjny | PowerShell, `SHA256`, `tar`, CRON, Google Sheets, Python, FFmpeg | Niezawodne backupy z weryfikacją integralności, nocna synchronizacja Google Sheets -> WWW/OSM, deterministyczna obróbka mediów |
| 05 | **[PII Anonymizer RODO (Offline)](./05-pii-anonymizer-rodo/)** | Narzędzie lokalne | JavaScript / Node.js, HTML Offline, walidacja PESEL/NIP/Luhn | Lokalne maskowanie danych wrażliwych przed wysłaniem do LLM + odwracalne odtwarzanie odpowiedzi (100% offline, bez chmury) |
| 06 | **[Multimodal RAG Support Chatbot](./06-rag-support-chatbot/)** | Prototyp gotowy do wdrożenia (testowany lokalnie) | Node.js, Express, Gemini API (`gemini-embedding-001`), `pdf-parse`, Cosine Similarity, Meta Messenger Webhook | Wsparcie techniczne na bazie PDF/FAQ (chunking 1500/200, re-kontekstualizacja sesji, obsługa zdjęć, gotowy webhook Meta + symulator) |

---

## Architektura podejścia do wdrożeń AI

```mermaid
flowchart LR
    A["1. Analiza procesu i wąskich gardeł"] --> B["2. Dobór podejścia: Deterministyczny skrypt vs LLM"]
    B --> C["3. Bezpieczeństwo i RODO (izolacja danych, human-in-the-loop)"]
    C --> D["4. Prototyp i testy na realnych przypadkach"]
    D --> E["5. Wdrożenie, dokumentacja (Skills/Instrukcje) i pomiar efektów"]
```

### Zasady, którymi kieruję się przy wdrażaniu AI w firmach:
1. **Najpierw proces, potem narzędzie** — automatyzacja nieuporządkowanego procesu tylko przyspiesza błędy.
2. **Determinizm tam, gdzie nie wolno halucynować** — w obróbce zdjęć produktowych, wyliczaniu KPI czy backupach używam deterministycznego kodu (Python, JS, PowerShell), a modele LLM tam, gdzie liczy się rozumienie języka i synteza.
3. **Bezpieczeństwo i RODO od startu** — zero wstrzykiwania danych wrażliwych do zewnętrznych API bez zgody, obowiązkowy `Human-in-the-loop` przy komunikacji z klientem, weryfikacja sum kontrolnych przy backupach.

---

## Kontakt
* **LinkedIn:** [linkedin.com/in/dariusz-rosiak-pl](https://www.linkedin.com/in/dariusz-rosiak-pl/)
* **Lokalizacja:** Gdynia (praca zdalna / elastyczna współpraca)
