# GenAI Career Hub

A small static web app that tracks enterprise GenAI for an Amazon Connect and AWS Bedrock practitioner, organised in three tracks:

- **This week**: the latest weekly update and one career action
- **Skills**
  - **Skills map**: Amazon Connect, core AWS services and GenAI on AWS, each with principal-level competencies, official free resources and hands-on projects
  - **Tech radar**: AWS GenAI and open-source stack in Adopt / Trial / Assess / Hold rings
  - **Playbook**: reference architecture, four blueprints and a production-readiness checklist
  - **System design**: a roadmap of 80+ topics with an enterprise angle, an interview question and a checked source, plus practice problems
- **Certifications**
  - **All certifications**: ranked AWS, Anthropic and other credentials with a "done" tracker
  - **Study plans**: AIP-C01 (domains and a 9-week plan), AWS Partner FDE and Claude Certified Architect
  - **Practice questions**: 30 original AIP-C01 questions with answers linked to AWS docs
- **Career**
  - **Career plan**: positioning and a 12-month roadmap
  - **Amazon prep**: the 16 Leadership Principles with questions and story hints, Principal Engineering tenets, system design and writing
  - **GenAI interview prep**: questions with model answers and ten use-case designs
  - **AI labs in India**: which labs hire in India and which roles fit
- **Archive**: every weekly update

Progress ticks are saved in your browser only.

## How it works

- Plain HTML, CSS and JavaScript; no build step, no dependencies.
- All content is in `data/*.json`. Every item links to its source.
- A GitHub Action validates the data (`scripts/validate_data.py`) and deploys to GitHub Pages on every push to `main`.
- The data is refreshed weekly following [UPDATING.md](UPDATING.md).

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## One-time setup

In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
