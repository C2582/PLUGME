FROM node:18-alpine
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
RUN npm ci --production || npm install --production

# Copy app
COPY . .

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "index.js"]
