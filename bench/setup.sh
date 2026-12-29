#!/bin/bash
# Gets the libraries and builds the drivers into build/. These come from Ubuntu and have to be there already:
#   sudo apt-get install php-yaml php-symfony-yaml golang-gopkg-yaml.v3-dev libyaml-snake-java
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/java
npm install --silent --no-save --ignore-scripts --prefix build/npm js-yaml yaml js-yaml3@npm:js-yaml@3
python3 -m venv build/py
build/py/bin/pip install -q pyyaml ruamel.yaml
cargo build --release -q --manifest-path bench/programs/rust/Cargo.toml --target-dir build/rust
GO111MODULE=off GOPATH=/usr/share/gocode go build -o build/read-go bench/programs/read.go
javac -cp /usr/share/java/snakeyaml.jar -d build/java bench/programs/Read.java
