#!/bin/bash

PASSWORD="xss56789"

echo "🔑 Логинимся..."
curl -s -c cookies.txt -X POST http://localhost:3847/ -d "password=$PASSWORD"

echo "🍪 Извлекаем cookie..."
COOKIE_STRING=$(awk '{print $6"="$7}' cookies.txt | tr '\n' ';' | sed 's/;$//')

echo "🔍 Собираем URL-адреса..."
katana -u http://localhost:3847/ -d 5 -jc -kf all -silent -H "Cookie: $COOKIE_STRING" > urls.txt

echo "📊 Найдено $(wc -l < urls.txt) URL-адресов"

echo "🚀 Запускаем Nuclei..."
nuclei -l urls.txt -tags xss -rl 30 -header "Cookie: $COOKIE_STRING" -o xss_nuclei.txt -stats -stats-interval 10 -no-interactsh

echo "✅ Готово! Результаты в xss_nuclei.txt"