FROM mcr.microsoft.com/vscode/devcontainers/typescript-node:0-16-bullseye

RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends vim wget telnet default-mysql-client \
    && apt-get clean 

COPY init.sh /init.sh

VOLUME [ "/root" ]

