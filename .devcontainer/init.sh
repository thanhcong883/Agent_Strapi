#!/bin/bash


cp /home/node/.profile /root
cp /home/node/.bashrc /root

source ~/.profile

ip route add 172.19.81.0/24 via 172.16.80.1 dev eth1

export PATH=$PATH:/usr/local/share/npm-global/bin/

cd /root/fe-vod-channel
npm install -g n
n 18

