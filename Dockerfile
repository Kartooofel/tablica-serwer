FROM node:24-alpine
WORKDIR /app
COPY . .
RUN mkdir -p /app/data && chown node:node /app/data
ENV HOST=0.0.0.0 DATA=/app/data
USER node
VOLUME /app/data
EXPOSE 4173
CMD ["node", "server.mjs"]
