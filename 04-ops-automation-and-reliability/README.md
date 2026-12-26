# 04 — Automatyzacja Operacyjna i Niezawodność (Produkcyjne)

Zestaw narzędzi pokazujący praktyczne podejście do niezawodności, integracji danych i deterministycznej automatyzacji bez niepotrzebnego użycia AI tam, gdzie lepszy jest czysty kod.

## 1. Automatyczne backupy z weryfikacją integralności (`backup_with_sha256.ps1`)
* **Problem:** Ręczne kopie zapasowe konfiguracji i projektów bywają pomijane, a niezweryfikowane archiwa potrafią okazać się uszkodzone w momencie awarii.
* **Rozwiązanie:** Skrypt **PowerShell** tworzący archiwum `.tar.gz`, sprawdzający jego spójność (`tar -tzf`), generujący sumę kontrolną **SHA256** i bezpiecznie rotujący starsze kopie **dopiero po pozytywnej weryfikacji nowej kopii**.

## 2. Nocna synchronizacja Google Sheets -> WWW + OpenStreetMap (Architektura)
* **Problem:** Zespół sprzedaży musiał ręcznie aktualizować listy partnerów/dealerów w dwóch oddzielnych systemach CMS, a stare mapy generowały koszty API.
* **Rozwiązanie:** Jedno źródło prawdy w **Google Sheets** + nocny skrypt **CRON (01:00)** aktualizujący bazę **MySQL** obu serwisów WWW oraz otwarte mapy **OpenStreetMap**.

## 3. Deterministyczny pipeline mediów (Python + FFmpeg)
* **Problem:** Narzędzia generatywne AI podczas retuszu zdjęć katalogowych potrafią zniekształcać logotypy, geometrię produktu lub napisy.
* **Rozwiązanie:** Deterministyczny skrypt w **Pythonie** (100% wierności pikseli produktu, zero halucynacji generatywnych) oraz generator pionowych materiałów wideo 9:16 w **FFmpeg** z zachowaniem stref bezpiecznych UI.
