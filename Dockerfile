
ARG NODE_VERSION=20

################################################################################
# Use node image for base image for all stages.
FROM node:${NODE_VERSION}-alpine AS base

# Set working directory for all build stages.
WORKDIR /usr/src/app


################################################################################
# Create a stage for installing production dependecies.
FROM base AS deps

# Download dependencies as a separate step to take advantage of Docker's caching.
# Leverage a cache mount to /root/.npm to speed up subsequent builds.
# Leverage bind mounts to package.json and package-lock.json to avoid having to copy them
# into this layer.
RUN npm install -g npm@latest


# RUN --mount=type=secret,id=npm_token \
#     NPM_TOKEN=$(cat /run/secrets/npm_token) && \
#     npm config set //pkgs.dev.azure.com/StandardsShield/Artifacts/_packaging/Wheels/npm/registry/:_authToken=$NPM_TOKEN && \
#     npm config set registry=https://pkgs.dev.azure.com/StandardsShield/Artifacts/_packaging/Wheels/npm/registry/ && \
#     # npm config set @StandardsShield:registry=https://pkgs.dev.azure.com/StandardsShield/Artifacts/_packaging/Wheels/npm/registry/
RUN --mount=type=bind,source=package.json,target=package.json \
    --mount=type=bind,source=package-lock.json,target=package-lock.json \
    --mount=type=cache,target=/root/.npm \
    --mount=type=secret,id=npm_token \
    NPM_TOKEN=$(cat /run/secrets/npm_token) && \
    npm config set //pkgs.dev.azure.com/StandardsShield/Artifacts/_packaging/Wheels/npm/registry/:_authToken=$NPM_TOKEN && \
    npm config set registry=https://pkgs.dev.azure.com/StandardsShield/Artifacts/_packaging/Wheels/npm/registry/ && \
    npm ci --omit=dev
################################################################################
# Create a stage for building the application.

ARG BUILD_CONFIG=production

FROM deps AS build

ARG BUILD_CONFIG

RUN --mount=type=bind,source=package.json,target=package.json \
    --mount=type=bind,source=package-lock.json,target=package-lock.json \
    --mount=type=cache,target=/root/.npm \
    npm ci

# Copy the rest of the source files into the image.
COPY . .
# Run the build script.
RUN npm run build -- --configuration=${BUILD_CONFIG}

# Create a new stage to run the application with minimal runtime dependencies
# where the necessary files are copied from the build stage.
FROM nginx:stable-alpine-slim AS final

# Use production node environment by default.
ENV NODE_ENV=production

# Copy custom Nginx configuration file if you have one
COPY nginx.conf /etc/nginx/nginx.conf

# Copy the production dependencies from the deps stage and also
# the built application from the build stage into the image.
COPY --from=build /usr/src/app/dist/frontend/browser /usr/share/nginx/html

# Expose the port that the application listens on.
EXPOSE 80

# Run the application.
CMD ["nginx", "-g", "daemon off;"]
