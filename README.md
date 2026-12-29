# API produits

Avec Node.js 22, MongoDB et Redis démarrés en local, exécuter

```sh
npm install
npm start
```

Les variables facultatives `MONGO_URL` et `REDIS_URL` permettent de changer les connexions.

1. Ouvrir [GET /seed/products](http://localhost:3000/seed/products) pour importer tous les produits DummyJSON absents de MongoDB. Le champ `inserted` indique le nombre d'ajouts.
2. Ouvrir [GET /products?limit=5&skip=0](http://localhost:3000/products?limit=5&skip=0) pour obtenir les cinq premiers produits. Par défaut, `limit=10` et `skip=0`.
3. Recharger la même URL dans les 60 secondes. Le champ `cache` passe de `MISS` (MongoDB) à `HIT` (Redis). Le champ `duration` mesure le temps de traitement en millisecondes.

Chaque URL possède sa propre entrée Redis. Un import qui ajoute des produits invalide les pages précédentes.
