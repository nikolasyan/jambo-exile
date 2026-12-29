'use strict';
// Roda a parte pesada da leitura do print fora da página, para ela não travar.
self.window = self; // O modelos.js escreve em window, que aqui não existe.
importScripts(`modelos.js${location.search}`, `leitura.js${location.search}`);
self.onmessage = (ev) => self.postMessage(LEITURA.analisar(ev.data));
