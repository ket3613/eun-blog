##############################
# 1) deps stage: 의존성 설치
##############################
FROM node:26.14.0 AS deps
WORKDIR /app

# package.json만 먼저 복사 → node_modules 캐시 활용
COPY package.json package-lock.json ./

# 🔥 Next.js 빌드는 devDependencies(= next, eslint, typescript 등) 필요
#    Node 22에서는 npm 동작이 더 엄격해 omit=dev 사용 시 빌드 100% 실패함
RUN npm ci --include=dev
# 또는 그냥 RUN npm ci 로 동일함


##############################
# 2) builder stage: Next.js build
##############################
FROM node:26.14.0 AS builder
WORKDIR /app

# deps 단계에서 설치한 node_modules 복사
COPY --from=deps /app/node_modules ./node_modules

# 소스 코드 전체 복사
COPY . .

# Next.js telemetry OFF
ENV NEXT_TELEMETRY_DISABLED=1

# ----- 환경변수 주입 -----
# 클라이언트 번들에서 사용할 공개 변수(NEXT_PUBLIC_*)는 "빌드 시점"에 고정됩니다.
# CI나 docker build 시 아래 ARG로 값을 전달하세요.
#   docker build --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.taeklab.cc -t eun-blog:latest .
ARG NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL


# 🔥 Next.js standalone 빌드를 수행
RUN npm run build


##############################
# 3) runtime stage: 실제 배포
##############################
# 실행 단계는 slim 이미지: git·ImageMagick·개발용 라이브러리가 빠져 취약점 스캔(Grype) 대상이 크게 준다
FROM node:26.14.0-slim AS runner
WORKDIR /app

# OS 보안 패치를 적용하고, 실행에 필요 없는 npm·corepack·yarn 을 지운다
# (npm 안에 들어 있는 tar·glob 등이 취약점 스캔에 잡히기 때문. 앱은 node server.js 로만 실행)
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && rm -rf /var/lib/apt/lists/* \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-* \
 && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg

# 런타임 모드 설정
ENV NODE_ENV=production
ENV PORT=8082
ENV HOSTNAME=0.0.0.0

# 런타임에도 동일 변수 주입(서버 전용 코드에서 사용할 가능성 대비)
ARG NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}

# Standalone 빌드 결과만 복사
# - standalone 디렉토리 안에 server.js, node_modules 포함됨
# root 가 아닌 기본 node 사용자로 실행 (컨테이너 탈취 시 피해 범위 축소)
# .next/cache(이미지 최적화 캐시)에 쓸 수 있도록 소유권을 node 로 지정
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node

# 외부 노출 포트
EXPOSE 8082

# JSON CMD 포맷 (signal handling 안정)
CMD ["node", "server.js"]
