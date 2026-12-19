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

Der [GitHub-Workflow](.github/workflows/docker.yml) prüft Pull Requests und manuelle Starts und veröffentlicht Pushes auf `main` oder `v*`-Tags nach GHCR. Der [Kubernetes-Entwurf](k8s/deployment.yaml) setzt `ghcr.io/eumelnet/lemmings:latest`, den Namespace `spiele`, `local-path`, Nginx, OAuth und den ClusterIssuer `letsencrypt` voraus. Nach Veröffentlichung und Prüfung des Image-Namens mit `kubectl apply -f k8s/deployment.yaml` installieren. Für automatisches Laden `lemmings.zip` im Stammverzeichnis des PVC `lemmings-data` bereitstellen. Der Ingress schützt `lemmings.b.eumel.de` einschließlich `/data/`.

### Aktueller Cluster ohne privaten GHCR-Zugriff

[Lemmings spielen](https://lemmings.b.eumel.de/) · Für diesen Cluster `kubectl apply -k k8s` verwenden. Der Kustomize-Overlay nutzt Nginx mit einem schreibgeschützten Unterordner auf `lemmings-data`. Darin liegen der Inhalt von `dist/` aus Commit `ca2ad2c` und unter `data/lemmings.zip` ein Hardlink zum Spielarchiv im Stammverzeichnis des PVC. Ein neuer Image-Build allein aktualisiert diesen Stand nicht.

Bei einer Aktualisierung zuerst `npm ci && npm run build` ausführen, die Dateien über einen temporären Schreib-Pod in einen neuen Unterordner des PVC kopieren, das Spielarchiv dort wieder einbinden und die Prüfsummen vergleichen. Danach `subPath` in `k8s/kustomization.yaml` anpassen und den Overlay anwenden. Sobald der Cluster das private GHCR-Image herunterladen kann, lässt sich alternativ das Basemanifest mit `kubectl apply -f k8s/deployment.yaml` verwenden.

## Quellen

[js-dos/emulators 8.5.3, Quellstand und Buildanleitung](https://github.com/caiiiycuk/emulators/tree/e6f4e5449a5b17ae3ea0fdccfd453c8d299e9ea5) · GPL-2.0, Lizenz unter `/LICENSE`. Die Spielprogramme und Daten sind separat erforderlich und vom Git- und Docker-Kontext ausgeschlossen.
