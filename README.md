# Tablica do korepetycji (zwykły serwer)

Wspólna tablica na żywo. Korepetytor ma konto i listę tablic, uczeń wchodzi przez link `adres/#KOD`. Dane są w plikach na serwerze, bez bazy i bez zależności. Potrzebny jest **Node.js 22 lub nowszy**; sam PHP nie wystarczy.

Po uruchomieniu **od razu** wejdź na `/logowanie` i załóż konto. Zakłada je pierwsza osoba, która tam wejdzie.

## VPS z Dockerem (HTTPS sam się ustawi)

Skieruj domenę na serwer i uruchom:

    DOMENA=tablica.twojadomena.pl docker compose up -d --build

## Hosting z panelem i Node.js

Wgraj pliki, w panelu dodaj aplikację Node.js i jako plik startowy wskaż `server.mjs`. Jeśli hosting kasuje pliki aplikacji przy aktualizacji, ustaw zmienną `DATA` na folder poza nią. Uruchamiaj **jeden proces**, inaczej osoby na tablicy mogą się nie widzieć.

## Bez Dockera

`npm start`, potem http://localhost:4173. Zmienne: `PORT`, `HOST` (domyślnie `127.0.0.1`, z zewnątrz `0.0.0.0`), `DATA` (folder danych), `PROXY=1` (gdy reverse proxy jest na innej maszynie).

Nginx przed aplikacją:

    client_max_body_size 40m;
    location / {
      proxy_pass http://127.0.0.1:4173;
      proxy_http_version 1.1;
      proxy_set_header Connection "";
      proxy_set_header Host $host;
      proxy_set_header X-Forwarded-For $remote_addr;
      proxy_set_header X-Forwarded-Proto $scheme;
      proxy_buffering off;
    }

## Kopia zapasowa

Skopiuj folder `data/` (w Dockerze wolumin `dane`). Usunięte tablice leżą w `data/kosz`.
