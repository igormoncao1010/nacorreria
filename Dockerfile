FROM node:24-alpine
WORKDIR /app
COPY package.json server.js socket-server.js index.html style.css main.js sim.js renderer.js traffic.js regions.js places.js network.js sw.js manifest.webmanifest icon.svg ./
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production
ENV PORT=5173
EXPOSE 5173
CMD ["node","server.js"]







