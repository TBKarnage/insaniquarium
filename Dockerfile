FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_PARENT_WEBHOOK_URL=""
ARG VITE_PARENT_EMAIL=""
ARG VITE_PARENT_PIN=""

ENV VITE_PARENT_WEBHOOK_URL=$VITE_PARENT_WEBHOOK_URL
ENV VITE_PARENT_EMAIL=$VITE_PARENT_EMAIL
ENV VITE_PARENT_PIN=$VITE_PARENT_PIN

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
