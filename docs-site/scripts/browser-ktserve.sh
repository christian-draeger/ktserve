#!/bin/bash
set -euo pipefail

if [[ "${1:-}" != run ]]; then
    exec /tmp/ktserve-native "$@"
fi
shift

runtime=/tmp/kotlin-runtime
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
source="$work/App.kt"

case "$*" in
    -)
        {
            printf 'import codes.draeger.ktserve.*\n\nfun main() = serve(port = 8080) {\n'
            cat
            printf '\n}\n'
        } > "$source"
        ;;
    "--source -")
        cat > "$source"
        ;;
    *)
        printf '%s\n' 'In this browser use ktserve run - for a route or ktserve run --source - for a complete app.' >&2
        exit 2
        ;;
esac

printf -v classpath ':%s' "$runtime"/lib/*.jar
printf '%s\n' 'Compiling Kotlin for JVM…'
"$runtime/java/bin/java" -Xms32m -Xmx192m -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 \
    -cp "$runtime/compiler/*:$runtime/lib/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
    -no-stdlib -no-reflect -jvm-target 21 -classpath "${classpath:1}" -d "$work/app.jar" "$source"

printf '%s\n' 'Starting ktServe on JVM…'
"$runtime/java/bin/java" -Xmx96m -XX:ActiveProcessorCount=1 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 \
    -cp "$work/app.jar:$runtime/lib/*" AppKt
