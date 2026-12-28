#!/bin/sh
# Собирает страницу, по которой снимается ролик. Запуск из корня: npm run film:build
mkdir -p film/out && npx esbuild film/src/main.js --bundle --format=iife --loader:.woff2=dataurl --outfile=film/out/app.js --log-level=warning && echo '<!doctype html><meta charset=utf8><body><script src=app.js></script>' > film/out/index.html
