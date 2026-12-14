FROM node:22-alpine AS build
WORKDIR /workspace
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/templates/default.conf.template
ENV PORT=80 API_UPSTREAM=http://api:8081
COPY --from=build /workspace/dist/portal-cidadao/browser /usr/share/nginx/html
EXPOSE 80
