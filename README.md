# ReadsFalse

[![tests](https://github.com/cagri-yalcin/readsfalse/actions/workflows/tests.yml/badge.svg)](https://github.com/cagri-yalcin/readsfalse/actions/workflows/tests.yml)

**You wrote NO. The program reads false.**

In a YAML file, a value without quotes is not always the text that stands there. `NO` is Norway for you and "no" for PyYAML, Ruby, SnakeYAML and PHP. ReadsFalse shows what eleven libraries read, and finds the values in your own files that need quotes.

**[Try it in your browser](https://cagri-yalcin.github.io/readsfalse/)**. Nothing you type is sent anywhere.

![country: NO is false for four of eleven libraries](docs/demo.png)

## Who reads what

A dash means: the text, as it was written.

| Library | `NO` | `on` | `22:22` | `0644` | `0o644` | `1.10` | `1_000` | `1e3` | `12e4567` | `2026-12-29` |
|---|---|---|---|---|---|---|---|---|---|---|
| PyYAML (Python, Ansible) | **false** | **true** | **1342** | **420** | – | **1.1** | **1000** | – | – | date |
| Psych (Ruby, Rails) | **false** | **true** | **80520** | **420** | – | **1.1** | **1000** | – | – | date |
| SnakeYAML (Java, Spring) | **false** | **true** | **1342** | **420** | – | **1.1** | **1000** | **1000** | **infinity** | date |
| yaml extension (PHP) | **false** | **true** | **1342** | **420** | – | **1.1** | **1000** | – | – | – |
| Symfony YAML (PHP) | – | – | – | – | **420** | **1.1** | **1000** | **1000** | **infinity** | **1798502400** |
| js-yaml 3 (Node.js) | – | – | **1342** | **420** | – | **1.1** | **1000** | **1000** | **infinity** | date |
| js-yaml 5 (Node.js) | – | – | – | **644** | **420** | **1.1** | – | **1000** | – | – |
| yaml (Node.js) | – | – | – | **644** | **420** | **1.1** | – | **1000** | **infinity** | – |
| yaml.v3 (Go, Docker Compose) | – | – | – | **420** | **420** | **1.1** | **1000** | **1000** | – | date |
| ruamel.yaml (Python) | – | – | – | **644** | **420** | **1.1** | **1000** | **1000** | **infinity** | date |
| serde_yaml (Rust) | – | – | – | – | **420** | **1.1** | – | **1000** | – | – |

The older rules, YAML 1.1 from 2005, take `NO`, `on` and `22:22` for something else. The newer ones, YAML 1.2 from 2009, do not. Libraries follow the one, the other, or a mixture.

## In your own files

You need Node.js 20 or newer. There is nothing else to install, and files are only read.

```console
$ npx github:cagri-yalcin/readsfalse compose.yaml
compose.yaml:2  1.10  is the number 1.1 for all
compose.yaml:5  NO  can be false
compose.yaml:8  22:22  can be 1342 or 80520
3 of 8 values without quotes need a look
```

One value alone: `npx github:cagri-yalcin/readsfalse --value NO`. The exit code is 1 if something needs quotes, so it can stand in a check before a commit.

## When it matters

- **Versions.** `3.10` is the number 3.1 for all eleven.
- **File rights.** `0644` is 420 for some, which is the right one, and 644 for others, which means other rights.
- **Ports and times.** `22:22` can be 1342: 22 times 60, plus 22.
- **Short ids.** A commit such as `12e4567` can be the number infinity.
- **Lists of countries, people or answers.** `NO`, `on`, `Null`.

What to do: put quotes around everything that is a text. A program that knows which type it needs may put a value right by itself. Docker Compose, for example, expects texts for ports. Do not count on it everywhere.

## How it is checked

`bench/engine.mjs` makes random values: words, numbers in four bases, exponents, dates, ids, and all of them with a sign, a dot or an underscore in the wrong place. The real libraries read them behind `key: `, and the tool has to come to the same type and the same value.

In the last large runs that was 1,000,000 values for each, 11,000,000 answers, with no difference. Every push asks 2,200,000 new ones on GitHub.

`bench/files.py` looks through real files and compares the values that the tool finds with those that PyYAML finds. In 5,920 files from other people's programs it found 89,859 of 90,097, on the right lines, and one too many. What it missed stands mostly in lists and maps within each other. The first version missed one in five; that only showed on this many files.

## Limits

- It looks at values, not at keys. `on:` in a GitHub workflow is `true` for PyYAML, too.
- Values with blanks or other signs in them are not looked at. Neither are times with a date, such as `2026-12-29T10:00:00Z`.
- It does not know what your program does with the value afterwards.
- Other versions of a library can read in another way. js-yaml 3 and 5 are both in here for that reason. The checks print the versions that they used.
- GitHub Actions has a reader of its own that cannot be asked here.

## Before this

The [Norway problem](https://bram.us/2022/01/11/yaml-the-norway-problem) is well known, and [yamllint](https://yamllint.readthedocs.io/en/stable/rules.html#module-yamllint.rules.truthy) warns of words like `NO`. This one puts the libraries next to each other, and looks at numbers, times and dates as well.

The fonts are Familjen Grotesk and Red Hat Mono (OFL).

## Türkçe özet

YAML dosyasında tırnaksız yazılan değer her zaman yazdığın metin olarak okunmaz. Ülke kodu olarak yazılan `NO` (Norveç), on bir kütüphaneden dördünde `false` oluyor: PyYAML (Ansible), Ruby, SnakeYAML (Spring) ve PHP'nin yaml eklentisi. `22:22` bazılarında 1342 sayısına, `3.10` ise hepsinde 3.1'e dönüşüyor. ReadsFalse yazdığın değeri on bir kütüphanenin nasıl okuduğunu gösterir ve kendi dosyandaki tırnak isteyen değerleri satır satır bulur. Gerçek kütüphanelerin 11.000.000 cevabıyla karşılaştırıldı, fark çıkmadı. Çözüm basit: metin olan her değeri tırnak içine al. Anahtarlara (`on:` gibi) ve boşluk içeren değerlere bakmaz.

## Licence

MIT. Developed with Claude (AI) by İbrahim Çağrı Yalçın.
