# Fitly per Sideloadly auf dem iPhone installieren

**Kein App Store.** Echte `.ipa` → Sideloadly → iPhone.

## Was du brauchst

1. Windows-PC  
2. [Sideloadly](https://sideloadly.io/) (kostenlos)  
3. Apple-ID (kostenlos reicht)  
4. USB-Kabel + iPhone  
5. Die Datei **`Fitly-sideload.ipa`** (aus GitHub Actions Artifact)

## IPA bauen (GitHub Actions – kein Mac nötig)

1. Dieses Projekt `fitly-ios` als **eigenes GitHub-Repo** pushen (Root = dieses Verzeichnis).  
2. GitHub → **Actions** → **Build iOS IPA (Sideloadly)** → **Run workflow**  
3. Nach ~5–15 Min: Artifact **`Fitly-sideload-ipa`** herunterladen  
4. Zip entpacken → `Fitly-sideload.ipa`

## Auf dem iPhone installieren

1. iPhone per USB an den PC  
2. iPhone entsperren → **Diesem Computer vertrauen**  
3. Sideloadly starten  
4. `Fitly-sideload.ipa` hineinziehen  
5. Apple-ID eintragen → **Start**  
6. iPhone: **Einstellungen → Allgemein → VPN & Geräteverwaltung** → Entwickler **vertrauen**  
7. App **Fitly** öffnen  

### Wichtig

- Kostenlose Apple-ID: App läuft ca. **7 Tage**, dann mit Sideloadly neu signieren (gleiche IPA, gleiche Apple-ID).  
- iOS kann „nicht vertrauenswürdiger Entwickler“ melden → mit Schritt 6 beheben.  
- PC und iPhone müssen beim Installieren verbunden sein.

## Lokal neu bauen (optional)

```bat
SYNC_AND_PUSH.bat
```

Oder manuell:

```bash
npm install
npx cap sync ios
git add -A && git commit -m "update" && git push
```

Dann Actions erneut laufen lassen.
