FROM node:20-bookworm-slim

# Install Python 3, OpenJDK (Java), and GCC/G++ (C & C++)
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    default-jdk \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 5000
CMD ["node", "server.js"]
