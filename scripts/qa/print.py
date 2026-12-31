"""Export each three-page résumé and ensure the print job leaves the reader intact."""

import argparse
import shutil
import subprocess
from pathlib import Path

from explore import local_url
from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", type=local_url, default="http://localhost:3000/")
    parser.add_argument("--out", type=Path, required=True)
    opt = parser.parse_args()
    opt.out.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-compositing"],
        )
        for lang in ("en", "es", "fr"):
            page = browser.new_page(
                viewport={"width": 1440, "height": 900}, reduced_motion="reduce"
            )
            page.goto(opt.preview + (lang + "/" if lang != "en" else "") + "#profile")
            page.wait_for_selector("#top[data-reading]")
            page.evaluate("document.fonts.ready")
            page.locator(".headshot").evaluate("el=>el.decode()")
            file = opt.out / f"Clement-Peponnet-{lang.upper()}.pdf"
            assert not file.exists(), file
            page.pdf(path=file, print_background=True, prefer_css_page_size=True)
            page.wait_for_function(
                'document.querySelectorAll("details[open]").length === 0'
            )
            assert page.locator("#top[data-reading]").count() == 1
            if shutil.which("pdftotext"):
                pages = (
                    subprocess.check_output(["pdftotext", "-layout", file, "-"])
                    .decode()
                    .split("\f")
                )
                pages = [" ".join(p.split()) for p in pages if p.strip()]
                assert len(pages) == 3, (lang, len(pages))
                for n, terms in enumerate(
                    [
                        [
                            "clement.peponnet@gmail.com",
                            "Forward Deployed Engineer",
                            "Wavestone",
                            "CAC 40",
                            "Principal Tech Leads",
                            "Senior FDE",
                            "AI Lab",
                            "50 consult",
                            "1 h",
                            "5 min",
                            {"fr": "80 ETP", "en": "80 FTEs", "es": "80 ETC"}[lang],
                        ],
                        [
                            "Snetor AI Hub",
                            "0 → 150",
                            "≈50",
                            "Microsoft Fabric",
                            "MVP",
                            "AI Champions",
                            "PIM",
                            "Microsoft × ENGIE",
                            "ServiceNow",
                            {
                                "fr": "au moins 150 personnes",
                                "en": "at least 150 people",
                                "es": "al menos a 150 personas",
                            }[lang],
                            {
                                "fr": "2 h → 15 min par facture fournisseur",
                                "en": "2 h → 15 min per supplier invoice",
                                "es": "2 h → 15 min por factura de proveedor",
                            }[lang],
                        ],
                        [
                            "Anthropic",
                            "Claude Code 101",
                            "Claude Code in Action",
                            "Quickdraw",
                            "Terraform",
                            "landing zone",
                            "GitHub Actions",
                            "CI/CD",
                            "backend",
                            "frontend",
                            "Claude Code · GitHub Actions · Azure",
                        ],
                    ]
                ):
                    for term in terms:
                        assert term in pages[n], (lang, n, term)
                assert "CRM" not in "".join(pages)
            print(lang, "PASS", file)
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
