FROM node:20-alpine
WORKDIR /app
COPY package.json /app
RUN npm install
COPY index.js /app
CMD ["npm", "run", "start"]
EXPOSE 3000