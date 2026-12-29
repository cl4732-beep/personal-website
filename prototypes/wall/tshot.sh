#!/bin/bash
# mshot.sh name : the toucan's standard sheet
F='"pitch":0,"chest":0,"neck":0,"oL":1,"oR":1,"tail":0,"tuck":1,"fan":0.6'; P='"y":0.13,"x":-0.05'
./shot.sh $1 640 640 3 "{\"who\":\"toucan\",\"yaw\":0,\"pose\":{$F},\"at\":[-0.15,0,0],\"dist\":3.4}" "{\"who\":\"toucan\",\"yaw\":0.3,\"pitch\":1.25,\"pose\":{$F},\"at\":[-0.15,0,0],\"dist\":4.4}" "{\"who\":\"toucan\",\"yaw\":0.3,\"pitch\":-1.1,\"pose\":{$F},\"at\":[-0.15,0,0],\"dist\":4.4}" "{\"who\":\"toucan\",\"yaw\":0,\"pose\":{$P},\"at\":[-0.05,0.05,0],\"dist\":2.7}" "{\"who\":\"toucan\",\"yaw\":0.8,\"pose\":{$P},\"at\":[0.0,0.05,0],\"dist\":2.7}" "{\"who\":\"toucan\",\"yaw\":0.2,\"pose\":{$P},\"at\":[0.08,0.30,0],\"dist\":1.0}"
