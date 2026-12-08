FROM node:latest

WORKDIR /usr/app

# Abhängigkeiten installieren
COPY package*.json ./
RUN npm install

# Angular CLI global installieren
RUN npm install --no-audit --no-fund && npm cache clean --force && npm install -g @angular/cli@19
# Quellcode kopieren
COPY . .

EXPOSE 4200

# Angular mit TypeScript-Live-Kompilierung starten (--host 0.0.0.0 macht es außerhalb des Containers erreichbar)
CMD ["ng", "serve", "--host", "0.0.0.0", "--poll", "2000"]
