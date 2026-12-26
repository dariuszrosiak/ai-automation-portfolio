# 03 — Power Automate + SharePoint + MS Teams Approvals Bridge (Produkcyjny)

## Problem biznesowy
Ręczne wpisywanie planów publikacji do SharePointa, załączanie plików i proszenie o akceptację na czacie rozpraszało zespół i powodowało gubienie statusów oraz błędy dat.

## Architektura rozwiązania
```mermaid
flowchart LR
    A["Lokalny skrypt Node.js (walidacja + UTF-8 bez BOM)"] --> B["Folder kolejki JSON w OneDrive for Business"]
    B --> C["Power Automate Trigger: When a file is created"]
    C --> D["SharePoint List: Social Media Plan"]
    D --> E["MS Teams Approvals: Start and wait for an approval"]
```

### Rozwiązane problemy praktyczne:
1. **Strefa czasowa SharePoint (`UTC-08:00`):** Domyślna strefa witryny SharePoint przesuwała godziny publikacji, a Power Automate obcinało offsety inne niż `Z`. Skrypt normalizuje pożądaną godzinę lokalną (`+8h` do UTC z sufiksem `Z`), dzięki czemu na liście zawsze wyświetla się właściwa godzina CET.
2. **Walidacja linków URI:** Kolumna `Assets` w SharePoint wymaga pełnego URL `https://` — skrypt pilnuje poprawności schematu przed zapisem do kolejki.
3. **Separacja kolejki i mediów:** Pliki `.json` trafiają wyłącznie do folderu wyzwalającego flow, a ciężkie pliki wideo/grafiki do osobnego folderu udostępnionego tylko do odczytu.
