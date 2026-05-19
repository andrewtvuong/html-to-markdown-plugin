# Optional containerized build / test environment.
# Local Mac/Linux is the primary dev path; this image is here for when you
# want hermetic builds or to run tests without touching the host Node setup.
#
# Build:  docker build -t html-to-markdown-plugin .
# Run:    docker run --rm -v "$PWD:/app" -w /app html-to-markdown-plugin \
#           bash -c "npm ci && npm run verify-vendor && npm test && npm run pack"
FROM node:22-alpine

RUN apk add --no-cache bash coreutils zip

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci || npm install

COPY . .

CMD ["bash", "-lc", "npm run verify-vendor && npm test"]
