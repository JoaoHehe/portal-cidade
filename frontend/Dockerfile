FROM node:22-alpine AS build
WORKDIR /workspace
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV API_HOST=api API_PORT=8081
COPY --from=build /workspace/dist/portal-cidadao/browser /usr/share/nginx/html
EXPOSE 80
