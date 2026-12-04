Brief produktu: Kreator receptur

Lumena Cosmetics sp. z o.o. · Dział R&D · Autor: Marta Zielińska (Product Owner)

Wersja 2.0 · 2026-12-08 · Status: do dyskusji

# Historia zmian

|  |  |  |
| --- | --- | --- |
| **Wersja** | **Data** | **Zmiana** |
| 1.0 | 2026-11-20 | Pierwsza wersja briefu |
| 2.0 | 2026-12-08 | Warianty A/B zamiast wersji liniowych (§4.4); usunięta kalkulacja kosztu partii (§4.6) – koszty liczy ERP |

# 1. Kontekst

Technolodzy R&D tworzą dziś receptury w arkuszach Excel (jeden plik na produkt, kopiowany przy każdej zmianie). Arkusze nie pilnują sumy 100 % ani limitów stężeń, a numeracja wersji zależy od dyscypliny autora. W 2026 r. trzy receptury trafiły do szarży pilotażowej z sumą różną od 100 %, a jedna z przekroczonym limitem konserwantu.

# 2. Cele

* Skrócić czas od pustej receptury do karty receptury z ok. 2 dni do 2 godzin.
* Zero receptur zatwierdzonych z błędem sumy lub limitu stężenia.
* Jedno miejsce prawdy o recepturach i ich historii.

# 3. Użytkownicy i role

|  |  |  |
| --- | --- | --- |
| **Rola** | **Kto** | **Uprawnienia** |
| Technolog | technolodzy R&D (6 osób) | tworzy i edytuje receptury, skaluje partie |
| Recenzent | senior technolog | zatwierdza każdą wersję receptury przed szarżą pilotażową |
| Viewer | dział regulacyjny, marketing | tylko odczyt i eksport karty receptury |

# 4. Zakres

## 4.1 Katalog surowców

Lista surowców z nazwą handlową, nazwą INCI, funkcją i maksymalnym stężeniem (% w/w). Dane startowe: arkusz „Surowce i limity.xlsx” od działu regulacyjnego.

## 4.2 Receptura i fazy

Receptura składa się z faz: A – faza wodna, B – faza olejowa, C – faza cool-down. Każdy składnik ma udział w % w/w; system pokazuje sumę na bieżąco.

## 4.3 Walidacja

System blokuje zatwierdzenie, gdy suma ≠ 100 % albo gdy składnik przekracza swój limit. Wartości procentowe podajemy z dokładnością do 2 miejsc po przecinku.

## 4.4 Wersjonowanie

Zamiast kolejnych wersji liniowych receptura ma warianty równoległe (A, B, …), np. dwie wersje konserwacji testowane jednocześnie. Technolog porównuje warianty obok siebie (różnice składu zaznaczone). Do szarży trafia jeden wybrany wariant – zatwierdza go recenzent. Pozostałe warianty zostają w historii.

## 4.5 Skalowanie partii

Technolog podaje wielkość partii (g lub kg), system wylicza masę każdego składnika.

## 4.6 Koszt partii

Usunięte z zakresu (decyzja zarządu z 2026-12-03): kalkulację kosztów prowadzi ERP. Kreator nie przechowuje cen surowców.

## 4.7 Karta receptury

Eksport karty receptury do PDF (skład, fazy, masy dla partii, podpis zatwierdzającego). Kartę generuje wspólny serwis raportów.

# 5. Poza zakresem

* integracja z ERP i magazynem
* badania stabilności i challenge test
* zarządzanie dostawcami

# 6. Otwarte kwestie

* Skąd limity: ręczny słownik czy import z CosIng?
* Czy viewer z marketingu może widzieć pełny skład?