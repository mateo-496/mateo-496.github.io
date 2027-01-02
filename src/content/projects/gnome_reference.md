---
layout: page
title: Reference, a GNOME Shell extension
description: Cheat sheets for tmux, vim, git and Fedora in the top bar; click a shortcut to copy it
date: "December 2026"
category: /engineering
related_publications: false
---

- **Context:** Personal tool for my Fedora desktop, December 2026
- **Stack:** GJS (GNOME JavaScript), GSettings, GNOME Shell 46 to 50
- **Links:** [Code](https://github.com/mateo-496/gnome-reference)

A button in the top bar opens a popup with cheat sheets for **tmux**, **vim**, **git** and **Linux (Fedora)**, sorted by category. Clicking a line copies the key or command to the clipboard.

## Your own sheets

Any `.json` file dropped in the extension's `shortcuts/` folder becomes a new tab, read again each time the popup opens, so there is nothing to rebuild:

```json
{
  "name": "docker",
  "categories": {
    "Containers": [
      ["docker ps -a", "List all containers"],
      ["docker logs -f NAME", "Follow logs"]
    ]
  }
}
```

## Settings

A preferences window covers the icon and label, position in the panel, copy on click, remembering the last sheet, a keyboard shortcut to open the popup, and the look: accent color, size, fonts, compact rows.
