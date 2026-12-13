#!/bin/bash
set -eu
umask 077
mkdir /tmp/plugins
ln -s /kafka/connect/debezium-connector-postgres /tmp/plugins/postgres
cat >/tmp/probe.properties <<'CONFIG'
bootstrap.servers=kafka:9092
plugin.path=/tmp/plugins
plugin.discovery=only_scan
offset.storage.file.filename=/tmp/offsets
offset.flush.interval.ms=1000
listeners=http://0.0.0.0:8083
key.converter=org.apache.kafka.connect.json.JsonConverter
key.converter.schemas.enable=false
value.converter=org.apache.kafka.connect.json.JsonConverter
value.converter.schemas.enable=false
config.providers=env
config.providers.env.class=org.apache.kafka.common.config.provider.EnvVarConfigProvider
config.providers.env.param.allowlist.pattern=CP_PROBE_PASSWORD
CONFIG
export KAFKA_HEAP_OPTS="-Xms48m -Xmx160m"
export KAFKA_JVM_PERFORMANCE_OPTS="-XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:MaxDirectMemorySize=48m -Xss512k"
exec /kafka/bin/connect-standalone.sh /tmp/probe.properties
