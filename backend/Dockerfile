FROM node:latest

WORKDIR /usr/app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000
#CMD ["node", "src/server.js"] #Without hotreload
CMD ["node", "--watch", "src/server.js"]