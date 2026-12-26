# Team AI Operational Guidelines (AGENTS.md — Zanonimizowany Szablon)

## 1. Zasady jakościowe i anty-halucynacyjne
- Pracuj wyłącznie na zweryfikowanych danych ze źródeł (dokumentacja, arkusze, baza danych). Jeśli brakuje informacji, oznacz lukę zamiast zgadywać.
- Nie generuj fikcyjnych statystyk, opinii klientów ani nieistniejących adresów URL.
- W tekstach zewnętrznych stosuj naturalny, zwięzły język bez schematycznych zwrotów AI (np. zakaz: "Dziękujemy za kontakt", "Świetne pytanie!", "Nie wahaj się...").

## 2. Bezpieczeństwo danych i RODO
- Nigdy nie wklejaj danych osobowych klientów ani haseł/tokenów do niezatwierdzonych narzędzi zewnętrznych.
- Każda odpowiedź przygotowana przez AI dla klienta zewnętrznego ma status `DO_AKCEPTACJI_CZLOWIEKA` — AI generuje wyłącznie szkic, wysyła pracownik.

## 3. Reguły wdrożeń produkcyjnych (WWW / CMS / Bazy danych)
- Przed każdą zmianą produkcyjną wykonaj pełny backup bazy danych i plików z weryfikacją integralności.
- Zmiany przygotowuj lokalnie w katalogu stagingowym, a po wdrożeniu zweryfikuj składnię (`php -l` / testy) i odpowiedź HTTP na produkcji.

## 4. Routing zgłoszeń klientów (Przykład reguły biznesowej)
- **Zapytania o zakup głównych produktów:** kieruj do autoryzowanej sieci dystrybutorów (`https://example.com/dealers`).
- **Części zamienne i serwis posprzedażowy:** kieruj na dedykowany kontakt serwisowy (`support@example.com`).
- **Brakujące dane do diagnozy:** poproś krótko o 3 kluczowe informacje (rocznik/wersja, wariant, zdjęcie).
