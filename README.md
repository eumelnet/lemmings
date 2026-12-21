# All New World of Lemmings · DOS 1.53

Diese Browserfassung betreibt das englische Originalspiel `L3F.EXE` mit DOSBox als WebAssembly-Worker. Die deutsche JavaScript-Oberfläche übernimmt Canvas, Maus, Tastatur, Ton, Vollbild und die lokale Dateisicherung. Das Spiel hat drei Stämme mit je 30 Kampagnenleveln.

## Start

Wenn `dist/` und `data/lemmings.zip` bereits vorhanden sind, reicht `python3 start.py` im Projektordner. Öffne [http://127.0.0.1:8085/](http://127.0.0.1:8085/). Ein anderer Port lässt sich mit `PORT=8086 python3 start.py` wählen.

Für einen frischen Build unter Ubuntu mit Python 3 und Node.js 22 oder neuer:

```bash
sudo apt install lhasa
python3 import_game.py /mnt/d/lemmings
npm ci
npm run build
python3 start.py
```

Der Import liest die selbstentpackenden LHA-Archive `disk1/01.EXE`, `disk2/02.EXE` und `disk3/03.EXE`. Er prüft alle 90 Leveldateien sowie die ZIP-Integrität. Diskette 4 enthält nur Gravis-UltraSound-Daten. Die Browserfassung nutzt Sound Blaster, Port 220, IRQ 7, DMA 1 und SVGA. Die 20 Byte Startkonfiguration entsprechen der Ausgabe des DOS-Setups. Die Originaldisketten werden nicht verändert.

## Spielen und speichern

1. **Kids** oder **Adults** wählen und **Spiel starten** anklicken. Mit `Esc` die Introsequenzen überspringen.
2. Im Luftschiff auf die grüne Tür **Map Room** klicken. Insel und anschließend das Gebäude für Level 1 anklicken. Alternativ führen die Figuren im Luftschiff direkt zum nächsten Level ihres Stamms.
3. Mit der Maus steuern. Die Browserleiste pausiert die Emulation, schaltet den Ton um und aktiviert Vollbild. Weitere [Spielhilfen](CHEAT.md).
4. Zuerst die Speicherfunktion des DOS-Spiels verwenden. Dann oben **Sichern** anklicken und die Bestätigung abwarten. Der Browser speichert eine Kopie des DOS-Dateisystems in IndexedDB, nicht den Arbeitsspeicher oder die genaue Position in einem laufenden Level.
5. Beim nächsten Start **Gesicherten DOS-Spielordner laden** aktiviert lassen, dann den Spielstand im Spiel laden. Die Sicherung gilt nur für dieses Browserprofil und dieselbe Adresse inklusive Port. Erneutes Sichern ersetzt die bisherige Kopie. Löschen der Websitedaten entfernt sie.

## Container und Kubernetes

```bash
docker build -t lemmings-web:local .
docker run --rm -p 127.0.0.1:8085:8080 \
  --mount "type=bind,src=$PWD/data/lemmings.zip,dst=/usr/share/nginx/html/data/lemmings.zip,readonly" \
  lemmings-web:local
```

Ohne Mount erscheint die Dateiauswahl für die eigene `lemmings.zip`. Das Archiv bleibt bei dieser Auswahl im Browser. Python-Server und Docker dürfen nicht gleichzeitig denselben Port belegen.

Der [GitHub-Workflow](.github/workflows/docker.yml) prüft Pull Requests und manuelle Starts und veröffentlicht Pushes auf `main` oder `v*`-Tags nach GHCR.

## Kubernetes mit Helm

**Zusätzlich zum Image erforderlich:** `lemmings.zip`. Für den automatischen Start auf `https://lemmings.b.eumel.de` liest ein Init-Container die Originaldaten aus dem privaten Repository [spiele-data](https://github.com/eumelnet/spiele-data). Er prüft SHA-256, ergänzt fehlende Dateien im PVC `lemmings-data` und bricht bei abweichenden Dateien ab. Der Webserver hat nur Lesezugriff auf die Daten.

Im Checkout von `spiele-data` einmal pro Cluster [Namespace und Secret einrichten](https://github.com/eumelnet/spiele-data#neuer-cluster). Dann im selben Checkout:

```sh
sh deploy.sh lemmings
kubectl -n spiele rollout status deployment/lemmings-web
```

Das Skript verwendet `webapp` 0.2.0 mit `common.yaml` und `helm/lemmings.yaml`. Es setzt `local-path`, nginx-Ingress, OAuth und den ClusterIssuer `letsencrypt` voraus. Das [bisherige Manifest](k8s/deployment.yaml) bleibt als Alternative für manuell befüllte PVCs. Nicht parallel zum Helm-Release anwenden.

## Quellen

[js-dos/emulators 8.5.3, Quellstand und Buildanleitung](https://github.com/caiiiycuk/emulators/tree/e6f4e5449a5b17ae3ea0fdccfd453c8d299e9ea5) · GPL-2.0, Lizenz unter `/LICENSE`. Die Spielprogramme und Daten sind separat erforderlich und vom Git- und Docker-Kontext ausgeschlossen.
