pipeline {
  agent any
  environment {
    COMPOSE_DIR = '/host/eun-blog'
    SERVICE     = 'app'
    IMAGE       = 'eun-blog:latest'

    // 여기 추가
    NEXT_PUBLIC_API_BASE_URL = 'https://api.taeklab.cc'

    // 이미지 취약점 스캐너. 태그는 바뀔 수 있으니 digest 로 고정한다 (올릴 때 태그와 digest 를 같이 바꾼다)
    GRYPE_IMAGE = 'anchore/grype:v0.122.1@sha256:661583704a253c0448ed63998b5ea2cd9d5a76ee71eedc4aed439b8ce3e93a1c'
  }
  stages {
    stage('Checkout') {
      steps { checkout scm }
    }
    stage('Build Image') {
      steps {
        sh '''
          set -eu

          # 환경변수 제대로 들어왔는지 확인 (디버깅용)
          echo "NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}"

          docker build --pull \
            --build-arg NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL} \
            -t ${IMAGE} .
        '''
      }
    }
    stage('Scan Image (Grype)') {
      // 고칠 수 있는(--only-fixed) HIGH 이상 취약점이 있으면 여기서 멈추고 배포하지 않는다.
      // 취약점 DB 는 grype-db 볼륨에 캐시해 매번 내려받지 않는다.
      steps {
        sh '''
          set -eu
          rm -f grype-report.txt
          docker volume create grype-db >/dev/null
          rc=0
          docker run --rm \
            -v /var/run/docker.sock:/var/run/docker.sock \
            -v grype-db:/grype-db \
            -e GRYPE_DB_CACHE_DIR=/grype-db \
            -e GRYPE_CHECK_FOR_APP_UPDATE=false \
            ${GRYPE_IMAGE} docker:${IMAGE} \
            --only-fixed --fail-on high -o table > grype-report.txt || rc=$?
          cat grype-report.txt
          exit $rc
        '''
      }
      post {
        always { archiveArtifacts artifacts: 'grype-report.txt', allowEmptyArchive: true }
      }
    }
    stage('Deploy (Compose)') {
      steps {
        sh '''
          set -eu
          cp -f ${WORKSPACE}/docker-compose.yml ${COMPOSE_DIR}/
          cd ${COMPOSE_DIR}
          docker compose up -d --force-recreate ${SERVICE}
          docker compose ps
        '''
      }
    }
  }
  post {
    always {
      sh 'docker ps -a | grep ${IMAGE} || true'
    }
  }
}
