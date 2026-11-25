# cars3 sources

No third-party model is shipped by `cars3`. Every car is built at boot from the profile tables in `pipeline/cars3/*.js`,
which `trace.py` writes from the pixel traces in `models.py` (run `python3 -I trace.py` here to regenerate them).
The traces were read off the reference photos in `refs/cars/{model}/` (credits in each `CREDITS.tsv`, all Wikimedia
Commons, CC BY-SA or public domain). The photos are references only; nothing from them is embedded in the game.

Nothing was downloaded into this folder: the strong candidates found in the research (see `research/reports/cars3.md`)
are on Sketchfab, whose download endpoint needs a signed-in account (`/v3/models/{uid}/download` answers 401).
If the owner downloads one of those by hand, put the file here with its page URL, author and licence.
