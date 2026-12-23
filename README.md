# Sakura AI Research Lab

[研究室網站](https://sakura-ai-research-lab.github.io/) · [English protocol](https://sakura-ai-research-lab.github.io/toon-01-en.html) · [研究方案](https://sakura-ai-research-lab.github.io/toon-01.html) · [研究報告 001](https://sakura-ai-research-lab.github.io/reports/001/index.html) · [Report 001](https://sakura-ai-research-lab.github.io/reports/001/index.html#en) · [作品比較](https://sakura-ai-research-lab.github.io/#comparison) · [評測工具](https://sakura-ai-research-lab.github.io/#workbench)

This repository hosts the public website of Sakura AI Research Lab. GitHub Pages serves the static files from the root of `main`.

- `index.html` contains the bilingual home page, the three-view comparison for Character 668 and the browser tool.
- [Report 001](reports/001/index.html) documents one retrospective case. The [Chinese](reports/001/Sakura_Research_001_ZH.pdf) and [English](reports/001/Sakura_Research_001_EN.pdf) PDFs accompany the bilingual web edition. The [study folder on GitHub](https://github.com/Sakura-AI-Research-Lab/avatar-evaluation-kit/tree/main/studies/toon-01/reports/001) records the findings separately from the planned TOON-01 pilot.
- `reports/001/views/` contains the original crop and nine full-body views. The front IoUs use separate masks in the reference framing, with outer ink excluded. Side and back views have no reference scores.
- `toon-01.html` and `TOON-01-v0.2.md` contain the Traditional Chinese study design and its downloadable source.
- `toon-01-en.html` and `TOON-01-v0.2.en.md` contain the full English edition. Both editions use the same original P01 prompt and section links.
- [avatar-evaluation-kit](https://github.com/Sakura-AI-Research-Lab/avatar-evaluation-kit) maintains the [MIT-licensed kit](https://github.com/Sakura-AI-Research-Lab/avatar-evaluation-kit/blob/main/LICENSE), bilingual review sheets, tests and synthetic fixtures.
- `assets/share-card.png` is the preview image shown when someone shares a link to the site.

For local preview, run `python3 -m http.server 8000` from this directory and open [localhost](http://localhost:8000/). Keep the downloadable ZIP and both review sheets in sync with the evaluation kit. The images in the comparison are published for viewing. Their respective rights holders retain their rights.
