FROM node:22-alpine

WORKDIR /usr/app
ENV NG_CLI_ANALYTICS=false

COPY package*.json ./
RUN npm install --no-audit --no-fund && npm install -g @angular/cli@19 && npm cache clean --force

COPY . .

EXPOSE 4200

CMD ["ng", "serve", "--host", "0.0.0.0", "--poll", "2000"]
