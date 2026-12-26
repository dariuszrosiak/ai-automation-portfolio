# 01 — AI Agent & Skills Playbook (Środowisko Produkcyjne)

## Problem biznesowy
Gdy zespół zaczyna korzystać z narzędzi AI (Claude, Gemini, ChatGPT) ad-hoc, pojawiają się trzy typowe problemy:
1. **Niespójna jakość i ton** — każdy pracownik promptuje inaczej, a AI generuje korporacyjne klisze.
2. **Halucynacje i błędy merytoryczne** — modele zmyślają linki, parametry techniczne lub obietnice sprzedażowe.
3. **Brak powtarzalności** — dobre scenariusze użycia zostają w prywatnej historii czatu jednej osoby zamiast służyć całemu zespołowi.

## Rozwiązanie
Wdrożenie modułowej architektury instrukcji operacyjnych dla agentów AI (wykorzystywanej codziennie z konektorami **MCP** dla Google Workspace, Chrome DevTools i API):
* **`AGENTS.example.md`** — globalne reguły operacyjne zespołu (twarde zakazy, zasady bezpieczeństwa wdrożeń, checklista przed publikacją, styl komunikacji).
* **`skills/customer-support-triage/SKILL.example.md`** — wyspecjalizowana instrukcja domenowa (np. obsługa zgłoszeń klientów i komentarzy z rozdzieleniem ścieżek sprzedażowych i serwisowych).

## Dlaczego to działa w praktyce?
* Zespół nie musi pisać długich promptów od zera — wywołuje gotowy, przetestowany scenariusz.
* Nowe ustalenia biznesowe lub poprawki po feedbacku trafiają raz do pliku `SKILL.md` i od razu obowiązują we wszystkich kolejnych zadaniach.
* Jasne rozdzielenie: co AI może wykonać samodzielnie, a co wymaga akceptacji człowieka (`Human-in-the-loop`).
