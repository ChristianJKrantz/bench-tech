<img align="right" src="icon-192.png" alt="" width="64" height="64">

# Bench Tech

**PC hardware and system maintenance, one chapter at a time. Every review sheet is answered from the slides, and you practice until each answer sticks. Hints point the way. If you're still stuck after two tries, the answer is shown so the miss teaches you something, but chapter tests never give answers away.**

Bench Tech is laid out like a repair bench: each chapter is a labeled parts bin on an ESD mat. Open a bin to study its review sheet, drill the flashcards, practice with scenario questions, put procedures back in order, and pass the chapter test.

### ▶ [Study here](https://christianjkrantz.github.io/bench-tech/)

Works in any modern browser on desktop, tablet or phone. No install, no account, no tracking. It also works offline once it's loaded.

![Home bench: chapter bins with progress meters and the next thing to study](docs/desktop.png)

---

## What's inside

| Chapter | Topics |
|---|---|
| **01 Intro to the PC** | Binary, hex and ASCII, ports and parts, firmware, how chips are made, safety |
| **02 Operating systems** | What an OS does, file systems, Windows versions, installs, the boot sequence |
| **03 Motherboards** | Form factors, chipsets, buses and slots, system resources, BIOS/UEFI |
| **04 The CPU** | CPU parts, cache levels, speed features, threading, sockets |
| **05 Power supplies** | Ohm's law, the multimeter, ATX voltages, connectors, surge protection, UPS |
| **06 Memory** | DDR generations, packages, channels, ECC, ROM types |
| **07 Input devices** | USB and HID, keyboards, mice, touch screens, wireless |
| **08 Video** | Display types, resolution standards, display terms, video cards, plugs |
| **09 Audio** | Sampling, MIDI, speakers, codecs, MPEG, DVB |
| **10 Hard drives & SSDs** | Disk geometry, MBR and GPT, partitions, file systems, SATA, M.2 |
| **11 Optical discs** | CD, DVD and Blu-ray, CLV and CAV, UDF, copy protection |
| **12 Printers** | The 7 laser steps, printer types, spooling, symptoms |
| **13 Laptops & mobile** | Phone IDs, docks, power plans, mobile OSes, mobile security |
| **17 Troubleshooting** | The boot sequence, BSoD, the Registry, Windows diagnostic tools, backups |
| **18 Data recovery** | Recovery menus, Safe Mode, msconfig, System Restore, system image lab |

That adds up to **370 review items**, **142 scenario questions** and **20 step-order drills**, plus four **bench drills** that never repeat: Ohm's law and power, binary/decimal/hex conversion, metric prefixes, and ATX voltage rails.

---

## Study modes

- **Review sheet**: every item on the chapter's test review, answered and explained. Turn on **Recall mode** to hide the answers and mark each one *Got it* or *Again*. Items that come from outside the slides are flagged "Check your notes".
- **Flashcards**: spaced repetition. Cards you know come back less often.
- **Practice**: 15 questions at a time, unsolved ones first. A wrong pick explains what that choice really is. After two misses the right answer is highlighted, and you still pick it yourself. It doesn't count as solved until you get it on the first try.
- **Step order**: procedures from the slides (installing RAM, the laser printing process, the boot sequence, the system image lab) shuffled for you to tap back into order.
- **Chapter test**: 20 questions, one pick each, no hints, and the right answers are never shown. 80% passes and stamps the chapter. At the end you get a list of topics to review.

![Step order drill on a phone, light theme](docs/phone.png)

---

## Bench drills

![Ohm's law bench drill](docs/drill.png)

Typed answers for Ohm's law and number conversions, multiple choice for prefixes and voltage rails. Two hints are available; the answer is shown after both hints and two misses.

---

## Running it locally

It's a static site with no build step:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Tests (Node and Playwright):

```sh
node tests/test_content.js   # content checks: ids, definitions, question wording, step lists
node tests/test_ui.js        # browser checks: practice, tests, step order, drills, phone layout
```

## License

[MIT](LICENSE)
