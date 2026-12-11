# Notatnik MD

Polski edytor plików Markdown (`.md`, `.markdown`) i zwykłego tekstu (`.txt`), jako PWA na komputer i telefon.

- Edycja, podgląd na żywo, widok obok siebie.
- Import wielu plików UTF-8, do 2 MB każdy.
- Pobieranie tekstu źródłowego jako MD lub TXT, kopiowanie.
- Pasek Markdown, wyszukiwanie i zamiana z rozróżnianiem wielkości liter.
- Wiele dokumentów, lokalny automatyczny zapis, motyw jasny i ciemny.
- Działanie offline po pierwszym pełnym otwarciu.

Dokumenty zostają w przeglądarce. Brak kont i synchronizacji. Otwarty plik nie jest nadpisywany; „Pobierz” tworzy kopię. Czyszczenie danych witryny usuwa lokalne szkice, więc pobieraj własne kopie ważnych dokumentów. W razie zmian w drugim oknie automatyczny zapis pierwszego okna zostaje zatrzymany, aby nie nadpisać biblioteki. Pobierz wtedy własne pliki przed odświeżeniem.

Podgląd oczyszcza HTML za pomocą DOMPurify i nie pobiera obrazów z dokumentów. Linki HTTP(S) otwierają się w nowej karcie. Nieobsługiwane są względne pliki załączników.

## Instalacja na komputerze

Notatnik ma osobny identyfikator PWA `/notatnik-md/`, aby nie łączył się z innymi aplikacjami na tej samej domenie GitHub Pages. Wersja z `id: "./"` błędnie używała wspólnego identyfikatora domeny, co mogło otwierać Pracownię promptów zamiast instalować Notatnik. Nowy plik `notatnik.webmanifest` omija poprzednią kopię manifestu offline; stary adres manifestu pozostaje zgodny.

Po aktualizacji otwórz adres Notatnika w zwykłej karcie i odśwież Ctrl+F5. Nie czyść danych całej domeny ani nie zaznaczaj usuwania danych podczas odinstalowania starego skrótu: przechowywane są tam również szkice i dane innych aplikacji.

Otwórz aplikację bezpośrednio w zwykłym oknie Chrome lub Edge. Gdy przeglądarka udostępni instalator, przycisk zmieni nazwę na „Zainstaluj aplikację”. Do tego czasu „Jak zainstalować aplikację” pokazuje instrukcje. Instalację można też wybrać z menu przeglądarki:

- Chrome: ⋮ → Przesyłaj, zapisuj i udostępniaj → Zainstaluj stronę jako aplikację.
- Edge: … → Więcej narzędzi → Aplikacje → Zainstaluj tę witrynę jako aplikację.

Instalator może być niedostępny w trybie prywatnym, w oknie innej aplikacji lub z powodu zasad administratora. Sama strona nie może wymusić jego uruchomienia. Jeśli aplikacja została już zainstalowana, sprawdź listę aplikacji przeglądarki.

## Uruchomienie lokalne

Gotowe pliki statyczne, bez procesu budowania. `python -m http.server 4182 --bind 127.0.0.1`, następnie http://127.0.0.1:4182. Do publikacji wystarczy serwer HTTPS lub GitHub Pages z gałęzi `main`, katalog `/`.

`npm ci` instaluje biblioteki. `npm test` uruchamia testy logiki oraz kompletności plików offline. Testy interfejsu przeprowadź w przeglądarce: import MD i TXT, formatowanie, cofanie, wyszukiwanie i zamiana, pobieranie, przeładowanie offline i widok telefonu.

## Biblioteki

Wersje Marked i DOMPurify są przypięte w `package-lock.json`; ich pliki i licencje znajdują się w `vendor`. Aplikacja nie używa CDN i nie wykonuje żądań analitycznych. Ikony wygenerowane lokalnie.
