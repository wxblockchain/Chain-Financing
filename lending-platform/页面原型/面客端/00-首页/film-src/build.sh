#!/bin/sh
# Rebuild 首页-film.js from src/ (run in this directory after `npm install`).
OUT=${1:-../首页-film.js}
npx esbuild src/film.js --bundle --format=iife --global-name=VenaFilm --minify --target=es2020 --legal-comments=none \
  --banner:js="/* 首页-film.js — Vena WAVE 首页三维动画（WS-738，源自 WS-736 journey/world/tokens）。构建生成，勿手改；源码与构建方法见 film-src/。three.js r180 © 2010-2025 three.js authors, MIT License. */" \
  --outfile="$OUT"
