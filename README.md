# webtech-gruppe2
## Setup für Teammitglieder
```code
git clone https://github.com/pintere6/webtech-gruppe2.git
git switch <nachname>
```

## Branches mit Main updaten
Bevor man irgendwas macht soll man das ausführen
```code
git switch <nachname>
git rebase Main
```

## Hochpushen
Wichtig bitte nicht direkt ins Main pushen
```code
git switch <nachname>
git add .
git commit -m 'sinnvolle Message'
git push
```
Wenn man wieder auf das Repository online geht müsste ein Feld mit Pull-Requests auftauchen. Bitte dann irgendwen anderes zumm Durchschauen assignen und Pull-Request abschicken. Der der Assigned ist muss den Code durchschauen und freigeben, dann wird es erst ins Main gepusht


