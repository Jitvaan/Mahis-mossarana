# Mahi's Mossarana 🍚🍴

A retro-styled browser game where you pick "red flags" off a bowl of curd rice — before time runs out!

## 🎮 How to Play

1. Click **Start Now** on the home screen
2. Choose **Easy Mode** (10 picks, one hidden easter egg 👀) or **Hard Mode** (9 picks, no mercy)
3. Click all the **grapes 🍇**, **cashews 🥜**, and **pomegranate seeds** before the 20-second timer runs out
4. **Avoid** clicking the green chilies 🌶️ and curry leaf — they're not red flags!
5. **Easy Mode secret**: Look carefully at the title... 😏

## 🚀 Play Locally

```bash
# Just open index.html in your browser, or:
python3 -m http.server 8000
# Then visit http://localhost:8000
```

## 🌐 Deploy to GitHub Pages

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Set source to **main branch** / root
4. Your game will be live at `https://yourusername.github.io/mahis-mossarana/`

## 🛠️ Tech Stack

- Vanilla HTML, CSS, JavaScript
- Web Audio API for retro chiptune music & SFX
- SVG food items
- Zero dependencies

## 📁 Structure

```
├── index.html          # Game page
├── style.css           # Retro styling
├── game.js             # Game logic
├── assets/
│   └── images/
│       ├── win.jpg     # Win screen image
│       ├── lose.jpg    # Lose screen image
│       └── curd-rice.jpg  # Bowl background
└── README.md
```

---

*Made with ❤️*
