# Vista

## PL

### Przegląd projektu

Vista Hotels & Travel to demonstracyjny, statyczny serwis wielostronicowy dla fikcyjnej marki hotelarskiej. Prezentuje pokoje, oferty, galerię, informacje o projekcie i formularz zapytania. Nie realizuje automatycznych rezerwacji ani płatności. Kod formularza jest przygotowany do obsługi zapytań przez Netlify Forms; sama konfiguracja nie potwierdza dostarczania wiadomości z publicznego wdrożenia.

### Kluczowe funkcje

- Filtrowanie pokoi i galerii, panele kart oraz galeria z podglądem typu lightbox.
- Motyw jasny, ciemny i automatyczny; wybór jasnego lub ciemnego motywu jest zapisywany lokalnie w przeglądarce.
- Formularz zapytania z walidacją JavaScript, polami terminu pobytu i znacznikiem Netlify Forms. Wysłanie zapytania nie stanowi rezerwacji.
- Lokalny, statyczny obraz mapy na stronie kontaktowej i odnośnik do Google Maps.

### Stack technologiczny

- HTML, modułowy CSS i JavaScript bez frameworka aplikacyjnego.
- Node.js i npm do obsługi skryptów; PostCSS (`postcss-import`, Autoprefixer, cssnano) oraz esbuild do budowania zasobów.
- Sharp do przygotowywania obrazów; Playwright i axe-core w skonfigurowanym skrypcie kontroli dostępności.

### Struktura projektu

```text
.
├── index.html
├── rooms.html
├── gallery.html
├── contact.html
├── css/
├── js/
├── partials/
├── assets/
├── pwa/
├── scripts/
├── netlify/
└── site.webmanifest
```

Pozostałe pliki HTML w katalogu głównym obejmują oferty, stronę o projekcie, dokumenty prawne oraz strony błędu i trybu offline. Źródłowe style zaczynają się w `css/style.css` i `css/modules/`, a logika w `js/script.js` i `js/features/`. Kanonicznym źródłem wspólnego nagłówka i stopki są `partials/header.html` i `partials/footer.html`. Obrazy wejściowe znajdują się w `assets/img/src/`, przygotowane warianty w `assets/img/optimized/`, a dane strukturalne stron w `assets/seo/`.

### Instalacja

Projekt używa npm i zawiera `package-lock.json` (CI w GitHub Actions korzysta z Node.js 22):

```bash
npm ci
```

### Praca lokalna

Uruchom serwer deweloperski:

```bash
npm run dev
```

Serwer działa pod adresem `http://127.0.0.1:8181` i udostępnia bezpośrednio kanoniczne źródła: strony HTML z katalogu głównego, czytelne `css/style.css` i `js/script.js` wraz z modułami JavaScript oraz zasoby publiczne. Po zapisaniu zmian w tych plikach przeglądarka automatycznie przeładowuje stronę. Skrypt przeładowania jest dodawany tylko do odpowiedzi serwera i nie zmienia plików źródłowych. Praca lokalna nie wymaga wygenerowanych plików `.min` ani wcześniejszego buildu produkcyjnego, a serwer nie tworzy ani nie zmienia `dist/`. Nie odtwarza funkcji platformy Netlify, takich jak Netlify Forms, Edge Functions, nagłówki czy przekierowania. Strony źródłowe można też serwować dowolnym statycznym serwerem HTTP, bez automatycznego przeładowania. Tryb deweloperski nie inicjuje trybu offline. Kod deweloperski sprawdza i usuwa wcześniejszą rejestrację Vista dla jej właściwego zakresu oraz pamięci podręczne należące do Vista, jeśli pozostały po uruchomieniu produkcyjnego pakietu na tym samym originie.

#### Nagłówek i stopka

Nagłówek i stopkę edytuje się wyłącznie w `partials/header.html` i `partials/footer.html`. Strony w katalogu głównym zawierają ich zsynchronizowane kopie między znacznikami `<!-- partial:header:start … -->` i `<!-- partial:header:end -->` oraz odpowiednimi znacznikami stopki, dzięki czemu pozostają kompletnymi dokumentami bez buildu i bez wstrzykiwania kodu w przeglądarce. Po zmianie partiala uruchom:

```bash
npm run sync:partials
```

Skrypt aktualizuje tylko oznaczone regiony i zapisuje wyłącznie zmienione pliki. Stan zależny od strony wynika z nazwy pliku: odnośniki list prowadzące do bieżącej strony otrzymują `aria-current="page"`, odnośniki do fragmentu tej samej strony są skracane (np. `contact.html#form` → `#form` na `contact.html`), a `404.html` otrzymuje lokalne ścieżki od katalogu głównego. Regionów nie należy edytować ręcznie; treść poza nimi należy do danej strony. `npm run check:partials` sprawdza zgodność bez zapisywania plików. Serwer deweloperski nie obserwuje `partials/`, więc przeładowanie następuje po synchronizacji, gdy zmienią się strony HTML.

### Build produkcyjny

Po zmianie obrazów źródłowych można odtworzyć ich warianty, a następnie zbudować pełny pakiet dystrybucyjny:

```bash
npm run img:opt
npm run build
```

`npm run build` jest aliasem `npm run build:dist`. Obie komendy najpierw uruchamiają `check:partials` i kończą się błędem przed czyszczeniem `dist/`, jeśli regiony nagłówka lub stopki są nieaktualne lub nieprawidłowe. Następnie czyszczą `dist/`, generują z aktualnych źródeł `dist/css/style.min.css` i `dist/js/script.min.js`, pakują wymagane pliki publiczne, przepisują odwołania w kopiach HTML i weryfikują wynik. Produkcyjny HTML otrzymuje znacznik `data-vista-build="production"`, który udostępnia akcje instalacji i trybu offline. Worker powstaje po przygotowaniu zasobów pakietu. `npm run build:css` i `npm run build:js` tworzą osobne pliki w `dist/` bez czyszczenia pozostałej zawartości; `npm run dist:clean` usuwa tylko wygenerowany katalog `dist/`. Plików w `dist/` nie należy edytować ręcznie ani dodawać do repozytorium.

Build automatycznie wykrywa wszystkie pliki `*.html` w katalogu głównym; nie wymaga ręcznego wykazu stron. Gotowy `dist/` można obejrzeć lokalnie:

```bash
npm run preview
```

Podgląd wymaga wcześniejszego buildu i działa pod `http://127.0.0.1:8182/`. Nie przebudowuje pakietu ani nie przeładowuje stron automatycznie; po zmianach źródeł ponownie uruchom build. Umożliwia sprawdzenie pakietu i produkcyjnego Service Workera, ale nie odtwarza Netlify Forms, Edge Functions ani pełnego zachowania nagłówków i przekierowań Netlify. Szczegóły: [przewodnik workflow](docs/settings.md#local-production-preview).

### Testy i walidacja

```bash
npm run qa:fast
npm run test:a11y
```

`qa:fast` to szybka kontrola do codziennej pracy. Uruchamia kolejno `check:partials`, `check:links`, `check:syntax`, `check:booking-date`, `check:jsonld` i `check:image-descriptors`: sprawdza zgodność nagłówka i stopki stron z partialami, lokalne odwołania, składnię JavaScript i JSON, walidację daty przez lokalne wykonanie Edge Function, zgodność par JSON-LD oraz zgodność deskryptorów szerokości `srcset` z rzeczywistą szerokością obrazów. Nie uruchamia przeglądarki ani buildu i zatrzymuje się na pierwszym błędzie. Każdą kontrolę można uruchomić osobno. Źródłem prawdy dla komend i ich kolejności jest `package.json`; szczegóły opisuje utrzymywany [przewodnik workflow](docs/settings.md).

`test:a11y` to osobna, wolniejsza kontrola w przeglądarce. Serwuje strony źródłowe i uruchamia reguły axe-core w Chromium przez Playwright dla skonfigurowanych scenariuszy. Korzysta z wersji `playwright` i `axe-core` zapisanych w `package-lock.json` i zainstalowanych przez `npm ci`; nie pobiera pakietów podczas uruchomienia. Wymaga przeglądarki Chromium dla Playwright, którą można zainstalować poleceniem `npx playwright install chromium`. Skrypt `npm test` jest placeholderem, który kończy się błędem.

### Wdrożenie

`netlify.toml` ustawia polecenie buildu na `npm run build` i katalog publikacji na `dist/`; wygenerowane pliki nie muszą być dodawane do Git. Skrypt kopiuje `netlify/_headers` i `netlify/_redirects` do tego katalogu. Repozytorium zawiera konfigurację dla Netlify, lecz sam kod nie potwierdza aktualnie działającego wdrożenia ani dostarczania formularza na żywej stronie.

### Dostępność

Strony zawierają link pomijający nawigację, widoczne style `:focus-visible`, reguły `prefers-reduced-motion` oraz obsługę klawiatury w menu, kartach i lightboksie. Treści oznaczone `data-reveal` są domyślnie widoczne i pozostają widoczne bez JavaScript lub przy nieudanej inicjalizacji reveal; animacje są włączane dopiero po pomyślnym uruchomieniu tego rozszerzenia.

Natywne ograniczenia HTML formularza zapytania pozostają aktywne bez JavaScript lub przy nieudanej inicjalizacji rozszerzonej walidacji; sam statyczny HTML nie wyznacza zmieniającej się wraz z bieżącą datą minimalnej daty przyjazdu. Po pomyślnej inicjalizacji JavaScript przejmuje walidację, aktualizuje `aria-invalid` i komunikaty błędów `aria-live` oraz sprawdza datę przyjazdu względem bieżącej daty lokalnej przeglądarki, odświeżanej przy wysyłaniu. Netlify Edge Function odrzuca na ścieżce wysyłania zapytań `booking` nieprawidłowe i przeszłe daty przyjazdu, także w żądaniach bez JavaScript. Używa daty w strefie `Europe/Warsaw`, która może różnić się od daty lokalnej przeglądarki. Wysłanie zapytania nie rezerwuje noclegu.

Te mechanizmy nie stanowią deklaracji zgodności z WCAG.

### SEO

Strony mają tytuły, opisy, adresy canonical, metadane Open Graph i Twitter oraz osadzone dane JSON-LD. `assets/seo/` zawiera dodatkowe dane ładowane przez JavaScript; w repozytorium są także `robots.txt` i `sitemap.xml`.

### PWA i obsługa offline

W pakiecie produkcyjnym, gdy przeglądarka udostępni natywną instalację, w prawym dolnym rogu pojawia się baner „Zainstaluj Vista” po 10 sekundach widocznego przeglądania bieżącej strony. Czas, gdy karta jest w tle, nie jest liczony. Czas nie jest zapisywany i biegnie od nowa na każdej wczytanej stronie. Baner nie pojawia się w zainstalowanej aplikacji ani na stronach `404.html`, `offline.html` i `thank-you.html`. Ustępuje otwartemu menu mobilnemu, lightboksowi i aktywnemu polu formularza. Przycisk „Zainstaluj aplikację” otwiera natywne okno przeglądarki.

Zamknięcie banera albo rozpoczęcie instalacji zapisuje w `sessionStorage` wyłącznie flagę `vista-install-dismissed`. Wyłącza ona baner do końca sesji karty, także po przejściu na inną stronę i odświeżeniu. Gdy ta pamięć jest niedostępna, baner pozostaje ukryty tylko na bieżącej stronie. Czas przeglądania, liczba wyświetleń i wynik instalacji nie są zapisywane.

Instalacja PWA i tryb offline są niezależne. W stopce pakietu produkcyjnego, również w lokalnym podglądzie, włączenie przełącznika „Tryb offline” rejestruje workera i pobiera strony HTML oraz wymagane zasoby statyczne. Worker buforuje też odwiedzone strony i zasoby. Przy utracie połączenia może zwrócić zapisaną stronę lub `offline.html`. Wyłączenie przełącznika usuwa zapisany wybór i pamięci Vista oraz wyrejestrowuje workera.

Po odebraniu nowej wersji strony i workera wcześniejsze automatyczne rejestracje oraz ich pamięci są usuwane. Dotychczas zainstalowane aplikacje nadal działają online. Dostęp offline wymaga włączenia tej funkcji w stopce.

### Wydajność

Strony używają obrazów `picture`/`srcset` w formatach AVIF, WebP i formacie zastępczym, a skrypt Sharp przygotowuje warianty z `assets/img/src/`. Fonty są hostowane lokalnie i używają `font-display: swap`.

### Dane i trwałość stanu

`localStorage` przechowuje preferencję motywu (`theme-pref`), a `sessionStorage` flagę zamknięcia banera instalacji (`vista-install-dismissed`). IndexedDB przechowuje stan trybu offline, a Cache Storage jego wersjonowane zasoby. Formularz nie zapisuje rezerwacji w aplikacji. Jest skonfigurowany jako zapytanie dla Netlify Forms.

### Licencja

Oryginalne materiały projektu są objęte własnościowymi warunkami KP_Code opisanymi w [LICENSE.md](LICENSE.md). Informacje o pochodzeniu i odrębnych licencjach materiałów podmiotów trzecich zawiera [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## EN

### Project Overview

Vista Hotels & Travel is a demonstrational static multi-page site for a fictional hospitality brand. It presents rooms, offers, a gallery, project information, and an inquiry form. It does not process automatic reservations or payments. The form markup is configured for inquiries through Netlify Forms; configuration alone does not confirm message delivery from a public deployment.

### Key Features

- Room and gallery filtering, tab panels, and a gallery lightbox.
- Light, dark, and automatic themes; a light or dark preference is stored locally in the browser.
- An inquiry form with JavaScript validation, stay-date fields, and Netlify Forms markup. Submitting an inquiry does not create a reservation.
- A locally hosted static map image and an external Google Maps link on the contact page.

### Tech Stack

- HTML, modular CSS, and JavaScript without an application framework.
- Node.js and npm for scripts; PostCSS (`postcss-import`, Autoprefixer, cssnano) and esbuild for asset builds.
- Sharp for image preparation; Playwright and axe-core in the configured accessibility check script.

### Project Structure

```text
.
├── index.html
├── rooms.html
├── gallery.html
├── contact.html
├── css/
├── js/
├── partials/
├── assets/
├── pwa/
├── scripts/
├── netlify/
└── site.webmanifest
```

Other root HTML files cover offers, project information, legal documents, and error and offline pages. Canonical styles start in `css/style.css` and `css/modules/`, while behavior starts in `js/script.js` and `js/features/`. The shared header and footer are owned by `partials/header.html` and `partials/footer.html`. Input images are in `assets/img/src/`, prepared variants in `assets/img/optimized/`, and per-page structured data in `assets/seo/`.

### Installation

The project uses npm and includes `package-lock.json` (GitHub Actions CI uses Node.js 22):

```bash
npm ci
```

### Local Development

Start the development server:

```bash
npm run dev
```

The server runs at `http://127.0.0.1:8181` and serves canonical sources directly: root HTML pages, readable `css/style.css` and `js/script.js` with JavaScript modules, and public assets. Saving changes to these files reloads the browser automatically. The reload script is added only to server responses and does not modify source files. Local development does not require generated `.min` files or a prior production build, and the server does not create or modify `dist/`. It does not emulate Netlify platform features such as Netlify Forms, Edge Functions, headers, or redirects. Source pages can also be served by any static HTTP server, without automatic reload. Development mode does not initialize offline mode. Development code checks for and removes an earlier Vista registration within its intended scope and Vista-owned caches if they remain after serving the production package on the same origin.

#### Header and Footer

Edit the header and footer only in `partials/header.html` and `partials/footer.html`. Root pages contain synchronized copies between `<!-- partial:header:start … -->` and `<!-- partial:header:end -->` and the matching footer markers, so they remain complete documents without a build or browser-side injection. After changing a partial, run:

```bash
npm run sync:partials
```

The script updates only the marked regions and writes only changed files. Page-specific state is derived from the file name: list links to the current page receive `aria-current="page"`, same-page fragment links are shortened (for example, `contact.html#form` becomes `#form` on `contact.html`), and `404.html` receives root-relative local paths. Do not edit the regions by hand; content outside them belongs to each page. `npm run check:partials` validates synchronization without writing files. The development server does not watch `partials/`, so the browser reloads after synchronization changes the HTML pages.

### Production Build

After changing source images, their variants can be regenerated before building the full distribution package:

```bash
npm run img:opt
npm run build
```

`npm run build` is an alias for `npm run build:dist`. Both commands first run `check:partials` and fail before cleaning `dist/` if a header or footer region is stale or invalid. They then clean `dist/`, generate `dist/css/style.min.css` and `dist/js/script.min.js` from current sources, package the required public files, rewrite references in copied HTML, and verify the result. Production HTML receives a `data-vista-build="production"` marker that enables the installation and offline controls. The worker is generated after the package assets are prepared. `npm run build:css` and `npm run build:js` create their individual files in `dist/` without cleaning other output; `npm run dist:clean` removes only the generated `dist/` directory. Files in `dist/` should not be edited manually or committed.

The build automatically discovers all root `*.html` files; no manual page list is required. Preview the completed `dist/` locally:

```bash
npm run preview
```

Preview requires a prior build and runs at `http://127.0.0.1:8182/`. It does not rebuild the package or reload pages automatically; rerun the build after source changes. It lets you inspect the package and production service worker, but does not emulate Netlify Forms, Edge Functions, or the full Netlify header and redirect behavior. Details: [workflow guide](docs/settings.md#local-production-preview).

### Testing and Validation

```bash
npm run qa:fast
npm run test:a11y
```

`qa:fast` is the fast check for everyday work. It runs `check:partials`, `check:links`, `check:syntax`, `check:booking-date`, `check:jsonld`, and `check:image-descriptors` in order: header and footer synchronization, local references, JavaScript and JSON syntax, date validation by executing the Edge Function locally, JSON-LD pair equivalence, and `srcset` width descriptors against decoded image widths. It launches no browser or build and stops at the first failure. Each check can also be run separately. `package.json` is authoritative for commands and their order; details are in the maintained [workflow guide](docs/settings.md).

`test:a11y` is a separate, slower browser check. It serves the source pages and runs axe-core rules in Chromium through Playwright for the configured scenarios. It uses the `playwright` and `axe-core` versions recorded in `package-lock.json` and installed by `npm ci`; it does not download packages at run time. It requires a Playwright Chromium browser, which can be installed with `npx playwright install chromium`. The `npm test` script is a placeholder that exits with an error.

### Deployment

`netlify.toml` sets the build command to `npm run build` and the publish directory to `dist/`; generated files do not need to be committed. The script copies `netlify/_headers` and `netlify/_redirects` into that directory. The repository includes Netlify configuration, but the code alone does not confirm an active deployment or live form delivery.

### Accessibility

Pages include a skip link, visible `:focus-visible` styles, `prefers-reduced-motion` rules, and keyboard handling for the menu, tabs, and lightbox. Content marked with `data-reveal` is visible by default and remains visible without JavaScript or if reveal initialization fails; animations are enabled only after successful enhancement.

The inquiry form's native HTML constraints remain active without JavaScript or if enhanced validation initialization fails; static HTML alone does not provide a minimum arrival date that advances with the current date. After successful initialization, JavaScript takes over validation, updates `aria-invalid` and `aria-live` error messages, and checks the arrival date against the current browser-local date, refreshed on submission. The Netlify Edge Function rejects invalid and past arrival dates on the `booking` inquiry submission path, including requests made without JavaScript. It uses the date in `Europe/Warsaw`, which may differ from the browser-local date. Submitting an inquiry does not reserve accommodation.

These mechanisms are not a claim of WCAG conformance.

### SEO

Pages include titles, descriptions, canonical URLs, Open Graph and Twitter metadata, and embedded JSON-LD. `assets/seo/` holds additional data loaded by JavaScript; the repository also contains `robots.txt` and `sitemap.xml`.

### PWA and Offline Support

In production builds, when the browser makes native installation available, a “Zainstaluj Vista” (Install Vista) banner appears in the bottom-right corner after 10 seconds of visible browsing on the current page. Time spent in a background tab does not count. The time is not stored and restarts on every page load. The banner never appears in the installed app or on `404.html`, `offline.html`, and `thank-you.html`. It gives way to the open mobile navigation, a lightbox, and an active form field. Its “Zainstaluj aplikację” (Install app) button opens the browser's native prompt.

Closing the banner or starting installation stores only the `vista-install-dismissed` flag in `sessionStorage`. The flag suppresses the banner for the rest of the tab session, including later navigation and reloads. If session storage is unavailable, the banner stays suppressed on the current page only. Browsing time, impressions, and installation outcomes are not stored.

PWA installation and offline mode are independent. In the production footer, including in local preview, turning on the “Tryb offline” (Offline mode) switch registers the worker and downloads HTML pages and required static assets. The worker also caches visited pages and assets. When a navigation fails, it can serve a cached page or the offline fallback. Turning the switch off removes the saved preference and Vista caches, then unregisters the worker.

Once the browser receives the new page and worker, Vista removes earlier automatic registrations and their caches. Existing installed apps continue to work online. Offline access resumes after the user enables it.

### Performance

Pages use `picture`/`srcset` images in AVIF, WebP, and fallback formats, while the Sharp script prepares variants from `assets/img/src/`. Fonts are hosted locally and use `font-display: swap`.

### Data and State Persistence

`localStorage` stores the theme preference (`theme-pref`), and `sessionStorage` stores the install-banner dismissal flag (`vista-install-dismissed`). IndexedDB stores the offline activation state, and Cache Storage holds versioned offline resources. The form does not save reservations in the application. It is configured as a Netlify Forms inquiry.

### License

Original project materials are governed by the KP_Code proprietary terms in [LICENSE.md](LICENSE.md). The sources and separate terms for third-party materials are documented in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
