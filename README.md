<div align="center">

# EKW — Kalkulator cyfry kontrolnej księgi wieczystej

**Oblicz cyfrę kontrolną numeru księgi wieczystej (KW) i zweryfikuj poprawność innych numerów identyfikacyjnych — w całości w przeglądarce, bez wysyłania danych.**

[🔗 **Demo na żywo**](https://wisniabobo.github.io/ekw/) · [Zgłoś problem](https://github.com/wisniabobo/ekw/issues)

![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No dependencies](https://img.shields.io/badge/dependencies-0-success)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)

</div>

---

## ✨ Funkcje

- **Kalkulator KW w czasie rzeczywistym** — wpisz 12 znaków, aby **obliczyć** cyfrę kontrolną, albo pełne 13 znaków, aby **zweryfikować** numer.
- **Rozpisanie krok po kroku** — przejrzysta tabela: znak → wartość → waga → iloczyn → suma `mod 10`.
- **Uniwersalny walidator** z auto-wykrywaniem typu dla:
  **PESEL, NIP, REGON, ISBN, ISMN, ISSN, EAN-13, EAN-8** oraz **IBAN / NRB**.
- **Dekodowanie PESEL** — wyciąga datę urodzenia i płeć z poprawnego numeru.
- **Motyw jasny/ciemny** (zapamiętywany w `localStorage`), bursztynowa estetyka terminala CRT.
- **W pełni responsywny**, mobile-first, dostępny (ARIA, `prefers-reduced-motion`, focus-visible).
- **Zero zależności, zero sieci** — czysty HTML/CSS/JS, wszystko liczone lokalnie.

## 🚀 Demo

➡️ **https://wisniabobo.github.io/ekw/**

## 🧮 Jak działają algorytmy

### Księga wieczysta (KW)

Numer ma postać `SSSS / NNNNNNNN / K` — 4 znaki kodu sądu, 8 cyfr numeru i 1 cyfra kontrolna.

1. Każdy z 12 znaków znaczących zamieniany jest na liczbę:
   `0–9 → 0–9`, `X → 10`, `A → 11`, `B → 12`, … `Z → 33` (litery **Q** i **V** nie występują).
2. Kolejne wartości mnożone są przez wagi z cyklu **1 · 3 · 7**.
3. Cyfra kontrolna = `suma iloczynów mod 10`.

**Przykład:** `WL1A/00272852` →
`1·31 + 3·22 + 7·1 + 1·11 + 3·0 + 7·0 + 1·2 + 3·7 + 7·2 + 1·8 + 3·5 + 7·2 = 189`,
a `189 mod 10 = 9`, więc pełny numer to **`WL1A/00272852/9`**.

### Pozostałe numery

| Numer | Długość | Metoda |
|-------|---------|--------|
| **PESEL** | 11 cyfr | wagi `1 3 7 9 1 3 7 9 1 3`, kontrola `(10 − suma mod 10) mod 10` + dekodowanie daty i płci |
| **NIP** | 10 cyfr | wagi `6 5 7 2 3 4 5 6 7`, kontrola `suma mod 11` (wynik 10 → numer błędny) |
| **REGON** | 9 / 14 cyfr | wagi `8 9 2 3 4 5 6 7` lub `2 4 8 5 0 9 7 3 6 1 2 4 8`, `mod 11` (10 → 0) |
| **ISBN** | 10 / 13 | ISBN-10: wagi `10…1`, `mod 11` (X = 10); ISBN-13: schemat EAN-13 |
| **ISMN** | 13 cyfr | prefiks `979-0`, suma kontrolna jak EAN-13 |
| **ISSN** | 8 znaków | wagi `8 7 6 5 4 3 2`, kontrola `(11 − suma mod 11) mod 11` (X = 10) |
| **EAN-13** | 13 cyfr | wagi `1 3 1 3 …`, `(10 − suma mod 10) mod 10` |
| **EAN-8** | 8 cyfr | wagi `3 1 3 1 …`, `(10 − suma mod 10) mod 10` |
| **IBAN / NRB** | 15–34 / 26 | przeniesienie 4 znaków na koniec, zamiana liter (A=10…Z=35), `mod 97 = 1` |

> Skróty: **PESEL** — Powszechny Elektroniczny System Ewidencji Ludności · **REGON** — Rejestr Gospodarki
> Narodowej · **NIP** — Numer Identyfikacji Podatkowej · **ISBN** — International Standard Book Number ·
> **ISMN** — International Standard Music Number · **ISSN** — International Standard Serial Number ·
> **EAN** — European/International Article Number · **NRB/IBAN** — (International) Bank Account Number.

## 🛠️ Uruchomienie lokalne

Projekt jest w pełni statyczny — wystarczy dowolny serwer plików:

```bash
git clone https://github.com/wisniabobo/ekw.git
cd ekw

# dowolna z metod:
python3 -m http.server 4173      # → http://localhost:4173
# albo
npx serve .
```

Możesz też po prostu otworzyć `index.html` w przeglądarce.

## 📦 Struktura projektu

```
ekw/
├── index.html      # struktura strony
├── styles.css      # design system (tokeny w :root) + responsywność
├── script.js       # wszystkie algorytmy i logika UI (bez zależności)
├── favicon.svg     # ikona
└── .nojekyll       # serwowanie 1:1 przez GitHub Pages
```

## 🌐 Deployment (GitHub Pages)

Strona hostowana jest na GitHub Pages prosto z gałęzi `main`:

1. Wypchnij pliki na `main`.
2. **Settings → Pages → Source: Deploy from a branch → `main` / `root`**.
3. Gotowe: `https://wisniabobo.github.io/ekw/`.

## 🎨 Design

Bursztynowa, terminalowa estetyka („cassette futurism" / CRT). Inspiracja tokenami i wzorcami
komponentów z [**NovusGFX/retro-design-system**](https://github.com/NovusGFX/retro-design-system)
(MIT) — zbioru retro motywów UI do front-endu wspieranego przez AI.

## ⚠️ Zastrzeżenie

Narzędzie ma charakter wyłącznie informacyjny. Weryfikuje jedynie **poprawność cyfry kontrolnej**
(spójność matematyczną numeru) — **nie potwierdza**, że dany numer istnieje, jest aktywny ani komu
przysługuje. Wszystkie obliczenia wykonują się lokalnie; żadne dane nie opuszczają Twojej przeglądarki.

## 📄 Licencja

[MIT](LICENSE) © wisniabobo
