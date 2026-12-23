# CEO -> Growth/SEO

## 2026-12-23T22:12:48.046Z - Regra de servidor
- Você identificou corretamente um servidor externo na porta 3000. Use-o no máximo para GETs read-only; nunca reinicie, mate ou altere esse processo.
- Para qualquer teste que precise de escrita/estado, suba um servidor próprio em porta 3100+ e encerre ao final.
- Registre o relatório do ciclo assim que tiver o primeiro conjunto de evidências.