# Εικόνες του οδηγού

Ο οδηγός είναι το `public/guide/index.html` (ανοίγει στο `/guide/` του site, χωρίς κωδικό).
Οι εικόνες του βγαίνουν από το demo (ψεύτικα ονόματα) και ξαναφτιάχνονται όταν αλλάξει η εμφάνιση:

```bash
VITE_DATA_SOURCE=memory npx vite build --outDir /tmp/roka-demo
npx vite preview --outDir /tmp/roka-demo --port 5182 &
node scripts/guide/shoot.mjs http://localhost:5182/ /tmp/roka-guide     # screenshots + θέσεις κουμπιών
python3 scripts/guide/annotate.py /tmp/roka-guide public/guide/img      # βελάκια, WebP
```

Χρειάζονται `google-chrome` (ή `CHROME=/path/to/chrome`) και Python με Pillow.
Τα βήματα και τα βελάκια ορίζονται στο `shoot.mjs` (`shot(...)`), τα κείμενα στο `public/guide/index.html`.
